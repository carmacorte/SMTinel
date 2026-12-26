# SMTiNEL Manufacturing Quality Control
## Local-first browser workspace
Open `modules/quality-governance/index.html` in a browser (keep the sibling files together). The dashboard opens with explicitly synthetic data, and **New case** creates a blank local workspace. No API calls, external scripts, telemetry, cloud sync or storage. JSON import/export is user initiated. Do not store customer evidence in the public repository. Machine images are illustrative generated assets, not equipment specifications.

### Route by product
Enter the exact model/revision, case, owner and scope. Apply one of the **illustrative** route templates, then add, reorder or remove stations and assign Top/Bottom/N/A. A station's state is manually entered, not an Andon feed. A template is not an authoritative model route. Wave, Press-Fit, 5DX, cleaning, ICT and functional are explicit steps, and can be removed if not applicable. A route with linked evidence cannot be replaced, and a referenced station cannot be deleted until evidence is removed. A JSON workspace preserves the exact route for a model/revision; import it to resume or export to create a local record.

### Investigation
Select a station to link evidence: source, locator, finding and status. Manually record specialist status and independent review scores/mandatory checks. Any scope/route/evidence/specialist changes invalidate the review and decision. Review changes invalidate the decision. Import clears prior decisions. The UI's conservative advisory gate requires a complete scope, verified evidence, no open hypotheses/pending items, a separate reviewer, rationale and 36/40 (each >=4), plus all attestations. Demo cannot be approved. Request changes is local only. It does not validate source truth, authenticate identity, dispatch AI agents, release product, send messages or alter FPY.

The workspace JSON is NOT the Python gate package; use the existing `quality_governance/gate.py` with its documented package contract for formal record checks. Actual authorized approval remains separate. Roles and rubric are aligned with the existing registry/skills; this module does not invoke those external skills.

### Navigation
The module is linked from the home-v2 dashboard, the main SMTiNEL mobile dock (Quality), and the desktop navigation (Quality Governance). The latter two open an embedded same-origin workspace on HTTP(S), retaining the current dashboard, its loaded ZIP data and the Quality view when switching away. Native modified-click and file:// navigation retain the separate-tab fallback. The embedded view adopts the dashboard light/dark theme, and the standalone page has its own theme toggle. Only theme state is exchanged; no manufacturing or case information is transferred. The interface uses the existing SMTinel emblem, olive/carbon palette and local Spanish labels; machine art remains illustrative. The optional `tools/inject_quality_governance.py` embeds an idempotent More Modules launcher into the monolithic index for local/full deployments (it only changes a marked script block). The optional injector is not necessary for the hosted dock integration. The large public index is not replaced in this PR. Portable distributions must include the entire module directory. 

### Tests
`node --test tests/quality_governance_ui.cjs`
`python -m unittest discover -s tests -p test_quality_governance*.py -v`
