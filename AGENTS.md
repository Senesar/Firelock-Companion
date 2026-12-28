# Firelock Companion

Read DESIGN_DECISIONS.md, PROGRESS.md and the relevant ROADMAP.md section first. Work on the requested milestone only. Inspect relevant modules and data before editing. Keep changes small. Record changed decisions, implementation status, PR evidence and unresolved checks in DESIGN_DECISIONS.md. Respect the active UI review hold. Avoid loading binary art, generated HTML, or unrelated rulebooks into context.

Use develop for integration and focused branches for features. Preserve baseline/v8.7. Keep main releasable. Respect the approved exclusions in ROADMAP.md.

Maintain a single source for offline and hosted builds. Use descriptive names and explain rules, coordinate conversions and compatibility decisions in comments. Keep the browser runtime self-contained. Check gameplay claims against the applicable supplied ruleset. Record unresolved details instead of guessing. Keep stable IDs and existing saves working.

Run python verify.py for release checks. Use focused tests during development. Report failures and distinguish simulated checks from real browser or physical print checks. Update PROGRESS.md and CHANGELOG.md for implemented work.
