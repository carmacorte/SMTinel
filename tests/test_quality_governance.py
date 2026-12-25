import json
from pathlib import Path
import unittest
from quality_governance.gate import DIMENSIONS, digest, evaluate, validate_handoff


def package():
    case = {'schema_version': 1, 'case_id': 'SYNTHETIC-001', 'owner': 'draft-role',
            'scope': 'Synthetic model A / ICT', 'deliverable': 'preliminary_8d',
            'official_metrics': 'unchanged',
            'evidence': [{'id': 'E1', 'source': 'synthetic records', 'locator': 'row 1',
                          'finding': 'Initial FAIL then PASS', 'status': 'verified'}],
            'claims': [{'id': 'C1', 'kind': 'test_result', 'statement': 'Initial failure retained',
                        'status': 'verified', 'evidence_ids': ['E1']}]}
    review = {'reviewer': 'independent-role', 'case_digest': digest(case),
              'scores': dict.fromkeys(DIMENSIONS, 5),
              'must_pass': dict.fromkeys(['sources_verified', 'scope_consistent', 'causality_supported',
                                         'metric_integrity', 'privacy_checked', 'action_linkage'], True),
              'notes': 'Synthetic test: checked source and scope.'}
    action = {'task_id': 'T1', 'type': 'customer_release', 'target': 'synthetic draft'}
    result = evaluate(case, review, action)
    approval = {'decision': 'approve', 'approver': 'synthetic-human', 'decided_at': '2026-01-01T00:00:00Z',
                'request_digest': result['request_digest']}
    return case, review, action, approval


def refresh(case, review, action):
    review['case_digest'] = digest(case)
    return {'decision': 'approve', 'approver': 'synthetic-human', 'decided_at': '2026-01-01T00:00:00Z',
            'request_digest': evaluate(case, review, action)['request_digest']}


class GateTests(unittest.TestCase):
    def test_valid_synthetic(self):
        self.assertTrue(evaluate(*package())['eligible'])

    def test_missing_approval(self):
        c, r, a, _ = package()
        self.assertFalse(evaluate(c, r, a)['eligible'])

    def test_action_change_invalidates_approval(self):
        c, r, a, p = package()
        a['target'] = 'different target'
        self.assertFalse(evaluate(c, r, a, p)['eligible'])

    def test_case_change_invalidates_review(self):
        c, r, a, p = package()
        c['scope'] = 'different station'
        self.assertIn('Review is stale or belongs to another case', evaluate(c, r, a, p)['blockers'])

    def test_no_unlinked_claim(self):
        c, r, a, _ = package()
        c['claims'][0]['evidence_ids'] = ['missing']
        self.assertFalse(evaluate(c, r, a, refresh(c, r, a))['eligible'])

    def test_correlation_not_confirmed_cause(self):
        c, r, a, _ = package()
        c['evidence'][0]['status'] = 'observed'
        c['claims'][0]['kind'] = 'occurrence_cause'
        result = evaluate(c, r, a, refresh(c, r, a))
        self.assertIn('Verified claim lacks verified evidence: C1', result['blockers'])
        self.assertIn('Missing validation result: C1', result['blockers'])

    def test_pending_allowed_in_draft_not_final(self):
        c, r, a, _ = package()
        c['claims'][0]['status'] = 'hypothesis'
        self.assertTrue(evaluate(c, r, a, refresh(c, r, a))['eligible'])
        c['deliverable'] = 'final_8d'
        self.assertFalse(evaluate(c, r, a, refresh(c, r, a))['eligible'])

    def test_mandatory_checks_override_score(self):
        c, r, a, _ = package()
        r['must_pass']['privacy_checked'] = False
        self.assertFalse(evaluate(c, r, a, refresh(c, r, a))['eligible'])

    def test_reviewer_must_be_independent(self):
        c, r, a, _ = package()
        r['reviewer'] = c['owner']
        self.assertFalse(evaluate(c, r, a, refresh(c, r, a))['eligible'])

    def test_retest_cannot_change_official_metrics(self):
        c, r, a, _ = package()
        c['official_metrics'] = 'removed recovered retests'
        self.assertFalse(evaluate(c, r, a, refresh(c, r, a))['eligible'])

    def test_rubric_low_dimension_blocks(self):
        c, r, a, _ = package()
        r['scores']['evidence_traceability'] = 3
        self.assertFalse(evaluate(c, r, a, refresh(c, r, a))['eligible'])

    def test_review_changed_and_rejected(self):
        c, r, a, p = package()
        r['notes'] = 'new notes'
        self.assertFalse(evaluate(c, r, a, p)['eligible'])
        p = refresh(c, r, a)
        p['decision'] = 'reject'
        self.assertFalse(evaluate(c, r, a, p)['eligible'])

    def test_invalid_package_fails_closed(self):
        self.assertFalse(evaluate([], {}, {})['eligible'])

    def test_handoff_valid_and_unknown_evidence(self):
        h = {'case_id': 'SYNTHETIC-001', 'task_id': 'T1', 'sender': 'traceability',
             'receiver': 'rcca', 'status': 'ready', 'evidence_ids': ['E1'],
             'finding': 'Genealogy observation', 'gaps': [], 'next_owner': 'rcca'}
        self.assertTrue(validate_handoff(h, {'E1'})['ready'])
        self.assertFalse(validate_handoff(h, set())['ready'])
        h['status'] = 'blocked'
        h['gaps'] = ['Need SFC record']
        self.assertFalse(validate_handoff(h, {'E1'})['ready'])

    def test_duplicate_evidence(self):
        c, r, a, _ = package()
        c['evidence'].append(c['evidence'][0].copy())
        self.assertFalse(evaluate(c, r, a, refresh(c, r, a))['eligible'])

    def test_disposition_requires_closure(self):
        c, r, a, _ = package()
        a['type'] = 'product_disposition'
        self.assertFalse(evaluate(c, r, a, refresh(c, r, a))['eligible'])

    def test_registry_shape(self):
        p = Path(__file__).resolve().parents[1] / 'quality_governance' / 'registry.json'
        registry = json.loads(p.read_text())
        self.assertEqual(len(registry['skills']), 3)
        self.assertIn('knowledge_dfm', registry['roles'])
        for skill in registry['skills'].values():
            self.assertIn(skill['role'], registry['roles'])


if __name__ == '__main__':
    unittest.main()
