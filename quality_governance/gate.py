"""Local, read-only contract checks. No agent execution or release actions."""
import argparse
import hashlib
import json
from pathlib import Path

DIMENSIONS = (
    'problem_definition', 'evidence_traceability', 'containment', 'root_cause',
    'corrective_action', 'verification', 'yokoten', 'customer_readiness',
)
THRESHOLD = 36  # 90% of the existing 8D skill's 40-point scale; proposed local gate.
STATES = {'verified', 'observed', 'hypothesis', 'pending'}
ACTIONS = {'customer_release', 'product_disposition', 'shared_data_change', 'merge', 'publish'}


def digest(value):
    return hashlib.sha256(json.dumps(value, sort_keys=True, separators=(',', ':'),
                                     ensure_ascii=False, allow_nan=False).encode()).hexdigest()


def nonempty(value):
    return isinstance(value, str) and bool(value.strip())


def validate_handoff(handoff, known_evidence):
    """Check a specialist handoff; only a ready handoff can advance the queue."""
    if not isinstance(handoff, dict):
        return {'ready': False, 'errors': ['Invalid handoff']}
    errors = []
    for field in ('case_id', 'task_id', 'sender', 'receiver', 'finding', 'next_owner'):
        if not nonempty(handoff.get(field)):
            errors.append('Missing handoff ' + field)
    if handoff.get('sender') == handoff.get('receiver'):
        errors.append('Handoff sender and receiver must differ')
    if handoff.get('status') not in ('ready', 'blocked'):
        errors.append('Invalid handoff status')
    refs = handoff.get('evidence_ids')
    if not isinstance(refs, list) or not refs or any(not nonempty(r) or r not in known_evidence for r in refs):
        errors.append('Missing or unknown handoff evidence')
    gaps = handoff.get('gaps')
    if not isinstance(gaps, list) or any(not nonempty(g) for g in gaps):
        errors.append('Invalid handoff gaps')
    elif handoff.get('status') == 'blocked' and not gaps:
        errors.append('Blocked handoff requires a reason')
    return {'ready': not errors and handoff.get('status') == 'ready', 'errors': errors}


def evaluate(case, review, action, approval=None):
    """Return blockers and eligibility. Approval is a record, not authentication."""
    blockers = []
    if not all(isinstance(x, dict) for x in (case, review, action)):
        return {'eligible': False, 'blockers': ['Invalid package shape'], 'score': None}
    for field in ('case_id', 'owner', 'scope', 'deliverable'):
        if not nonempty(case.get(field)):
            blockers.append('Missing case ' + field)
    if case.get('schema_version') != 1:
        blockers.append('Unsupported schema version')
    evidence = {}
    items = case.get('evidence')
    if not isinstance(items, list) or not items:
        blockers.append('No evidence')
        items = []
    for item in items:
        if not isinstance(item, dict) or not all(nonempty(item.get(k)) for k in ('id', 'source', 'locator', 'finding')) or item.get('status') not in tuple(STATES):
            blockers.append('Invalid evidence record')
            continue
        if item['id'] in evidence:
            blockers.append('Duplicate evidence ID: ' + item['id'])
        evidence[item['id']] = item
    claims = case.get('claims')
    if not isinstance(claims, list) or not claims:
        blockers.append('No claims')
        claims = []
    claim_ids = set()
    for claim in claims:
        if not isinstance(claim, dict) or not all(nonempty(claim.get(k)) for k in ('id', 'statement', 'kind')) or claim.get('status') not in tuple(STATES):
            blockers.append('Invalid claim')
            continue
        cid = claim['id']
        if cid in claim_ids:
            blockers.append('Duplicate claim ID: ' + cid)
        claim_ids.add(cid)
        refs = claim.get('evidence_ids')
        if not isinstance(refs, list) or not refs or any(not nonempty(r) or r not in evidence for r in refs):
            blockers.append('Unlinked claim: ' + cid)
            continue
        if claim['status'] == 'verified' and any(evidence[r]['status'] != 'verified' for r in refs):
            blockers.append('Verified claim lacks verified evidence: ' + cid)
        if claim['kind'] in {'occurrence_cause', 'escape_cause', 'systemic_cause', 'effectiveness'} and claim['status'] == 'verified' and not nonempty(claim.get('validation_result')):
            blockers.append('Missing validation result: ' + cid)
    if case.get('official_metrics') != 'unchanged':
        blockers.append('Official metric integrity not attested')
    if not nonempty(review.get('reviewer')) or review.get('reviewer') == case.get('owner'):
        blockers.append('Independent reviewer required')
    if review.get('case_digest') != digest(case):
        blockers.append('Review is stale or belongs to another case')
    scores = review.get('scores')
    score = None
    if not isinstance(scores, dict) or set(scores) != set(DIMENSIONS) or any(type(v) is not int or not 0 <= v <= 5 for v in scores.values()):
        blockers.append('Invalid 8D rubric scores')
    else:
        score = sum(scores.values())
        if score < THRESHOLD or min(scores.values()) < 4:
            blockers.append('Rubric below proposed gate')
    checks = review.get('must_pass')
    required = {'sources_verified', 'scope_consistent', 'causality_supported', 'metric_integrity', 'privacy_checked', 'action_linkage'}
    if not isinstance(checks, dict) or set(checks) != required or any(v is not True for v in checks.values()):
        blockers.append('Mandatory review checks not passed')
    if not nonempty(review.get('notes')):
        blockers.append('Reviewer rationale required')
    if action.get('type') not in tuple(ACTIONS) or not nonempty(action.get('target')) or not nonempty(action.get('task_id')):
        blockers.append('Invalid approval action')
    # A preliminary report can explicitly present open findings; product release or
    # final closure cannot rely on unverified claims in this conservative v1 gate.
    if action.get('type') == 'product_disposition' or case.get('deliverable') == 'final_8d':
        if any(isinstance(c, dict) and c.get('status') != 'verified' for c in claims):
            blockers.append('Unverified claims prevent closure/disposition')
        if review.get('closure_criteria_met') is not True:
            blockers.append('Closure criteria not verified')
    request_digest = digest({'case': case, 'review': review, 'action': action})
    if not isinstance(approval, dict) or approval.get('decision') != 'approve' or not nonempty(approval.get('approver')) or not nonempty(approval.get('decided_at')) or approval.get('request_digest') != request_digest:
        blockers.append('Missing, rejected, or stale human approval')
    return {'eligible': not blockers, 'blockers': blockers, 'score': score,
            'score_max': 40, 'request_digest': request_digest}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('package', type=Path, help='Local JSON containing case, review, action and optional approval')
    args = parser.parse_args()
    try:
        p = json.loads(args.package.read_text(encoding='utf-8'))
        result = evaluate(p.get('case'), p.get('review'), p.get('action'), p.get('approval'))
    except (OSError, ValueError, TypeError, AttributeError) as exc:
        result = {'eligible': False, 'blockers': ['Invalid package: ' + str(exc)], 'score': None}
    print(json.dumps(result, indent=2, ensure_ascii=False))
    return 0 if result['eligible'] else 1


if __name__ == '__main__':
    raise SystemExit(main())
