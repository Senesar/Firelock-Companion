# Development handoff

## Current baseline

[PR #19](https://github.com/Senesar/Firelock-Companion/pull/19) merged into develop. Firelock Companion 10.0 supports the 0.9.8 rules edition. Both distributions share one source. The [roadmap](ROADMAP.md) is the working checklist. [Scope](SCOPE.md) preserves the original requirements and exclusions. See [change history](CHANGELOG.md) for earlier work.

## Next change

Branch from current develop for guided setup and private scenario instructions. Begin with Hackensack. Inspect src/missions.js, src/session.js, src/dashboard.js, src/players.js and the supplied scenario handouts. Preserve the existing Standard flow, custom notes and sessions without a mission ID.

- [ ] Separate shared setup steps from each side’s verified handout. Keep the two handouts out of public briefings and public printouts.
- [ ] Allow skipping, correcting and resuming setup without duplicating units or restarting initiative.
- [ ] Test both sides, an additional teammate, a reload and a pass-device handoff. Check that private content disappears on hide and does not enter public history.
- [ ] Extend to the other eight scenarios only after verifying their source material. Document missing instructions without guessing.

## Evidence and limits

[PR #19 verification](https://github.com/Senesar/Firelock-Companion/actions/runs/50433362871) passed package checks for 625 entries and nine scenarios, plus Chrome and Firefox checks on hosted and standalone builds. These checks do not establish physical print accuracy, tablet behavior or full rules coverage. Run python verify.py for each change and report skipped browser runs explicitly.

All nine presets provide prompts. Players still resolve dice, movement, TACOM losses and final results. Private views prevent accidental disclosure on a shared device. Backups and game exports can contain both sides’ information. Imported armies use local IDs. Check printed blind assignments manually.

Keep the hardware and rules checks in ROADMAP.md open until evidence is recorded. No merge to main or deployment is part of this audit.
