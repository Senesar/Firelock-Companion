# TACOM 198X development queue

Historical record. See the [current roadmap](ROADMAP.md).

Use the [decision register and delivery ledger](DESIGN_DECISIONS.md) for sequence and current approvals. The release baseline is Firelock Companion 10.0. The develop shell uses TACOM 198X. Standalone army builder design review is complete. Production integration and deployment are pending. Phones and tablets take priority across all workspaces. Maps are last and focus on physical preparation of existing images.

Keep the unchecked verification tasks below open until evidence is recorded.

## TACOM 198X v11.0 migration

Approved 2026-12-29. The target is builder v11.0. Rules remain 0.9.8. Start with phases 0–3, then review the complete army workflow before converting other workspaces. Follow [design decisions](DESIGN_DECISIONS.md), [design system](DESIGN_SYSTEM.md), [verification](TESTING.md) and the latest [handoff](PROGRESS.md). See [feature parity](FEATURE_PARITY.md) for destinations and rollback. Earlier checked items below describe the existing implementation. Track migration separately.

### Delivery sequence

| Phase | Work | Exit evidence |
| --- | --- | --- |
| 0 · Preserve | Map each existing entry point to a destination. Identify overlapping flows. Capture download sizes, timings, representative army, game and map saves and rollback revisions. | Every feature has a verification method. Identify unverified paths and retain old readers. |
| 1 · Shared system | Implement colour, type, spacing, responsive containers, shared controls, feedback, overlays, paper treatment and motion. | Reusable components work with touch, keyboard, enlarged text, contrast mode and offline assets. |
| 2 · Shell | Introduce TACOM 198X in application branding. Build seven workspace destinations, inline branding, global lookup and consistent settings, offline and recovery access. | Old links resolve, stored data survives a reload and all tools remain reachable. No repository or Pages path change. |
| 3 · Armies | Migrate the full catalogue, record inspector and roster. Support unit, weapon, ability and designation search, factions, expandable filters, favorites, recent items, progressive artwork and expansion scope. Preserve quantities, live points, command, transport, assignment checks, capability notes, undo, redo, import, export and saved armies. | Run the [review protocol](DESIGN_DECISIONS.md#army-builder-review-protocol) with complete data. Compare to baseline, restore old saves and review the functional builder before phase 4. |
| 4 · Print | Carry army selection and IDs into component selection, calibration, labels, preview, paper estimates, individual reprints and PDFs. Preserve side privacy, cut strips and physical scale. Apply the manual typography to PDFs. | Run all nine scenarios on both stocks against [packet ceilings](AUDIT.md). Check text fit, reprint identity, actual size, registration and guillotine cuts. |
| 5 · Reference | Use the inspector for units, weapons, abilities, rule explanations, charts, kill tables, linked entries and booklet citations. | Public search excludes private data. Relevant rules are reachable without losing position. Hide inactive expansion content. |
| 6 · Play | Conduct a dedicated interaction review first. Keep round, phase, actor and next action clear. Cover handoff, command, scores, objectives, scenarios, combat, checkpoints, undo and recovery. | Rehearse a complete game, private handoffs and interrupted recovery, including a physical tablet session. |
| 7 · Home | Prioritize resume, recent forces and projects, start scenario, first game, saved content, backup and offline status. | Start, resume and recover without replacing a current game or saved force unexpectedly. |
| 8 · Maps | Last major feature. Import existing images and PDFs, calibrate distance, select boundaries, preserve alignment, place deployment overlays and preview tiled or large-format export. Keep existing projects and advanced functions accessible. | Verify scale, overlap, registration, margins and plotter output. General painting, compositing, terrain libraries and new effects stay deferred. |
| 9 · Release | Run regressions, browser/device and accessibility checks, bandwidth and performance comparisons, physical printing, source cleanup, documentation and credits. Prepare Pages release and rollback. | Record parity, remaining exceptions, release artifacts and separate deployment approval. Keep main stable until parity and review. |

### First integration batch

Use these stable work IDs even if GitHub allocates different numbers. Tickets are ordered by dependency. A PR is complete when its checked head is merged into develop. A merged PR is not evidence of deployment.

- [x] V11-01 · Reconcile decisions, roadmap, shared specification and contributor workflow.
- [x] V11-02 · Feature inventory, overlap decisions, reproducible regression baseline and rollback references.
- [x] V11-03 · Design tokens, typography, themes and contrast.
- [x] V11-04 · Responsive layout, scaling, rotation and state retention.
- [x] V11-05 · Reusable inputs, steppers, dialogs, notifications, focus and undo feedback.
- [x] V11-06 · Offline searchable comboboxes and hierarchical group selection.
- [x] V11-07 · TACOM 198X shell, navigation, legacy links, first-load idle header and shared utilities.
- [x] V11-08 · Bind the army workspace to the existing roster and rules data. This starts phase 3.
- [x] Phase 3 automated review · [A01–A07 test coverage](TESTING.md#phase-3-army-review) and responsive record checks in PR 119.
- [ ] Phase 3 hands-on review · Check the integrated Army workspace against the approved design, outstanding device tests and owner feedback before proceeding to Print.

### Current revision sequence

Follow [UI_REVIEW.md](UI_REVIEW.md) for the owner’s revised sequence and acceptance criteria. Finish the integrated Army review before Print. Keep Play review and release approval separate.

### Architecture and scope

Keep the shared hosted and standalone source, rules data, verified profiles, stable IDs, calculations, validation, PDF packing and generation, save formats and build checks. Refactor display, event handling, navigation state, searching, filtering, responsive layout, artwork loading, caching and feedback incrementally. Avoid mandatory accounts, backend dependencies, remote runtime fonts, framework migrations and unnecessary requests. Preserve the [original exclusions](#withheld). No live sync, matchmaking, AI army recommendations, automated tactics, simulated digital battles or community hosting.

Keep six primary destinations. Put preset launch on Home, force selection in Armies, mission documents in Print, live objectives in Play, rules in Reference and deployment alignment in Maps. Preserve the old scenario route. Keep global search public and settings, backup and offline controls reachable from every workspace.

## Table readability

- [x] Combine army selection and printing, name the next player and phase, and scope supplement rules to the table.
- [ ] Watch a new group hand off turns and advance phases on a physical tablet.


Track changes on [develop](https://github.com/Senesar/Firelock-Companion/tree/develop). App 10.0 targets Firelock 0.9.8. Milestone numbers group features, not release approvals. See the [original design scope](SCOPE.md) for detailed requirements and [handoff](PROGRESS.md) for the current starting point.

Checked means present in source. Open means unfinished or awaiting the specified evidence. A browser pass alone cannot establish rules accuracy, physical scale or usability on hardware. Update the relevant items with each focused PR. Keep proposed additions distinct from original requirements.

## Tablet workflow review

This review follows a player from Hackensack setup through printing, play and recovery. It uses source inspection and browser exercises. Test on a physical tablet before closing the accessibility item. Priorities reflect interruption frequency and risk of losing work.

| Workspace | Friction observed | Change or acceptance check | Priority |
|---|---|---|---|
| Game Assistant | Looking up a rule left the game and fullscreen. Long briefings pushed actions down. | Rules & dice opens over the table. Keep its exit visible. Show the last action beside the controls and phase actions before the briefing. | Implemented |
| Rules Reference | Players had to find the right section on a long page during play. | Open Volley during Fire and Close combat. Let players switch to Rules or Kill table without losing their inputs. | Implemented |
| Army Builder | Opening a linked rule left the profile and changed the reference search. | Expand rule text and source within the card. Keep comparison and filters intact. | Implemented |
| Print Workshop | The first-game instructions send players elsewhere to start from the printed sheet. | Offer a direct start from the current layout, preserving blind IDs. Require confirmation before replacing a live game. | Implemented |
| Scenarios | The difference between loading forces, printing and starting a game is unclear. | Explain each destination beside the selected forces. Flag when loading would replace a custom layout. | Implemented |
| Map Workshop | File actions and selection tools can be far from the canvas in portrait. | Group tools by current selection. Keep undo and active drawing mode beside the canvas. Keep conflicting tools unavailable during a polygon trace. | Implemented |
| Home | The running table competes with five other destinations. | Prioritize resuming an unfinished game. Show round and phase only, with no concealed data. | Implemented |
| Settings | Saving offline and installing a shortcut have separate effects. | Keep progress, readiness and retry beside the relevant action. Retest reconnect and storage errors on devices. | Implemented |

For the next physical run, count workspace changes per turn, unintended phase changes and times the keyboard covers a control. Verify one-handed reach in both orientations before deciding on a fixed navigation bar.

## Earlier milestone checklist

Each item is a proposed PR. Keep existing manual controls available. Do not require players to record every action.

- [x] **Hackensack guided setup.** Six optional checks, saved progress and side-specific handouts behind the pass-device screen. See [guided setup](src/guided-setup.js).
- [x] **Eight additional guides and private briefings.** Each preset has its own deployment sequence, saved checklist and side summaries. Browser probes check player handoff, teammate access and dismissal. Physical checks remain under Every release.
- [x] **Command tokens.** Private Support allocations, spending, corrections and independent undo in [command tracking](src/command.js). Tests cover the nine preset totals and scenario exceptions. Verify unusual army rules during the faction audit.
- [x] **Scheduled missions.** Private named calls linked to command expenditure, targets, withdrawals, per-player Fire timers and phase reminders. Resolve physical attacks manually.
- [x] **Session library.** Named snapshots, duplicate, archive, reopen and private backup restore. Separate working game and checkpoint. Failed-write tests preserve prior snapshots.
- [x] **Game Night and teaching views.** Shared scoreboard, independent phase lessons and rules return. Browser probes cover compact, portrait, landscape and desktop widths. Check physical rotation and viewing distance under Every release.
- [x] **Profile and price audit.** Checked 314 cited profiles against the supplied PDFs. See [evidence and exceptions](GAME_DATA.md) for variant rulings, unresolved profiles and base conflicts.
- [x] Five Royal Navy purchases, source prices, equipment and Kin Lam Mandate interactions.
- [x] Explain Mandate components and test Witness losses, duplicates, teammates and opposing fleets.
- [ ] Confirm unusual mixed fleets with higher Mandate and a Witness.
- [x] Extend volley resolution for second strength, Air-Filling, strengthless weapons and squad depletion with sourced tests.

## 9.0 — Foundation and interface

Evidence in [the interface](src/index.html), [startup](src/startup.js), [styles](src/style.css) and [game data notes](GAME_DATA.md).

- [x] Separate app and rules versions, edition-aware saves, navigation, narrow-screen workspace selector and home shortcuts.
- [x] Dark, daylight and high-contrast themes, reduced motion, scenario and unofficial expansion filters off by default.
- [x] Skip to workspace, public quick lookup, touch control sizing and build identification.
- [x] Move standees across sheets with the keyboard and retain focus on the moved copy.
- [x] Restore focus for shared table actions and label repeated player controls by seat.
- [x] Provide a keyboard and large-control alternative to tapping individual kill chart cells.
- [x] Test focus and accessible workspace names across all eight routes, including the shared print and army region.

- [x] Label roster controls by force and test removal of the same unit across opposing sides.

- [x] Exercise enlarged text across eight workspaces in cached tablet layouts and check three-digit quantity widths.

- [x] Check preview annotations and representative workspace controls against their rendered backgrounds in all themes.

- [x] Check the private exit after revealing orders and scrolling through a long roster. Test cleanup on page hide.

- [x] Check keyboard focus at both boundaries for the standee catalog and print sheet controls.

- [x] Maintain open profiles for owned quantity changes and retain a visible keyboard destination after removing the last favorite or owned item.

- [ ] Verify keyboard order, screen-reader labels, contrast, target sizes and text scaling across every workspace.
- [ ] Before adding a second rules edition, test old lists and saves against both datasets. Preserve original costs, stable IDs and source provenance.

## 9.1 — Army Builder

Evidence in [army analysis](src/army.js) and [saved lists](src/lists.js).

- [x] Force caps, command slots, paid and free allocations, paired pricing, seat and direct tow checks, advisory warnings and combined filters.
- [x] Profiles, comparisons, favorites, collection counts, named revisions, duplication, text and JSON interchange.
- [x] Check exterior rider limits, two-space passengers, hitched Cuttle capacity, Sandshell vehicles and unlimited intermediate tow links.
- [x] Apply the Sergeant at Arms fallback to private Support checks across teammates and flag the District Captain deputy restriction.

- [x] Separate custom scenario links from portable rosters. Preserve published presets and full backup links.

- [x] Check exterior riders separately from interior capacity, aircraft tow limits and Node Team and District Captain slot pricing at standard and intermediate caps.
- [x] Check core catalog cost, command ratings after losses, and coverage reminders against the bundled profiles. Share highest-facing load calculation between roster and private view.
- [ ] Verify organizational restrictions, special transports, towing chains, free allowances and tactical tags by faction. Keep unofficial source editions visible.
- [x] Army folders, search, clipboard recovery, text validation and device sharing.
- [x] Evaluate QR transfer using a large army. Tested 90 entries with 10 pieces each. Verify phone camera readability on hardware.

## 9.2 — Print Workshop

Evidence in [component selection](src/workshop.js), [packets](src/packet.js) and [cut paths](src/cutting.js).

- [x] Matching blinds, suggested markers, manual adjustments, token sorting, labels, private keys, roster, references, scenario briefings and kill table.
- [x] Aligned and condensed arrangements, movable pieces, reprints, offsets, printer profiles, calibration, grayscale, draft artwork and SVG cuts.
- [x] Check digital placement, artwork proportions, label template coordinates and map output sizes. Generate plain-paper label proofs.
- [x] Check PDF drawing calls for tab label fit, two 40 mm faces, equal end tabs and no unit captions on blinds. Include booklet sizes.
- [x] Check all seven faction rockets, numbered Mandate artwork, casualty and wreck thumbnails. Test square Antipodes wreck selection and missing marker warnings.
- [ ] Inspect every standee tab, alternate art, faction marker, fold, credit and footprint against the source sheets. Check suggested counts for exceptional units.
- [ ] Verify physical registration, including duplex alignment, partial label sheets and cutter imports. Record actual measurements under release checks.

## 9.3 — Rules and scenarios

Evidence in [reference](src/reference.js), [combat](src/combat.js) and [mission editor](src/missions.js).

- [x] Searchable selected rules, profile links, recent entries, bookmarks, interactive kill table and common combat modifiers.
- [x] Nine preset briefings, scenario launch, editable custom packages and optional private notes.
- [x] Resolve Protection, Kraken and Immortals in the calculator. Link faction references and warn on Leviathan towing.
- [x] Link exterior riders, embarkation, hitching, airborne tow, watercraft and eight faction entries to searchable and printed references.
- [x] Link eleven core equipment and combat rules to unit profiles, searchable rules and printed field notes.

- [ ] Expand definitions, faction mechanics, special abilities, printed references and supplied errata.
- [x] Separate Reunión profile verified from the updated Group Demo Packet, p. 22. Track outstanding conflicts in [the audit](AUDIT.md).
- [x] Local private handouts for nine presets and ten booklet map pages for the first five Compendium scenarios.
- [x] Copy one selected builder force and its own limit into each scenario side, including mixed rosters.

- [x] Check point and round limits after copying all nine scenarios. Invalidate generated exports after edits.

- [x] Test stale scenario writes, storage failure and retry without allocating another draft’s number.

- [ ] Associate separately supplied map files for the remaining four scenarios.

## 9.4 — Game Assistant

Evidence in [dashboard](src/dashboard.js), [players](src/players.js), [objective checks](src/objectives.js) and [reinforcements](src/reinforcements.js).

- [x] Standard, Guided and Advanced modes, two teams, individual initiative and clocks, pass-device views, imported rosters, transfers and phase controls.
- [x] Public board undo and redo, save, checkpoint, export and restore. Private edits and clocks are outside board undo.
- [x] All nine presets have objective prompts. Hackensack, Hill 9 and Ghent track control. Zarój, Hunting the Beast and Manoel’s Gang check totals. Dowager, Bauza and Tabchak track mission events. Tabchak and Zarój include reinforcement prompts.
- [x] Optional TACOM checks, passenger and towing relationships, Support reminders and a public postgame summary.
- [x] Warn when a live game cannot save and retry without losing edits.

- [x] Search completed sessions, review score history, export a public result and transfer an entire roster to a teammate during setup.
- [x] Match new sessions to paired print IDs, search the private roster and check duplicate IDs and player transfers in browser tests.
- [x] Limit the displayed private unit cards to 40 while searching all owned pieces. Exercise full-sized army imports and map exports.
- [x] Rehearse six rounds of Hackensack from paired print selection through handoff, checkpoint, control correction and public recap in automated tests.
- [x] Refresh living command in private views without resetting Support spending or draft calls. Keep loss reminders off public screens.

- [x] Provide a Hackensack walkthrough for preserving printed IDs. Verify in-app destinations and packaged README navigation.

- [x] Simulate Hackensack through round six with generated blind IDs, roster transfers and manual corrections. Exercise private lookup across pages.
- [ ] Test a complete game with physically printed blind IDs. Verify player transfers, concealed data and manual overrides. Older sessions without mission IDs retain manual notes.

## 10.0 — Map Workshop

Evidence in [editor](src/map-editor.js), [vector import](src/map-vector.js), [deployment](src/deployment.js) and [output](src/map-output.js).

- [x] Editable terrain, scenario dimensions, entry checks, reference tracing, supported vector conversion, private layers and project recovery.
- [x] Plotter and tiled PDFs, SVG, playable-area PNG, registration marks and scale check.
- [x] Display entry geometry where specified and support infiltration marks from any edge or opposing pair.
- [x] Test measured road entries, Dowager river limits and Tabchak structure exclusion using temporary player measurements.
- [x] Enter exact polygon coordinates in inches or millimeters and report area during tracing.
- [ ] Validate terrain footprints, diagram-only deployment restrictions and official scenario layouts. Keep unsupported PDF shapes available for tracing.
- [x] Reusable terrain stamps, polygon point editing and multiple named map snapshots.
- [ ] Test Tabletop Simulator import and scale with a real exported map.

## Every release

See [verification procedures](TESTING.md), [browser probes](browser_checks.py) and [backup handling](src/backup.js).

- [x] Shared build source, hosted offline download, standalone HTML, update controls, edition backups and staged restore.
- [x] Exercise a damaged decoder through Repair download and verify a disconnected reload in Chrome and Firefox.
- [x] Pre-migration [verify.py baseline](https://github.com/Senesar/Firelock-Companion/actions/runs/52465169052) passed Chrome and Firefox for both distributions. No browser skips.
- [ ] Repeat for the release candidate. Exercise saved lists, privacy, connection loss, recovery and representative large maps and armies.
- [ ] On a physical tablet, test install, offline restart, touch, speech, wake lock, fullscreen and shared-device handoff. Record device, OS and browser versions.
- [ ] Print at actual size on Letter, A4 and Avery 5160. Measure 40 × 40 and 40 × 60 mm bases, label drift and folds. Check cutter alignment, tiled seams and plotter scale. A standard 72 × 48 inch field needs 74 × 50 inches including default margins.
- [x] Rebuild the extracted source ZIP offline and compare all three archives byte for byte on the same toolchain.
- [ ] Verify upgrade recovery, release notes, troubleshooting and package parity before promotion to main. Record unresolved issues and evidence in PROGRESS.md.

## Withheld

Exclude live network synchronization, cloud accounts, matchmaking, AI army recommendations, automated tactical decisions, simulated digital battles and community content hosting.


## Pre-consolidation checklist through 11.2 RC1

Historical snapshot before milestone 77. Use [current priorities](ROADMAP.md) for release decisions.

## After Builder 11.1

- 40–43 · [Maintenance and feedback](FEATURE_PARITY.md#phase-iv).
- 44–45 · [Saved army readiness and sorting](FEATURE_PARITY.md#saved-army-readiness).
- 46–47 · [History and discovery](FEATURE_PARITY.md#history-and-discovery).
- 48–49 · [Reusable setups and saved maps](FEATURE_PARITY.md#map-preparation).
- 50–51 · [Reference and tablet workspaces](FEATURE_PARITY.md#workspace-layout).
- 52–55 · [Performance, compatibility and release review](FEATURE_PARITY.md#development-readiness).
- 56–59 · [Builder 11.1.1 release](FEATURE_PARITY.md#builder-1111-release). Review actual player workflows before planning 11.2.

## TACOM 198X v11.0 migration

Completed through the [11.1 release](CHANGELOG.md#builder-111). Keep stable IDs, private handoff and print scale across hosted and offline builds.

## Tablet workflow review

Rehearse Hackensack from army selection through printing, private handoff and recovery. Use [test procedures](TESTING.md) and the [earlier findings](ARCHIVE_ROADMAP.md#tablet-workflow-review). Check reduced artwork alongside the shipped Army backgrounds.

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
