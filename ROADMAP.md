# TACOM 198X roadmap

## TACOM 198X v11.0 migration

The web build leads. Keep the standalone package equivalent. Preserve stable IDs, backups, source attribution, ruleset boundaries, public and private views, print scale and existing routes.

1. Finish the [UI polish review](DESIGN_SYSTEM.md) across workspaces. Reuse shared controls. Verify device behavior before visual sign-off.
2. Review live Play separately, including turn handoff, objectives, combat, orders, recovery and undo. Entry and save controls have shipped to develop.
3. Review print and map accuracy on physical output. Map work stays focused on preparing existing images for gameplay.
4. Link the offline download when a verified GitHub release exists. Keep production promotion separate.

## Tablet workflow review

Rehearse Hackensack from army selection through printing, private handoff and recovery. Use [test procedures](TESTING.md) and the [earlier findings](ARCHIVE_ROADMAP.md#tablet-workflow-review). Revisit the cropped army background only after owner review.

## Open checks

### TACOM 198X v11.0 migration

- [ ] Phase 3 hands-on review · Check the integrated Army workspace against the approved design, outstanding device tests and owner feedback.

### Table readability

- [ ] Watch a new group hand off turns and advance phases on a physical tablet.

### Earlier milestone checklist

- [ ] Confirm unusual mixed fleets with higher Mandate and a Witness.

### 9.0 — Foundation and interface

- [ ] Verify keyboard order, screen-reader labels, contrast, target sizes and text scaling across every workspace.
- [ ] Before adding a second rules edition, test old lists and saves against both datasets. Preserve original costs, stable IDs and source provenance.

### 9.1 — Army Builder

- [ ] Verify organizational restrictions, special transports, towing chains, free allowances and tactical tags by faction. Keep unofficial source editions visible.

### 9.2 — Print Workshop

- [ ] Inspect every standee tab, alternate art, faction marker, fold, credit and footprint against the source sheets. Check suggested counts for exceptional units.
- [ ] Verify physical registration, including duplex alignment, partial label sheets and cutter imports. Record actual measurements under release checks.

### 9.3 — Rules and scenarios

- [ ] Expand definitions, faction mechanics, special abilities, printed references and supplied errata.
- [ ] Associate separately supplied map files for the remaining four scenarios.

### 9.4 — Game Assistant

- [ ] Test a complete game with physically printed blind IDs. Verify player transfers, concealed data and manual overrides. Older sessions without mission IDs retain manual notes.

### 10.0 — Map Workshop

- [ ] Validate terrain footprints, diagram-only deployment restrictions and official scenario layouts. Keep unsupported PDF shapes available for tracing.
- [ ] Test Tabletop Simulator import and scale with a real exported map.

### Every release

- [ ] Repeat for the release candidate. Exercise saved lists, privacy, connection loss, recovery and representative large maps and armies.
- [ ] On a physical tablet, test install, offline restart, touch, speech, wake lock, fullscreen and shared-device handoff. Record device, OS and browser versions.
- [ ] Print at actual size on Letter, A4 and Avery 5160. Measure 40 × 40 and 40 × 60 mm bases, label drift and folds. Check cutter alignment, tiled seams and plotter scale. A standard 72 × 48 inch field needs 74 × 50 inches including default margins.
- [ ] Verify upgrade recovery, release notes, troubleshooting and package parity before promotion to main. Record unresolved issues and evidence in PROGRESS.md.

## Rules review

Reconcile the supplied community errata against the applicable edition. Track source, date, original rule, clarification, confidence and affected tools. Separate confirmed rulings from proposed wording and missing context, particularly Page missions and Pathfinder towing. Test confirmed gameplay changes independently. Do not infer missing thread content or publish private files.

## Withheld

Exclude live network synchronization, cloud accounts, matchmaking, AI army recommendations, automated tactical decisions, simulated digital battles and community content hosting.

[Prior milestones and completed checks](ARCHIVE_ROADMAP.md)
