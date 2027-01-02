# Verification

## Milestone delivery

From a clean feature branch based on current origin/develop, use authenticated Git and GitHub CLI. Put the PR title and description in the latest commit subject and body. Run `python deliver.py --develop` for authorized integration or `python deliver.py --pr-only` for review. Neither command stages files. Existing open feature PRs retain their descriptions.

Guide-only batches run docs checks. Known tooling changes run quick checks and policy tests. Application changes run the incremental preview and selected Chromium checks. CSS alone skips local Node. Logic changes retain the integrated hosted Node suite, including layout and PDF tests. Shared and unknown paths run all routes. The PR release suite stays independent. PR verification remains independent. Delivery checks GitHub status and the PR base, head and mergeability before a SHA-guarded squash. It monitors the merged SHA, waiting for Pages only for app batches. The feature checkout stays in place. Start the next branch from freshly fetched develop.

If checks fail inspect the reported run or local log, correct the cause and retry on the same feature branch. After a successful merge monitor its SHA instead of publishing again. If Git access fails use the GitHub connector to verify the base, publish only the committed changes, check the exact head and required checks, and merge only into develop with the expected head. Confirm integration and applicable deployment by merge SHA.

## RC1 efficiency review

79 · Before this batch the local delivery ledger contained 26 completed records. The last ten application records had medians of 36.53 seconds locally and 356.91 seconds end to end, 2,072 files reused and three updated. The sole guide record took 0.82 seconds locally and 105.18 seconds overall. The samples differ in scope. Completed records omit failed attempts. Times and reuse measure engineering work, not ChatGPT tokens, billing or a percentage saving.

Keep the guide allowlist and exact-tree CI safeguards. For the next batch, compare like-for-like medians, count retries separately and note any repeated builds of unchanged content. Reuse the hosted preview for a narrow reproduction. Retrieve only the failing job and relevant lines. Avoid repeating the full suite locally when the identical candidate receives the mandatory CI release suite.

## Efficiency tools

- `python workspace_index.py dashboard.js game-night.js` refreshes check/index.json and prints only matching modules. The index links the queue, workspace responsibilities, coverage and sample test lines. Calls inferred from named functions are hints. Coverage comes from the explicit workspace map.
- `python audit_ui.py` scans all workspace entry views in local Chromium. Limit with `--routes assistant scenarios` or run `--self-test` against artificial defects. The audit checks page width, control clipping, visible overlaps, target size, empty regions and text contrast on solid backgrounds. It saves check/ui-audit.json. Findings are advisory. Review intentional small targets, decorative space, gradients, hidden states and real-device touch separately. Delivery reuses its smoke browser for the audit.
- Each successful integration appends a local check/efficiency.jsonl record with the PR, commits, scope, selected browser routes, Node selection, preview files reused and updated when built, and timings in seconds. Workflow times include queue delays. Elapsed delivery includes local verification and monitoring. These measurements do not measure model usage.
- Pages push exclusions mirror the guide and tooling allowlist. Update both together. Manual dispatch remains available. Netlify skips only when the cached revision is available and the diff contains exclusively allowlisted paths. Hosting configuration changes exercise deployment. Use `python -m unittest test_efficiency` for selection and fallback checks.

## Choosing checks

- Documentation edits · Run `python verify.py --docs` in a checkout. It checks required guides, README headings and local file links.
- Run `python verify.py --quick` for guide links and changed Python, JS and JSON syntax, including staged and untracked files. The comparison defaults to local develop. Use `--base HEAD` for working changes only. HTML and CSS need browser review.
- Run `python verify.py --standard` for quick checks plus validated artwork, an incremental hosted build and the hosted Node suite. Reuse `check/web` locally only. Old unreferenced files can remain there. Release archives never use this directory.
- Add `--browser` to standard for concurrent Chromium checks of primary hover, route changes and wrapping at 320–3440 px. Requires Python Playwright and Chromium or Chrome. Install with `python -m pip install playwright` and, if needed, `python -m playwright install chromium`.
- Node and smoke logs stay in `check/*.log`. Read the failure excerpt first. Full verification still tests standalone and source rebuilds. PDF.js downloads are cached in `.pdfjs` and checksum-verified every build.
- With authenticated GitHub CLI, run `python watch_ci.py --pr NUMBER` for the open develop PR verification workflow. Confirm all required checks and merge only with the matching head SHA. Then use `python watch_ci.py --develop FULL_SHA` once for integration and Pages. Neither command changes GitHub.

- CI compares the PR merge commit to its base. Only existing allowlisted guides qualify for focused checks. The same guide allowlist applies to develop pushes. For other develop changes, ci_scope.py checks the merged same-repository PR, head, successful verification run and exact tested Git tree against a seven-day artifact name for that PR and run attempt. No artifact contents are downloaded. Missing, expired or mismatched evidence triggers full verification. Main pushes, release tags and manual runs always run the full suite. Test this policy with `python -m unittest test_ci_scope` and check the develop job summary for the reused run ID. Use `python verify.py --release` for release candidates.

## Workspace lookup

Search these names in src/ and use the last column as search terms in browser_checks.py or test.cjs. See DESIGN_DECISIONS.md by ID.

| Workspace | Modules | Decision | Test search |
| --- | --- | --- | --- |
| Navigation and Home | interface, startup | D03 | route-picker, home-library |
| Army | army, roster, catalog, unit-record | D05 | army-workspace, unit-browser |
| Scenarios | scenarios, guided-setup | D03 | scenarios |
| Print | layout, packet, print-review | D06 | checkPages, checkStrips |
| Play | session, command, game-night | D07 | assistant, session |
| Maps (deferred) | map-editor, map-tools, map-output | D08 | trace-visible, map-export |
| Reference | reference, quick-find | D04 | reference, find-results |
| Settings and saves | backup, storage, offline | D11 | theme-choices, backup-export |

## TACOM 198X integration checks

Run `python verify.py --release` with Chrome and Firefox available. GitHub Actions requires both. CI builds also syntax-check the source modules before packaging, including the independent Pages build. This guard does not replace browser checks.

- Compare preset page plans with PDF exports. Each fixed scenario exports Letter and A4 packets with automatic orientation, matching blinds, roster, private keys, references, instructions, fresh Letter ID labels, suggested 20 mm markers (including full-size bases) and the kill table. Optional emplacements are excluded. Each Packet audit line reports ID, paper, total pages, standee pages, marker pages, cutout bounding-box area as a percentage of those two sheet groups, and PDF bytes. The preview must equal the physical PDF page count.
- Check the full key with standalone private key off. Every matched blind must have its sheet and cutout location. Repeat with both keys enabled and check for duplicate sheets.
- Verify [the decision record](DESIGN_DECISIONS.md) is included in the source ZIP and all relative documentation links resolve. Physical printer registration, cuts and touch handoff still require direct testing.

## Workspace controls

The disconnected browser probe checks visible buttons, links, disclosures and fields for label text across all seven workspaces and all three builder tools. It checks declared control targets and the height of standard buttons and quantity steppers. Exercise physical touch and assistive technology separately, including hidden panels once expanded.

## Offline repair

The hosted probe replaces a cached decoder with invalid bytes in a disposable profile. Repair must restore the correct file before disconnecting and loading both codecs. The simulated test checks that invalid replacements preserve the saved index and that healthy artwork is never fetched during repair.

## Core table flow

Switch between Army, Sheets and Tokens with a manual placement. Check that the placement survives. Save an Antipodes rule, then start a core game. Verify All, Recent, Favorites, Find and Volley hide supplement content. Restore an expansion game and check the saved label returns. Pass to a named seat, advance the phase, then undo each action.


## Faction marker matching

Check ratings 3, 5, 9 and 18, including duplicates. Select booklet bases and compare square Antipodes wrecks with larger ships. Confirm that missing Rygonet markers produce one advisory per faction.

## Print pairing and fold checks

Use Print → Check sheets or Refresh checks with unmatched opposing forces and a spare faction blind. Confirm the review shows counts only. Check the unit sticker for both side and faction, then measure the two 40 mm faces and equal end tabs at actual size.

## Exterior transport and towing

Check Desant, Embark, Hitch and Detach on the same piece. Reopen a saved exterior assignment and verify the public view never shows it. Compare Denmother mixed loads, Basket capacity and the Sandpiper exception. Check aircraft with a direct tow and spare rating.

## Private piece lookup

Check duplicate IDs on different pages. Search 1/2 with 11 / 20 and 1 / 2 in the same roster. Reveal and conceal while filtering. Check the dashboard for private ID leakage. Pass the device to another player and verify that the search is cleared.

## Tap to move

Select a piece, cancel and check the layout. Tap an occupied position and undo. Switch sheets with a piece selected, use Place on this sheet and undo. On hardware, scroll over pieces in tap mode and verify scrolling never places one.

## Standee placement history

Move a standee onto an occupied sheet and compare all positions before and after Undo and Redo. Confirm keyboard focus stays on an enabled control. Undo, move a different standee and verify Redo clears. Repack and check that both controls disable.

## Lookup checks

Open Find, choose Units without typing and check the faction and cost. Load More results, return to Search, clear and close. Rotate with the keyboard open and verify that the query and focused controls remain visible.

## Tablet workflow

Move a standee across sheets, start from Army & print → Sheets and compare the table IDs with the key. Cancel a second start and confirm the original game remains. Check the Home card first in portrait and landscape. Interrupt a pack download and retry. Trace by tapping without raising the keyboard, inspect the point count, then finish or cancel and check Undo. Repeat with exact coordinates.

From a clean checkout with Python 3.10+ and Node 18+ run python verify.py. It validates the original art, builds both distributions, checks archive integrity and executes test.cjs against each extracted HTML file using a simulated DOM and actual PDF library. The first build retrieves pinned PDF.js files. Local browser checks can be skipped when executables are missing. Check the workflow logs for both Chrome and Firefox on each distribution. Run python prepare.py then python build.py for a local build alone.

## Scenario editing and transfers

Open two tabs and save a scenario in the second. The first must keep its draft without overwriting the second. Simulate full storage, then retry after freeing space. Confirm a single permanent entry.

Give two devices different first custom scenarios. Transfer an army and check that the receiving device never selects its own first scenario. Test a local revision and a full backup separately.

Copy Hackensack and check round six in the resulting game. Edit the draft after export and verify the package clears. Paste an incoming package, edit the draft again and confirm the pasted text survives.

Build a roster containing both a main force and BLUFOR with different limits. Verify automatic and explicit copies, then try an empty source. Check the prior draft survives.

## Army and command checks

Mark a Node Team lost and restore it before Support. Check that the private preview changes immediately. After Support begins repeat with a draft mission. Preserve the pool and the draft.

Check an S36 Paddle reference for Multi-Gun, Turret and Slow Round. Confirm all eleven equipment terms resolve to the cited core pages.

With two allied Sergeants and no living allied TACOM, mark one caller in Support. Verify the other choice disappears until correction or the next round. Restore a friendly TACOM and check that neither Sergeant is offered.

Filter to Owned and edit a positive quantity. Check that the card stays open. Set the last quantity to zero with Catalog options collapsed. Confirm the Collection selector becomes visible and focused. Repeat with the last favorite.

## Navigation, accessibility and recovery

At 768 × 1024 and 1024 × 768, try Rules & dice in a running game and in Game Night. Confirm Back to table stays reachable while scrolling, including with enlarged text. Switch from Kill table to Volley, then close and reopen. Check the applied grades and unchanged turn order. Verify that neither private orders nor the army appear. Test actual fullscreen, system Back and the on-screen keyboard on a tablet.

Follow Next to the final sheet and Previous to the first. Confirm the enabled direction receives keyboard focus. Repeat for catalog pages and check the first row is in view.

Open a large private roster and scroll to the bottom. Verify Hide and return is reachable, then reopen the seat and check that orders remain concealed. Switch apps on a real tablet to confirm privacy on resume.

Browser checks calculate contrast from computed colors in all three themes. Require at least 4.5 to 1 for sampled text and 3 to 1 for the preview margin guide. Review the remaining controls and focus states manually.

At 768 × 1024 with 200% root text and 1024 × 768 with 150%, check the sticky navigation offset, quantity width and page overflow. Repeat with device font scaling during tablet review.

Add the same unit to both sides. In Army & print → Sheets reduce one side to zero and check that focus moves to a quantity field. After the final removal verify Edit army receives focus.

Check Tab after changing workspaces, jumping to sheets or opening a rule inside a unit profile. Verify screen reader announcements for both Army & print and Army & print → Sheets, which share a region.

The table recovery check simulates exhausted storage during an objective edit. Verify the previous save survives and Retry save persists the new notes. Also check a private export before closing a storage-restricted browser.

## Regression coverage

For v8.7 verify 625 catalog rows, nine scenarios, both paper sizes, all orientations, both packing modes, movement, artwork selection, keys, labels, tokens and kill table. The original source ZIP SHA-256 was 2ac2725f1cb14c600ab2ffff8601509dbb538aeb66996201e13dcca616e342cf. Compare only the baseline checkout under equivalent tool versions.

Before release test Chrome and Firefox with mouse, keyboard and tablet touch. Exercise offline reload, hosted network loss, interrupted saves, browser restart, full-size downloads and old lists. Check a physical 100% scale sheet and calibration offsets. Record versions, failures and untested cases. For future releases add golden rules cases, migration fixtures, large roster and map timing, hidden-information checks and screen-reader and contrast checks.

The workflow runs on main and develop pushes, pull requests, version tags and manual dispatch. Only manual and tag runs retain private ZIP artifacts for seven days. Do not deploy automatically.

9.1 checks include cap rounding, free and paid command allocations, paired rifles, transport, combined tags, list validation, force identity, revision history and duplication. On devices, also exercise the clipboard fallback, JSON download, storage quotas and private browsing restrictions.

9.2 fixtures check all faction blind sizes, side isolation, existing blind credit, marker counts, natural ordering, label sheet rollover, private keys, one-page A4 calibration, shared SVG edges, circles and all nine briefing records. Manually check cut and fold alignment, printer offsets, grayscale and toner conversion, and the cutter application's import scale.

9.3 checks compare all 1,024 kill cells with a digest of the supplied chart, verify common modifiers, exercise both pin ceilings, check public and private scenario serialization and convert each preset into an editable package. Check physical dice entry, chart taps, private note disclosure, print wrapping and reload persistence in a browser before release.

9.4 tests exercise all phase transitions, initiative order, undo and redo across a round boundary, clock accounting, save validation, checkpoint restoration and private view separation. Check real tablet handoff, speech, fullscreen, wake lock and suspend/resume before release.

10.0 fixtures cover terrain bounds and heights, private layers, physical page sizes, editable vector round trips and tile coverage. Render the plotter file and tiles separately to check embedded fonts and overlapping seams. On a printer verify the scale bar at 100% and check the assembled table. Exercise touch movement, PNG export and local recovery in both browsers.

For tracing, load the scenario compendium page 11 and verify JPEG 2000 imagery, rotate it and trace a forest. Switch sides, check exported map privacy and test the separate legend. Verify an uncomplicated vector path PDF exports paths and a scan exports an embedded image. Test fresh local files with networking disabled. PDF.js must be able to load blob modules and workers.

Table tools fixtures cover all nine template sizes, the scenario draft reference, alignment by bounds, duplicate groups, lock handling, visibility isolation, crossing order and exclusion of editor guides from export. Manually check touch stamping, fine grid settings and rotation on a tablet.

Vector checks cover straight outlines, scale, rotation, color assignment, hidden layers and invalid boundaries. Deployment fixtures exercise the nine published templates and exact distances. When Chrome or Firefox is installed on PATH, verify.py uses a temporary profile and local server to test hosted and local-file variants. The browser probe loads synthetic SVG geometry and verifies conversion and undo. A skip means that browser was not tested. Run `python verify.py --release` for a local release check. GitHub Actions enforces the same requirement automatically. Both Chrome (or Chromium) and Firefox must be available. The verifier compares artwork, PDF resources, scripts, styles and catalog bytes across the extracted Web and Offline distributions.

Hosted checks use a disposable profile, cache the full artwork set, then make the server reject all application requests. The test must load an artwork file and open the app in a new frame from the saved cache. Node checks corrupt a download, verify that the previous page survives and resume the transfer. Manually check install prompts, storage eviction and updating during play.

Backup fixtures exercise hidden orders, checkpoints, army revisions referencing incoming custom scenarios, invalid settings, schema and checksum errors, quota rollback, stale pointers and preservation of unrelated data. Browser probes reload after restore and again after switching back. Check real quota limits, file picker cancellation, download handling and a second open tab on target tablets.

The hosted browser probe checks all seven workspaces including all three builder tools after going offline at 390 × 844, 768 × 1024 (130% and 200% text), 1024 × 768 (100% and 150% text) and 1440 × 900. It checks document overflow, navigation selection, and synthetic touch stamping with undo. Real touch and screen reader checks remain separate. The package test rejects duplicate IDs and exercises reference filtering and concealed profiles.

Multiplayer checks cover distinct player clocks, turn order, repeated ties, shared team scores, side-isolated orders, individual roster imports, teammate transfers and compatibility with legacy saves. A three-player browser fixture exercises the dashboard and private import after a backup reload.

## Offline rebuild check

After the browser tests, verification extracts the source archive into a fresh temporary directory and runs `python build.py --offline`. This mode refuses to download missing renderer files. The verifier compares SHA-256 digests for all three ZIPs built on the same toolchain. Different compression library versions can produce different archives. If a cache file is missing, check that the hidden .pdfjs directory was extracted.

## Large projects

The simulated suite loads 10,000 pieces into a session, verifies unique IDs and saved-game recovery, and rejects a further piece. A 500-piece map with 100 private entries round-trips the 400 public entries through SVG and plotter PDF. Browser checks use 999 units to exercise pagination, duplicate warnings and search on the last page. No physical tablet timing is implied.

## Hackensack rehearsal

The automated fixture creates a paired print packet, transfers a piece to a teammate, advances six rounds and restores a round-three checkpoint. It checks command allocations, final control corrections, print key identity and private text exclusion. Browser probes cover edits immediately before a round change, undo and redo.

In browser_checks.py both packages follow Scenarios → Load for printing → Prepare complete packet → Start with this layout. Compare all 19 unit IDs and paired blind positions. Pass the device, record crossings, save at round three, advance and cancel a restore before accepting it. Reload and verify private data survived without appearing in Play. At round six check Blue, Gray, Blue, record one BLUFOR VP independently, confirm victory and compare the public recap with the saved game.

The hosted offline probe disconnects the server after repair. Between landscape and phone restarts it checks an unavailable update, cancels cache removal and exercises score undo and redo. This uses a service worker with simulated server failure. Device installation and actual connectivity changes remain manual.

For the physical check, compare one unit and blind per faction with the printed key, pass the device between players, reload after an Objective Phase and compare the public summary against the recorded crossings. Record actual results separately.

Check per-packet page ceilings and profile heading counts and bounds on both stock sizes. Restore tests interrupt writes through the slot switch and reject malformed games and checkpoints without changing the active data.

## Builder 11.1.1 RC1 acceptance

Use a disposable profile, synthetic data and the same candidate for Web and Offline. Check Settings for Builder 11.1.1-rc1, rules 0.9.8 and matching fingerprints. Record the device, browser, date and outcome with no private orders or player data.

| Check | Expected observation |
| --- | --- |
| Upgrade | Restore a private test backup from 11.1. Check both sides, orders, scores and checkpoint. Switch to previous data and verify the original table. |
| Army and Print | Load Hackensack. Save two revisions. Check shortages, sorting and clearing the scenario without moving pieces. Toggle Fit width and compare the printed IDs. |
| Physical print | Print at 100% on matching stock. Measure both calibration axes, cut a standee and a token, and check one blind per side against its private key. |
| Play and Reference | Pass the tablet with orders hidden, check rule search and assistive reading, resume a game and filter saved results by date. |
| Maps | Save a map with its army, cancel opening both, then restore both. Pan and zoom without moving terrain. Compare tiled seams and printed dimensions. |
| Offline | Reopen the extracted standalone HTML disconnected. Check a unit portrait, the rule list, saved setups and PDF generation. |

Physical and assistive checks remain pending. Record candidate findings before any separate production decision.

## Builder 11.1 RC1 acceptance

Check Builder 11.1-rc1 and rules 0.9.8 in Settings. Record the fingerprint, browser, device, date and results. Use disposable data. Repeat the physical checks below for this candidate and leave untested rows pending.

| Check | Expected observation | Result |
| --- | --- | --- |
| Army and reprint | Compare both forces, filter shortages and select a cutout by its printed position. Verify piece identity and size. | Pending |
| Shared tablet | Filter private casualties, hide, pass and check for disclosure. Save a finished snapshot and start a clean replay with matching keys. | Pending |
| Map | Check a Ghent half with the original Compendium, a blank scenario, tiled seams and PNG scale in Tabletop Simulator. | Pending |
| Upgrade | Restore a disposable 11.0-rc3 backup. Check roster, game and checkpoint, then switch back. | Pending |

## RC3 acceptance record

Earlier printing and gameplay worked in initial use. Candidate-specific physical checks remain pending.

Test Builder 11.0-rc3 with rules 0.9.8 in an isolated browser profile. Record the Settings fingerprint, date, tester and any failures. Keep private keys, saves and orders out of shared reports. Leave untested rows pending.

| Check | Expected observation | Result and measurements |
| --- | --- | --- |
| First player | Start on Home. Open the Hackensack briefing, then check the page count and private pages before printing. | Pending |
| Army review | Exceed the force cap and check the correction. Compare manual checks and optional roles. | Pending |
| Letter and A4 | Actual size, 100 mm square on both axes. Record printer, driver, paper, scaling and X/Y offsets separately. | Pending |
| Standees and markers | Measure 40 × 40 and 40 × 60 mm bases and 20 mm token boxes. Check straight cuts, folds and clipping. | Pending |
| Avery 5160 | Hold the plain Letter proof against unused stock. Measure first and last row drift. | Pending |
| Tablet | Record model, OS and browser. Install from development, pause the download, resume to Offline ready, disconnect, close and relaunch. Verify artwork, score, undo and redo. | Pending |
| Hackensack | Match printed IDs on both sides. Pass the device, hide orders, double-tap Advance and verify a single transition. Cancel checkpoint replacement, restore round three and check round six against the public recap. | Pending |
| Recovery | Restore disposable backups from Builder 10.0 and RC1, check armies and saved game, then switch to previous data. | Pending |

## Physical verification pending

Print Letter and A4 calibration pages at actual size without fit or shrink. Measure the reference marks along both axes and record printer, stock, driver scaling and offsets. For each stock, print a mixed plain-paper token page and a straight-row standee page. Cut full horizontal strips first, then individual pieces. Check 20 mm token boxes, 40 × 40 and 40 × 60 mm bases, fold alignment, registration and clipped edges. Record the measured deviations before changing offsets. Compact packing can mix rotations and is outside this straight-row guarantee.

Reproduce the compact layout comparison from the repository root with a trusted baseline. Timings are informational and depend on the runtime.

```sh
git show 102021f163be3e7d81bed4775ee7ce17da861acd:src/layout.js > /tmp/previous-layout.js
node benchmark-layout.cjs /tmp/previous-layout.js
```

## Offline score recovery

After disconnecting the hosted test server, score Blue once at 768 × 1024. Close the frame, reopen from cache at 1024 × 768, confirm 1–0 and undo. Close again, reopen at 390 × 844, confirm 0–0 and redo to 1–0. The frames share browser storage. On physical hardware repeat with airplane mode and a full browser restart on the same device. Record browser, OS, score, history and any visible private orders.

## V11 verification matrix

Run affected cases at each phase. Before release repeat the complete matrix. Record commit, browser and version, device or simulation, theme, scale, scenario, result, reproduction steps and evidence in the delivery ledger or AUDIT.md. Mark unrun checks explicitly.

- Exercise 320 × 568 and 375 × 667 plus larger phones, 768 × 1024 and 1024 × 768 tablets, both orientations, 1366 × 768, 1920 × 1080, 2560 × 1440 and 3440 × 1440. Check 100%, 112.5%, 125%, 150% and 200%. Exercise resizing, virtual keyboard and restart mid-workflow.
- Run Chrome and Firefox on hosted and standalone builds. Check Safari compatibility separately. Verify real cached restart without network, cache upgrade and old links. Test screen readers, keyboard, touch, focus, colour contrast, forced colours, reduced motion and privacy on a shared device.
- Restore representative pre-migration armies, active games and maps. Check checkpoints, undo, interrupted restore, invalid import, stale tabs and old backups. Compare startup bytes, deferred assets, layout times and packet counts against phase 0.
- Run python verify.py and use python verify.py --release before shipping. Distinguish automated DOM checks, browser checks, hardware, physical printing and release approval. Test Letter, A4, Avery labels and actual-size calibration. Never mark physical checks complete from PDF geometry alone.

The [v10 inventory](FEATURE_PARITY.md) identifies current controls. Both packaged runs in test.cjs read fixtures/v10-backup.json from the source tree. Compare the Package bytes output of verify.py for hosted, offline and source archives independently. Keep generated archives out of commits.

## V11-03 appearance checks

Both builds check navigation labels at 100%, 115% and 130%. Each theme must deliver 4.5:1 for text and action labels and 3:1 for focus and borders on each base surface. Inspect actual hardware separately for glare, wrapping and focus visibility.

## V11-04 layout checks

The cached hosted iframe exercises 320–3440 px, initial title collapse, pointer and focus recovery, simulated visibility change, and retained query and focus through size changes. A temporary record pane checks the future inspector proportions. On devices repeat with a real tab switch, edge swipe, native Rules picker, keyboard and rotation. Check Home, reduced motion and scroll clearance.

## V11-05 controls

Check blank, negative and fractional counts, deletion of the last row, quantity undo and redo, sheet positions, invalidation after repack and confirmation cancellation. On hardware check numeric keyboards, announcements, dialog scrolling and Escape with zoom enabled.

## V11-06 choice search

Both builds exercise 45 grouped options, partial terms, clearing, no results, paging, arrow keys, Enter, Escape, original selection and field changes. On hardware check large text, touch scrolling, native keyboard clearance, focus return and screen reader announcements. Verify saved folders and map layers stay scoped to visible choices.

## V11-07 shell

Verify six destinations, utility links, current page, tab titles, keyboard focus and the compact picker. Exercise browser Back and Forward across Army, Sheets and Tokens with one mounted layout. Retest legacy bookmarks, skip navigation, title collapse, saved games, offline access and recovery. Check touch and Safari on hardware separately.

## V11-08 live Army record

Search 6GZ1 and Tusker-K. Set a 200 point cap, inspect without adding, add twice, remove, undo, lower the cap and verify the next addition shows a 50 point overage. Check search and focus on return. Exercise a mounted record at phone, tablet and ultrawide sizes. Before Print repeat the full Army review including multi-side saves, special pricing, expansion, equipment formatting, real touch and assistive technology.

## Phase 3 Army review

| Area | Automated checks | Remaining review |
| --- | --- | --- |
| A01 | Browser QR display, quiet zone, cleanup and focus return | Scan with physical phone |
| A02 | Armies, Sheets and Tokens history and retained layout | Recheck hand placement on touch |
| A03 | Side-specific cap and count, command slots, paired lines, transport notes and overage | Scenario exceptions and advice wording with players |
| A04 | Save, filter, rename, duplicate, move, delete and read-only revision comparison | Review a large library at 200% |
| A05 | Legacy text, multi-side round trip, local identifier removal and malformed imports | Native sharing and file pickers |
| A06 | Search, favorite, collection, paging, expanded rules and live record across nine viewport and text-scale combinations | Verify art quality and booklet citations across factions |
| A07 | Quantity undo, roster focus, side isolation, cancellation and confirmed clear | Touch keyboard and screen reader |

Use the existing browser_checks.py and test.cjs suites through python verify.py. Repeat the owner workflow from DESIGN_DECISIONS.md on actual hardware before approving Print migration. Automated viewport changes do not establish visual approval.
