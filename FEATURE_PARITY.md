# TACOM 198X feature parity

## Interaction foundations

83–87 · D02, D05, D06, D09, D11. [Review and inventory](UI_REVIEW.md#builder-113-design-review). Armies → catalogue and roster, shared control states. Check one identity portrait per row, matching side and budget, contextual undo and redo, stable sheet IDs, reduced settings and focus. Source booklet selection and real-device timing remain open.

## Readiness correction

81–82 · D05, D06, D09, D11. Armies → Print and Home → Game night check. [RC2 evidence and outstanding checks](UI_REVIEW.md#builder-112-rc2).

## RC1 inventory

75 · The [feature table](#feature-checks) contains 49 unique IDs. The 41 in current scope include shared services. Eight retained map rows are deferred. These counts describe scope, not independent passes. The static entry index is a lookup aid.

| IDs | Current use | Outstanding evidence |
| --- | --- | --- |
| G01–G08, H01 | Navigation, Home, settings, distribution, backups | Real offline restart, recovery and assistive technology |
| A01–A07, S01–S02 | Army management, packing, published and editable scenarios | [Limit change](UI_REVIEW.md#rc1-workflow-review), unusual faction cases |
| T01–T10 | Sheets, marker stock, PDFs, private IDs and replacements | Physical scale, folds and label alignment |
| P01–P09, R01–R04 | Live table, saved games, handoff and reference | Complete shared-device game and rules follow-up |
| M01–M08 | Retained for recovery, hidden from navigation | Check backup preservation and #maps redirect only in this cycle |

Campaign management has no active feature row. See [priorities](ROADMAP.md#open-checks) and [RC1 automation](UI_REVIEW.md#rc1-workflow-review).

## Game night review

94–97 follow-up · H01, A01, S01, G03, R01 · [Workspace fit](UI_REVIEW.md#workspace-fit).

88–91 · H01, A01–A07, S01–S02 · D02, D09. [Artwork checks and remaining gaps](UI_REVIEW.md#illustrated-workspaces).

67–74 · D03–D07, D09, D11. Scenarios → Custom scenario editor, Armies → search, Home → Game night check and Print → Check sheets. Draft browser fixtures cover matching quantities and cap changes. Print fixtures cover pairing, packing, markers and preset matching. Node checks strip bounds and PDFs. [Release review and remaining checks](UI_REVIEW.md#builder-112-rc1).

## Prepared games

63–66 · D03, D06, D07, D09. Print → Setup saves full printed IDs and blind positions for Play → Prepared games. Scenarios groups draft fields and shows unit artwork. Browser checks cover paired reprint IDs, save isolation, reload, cancellation and private handoff. Physical print and tablet checks pending.

## Army packing

61–62 · A06, A07 · D03, D05, D09. Army list → Manage army sorts the view. Collection and packing list combines shared stock with exact side requirements. Browser checks exercise compact sorting, check and reset, shared shortages and changed allocations. Test on physical devices remains pending.

## Game night preparation

60 · G03, H01, S01, M01–M08 · D03, D05, D09. Six primary destinations. Test old map bookmarks, desktop and compact navigation, scenario selection, private backups and isolated legacy editor fixtures. Map rows below describe retained compatibility, outside active navigation.

## Builder 11.1.1 release

56–59 · G06, G08 · D09, D11. [RC1 regression](https://github.com/Senesar/Firelock-Companion/actions/runs/53197701524) and sample 11.1 backup restoration passed. No reported issue required a runtime change. Verify Settings, package identity, backup rollback and release checks on the final revision. The owner approved production and accepted the pending [physical and assistive checks](TESTING.md#builder-1111-rc1-acceptance) as known limitations. Retain 45738b75 and the original backups for rollback.

## Builder 11.1.1 RC1

G08 · D09, D11. [Candidate acceptance](TESTING.md#builder-1111-rc1-acceptance) covers version identity, upgrade, physical output, shared play and offline use. The feature baseline is 28e1a17d.

## Development readiness

52–55 · P05, G06, G08 · D05, D09, D11. [Review and release checklist](UI_REVIEW.md#builder-1111-rc1). Tests cover the fixed legacy backup, mixed map-only and paired entries, invalid scenario links, snapshot order, pause, corrupted partial downloads, repair and disconnected reload. The full regression and route audit are the automated gates. Physical checks remain separate.

## Workspace layout

50–51 · R01, R03, P02, T01 · D05, D07, D11. Reference places search beside the rules on wider screens. Play exposes fullscreen directly where supported. Print checks exercise Fit width and return to whole-sheet preview without replacing pages. Check all routes for overflow at phone, tablet and desktop sizes. Physical device checks pending.

## Map preparation

48–49 · M01, M06, M07, A04 · D03, D09, D11. Maps and stamps keeps an optional army beside a project, outside public map output. The browser probes cover cancellation, paired restore, zoom, pan protection and touch placement. Physical device and output scale checks remain pending.

## History and discovery

46–47 · P05, S01 · D03, D07, D09. Play library counts matching snapshots and orders each group by saved date. Scenario picker groups by table and searches published terrain. Browser checks cover filtered totals and combined dimensions and terrain. Physical review pending.

## Saved army readiness

44–45 · A04, A06 · D02, D03, D09. Library uses the active army’s inventory calculation on demand. Browser checks cover two revisions, a known shortage, covered counts, draft preservation through sorting and empty search. Physical tablet review pending.

## Phase IV

40–43 · G05, A03, A06, P01, T10 · D03, D07, D09, D11. Army and Force settings clear the scenario while keeping both sides, point limits and print geometry. Browser checks distinguish preview from roster, check saved data and paired IDs, and preserve the active game. The source review found no new material to resolve [A02–A04 or the four missing maps](AUDIT.md). Earlier physical feedback is positive. Candidate-specific device and measurement checks remain unverified.

Gridline’s focused checks, browser reuse, parallel tests and PR cancellation already have TACOM equivalents. PRs 168, 169, 171 and 172 took 17–43 seconds locally and 309–368 seconds end to end. PR 170 needed manual continuation after stale GitHub metadata. Delivery now waits only for the known previous revision, with offline tests for timeout, changed base and changed head. Durations measure workflow time, not token use.

## Builder 11.1

38–39 · G05, P01, T10 · D03, D07, D11. Settings identity, ZIP names, package parity and restore checks. See [release evidence](AUDIT.md#builder-111). Physical checks remain distinct from automated results.

## Builder 11.1-rc1

33–37 · A03, P01, T10, G05 · D03, D07, D09, D11. Rules, Scenarios, Maps and Settings. Packaged tests cover advisory wording, original unit identity, nine map templates, output and dimension warnings. See [candidate review](AUDIT.md#builder-111-rc1).

## Builder 11.1-dev

28–32 · G08, A03, A06, P01, P04, T10 · D02, D03, D07, D09, D11. [Workflow review](UI_REVIEW.md). Browser fixtures exercise collection gaps, private status filters, snapshot preparation, pasted package protection, reprint identity and blind privacy.

A03, A06, A07, P01, P04 · D02, D03, D07, D09. Browser checks cover conflicting starts, draft replacement and cancellation, shared collection quantities, Army art fallback and clean replay from Session library. Physical testing of these changes remains pending.

## Builder 11.0-rc3

Milestones 24–26 · P01, P04 · D07, D09, D11. See the [save conflict review](AUDIT.md#builder-110-rc3).

## Builder 11.0-rc2

Milestone 22 · G08, H01, A03, T10, P01–P05, G05 · D03, D05–D07, D09, D11. Confirm archive names, Settings identities, source rebuild, legacy recovery and browser results on the candidate tree. See the [RC2 review](AUDIT.md#builder-110-rc2).

## Live play and offline recovery

Milestones 20–21 · P01, P02, P04, P05, G05, G08 · D05, D07, D09. Check double taps and Undo in browser_smoke.py. Browser release probes cover failed replacements, private handoff, reload and pause/resume. Node exercises cancellation during transfer, cache reuse, large games and maps. Browser exit warnings depend on user interaction and platform support.

## Preparation before play

Milestones 17–19 · H01, S01, A03, T10 · D03, D05, D06. Test mixed faction pairs, exception limits and actual page counts on both stocks. Review a complete Hackensack packet without moving any pieces.

## First game and recovery

Milestones 13–16 · H01, S01, P01, P04, P05, G07 · D02, D03, D05, D07, D09, D11. The Hackensack browser rehearsal starts at Home and checks that previewing both forces leaves the live game intact. Test checkpoint cancellation, competing writes and quota failure before restoring round three. After reload verify setup is collapsed, the library starts empty in the DOM, and expansion and search reach older snapshots. See browser_checks.py and test.cjs.

A fresh Chromium walkthrough at 390 px found the guide below five panels, empty army actions and setup covering resumed play. With 100 synthetic saved games at 4× CPU slowdown, RC1 created 300 hidden session buttons on Home. Deferred loading creates none there. Page timings varied across runs. At 320 px, Play save controls fit light, dark and high contrast at 100% and 200% text. This was a developer walkthrough. Independent players, real tablets and printers remain untested.

## Builder 11.0 RC1

G08 · D09, D11. Compare Settings across Web and Offline with the packaged builder, rules and fingerprint check in verify.py. Use the [acceptance record](TESTING.md#rc2-acceptance-record) for physical evidence.

## Army through release review

Milestones 6–12 · A03, T10, S01, P04–P05, R01, M05–M06, G08 · D03, D06–D09, D11. See [release review](AUDIT.md#develop-release-review) for coverage, limits and open decisions. Recheck Print → Prepare complete packet after a reprint, Play → Review result, Reference → Rules and Maps → Check deployment entry.

## Hackensack and recovery

Milestones 3–5 · S01, T10, P01, P02, P04, G05, G08 · D03, D06, D07, D09, D11. See the [rehearsal](TESTING.md#hackensack-rehearsal) for browser coverage and physical gaps. The browser checks use scripted control reports and a player-selected result. They do not establish new rulings.

## Interface consistency

Milestone 2 · UI review 10 · G03, G07, A06, R01 · D02, D05, D11. Check the workspace headings and panels at phone and desktop widths. In Armies inspect inline equipment rules and try empty filters and Library. Check Cancel receives focus and the action names the change when clearing a roster. See browser_smoke.py for visible rule targets and browser_checks.py for confirmation and theme coverage. Physical touch comfort remains open.

## Active Play and Game Night

Milestone 1 · UI review 10 · P01–P03, P06, G07 · D05, D07, D11. Check long names and public score totals in Play. Use Display for individual clocks. Check the private handoff names the recipient, reveals only that seat’s orders and clears on return. Game Night stays public. Use the first action to advance setup or pass in alternating phases. Exercise objective review, scoring, undo and redo. See check_live_play in browser_smoke.py for 320–1024 px and 200% text and browser_checks.py for both packages. Physical group handoff, fullscreen and wake lock remain device checks.

## Play and Scenarios layout

UI review 10 · P04–P05, S01, G07 · D02, D05, D07. Select and clear a scenario to check force controls and action wrapping. In Play check an empty library, save a checkpoint, filter snapshots and clear filters. See browser_smoke.py for 80-character names and 200% text and browser_checks.py for packaged checks. Physical touch remains open.

## Populated panel navigation

UI review 10 · G07, A06, A07, T01–T05 · D05, D06, D11. In Armies commit a quantity with Enter and tab to the next control. In Print use arrows, Home and End to select sheets and Tab to reach the first piece. See browser_smoke.py for long-list visibility and browser_checks.py for packaged keyboard checks. Physical keyboards and screen readers remain open.

## Army and Print recovery

UI review 10 · G03, A06, A07, T01–T05 · D03, D05, D06. Check Clear search after a failed unit query. Browse units from the empty Force list or Print preview must reveal the catalogue and focus search. Back returns to Print. See browser_smoke.py for keyboard and visibility checks and browser_checks.py for last-unit removal and undo. Physical touch and screen readers remain open.

## Rule search recovery

UI review 10 · G03, G07, R01 · D03, D04, D11. In Reference → Rules, clear a failed search and remove the last favorite. Check that focus moves to Show all rules and then to Search rules after activation. In Quick lookup choose Units, load More results and press Shift+Tab. The previous heading must be visible. Check Search and Escape restore focus. See browser_smoke.py and browser_checks.py for coverage. Physical touch and screen readers remain open.

## UI review 10

G03, G07, H01 and Maps M01–M08 · D02, D05, D11. Chromium showed blue-gray navigation hover and an amber primary action in dark mode. Preserve theme colours and underline primary actions on hover and checkbox labels on keyboard focus. In Maps open Reference image or PDF and tab to Show reference. At 320 px with 200% text the label must wrap within the panel and retain a 44 px target. See [browser checks](browser_checks.py) for hover surface contrast and label bounds. Physical touch and assistive technology remain open.

## Army rule help · 2026-12-30

A06 and R01 · Following [Details #145](https://github.com/Senesar/Firelock-Companion/pull/145), complete [#141](https://github.com/Senesar/Firelock-Companion/issues/141) with approved summaries for Chemical Weapon and Nuclear. FM 1-8X edition 0.9.8 PDF pages 76 and 93. Use the shared rule index for unit records and Reference. Test click, citation, dismissal and delayed hover on Chemical Team and Atomic Pilgrims. No combat automation or manual files added. Physical touch and visual review remain open.

## Army details · 2026-12-30

A06 · [#141](https://github.com/Senesar/Firelock-Companion/issues/141) following [Reference and Settings #144](https://github.com/Senesar/Firelock-Companion/pull/144). Repair Chemical Team prose split during extraction. Share equipment grouping across Details, comparison and Reference. Check Expeditionary R. R. Team ammunition in the browser. Background art remains deferred.

## Reference and Settings · 2026-12-30

R01–R04 and G06–G07 · Following [Maps #143](https://github.com/Senesar/Firelock-Companion/pull/143), switch between Reference tools in place. Keep the table dialog independent. Applying chart grades opens Volley. Settings prioritizes appearance and private backups. Keep legacy cache support out of view and defer the standalone download link until a release is verified. Test selectors, chart transfer and backup access across viewport sizes. Device review remains open.

## Maps · 2026-12-30

M01–M08 · After [Play entry #142](https://github.com/Senesar/Firelock-Companion/pull/142), consolidate map tools above the canvas. Keep Files and printing within reach before the terrain inspector. Separate reference visibility from numeric calibration. Use a continuous canvas and inspector layout. Check reference controls and export at responsive widths. Map scale, file formats and terrain interactions are unchanged. Physical print and tablet review remain open.

## Phase 6 · Play entry · 2026-12-30

P04–P05 · After [Tokens #140](https://github.com/Senesar/Firelock-Companion/pull/140), review of Play found launch and recovery hidden behind a disclosure and unrelated links below an empty table. Group Scenarios and Reference with the title. Expose new game, checkpoint recovery and import on entry. Collapse setup and the library when loading a game. Keep both outside Game Night. The web and offline builds share these controls. Browser checks cover launch and layout. Active play, handoff and physical tablet review remain separate. Army follow-up is tracked in [#141](https://github.com/Senesar/Firelock-Companion/issues/141).

## Phase 4 · Token printing · 2026-12-30

Following [Sheets #139](https://github.com/Senesar/Firelock-Companion/pull/139), Tokens pairs the catalogue with stock setup on wide screens and switches between them on phones. Search and faction filters preserve quantities. The PDF includes selections across all groups. Setup contains image imports, supplied labels and the kill table. Web and offline share the same controls. Physical label registration still requires a print check.

## Phase 4 · Print workspace · 2026-12-30

T01–T05 · Sheets opens the preview beside setup on wide displays. On phones switch between Preview, Setup and Roster. Check sheets opens the review in Setup. Keep one editable roster, one set of placement controls and the original PDF coordinates. Verify sheet fit and export access on both builds. Physical stock, touch review and the Tokens layout remain open. Defer the Army background adjustment until owner review.

## Army layout and artwork · 2026-12-30

V11-08 · D02/D03 · A06/A07. Keep the active budget and workspace tabs on phones. Manage opens force tools. Content choices live under search. Replace the sheet selector and catalogue pager with incremental results and an explicit Show more fallback. Compare forces in consistent category order. Add unit portraits, a command illustration and optional background art. Keep print artwork unchanged. Physical phone and tablet review, long-list performance and the remaining workspaces are pending.

## Army illustration and tabletop reference

2026-12-30 · V11-08 · D02/D03 · A06/A07 · Six Federal command variants use their base vehicle drawing. The record uses a larger contained illustration and a separate thumbnail above the cost when the printed piece differs. [PR 137](https://github.com/Senesar/Firelock-Companion/pull/137) includes 132 approved Antipodes illustrations for 133 profiles. West Wind uses the facing page. Amphora uses the single-face thumbnail fallback. No folding sheet appears as a unit portrait. Print files and selection remain independent. Physical device review pending.

## Web-first distribution

2026-12-30 · V11-08 · D02/D03 · A06/A07 · The hosted application is the primary delivery channel. Keep the standalone HTML usable without a server, with the same unit records, illustrations and print layouts. [PR 136](https://github.com/Senesar/Firelock-Companion/pull/136) supersedes the private-only artwork decision. The owner approved public distribution of 179 profile illustrations (173 unique WebP files). Both builds use them automatically in the catalogue and record. Local overrides remain optional. Tormenta retains the standee fallback. Printed pieces are unchanged. Check both builds on a physical tablet. Keep source manuals and saves private.

## Army unit illustrations

2026-12-30 · V11-08 · D02/D03 · A06/A07 · Settings → Unit artwork loads private 0.9.8 illustrations by faction and exact name into browser storage. Catalogue and record prefer imported images, then packaged booklet art, then standee thumbnails. No private assets in Git or changes to print tiles. Verified 179 WebP images against four faction catalogues. Tormenta has no image on its cited scenario page. Device review and browser persistence checks pending.

V11-02 · 2026-12-29 · Inventory of [v10 source at 7dc820c](https://github.com/Senesar/Firelock-Companion/tree/7dc820cb7efc155250b32576737305146f365fd4). App 10.0, rules 0.9.8. This is the migration checklist. Rows are baseline capabilities and acceptance tests. All start **unmigrated**. Record each change under Migration evidence, including coverage still open. The 35-record design study is not the live dataset.

## Routes and consolidation

- Retain #home, #builder, #print, #sheet-panel, #scenarios, #assistant, #reference and #settings. Open #ready for the current print review. Redirect #maps to #builder. Exercise links, picker, back and forward, no hash and an unknown hash. The current fallback opens the builder. #print and #sheet-panel select sheets. Tokens are a builder tab.
- Home resumes existing objects. Armies owns force selection and Print consumes the same roster and placement IDs. No second editable army model. Keep the scenario route as a launch point even when actions appear in several destinations.
- Play owns the active game and private information. Reference owns shared rules data. Reuse public lookups inside Play without navigating away or showing the current army to opponents. Settings, offline access and recovery remain global utilities.
- Combine duplicate entry paths only after replacement tests pass. Keep the brand link and the cancel button in the confirmation dialog.

## Feature checks

Modules are under src with a .js suffix. IDs name current controls or dynamic containers. Follow the [test matrix](TESTING.md#v11-verification-matrix) for both distributions. Include touch, keyboard and private handoffs.

| ID | Destination | Capability and entry | Module | Regression exercise |
| --- | --- | --- | --- | --- |
| G01 | Shell | Skip navigation, storage indicator, rules version · `skip-workspace` | interface, startup | Switch routing and edition with keyboard, reload and retain old deep links |
| A01 | Armies | QR dialog · `army-qr-close` | army-qr | Close with keyboard and recover focus |
| G02 | Global | Public lookup, category refinement and paging · `find-refine` | quick-find | Search and reset from every destination. Private names and inactive expansion content stay absent |
| [G03](#game-night-preparation) | Shell | Compact picker and route links · `route-picker` | interface | Check hash navigation, back, forward, active label, overflow and sticky focus clearance · [11.3](#interaction-foundations) |
| G04 | Global | Confirmation dialog · `accept` | interface | Cancel replacement and confirm original selection is intact |
| [H01](#game-night-preparation) | Home | First game guide, resume, recent armies and table · `home-game-link` | interface | Resume each from a populated store, then repeat with no saves |
| G05 | Settings | Install, cache, repair and update · `pack-save` | offline, sw, assets | Disconnect after saving, reopen, recover missing artwork and update without deleting saves |
| [G06](#development-readiness) | Settings | Local export, integrity, staging and undo · `backup-export` | backup, storage | Restore the v10 fixture, reject bad or stale writes and undo a restore |
| G07 | Settings | Appearance, scale, motion and fullscreen · `theme` | interface | Reload all legacy preferences including 115 and 130 percent and check keyboard access |
| P01 | Play | Failed writes and rescue · `retry-table` | session, dashboard | Simulate quota failure, rescue a file, retry, reopen the last valid table |
| [P02](#workspace-layout) | Play | Teaching, shared scoreboard, clocks, wake lock, speech, fullscreen · `game-night` | game-night, dashboard, players | Score, pass and undo after cached restart. Check unsupported device fallbacks and turn privacy |
| P03 | Play | At-table manual, volley and chart · `close-table-rules` | dashboard, reference | Return to the same game. Hide private orders, side profiles and secret IDs |
| P04 | Play | Open or selected forces, checkpoints and file transfer · `empty-table` | session, session-library | Cancel replacement, export, reload and check round, order and undo stacks |
| [P05](#history-and-discovery) | Play | Named game library, [filtering](#development-readiness) and revisions · `session-name` | session-library | Save two sessions, filter, reopen one and leave the other intact |
| [R01](#workspace-layout) | Reference | Return path, rule search, favorites, history and linked profiles · `return-table` | reference | Open from Play and return. Verify rule source and expansion scope |
| R02 | Reference | Volley inputs, physical and digital resolution · `clear-volley` | combat | Repeat a fixed physical roll, reset and exercise expansion roll order |
| [R03](#workspace-layout) | Reference | Kill table, modifiers, cursor and download · `chart-strength` | combat, reference | Compare known strength and toughness cases and confirm download works offline |
| R04 | Reference | Current army cards and weapon search · `profile-search` | reference, force-rules | Inspect weapon text and return without exposing the private army through public lookup |
| [M01](#map-preparation) | Maps | Projects, stamps and reuse · `work-name` | map-tools, map-model | Save, apply and remove a named copy, checking project isolation |
| M02 | Maps | Dimensions, margin, deployment marks and new board · `map-apply` | map-model, map-editor | Start a 72 × 48 table, resize and verify physical coordinates |
| M03 | Maps | Book page layout, halves and clearing · `plate-layout` | book-pages | Select a permitted input, assemble halves and clear the result |
| M04 | Maps | Image/PDF trace, page, positioning, opacity, vector conversion · `trace-file` | map-import, map-vector | Run offline PDF decoding and check angle, coordinates, licence and removal |
| M05 | Maps | Scenario entry guides and measurements · `entry-choice` | deployment | Check both edges, a valid entry and a rejected entry |
| [M06](#map-preparation) | Maps | History, grid, measurements, brush, trace, vertices and positioning · `map-undo` | map-editor, map-tools | Place by touch and coordinates, cancel trace, undo and redo |
| [M07](#map-preparation) | Maps | Layers, terrain, boundaries, selection, cloning and groups · `map-layers` | map-editor, map-model | Edit a polygon and group. Preserve locked items and private visibility |
| M08 | Maps | Output review, revisions, restore, import and exports · `map-format` | map-output, map-import | Compare actual-scale, tiled and digital formats. Import a prior project and restore its checkpoint |
| [S01](#history-and-discovery) | Home / Armies / Print / Play | Scenario and side choice, briefing and launch · `preset` | scenarios, startup | Load each of nine presets by side and both. Prevent accidental overwrite of active game |
| S02 | Home / Play | Custom scenarios, linked table, private orders and JSON · `edit-mission` | missions | Round-trip a custom mission and verify each player receives only their orders · [Prepared games](#prepared-games) · [RC1](#game-night-review) |
| A02 | Armies / Print | Army, sheet and token switching · `build-army` | interface, roster | Keep one selection and stable IDs among all three views · [Prepared games](#prepared-games) · [RC1](#game-night-review) |
| A03 | Armies | Side, caps, exceptions, point breakdown, command and advice · `army-side` | army, force-rules | Check both sides, split pricing and warnings versus violations · [11.3](#interaction-foundations) |
| [A04](#saved-army-readiness) | Armies | [Map setups](#map-preparation) ·  Saved lists, folders, revisions and comparison · `army-search` | lists | Save, rename, duplicate, move, compare and remove only the copy |
| A05 | Armies | Text, files, QR, validation and sharing · `army-text` | lists, army-qr | Round-trip a force, reject malformed input and strip local custom identifiers |
| [A06](#saved-army-readiness) | Armies | [Packing](#army-packing) ·  Faction, sheet, side, type, abilities, collection, favorite, owned, scenario and expansion filters · `search` | catalog, assets | Find Tusker, change artwork, test paging and jump. Keep filters and scope after inspection · [RC2](#readiness-correction) · [11.3](#interaction-foundations) |
| [T01](#workspace-layout) | Print | Preview, estimates, base options, matching blinds, complete packet and play layout · `quick-review` | workshop, download, packet | Generate a complete packet and check physical IDs against Play |
| T02 | Print | Rosters, profiles, private keys and public briefing · `print-roster` | packet, pdf | Keep private sides separate and suppress duplicate key information |
| T03 | Print | Suggested casualties, wrecks, pins, ammo, special markers and emplacements · `auto-casualties` | workshop, token-picker | Compare recommendations to actual quantities. Reset without clearing armies |
| T04 | Print | Profiles, ink, offsets, numbering, registration and calibration · `printer` | workshop, cutting | Save and reload settings. Measure physical marks on both stocks · [RC2](#readiness-correction) |
| T05 | Print | Cutter SVG, selected reprints, review, ID and token proofs · `cut-kind` | cutting, print-review | Match offsets to PDF, keep original sheet and piece IDs · [Prepared games](#prepared-games) · [RC1](#game-night-review) · [RC2](#readiness-correction) |
| T06 | Print | Orientation, condensed layout, repack, page navigation and placement · `paper` | layout, preview | Drag and tap across sheets, reject overlap and replay history · [Prepared games](#prepared-games) · [RC1](#game-night-review) · [RC2](#readiness-correction) |
| T07 | Print | Key, labels, kill table and token inclusion · `include-key` | pdf, packet | Toggle options and verify preview ranges equal exported pages |
| [A07](#army-packing) | Armies | Roster editing, quantities, owned stock and clearing · `edit-army` | roster, catalog, preview | Add two, remove one, undo where supported, cancel clear and check stable artwork IDs · [RC2](#readiness-correction) · [11.3](#interaction-foundations) |
| T08 | Print | Separate downloads, marker categories, faction, size, stock and first position · `export-kill` | token-picker, token-print | Verify faction-specific blinds and straight uniform marker strips |
| T09 | Print | Custom label dimensions, pitch, margins and ready-made sheets · `custom-paper` | token-print, workshop | Prove first and last positions and reject impossible dimensions |
| P06 | Play | Table setup and handoff · `session` | guided-setup, players, dashboard | Run six rounds of Hackensack, change initiative and pass among three players. Hide orders and retain phase after undo · [Prepared games](#prepared-games) |
| P07 | Play | Command economy · `session` | command, force-rules | Allocate and spend by player. Check living leaders, fallback, reserves and command undo |
| P08 | Play | Unit state and transport · `session` | logistics, session | Track loss, pins, ammo, blind reveal, embark, desant and tow. Reject cyclic links and cross-seat edits |
| P09 | Play | Mission events · `session` | objectives, reinforcements, fire-schedule | Resolve reserves, tripwires, scheduled fire, control and objectives. Test mission isolation across history |
| [G08](#development-readiness) | Both packages | Data, cache and artwork | assets, offline, sw | Compare hosted and standalone content. Verify edition selection, lazy loading, cache repair and update bytes |
| T10 | Print | Mixed placement and physical IDs · `paper-preview` | layout, preview, pdf | Verify folds, rotation, manual moves, blind pairings, side privacy and labels against actual output · [RC2](#readiness-correction) |

## Regression baseline

- [Run 52464546477](https://github.com/Senesar/Firelock-Companion/actions/runs/52464546477) exercised unchanged application code in PR 110. Chrome and Firefox passed both builds. 630 catalogue entries, 1,760 unique assets and nine scenarios. Hosted HTML 1,577,785 bytes, deferred base64 2,859,512 bytes, update comparison 55 versus 68,940 bytes. These are build and test measurements. Do not report them as mobile transfer times.
- [Run 52465169052](https://github.com/Senesar/Firelock-Companion/actions/runs/52465169052) passed the fixed backup checks on both builds. ZIP / extracted sizes in bytes for that revision were Web 109,595,358 / 111,962,839, Offline 87,528,513 / 148,752,749 and Source 109,714,670 / 112,322,791. Source size changes with documentation. The hosted archive includes on-demand assets and does not represent first-page traffic.
- Compare packet limits in test.cjs and [audit measurements](AUDIT.md). Complete packet totals across nine scenarios are 248 Letter and 241 A4. Check each scenario individually. Use [layout comparison instructions](TESTING.md) for CPU time. Device startup and physical trials remain outstanding.
- [Synthetic schema 1 backup](fixtures/v10-backup.json) is fixed, independent of current constructors and exports. It covers two Bantams, a saved revision, game history, orders, pins, a rotated forest and display preferences. Test decode, staging, storage keys, readers and undo in both distributions. Never replace it to mask incompatibility. Add separate fixtures for new formats. Never commit real saves.
- Recovery reference for development is 7dc820cb7efc155250b32576737305146f365fd4. Stable main observed at 25973093298af9c350c009055f366239e98bee8a. Preserve baseline/v8.7. For rollback, rebuild an isolated checkout of the relevant revision with python verify.py --release, then verify historical links and restore copies before an authorized release. Confirm the actual Pages revision separately. Avoid reset, force push or overwriting user storage.

## Migration evidence

| Rows | State | PR / verification | Remaining |
| --- | --- | --- | --- |
| A03, A04 | Composition and Army tools | [PR 134](https://github.com/Senesar/Firelock-Companion/pull/134) · Seat shortfalls and panel bounds. [Chrome and Firefox passed on both builds](https://github.com/Senesar/Firelock-Companion/actions/runs/52672424323). | Touch review pending |
| H01, S01 | Home and scenario briefing | [PR 133](https://github.com/Senesar/Firelock-Companion/pull/133) · Artwork loading, force selection and responsive lists. [Chrome and Firefox passed on both builds](https://github.com/Senesar/Firelock-Companion/actions/runs/52666941298). | Device review pending |
| A03, A04, A06 | Army tools and filters | [PR 132](https://github.com/Senesar/Firelock-Companion/pull/132) · Stable toolbar and grouped costs. [Chrome and Firefox passed on both builds](https://github.com/Senesar/Firelock-Companion/actions/runs/52657136203). | Touch review pending |
| A06, A07, R01 | Inspector and help | [PR 131](https://github.com/Senesar/Firelock-Companion/pull/131) · Default preview, rule links and artwork selection. [Chrome and Firefox passed on both builds](https://github.com/Senesar/Firelock-Companion/actions/runs/52652527062). | Physical review and dedicated illustrations · [RC2](#readiness-correction) |
| A06, A07 | Catalogue and roster | [PR 130](https://github.com/Senesar/Firelock-Companion/pull/130) · Checklist search and independent force summaries. [Chrome and Firefox passed on both builds](https://github.com/Senesar/Firelock-Companion/actions/runs/52647033656). | Touch review pending · [RC2](#readiness-correction) |
| G01–G03, H01, A06, A07 | Navigation and Army panes | [PR 129](https://github.com/Senesar/Firelock-Companion/pull/129) · Preserve routes, edition selection and Print access. [Browser and source archive checks passed](https://github.com/Senesar/Firelock-Companion/actions/runs/52641727704). | Physical scroll and resizing review |
| G04–G07 | Dialogs and Settings | [PR 128](https://github.com/Senesar/Firelock-Companion/pull/128) · Appearance choices, responsive sizing and recovery layout. [Chrome and Firefox passed on both builds](https://github.com/Senesar/Firelock-Companion/actions/runs/52634560611) including live theme and scale changes at phone width. | Touch review pending |
| R02–R04, P03 | Volley, chart and profiles | [PR 127](https://github.com/Senesar/Firelock-Companion/pull/127) · Equipment layout, grouped controls and chart zoom. [Chrome and Firefox passed on both builds](https://github.com/Senesar/Firelock-Companion/actions/runs/52632635289) including enlarged chart pointer checks at 320–3440 CSS pixels. | Touch review pending |
| G02, R01, P03 | Rule search and reading | [PR 126](https://github.com/Senesar/Firelock-Companion/pull/126) · Page and title search, favorite continuity and citations. [Chrome and Firefox passed on both builds](https://github.com/Senesar/Firelock-Companion/actions/runs/52629056121). | Touch review pending |
| A04, S01 | Saved armies and scenario selection | [PR 125](https://github.com/Senesar/Firelock-Companion/pull/125) · Empty search, revision selection and force summaries. [Chrome and Firefox passed on both builds](https://github.com/Senesar/Firelock-Companion/actions/runs/52623639397). | Touch review pending |
| H01, G01–G03 | Home and navigation | [PR 124](https://github.com/Senesar/Firelock-Companion/pull/124) · Action bounds, library count and resume priority. [Chrome and Firefox passed on both builds](https://github.com/Senesar/Firelock-Companion/actions/runs/52619866697). | Physical touch review |
| A06 | Unit record | [PR 123](https://github.com/Senesar/Firelock-Companion/pull/123) · equipment order, aircraft stats and image fit. [Chrome and Firefox passed on both builds](https://github.com/Senesar/Firelock-Companion/actions/runs/52602208958). | Visual review of packaged artwork on devices · [RC1](#game-night-review) · [RC2](#readiness-correction) · [11.3](#interaction-foundations) |
| A06, G03 | Catalogue controls | [PR 122](https://github.com/Senesar/Firelock-Companion/pull/122) · filter state, search and navigation spacing. [Verification passed](https://github.com/Senesar/Firelock-Companion/actions/runs/52598487786) | Visual review on touch devices · [RC2](#readiness-correction) |
| A03, A06, A07 | Roster layout | [PR 121](https://github.com/Senesar/Firelock-Companion/pull/121) · force grouping, item prices and changed-row feedback. [Verification passed](https://github.com/Senesar/Firelock-Companion/actions/runs/52591292957) | Physical screen review |
| A03, A06, A07 | Army interface | [PR 120](https://github.com/Senesar/Firelock-Companion/pull/120) · budget, compact rows, equipment and next-addition feedback. [Chrome and Firefox passed on both builds](https://github.com/Senesar/Firelock-Companion/actions/runs/52588163859). | Visual review on phone, tablet and desktop |
| A01–A07 | Phase 3 Army review | [PR 119](https://github.com/Senesar/Firelock-Companion/pull/119) · [workflow evidence](TESTING.md#phase-3-army-review) · [Verification passed](https://github.com/Senesar/Firelock-Companion/actions/runs/52579553188) | Physical QR scan, devices, assistive technology and owner review |
| A02, A03, A06, A07 | Army record integration | V11-08 · [PR 118](https://github.com/Senesar/Firelock-Companion/pull/118) · weapon search, live grouped quantities, budget, responsive panes. [Browser verification passed](https://github.com/Senesar/Firelock-Companion/actions/runs/52577280539) | Complete Army parity and owner review |
| G01–G03, H01, G05–G07 | Shell, Home and utilities | V11-07 · [PR 117](https://github.com/Senesar/Firelock-Companion/pull/117) · navigation, title, focus and print history. [Verification passed](https://github.com/Senesar/Firelock-Companion/actions/runs/52568676380) | Device testing and individual workspace migrations |
| A04, A06, S01, M01, M07, T04, T05, T08 | Local choice search | V11-06 · [PR 116](https://github.com/Senesar/Firelock-Companion/pull/116) · source selection, partial terms, keyboard, disclosure and paging. [Browser verification passed](https://github.com/Senesar/Firelock-Companion/actions/runs/52548551994) | Device review and future workspace conversions |
| G02, G04, A01, A07 | Shared dialogs and Army quantities | V11-05 · [PR 114](https://github.com/Senesar/Firelock-Companion/pull/114) · invalid values, undo, redo, status and focus. [Browser verification passed](https://github.com/Senesar/Firelock-Companion/actions/runs/52473837950) | Hardware and assistive technology review |
| G03, G07, A06 | Responsive Army layout and title | V11-04 · [PR 113](https://github.com/Senesar/Firelock-Companion/pull/113) · focus and query retention, first-load collapse and scaled columns. [Verification passed](https://github.com/Senesar/Firelock-Companion/actions/runs/52471358890) | Real device rotation, full inspector and shell migration |
| G07, G03, A06 | Shared UI styles | V11-03 · [PR 112](https://github.com/Senesar/Firelock-Companion/pull/112) · theme contrast, navigation scaling and catalogue typography in browser_checks.py. [Chrome and Firefox passed on both builds](https://github.com/Senesar/Firelock-Companion/actions/runs/52468491431) | Layout, full workflow migration and hardware checks remain open |
| All | v10 inventory | V11-02 · [PR 111](https://github.com/Senesar/Firelock-Companion/pull/111) · baseline above | Runtime migration, actual hardware and paper verification |

Append dated rows for a capability when it changes. Include entry point, replacement, package and browser evidence, blockers, merged revision and deployment status. Unlisted rows remain unmigrated. Reopen regressions. Keep the [roadmap](ROADMAP.md) and [ledger](DESIGN_DECISIONS.md#delivery-ledger) synchronized.

## Static entry index

259 ID-bearing links, buttons, inputs, text areas and selects in the v10 template. The index preserves the original IDs even when replacements use other names. Dynamic actions are covered by the feature exercises above.

- G01 · `skip-workspace` `pack-badge` `version`
- A01 · `army-qr-close`
- G02 · `find-refine` `find-close` `find-text` `find-kind` `find-reset` `find-more` `find-open`
- G03 · `route-picker` `nav-home` `nav-builder` `nav-scenarios` `nav-reference` `nav-maps` `nav-assistant` `nav-settings`
- G04 · `accept`
- H01 · `home-game-link` `home-map-link`
- G05 · `pack-save` `pack-check` `pack-reload` `pack-remove` `pack-install`
- G06 · `backup-export` `backup-file` `backup-restore` `backup-undo`
- G07 · `theme` `scale` `motion` `fullscreen`
- P01 · `retry-table` `rescue-table`
- P02 · `game-night` `teach-game` `night-rules` `table-full` `keep-awake` `announce`
- P03 · `close-table-rules` `pick-manual` `pick-volley` `pick-chart`
- P04 · `empty-table` `new-table` `checkpoint` `restore-table` `export-table` `load-table`
- P05 · `session-name` `save-session` `session-search` `session-progress`
- R01 · `return-table` `lookup` `rule-filter`
- R02 · `clear-volley` `rolls` `physical` `digital`
- R03 · `chart-strength` `chart-toughness` `chart-apply` `reference-download`
- R04 · `profile-search`
- M01 · `work-name` `map-save-project` `map-save-stamp` `work-list` `map-use` `map-forget`
- M02 · `map-apply` `map-new`
- M03 · `plate-layout` `plate-half` `plate-file` `plate-clear`
- M04 · `trace-file` `trace-page` `trace-angle` `trace-zoom` `trace-x` `trace-y` `trace-alpha` `trace-visible` `trace-save` `trace-clear` `pdf-license` `vector-fill` `vector-type` `map-convert`
- M05 · `entry-choice` `entry-west` `entry-from` `entry-to` `entry-preview` `entry-x` `entry-y` `map-entry`
- M06 · `map-undo` `map-redo` `map-measure` `map-grid` `map-brush` `map-trace` `map-back` `map-finish` `map-cancel` `vertex-x` `vertex-y` `map-add-point` `map-inspect` `map-west` `map-east` `map-north` `map-south` `map-return`
- M07 · `map-layers` `boundary-point` `boundary-x` `boundary-y` `map-move-point` `map-insert-point` `map-remove-point` `map-add` `map-edit` `map-copy` `map-delete` `group-action` `map-group`
- M08 · `map-format` `map-export` `map-revision` `map-restore` `map-file`
- S01 · `preset` `preset-side` `load-preset` `print-mission` `start-mission` `map-scenario`
- S02 · `edit-mission` `link-table` `save-mission` `share-orders` `mission-json` `export-mission` `import-mission`
- A02 · `build-army` `build-sheets` `build-tokens`
- A03 · `army-side` `cap` `exceptions`
- A04 · `army-search` `army-folder` `move-army` `army-name` `saved-armies` `revisions` `save-army` `load-army` `rename-army` `duplicate-army` `delete-army`
- A05 · `army-text` `export-army` `check-army` `army-qr` `share-army` `import-army` `army-file` `open-army`
- A06 · `search` `source` `catalog-force` `category` `collection` `reset-tags` `show-scenario` `expansion` `official-art` `catalog-prev` `catalog-next` `jump`
- T01 · `quick-review` `export-pdf` `booklet-bases` `equal-blinds` `complete` `play-layout`
- T02 · `print-roster` `unit-reference` `blind-key` `instructions`
- T03 · `auto-casualties` `auto-wrecks` `auto-pins` `auto-ammo` `auto-special` `auto-emplacements` `reset-markers`
- T04 · `printer` `printer-name` `ink` `offset-x` `offset-y` `id-first` `cut-guides` `registration` `save-printer` `calibrate`
- T05 · `cut-kind` `cut-page` `svg` `reprint` `review-job` `proof-ids` `proof-tokens`
- T06 · `paper` `orientation` `repack` `condensed` `sheet-prev` `sheet-next` `tap-move` `placement-undo` `placement-redo` `tap-place` `tap-cancel`
- T07 · `include-key` `include-kill` `include-tokens`
- A07 · `edit-army` `clear-roster`
- T08 · `export-kill` `export-tokens` `token-faction` `token-stock` `token-size` `token-first` `token-files`
- T09 · `custom-paper` `custom-shape` `custom-width` `custom-height` `custom-cols` `custom-rows` `custom-left` `custom-top` `custom-stepX` `custom-stepY` `ready-label-stock` `ready-label-page` `export-ready-labels`
