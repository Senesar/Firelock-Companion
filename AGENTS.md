# TACOM 198X development

Start with PROGRESS.md. Read only the relevant ROADMAP.md section, DESIGN_SYSTEM.md criteria for UI work and DESIGN_DECISIONS.md entries for decisions in scope. These four documents govern current work. ARCHIVE_* files are historical. Use FEATURE_PARITY.md as a lookup by affected work ID and TESTING.md for the relevant procedures.

Prefer a local working copy at the current develop revision. If Git access is unavailable, use the connector to stage only the necessary files and check the base before publishing. Never treat a partial copy as a full checkout. Reuse existing UI components and consolidate duplicated behavior when touching related controls. Avoid loading binary art, generated HTML, or unrelated rulebooks into context.

Use develop for integration and focused branches for features. Preserve baseline/v8.7. Keep main releasable. Respect the approved exclusions in ROADMAP.md.

Maintain a single source for offline and hosted builds. Use descriptive names and explain rules, coordinate conversions and compatibility decisions in comments. Keep the browser runtime self-contained. Check gameplay claims against the applicable supplied ruleset. Record unresolved details instead of guessing. Keep stable IDs and existing saves working.

Use [TESTING.md](TESTING.md) for verification levels. For targeted source lookup run `python workspace_index.py dashboard.js` with the relevant module names. Inspect short results only. Run targeted checks while editing. Let delivery run the combined local checks once. Keep full release checks mandatory. Report failures and distinguish simulated checks from browser and physical checks. Update PROGRESS.md in place and CHANGELOG.md once per milestone.

Use feature/* branches from current develop. For each PR identify the work ID, decisions, affected feature rows, entry points, tests and remaining gaps. Record evidence once and link it from affected parity rows. Update decisions when rationale changes. Keep historical decisions and date superseding changes. Verify the current PR head before merging to develop. Never infer production approval from development checks. Develop for the web first. Keep the standalone HTML functionally equivalent. Only include unit illustrations approved for public distribution. Keep private studies and saves out of the repository. The owner approved the supplied firelockmaterials PDFs and their cropped illustrations for TACOM web and standalone builds. Keep complete manuals out of app packages.

For source and artwork reviews, consult the [booklet library](GAME_DATA.md#booklet-library) and check `firelockmaterials/` recursively before requesting files. Confirm the edition and cite the reviewed page.

## Milestone delivery standard

Apply these defaults automatically on every TACOM development task, including short continuation requests.

- Start from the compact queue in PROGRESS.md. Group related work across workspaces by player outcome. Define acceptance checks before editing. Split only for independent rollback, risk or approval boundaries.
- For recurring reviews, use the [efficiency baseline](TESTING.md#rc1-efficiency-review). Report retries and measured work separately from model usage. Keep current actions in PROGRESS.md and link to one evidence record per finding.
- Consolidate source inspections, use short excerpts, reuse the hosted preview and run independent checks concurrently. Avoid duplicate builds, chat polling and repeating evidence. Keep progress updates brief.
- Commit one coherent batch on a clean feature branch. Use a descriptive subject and a PR-ready body covering work ID, decisions, parity rows, entry points, tests and gaps. For authorized develop integration use `python deliver.py --develop`. Use `--pr-only` when publication alone is authorized. Review-only work stays read-only.
- The command refreshes the local index, selects tests and UI audit routes, publishes, waits for exact-head CI, confirms develop verification and records efficiency. Review reported layout findings. Use a standalone audit only for additional coverage. Allow it to monitor without separate polling. Work on independent review while it runs. Confirm Pages once for app changes. Skip deployment waits for tooling and guides.
- If delivery is unavailable use the equivalent checks and connector steps in TESTING.md. Stop on failed checks or changed heads. Preserve privacy, release and production gates. Report one concise outcome with applicable preview, evidence, gaps and blockers.
