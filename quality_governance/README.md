# SMTinel Quality Governance · v0.1

A local-first, opt-in operating contract for quality investigations, aligned to the existing installed skills. This is not a new runtime agent service. No dashboard, data workbook, parser, severity engine, API, exporter, or FPY computation is changed.

## Repository mapping

| Existing component | Reuse | Boundary |
|---|---|---|
| TraceOps `pipeline_orchestrator.py`, `schemas/event_schema.py`, correlation and incident memory | Operational incident/timeline source | Does not orchestrate AI investigations; parsed events are not verified RCA |
| `board-impact-model-fix.js` | SFC board ownership and context | Parent/chassis identity may not substitute board scope |
| `modules/tpr-failure-intelligence.js` | Observational repair correlation | No change to official FPY; repair correlation is not FA confirmation |
| `product-improvement-context-adapter.js` | Yield by WO display context | Reconcile denominators independently, not a source of truth for official metrics |
| `manufacturing-atlas.html` + existing Yokoten workbook | Read-only lessons and actions | Historical findings are not probability; DFM risk scoring remains a future adapter |
| `8d-studio.html` + `services/8d-converter/` | Approved export and evidence packaging | Converter is not RCA author or approver; existing auth untouched |
| `sentinel/severity_engine.py` | Operational severity/recurrence | Not a substitute for evidence quality or closure |

External skills are the source of their detailed workflow: `manufacturing-quality-hyperteam` coordinates, `smtinel-8d-analyzer` handles RCA and rubric, `smtinel-qp-edcs` handles yield and applicability. Do not claim that these are installed in GitHub Actions or automatically invoked. A future authorized runtime can read the registry and route tasks; use sequential operation when agents are unavailable.

## Workflow

Scope → task queue → evidence handoffs → draft → independent review → explicit human decision → authorized release by owner. Use `data/quality_governance/<case>/` for local task queue, evidence, drafts, decisions, run log, and audit notes (already ignored by Git). The handoff fields are defined in `AGENTS.md`; the optional validate_handoff(handoff, known_evidence) function checks each handoff before advancement; the gate checks the consolidated case. No task runner is installed.

## Local contract and dry run

Run `python -m unittest discover -s tests -p test_quality_governance.py -v` from the repository root. No dependencies, network, or production data. Use `python -m quality_governance.gate data/quality_governance/package.json` to validate a local JSON package. A nonzero exit is a block; a zero exit is record eligibility only, not an external action. The test builds synthetic package examples.

Package keys: `case` (schema_version=1, case_id, owner, scope, deliverable, official_metrics='unchanged', evidence, claims), `review` (reviewer, case_digest, scores, must_pass, notes, closure_criteria_met if applicable), `action` (task_id, type, target), and optional `approval` (decision, approver, decided_at, request_digest). Evidence uses id, source, locator, finding, status; claims use id, kind, statement, status, evidence_ids and validation_result for verified causes/effectiveness. Statuses: verified/observed/hypothesis/pending. Review and approval digests are obtained with the module's digest function or gate output; any case/review/action edit invalidates the approval. Actual identity and one-time consumption require a trusted human-controlled runtime, not this CLI. Source truth and official metric integrity require reviewer verification; checkboxes are not proof.

The proposed local 8D gate is 36/40, each dimension >=4, plus mandatory checks. This preserves the skill's eight dimensions instead of introducing another weighting system. A preliminary report may keep labeled pending claims; final 8D/disposition is blocked by unverified claims or unverified closure. For QP and DFM, apply domain-specific review before human decisions (the CLI rubric is 8D-specific). Never invent controlled EDCS requirements or DOM II codes; confirm applicable revision from authorized sources. Do not remove first failures because they recovered. For DFM, require geometry/route similarity and exposure denominator before estimating probabilities; otherwise report qualitative exposure and uncertainty.

## Weekly audit (manual initially)

Review local run log once per week after real cases: task ID, skill version if known, inputs/reference IDs (not raw data), outcome, retries, reviewer blockers, manual edits, duration, decision. Propose up to three targeted fixes with evidence, expected test and rollback. Obtain human approval before changing rules; rerun dry tests plus affected existing regression tests, log change and decision. No automatic schedule or rule mutation is installed.

## Roadmap

1. Pilot the workflow on synthetic and authorized local cases. Validate threshold with the Quality owner.
2. Add explicit read-only adapters for TPR/Board Impact/Atlas once actual export schemas and data permissions are reviewed. Keep event schema and official FPY untouched.
3. Add DFM similarity rules and package-level exposure metrics only with comparable populations, validated outcomes and approved input formats.
4. Add durable authenticated approval and task execution if/when a private runtime is authorized. Do not expose private records via GitHub Pages.
