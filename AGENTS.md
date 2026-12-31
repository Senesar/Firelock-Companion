# TACOM 198X development

Start with PROGRESS.md. Read only the relevant ROADMAP.md section, DESIGN_SYSTEM.md criteria for UI work and DESIGN_DECISIONS.md entries for decisions in scope. These four documents govern current work. ARCHIVE_* files are historical. Use FEATURE_PARITY.md as a lookup by affected work ID and TESTING.md for the relevant procedures.

Prefer a local working copy at the current develop revision. If Git access is unavailable, use the connector to stage only the necessary files and check the base before publishing. Never treat a partial copy as a full checkout. Reuse existing UI components and consolidate duplicated behavior when touching related controls. Avoid loading binary art, generated HTML, or unrelated rulebooks into context.

Use develop for integration and focused branches for features. Preserve baseline/v8.7. Keep main releasable. Respect the approved exclusions in ROADMAP.md.

Maintain a single source for offline and hosted builds. Use descriptive names and explain rules, coordinate conversions and compatibility decisions in comments. Keep the browser runtime self-contained. Check gameplay claims against the applicable supplied ruleset. Record unresolved details instead of guessing. Keep stable IDs and existing saves working.

Run python verify.py for release checks. Use targeted checks while editing and one `python verify.py --standard` per related application batch. Add `--browser` for UI changes. Skip packaging for workflow-only edits. Consult the workspace lookup in TESTING.md. Reuse the hosted preview, run independent tests concurrently and inspect short failure excerpts before full logs. Use watch_ci.py once per head while doing independent work. Keep updates short and record evidence once. Report failures and distinguish simulated checks from real browser or physical print checks. Update PROGRESS.md in place and record user-facing changes in CHANGELOG.md once per milestone.

Use feature/* branches from current develop. For each PR identify the work ID, decisions, affected feature rows, entry points, tests and remaining gaps. Record evidence once and link it from affected parity rows. Update decisions when rationale changes. Keep historical decisions and date superseding changes. Verify the current PR head before merging to develop. Never infer production approval from development checks. Develop for the web first. Keep the standalone HTML functionally equivalent. Only include unit illustrations approved for public distribution. Keep complete manuals, private studies and saves out of the repository.

## Milestone delivery standard

- Define a reviewable outcome and its acceptance checks. Default to one feature branch and one PR for related changes, tests and documentation. Split when independent rollback, risk or an approval boundary warrants it.
- Run focused checks while editing. For documentation use python verify.py --docs. For runtime work use the relevant tests in TESTING.md and run full verification before merging. Group related workspace fixes before pushing one reviewable milestone. Let PR CI perform the full suite once. On develop reuse successful full PR evidence only for an identical Git tree. Avoid repeating passing checks for unchanged content. While CI runs, continue independent work within the approved scope, such as reviewing the diff, preparing device checks or investigating the next item. Never assume a pending change has merged.
- Before merging to develop, confirm the required checks passed on the exact current PR head. Recheck after any fix. Preserve existing release, privacy and production approval gates.
- Confirm the development deployment once at the end of a user-facing milestone. Do not wait for a Pages deployment after each edit or for documentation-only changes. Report deployment failures when found.
- Provide one review summary per major milestone with preview links, completed work, test evidence and remaining manual checks. Flag blockers and decisions promptly.
