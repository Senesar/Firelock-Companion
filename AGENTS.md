# TACOM 198X development

Read DESIGN_DECISIONS.md, PROGRESS.md and the relevant ROADMAP.md section first. Work on the requested milestone only. Inspect relevant modules and data before editing. Keep individual edits focused and batch related work by milestone. Record changed decisions, implementation status, PR evidence and unresolved checks in DESIGN_DECISIONS.md. The standalone review is complete. Follow the v11.0 migration sequence on develop. Read DESIGN_SYSTEM.md for UI work and FEATURE_PARITY.md for migration work. Start with the current work ID in PROGRESS.md. Carry forward open tests and owner decisions. Review the complete army workflow before converting other workspaces. Keep the separate Play review and production release gates. Avoid loading binary art, generated HTML, or unrelated rulebooks into context.

Use develop for integration and focused branches for features. Preserve baseline/v8.7. Keep main releasable. Respect the approved exclusions in ROADMAP.md.

Maintain a single source for offline and hosted builds. Use descriptive names and explain rules, coordinate conversions and compatibility decisions in comments. Keep the browser runtime self-contained. Check gameplay claims against the applicable supplied ruleset. Record unresolved details instead of guessing. Keep stable IDs and existing saves working.

Run python verify.py for release checks. Use focused tests during development. Report failures and distinguish simulated checks from real browser or physical print checks. Update PROGRESS.md and CHANGELOG.md for implemented work.

Use feature/* branches from current develop. For each PR identify the work ID, decisions, affected feature rows, entry points, tests and remaining gaps. Update the delivery ledger, current handoff and affected parity rows with evidence. Keep historical decisions and date superseding changes. Verify the current PR head before merging to develop. Never infer production approval from development checks. Develop for the web first. Keep the standalone HTML functionally equivalent. Only include unit illustrations approved for public distribution. Keep complete manuals, private studies and saves out of the repository.

## Milestone delivery standard

- Define a reviewable outcome and its acceptance checks. Default to one feature branch and one PR for related changes, tests and documentation. Split when independent rollback, risk or an approval boundary warrants it.
- Run focused checks while editing. Push the coherent batch for full verification. While CI runs, continue independent work within the approved scope, such as reviewing the diff, preparing device checks or investigating the next item. Never assume a pending change has merged.
- Before merging to develop, confirm the required checks passed on the exact current PR head. Recheck after any fix. Preserve existing release, privacy and production approval gates.
- Confirm the development deployment once at the end of a user-facing milestone. Do not wait for a Pages deployment after each edit or for documentation-only changes. Report deployment failures when found.
- Provide one review summary per major milestone with preview links, completed work, test evidence and remaining manual checks. Flag blockers and decisions promptly.
