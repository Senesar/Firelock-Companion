# Development handoff

## Current baseline

[PR #23](https://github.com/Senesar/Firelock-Companion/pull/23) merged into develop. Firelock Companion 10.0 supports the 0.9.8 rules edition. Both distributions share one source. The [roadmap](ROADMAP.md) is the working checklist. [Scope](SCOPE.md) preserves the original requirements and exclusions. See [change history](CHANGELOG.md) for earlier work.

## Guided setup

All nine presets have optional setup checks and private handout summaries. The eight additions use FM 1-8X-2 PDF pp. 14–25, 28–44 and 46–55, plus FM 1-8X-1 pp. 2–5. Handouts remain outside saves. Only completed step keys are persisted. Keep keys stable within each scenario. Physical tablet handoff remains unverified.

## Private command tracking

feature/command-pools adds team balances, independent private history and scenario exceptions. FM 1-8X pp. 33–34 and 42 govern refresh and spending. Compare presets with FM 1-8X-2 handouts and demo p. 5. Manual corrections cover missing C ratings and unusual modifications. Verify on a physical tablet.

## Combined session and mission work

feature/session-missions adds named snapshots, edition backup support and a private schedule. Calls attach to command transactions. Fire timers count subsequent owner turns under FM 1-8X pp. 38–39. Public history stores turn counts only. Names, targets and outcomes stay private. Qualifying TACOMs, end-of-Fire resolution and physical dice remain player decisions.

## Next change

Game Night and teaching views. Check readability at a distance and protect private data during navigation, handoff and return from rules lookup. Keep hardware tests open.

## Evidence and limits

[PR #19 verification](https://github.com/Senesar/Firelock-Companion/actions/runs/50433362871) passed package checks for 625 entries and nine scenarios, plus Chrome and Firefox checks on hosted and standalone builds. These checks do not establish physical print accuracy, tablet behavior or full rules coverage. Run python verify.py for each change and report skipped browser runs explicitly.

All nine presets provide prompts. Players still resolve dice, movement, TACOM losses and final results. Private views prevent accidental disclosure on a shared device. Backups and game exports can contain both sides’ information. Imported armies use local IDs. Check printed blind assignments manually.

Keep the hardware and rules checks in ROADMAP.md open until evidence is recorded. No merge to main or deployment is part of this audit.
