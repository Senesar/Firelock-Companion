# Development handoff

## Current baseline

[PR #19](https://github.com/Senesar/Firelock-Companion/pull/19) merged into develop. Firelock Companion 10.0 supports the 0.9.8 rules edition. Both distributions share one source. The [roadmap](ROADMAP.md) is the working checklist. [Scope](SCOPE.md) preserves the original requirements and exclusions. See [change history](CHANGELOG.md) for earlier work.

## Guided setup

The Hackensack pilot on feature/hackensack-guide follows PR #20. Shared steps use FM 1-8X-2 T/A-4 through T/A-6 and the opening sequence in FM 1-8X pp. 31–32. T/A-2 and T/A-3 summaries appear only after accepting the handoff. Tests cover both sides, an extra teammate, reload, corrections and privacy. Physical tablet handoff remains unverified.

## Next change

Extend the guide to Hill 9 using its own handouts. Preserve the Standard flow, custom notes and sessions without a mission ID. Check each side against the supplied source before expanding to other presets. Keep public instructions separate from private summaries and test that a dismissed handoff leaves no visible orders.

## Evidence and limits

[PR #19 verification](https://github.com/Senesar/Firelock-Companion/actions/runs/50433362871) passed package checks for 625 entries and nine scenarios, plus Chrome and Firefox checks on hosted and standalone builds. These checks do not establish physical print accuracy, tablet behavior or full rules coverage. Run python verify.py for each change and report skipped browser runs explicitly.

All nine presets provide prompts. Players still resolve dice, movement, TACOM losses and final results. Private views prevent accidental disclosure on a shared device. Backups and game exports can contain both sides’ information. Imported armies use local IDs. Check printed blind assignments manually.

Keep the hardware and rules checks in ROADMAP.md open until evidence is recorded. No merge to main or deployment is part of this audit.
