# UI review index

## Builder 11.3 design review

[Plan 83–100](ROADMAP.md#builder-113) · [Visual specification](DESIGN_SYSTEM.md#display-artwork) · [Implementation checks](FEATURE_PARITY.md#interaction-foundations)

### Executive summary

- Preserve the central unit record, field-manual identity and shared selection across Armies and Print.
- Give each screen one primary task. Reduce competing outlines and make the active side, changes and recovery obvious.
- Use full-page art to establish place. Keep identity portraits and exact functional artwork where recognition matters.
- Measure repeated editing, privacy and offline cost alongside visual quality. The RC2 review is a design assessment, not a player study.

### Feeling and control

Reviewed local Chromium on RC2 at 1440 × 900 and 390 × 844. The catalogue stepper targets measured 44 × 44 CSS pixels. In one prepared Hackensack run the first three of twelve alternating edits reached the next animation frame in 400–924 ms. The next nine took 59–94 ms. Loading and host scheduling can affect this proxy for response time. It does not measure hardware touch latency.

| Observation | Principle | Recommended adaptation and inspiration |
| --- | --- | --- |
| Repeated edits rebuild dependent views | Direct manipulation and Doherty threshold | Follow Ableton Live parameter feedback. Aim for acknowledgement within 50 ms and routine updates within 100 ms. If work is deferred, flush it before save, print or play. |
| Good target size, uneven pressed feedback | Fitts’s Law and signifiers | Apply Apple HIG immediate response and Material state layers. Inset the press, underline selection and keep targets stable. |
| Print presents several competing toolbars | Hick’s Law and progressive disclosure | Follow Lightroom’s dominant canvas. Keep download and common setup prominent, group printer and cutter tools. |
| Strong central record competes with repeated portraits | Gestalt grouping and recognition | Use Steam’s list and detail distinction. Keep one portrait, align numbers and mark the selected row. |
| Portrait paper leaves wide gutters | Spatial consistency | Adapt Acrobat thumbnails and Figma alignment guides. Offer fit, width, 100% and collapsible setup. Label zoom separately from print scale. |
| Histories exist in different places | Nielsen user control and freedom | Adapt Gmail’s contextual Undo. Preserve separate quantity, placement and table histories with explicit scope. |
| Readiness is a continuous text block | Visibility of system status | Use an aircraft checklist. Link exceptions to fixes and distinguish selected, printed and packed. |
| Home has competing choices above empty space | Goal continuity | Adapt Apple TV’s contextual hero action. Offer build, continue preparation or resume table according to state. |
| Starting immediately outranks preparation | Information scent and error prevention | Adapt printed scenario spreads. Lead with preparation, terrain, force size and rounds. Separate starting with fresh IDs from using printed IDs. |
| Mobile Play spends several rows on utilities | Mode awareness and Fitts’s Law | Follow chess clocks and pass-and-play board games. Keep the active seat, phase and next action together. Group display options and require deliberate private reveal. |

### Artwork inventory

83 · [Public illustration index](data/illustrations-098.json) at RC2. The 630 catalogue entries include variants and printable pieces. The 312 profile assignments resolve to 304 distinct WebPs. Landscape counts below describe proportions only. No dedicated scene collection was identified. The [booklet review](GAME_DATA.md#reviewed-scenes--83) identifies four Core scenes and records the Demo Packet review. See the [approved scene assignments](#illustrated-workspaces).

| Faction | Assignments | Unique | Wider than tall | Maximum width |
| --- | ---: | ---: | ---: | ---: |
| Federal | 47 | 41 | 24 | 960 |
| Ebon Forest | 43 | 43 | 19 | 960 |
| Rygolic Host | 42 | 42 | 15 | 960 |
| Santagria | 47 | 46 | 29 | 960 |
| Hama Tyrannies | 43 | 43 | 25 | 200 |
| Sinh Lam Ta | 47 | 46 | 26 | 200 |
| New Constitution Army | 43 | 43 | 24 | 200 |

| Screen | RC2 artwork | Recommended artwork | Priority |
| --- | --- | --- | --- |
| Home, introduction and resume | Tusker-K portrait and shared Duck watermark | Battlefield panorama or command post with a quiet action area | P1 |
| Army workspace and library | Repeated units and representative commander | Assembly area and faction formations | P1 |
| Catalogue, record and roster | Duplicate portraits and technical grid | One true portrait per identity, preserve the large record plate | P1 |
| Collection and packing | Checklist | Quartermaster header above clean rows | P2 |
| Scenario browser and briefing | Summary and unit lists | Full engagement scene and terrain inset, preserve opposing identities | P1 |
| Custom editor | Forms and unit portraits | Planning table above interactive forces | P2 |
| Sheet preview, setup and roster | Exact cutouts and tool panels | Preserve white document, use technical diagrams beside tools | P1 |
| Readiness and tokens | Report and token originals | Structured status icons, equipment header and exact markers | P1 |
| Play setup, table and Game Night | Controls over generic background | Command post at setup, subdued terrain behind active play | P1 |
| Handoff and private view | Dialog and text | Neutral landscape before reveal, correct unit portraits afterward | P1 |
| Prepared games and results | Text summaries | Private thumbnails and restrained dusk scene | P2 |
| Reference and Find | Rule lists, profiles and kill chart | Manual chapter plates, small category symbols and unchanged chart | P2 |
| Settings and recovery | Forms with shared background | Quiet neutral surface and functional icons | P3 |
| Maps and campaigns | Hidden or unimplemented | No new work | Deferred |

**Sourcing order.** Review approved covers, full-page plates, chapter openers, half-page landscapes, faction introductions, scenario illustrations and diagrams. Record candidates using the [artwork specification](DESIGN_SYSTEM.md#display-artwork). Fill genuine gaps in order with Battlefield, Assembly Area, Briefing, Command Post, Quartermaster, Field Manual, Handoff and After Action. Then assess seven formation scenes. Do not enlarge small portraits into full-page artwork.

### Workspace fit

94–97 follow-up · Home, scenario setup, Play, Reference, Settings and the shared army and printing workspace fill the area below navigation. The document stays fixed. Use local scrolling for long material. Very small or zoomed layouts allow overflow within the active workspace to keep all controls reachable. Focus remains on the active main region without drawing a frame around it.

Chromium at 1481 × 1281, 1440 × 820 and 375 × 812 checked all seven routes. No document overflow. Filtering the manual preserved its panel height. Hackensack changed from Federal to Ebon Forest on pass. Use only published scenario composition for turn scenes. Never infer private forces or orders. Mixed and open play use generic art. Print and Armies share state and stay adjacent for direct access to sheets and reprints. Physical tablet and printer checks remain open.

### Illustrated workspaces

**88–91 revision · Immersive backgrounds with functional foregrounds.** The public Home scene stays behind the action column. Scenario setup uses the right side of the page. Opening a briefing or draft subdues the image. Roster artwork fades below the unit controls. Chromium checks compared control rectangles with decoration visible and hidden at 1440 × 900, 820 × 1024 and 375 × 812 across Home, Armies, scenario selection and Dowager. All 12 comparisons matched without horizontal overflow. Physical devices remain unverified.

88–91 · [Scene manifest](data/scenes.json) · 9 plates, 18 WebPs, 3.24 MB combined. Each entry gives the PDF page, vertical focus percentage, full image and 480 px alternative. The owner approved publication in web and standalone builds. The app loads the active scene from the same hashed asset set in both packages.

| Destination | Source and PDF page | Composition |
| --- | --- | --- |
| Home | Core 5 | Smoke and tanks fade behind the current action. Reduce opacity on phones. Use the same public plate for active games. |
| Army list | Core 10 | Infantry watermark behind the empty roster. Fade after the first addition. |
| Federal, Ebon Forest | FM 100-1 p. 22, FM 100-2 p. 50 | Vehicle formation and winter patrol. Keep the troops in the lower center. |
| Rygolic Host, Santagria | FM 100-3 p. 35, FM 100-4 p. 50 | Center the gun and the advancing column respectively. |
| Scenario selection, draft | Core 30, 70 | Rocket background at setup, quiet sight background behind the open editor. |
| Ambush on the Dowager | Scenario Compendium 27, printed T/C-8 | Use the night scene only for this mission. Edition number unconfirmed. |

The four official army books and Core show 0.9.8. Hama, New Constitution and Overseas Operations show 0.9.7 inside the 0.9.8 folder. Sinh Lam Ta shows 0.9.8. Mixed and unsupported formations use a plain surface. No substitution of unit portraits. Commission expansion formations before adding them. Print geometry stays independent.

Chromium review at 1440 × 900, 820 × 1024 and 375 × 812 covered all three destinations. The compact army view keeps the plate with the Force pane. Verified four faction switches, Dowager, draft opening and reduced artwork. The responsive browser audit found no layout issues. The background revision above supersedes the initial crops.

## Builder 11.2-rc2

81–82 · Development candidate on rules 0.9.8. **Hold production.** No save format, print geometry or rules changes. The RC1 stale report now clears when force limits, exceptions, stock, packing, offsets or printer profiles change. Refresh checks rebuilds the selected report. Home → Game night check regenerates it on entry.

- Browser regression covers cap changes, refreshed totals, composition, owned inventory, replacement scope, printed IDs and undo after moving a piece. Recheck the [original case](#rc1-workflow-review) on both sides. Include a single force and an empty roster.
- Use the RC2 pull request's full regression job for hosted and offline parity, Chrome and Firefox, recovery, prepared game handoff, PDF checks and source rebuild. Treat the merged build and development deployment separately. Keep stable 11.1.1 available.
- [Physical and device checks](ROADMAP.md#open-checks) remain unverified on this build. Record actual-size print and cutting, shared tablet handoff, real offline restart and assistive results or explicit acceptance before promotion. No earlier exceptions carry over.

## RC1 workflow review

80 · Reviewed develop 1ce53ff2. Reused the [release suite](https://github.com/Senesar/Firelock-Companion/actions/runs/53232678664), [merged verification](https://github.com/Senesar/Firelock-Companion/actions/runs/53232965963) and [Pages deployment](https://github.com/Senesar/Firelock-Companion/actions/runs/53232965973). No runtime changes in this review.

**High priority for 81 · stale force budget.** Load both sides of Ghent for printing. Check sheets, then change the BLUFOR cap in Armies from 100 to 80. Return directly to Print. The open report still displayed 100/100. Refresh checks showed 100/80 and the over-limit warning. Until corrected, refresh after edits. Require the old figure to disappear or update without manual intervention. Exercise Home, direct Print, other side, changed stock and exceptions. Preserve the existing placement and undo history.

**Rehearsal passed.** In local Chromium at 1024 × 768, Home → First game → Hackensack → Load for printing → Prepare complete packet reported two 100-point forces, 19 paired blinds, 61 markers and 19 Letter pages. Downloaded the PDF. Saved a named setup, reloaded and started it from Play. Compared all 19 unit keys and blind locations to the original in-memory job. A synthetic private order disappeared when passing to seat 2. The comparison did not read IDs back from printed paper.

**Remaining evidence.** Earlier CI covers checkpoint and save recovery. The rehearsal used a simulated viewport and did not test physical play, loss of device power or assistive technology. See [the release queue](ROADMAP.md#open-checks). Hold the release decision for 81–82.

## Builder 11.2-rc1

Development candidate only. [Scope and checks](FEATURE_PARITY.md#game-night-review). Keep rules 0.9.8, existing saves and the stable deployment. No production tag or promotion.

- Chromium spot checks at 375 CSS pixels kept the draft within the viewport. Ghent reported two 100-point armies and 15 pairs. The empty 320 px Home fixture exposed a redundant hidden action, now folded into the existing Print link.
- Compared 160 synthetic condensed jobs with develop 0004f522 on A4 and Letter. All pieces fit, total paper use was unchanged and summed distinct right and bottom edge coordinates fell by 11. This metric does not measure physical cuts.
- Verify search, quantity edits, limit feedback, independent sides and scenario text import. Compare the roster to the briefing and check partial forces.
- Verify sheet bounds and aligned strips, matching IDs through single-piece reprints, backups, prepared copies, private handoff and interrupted recovery. Keep the latest PR release suite and merged build as the automated record. Compare web and offline packages and rebuild the source archive.
- Physical checks outstanding for this candidate. Print at actual size, measure bases, cut mixed rows, fold paired tabs, check marker counts, then start a saved game on a tablet and pass between seats. Check assistive technology, actual browser restart and offline use on target hardware. Earlier release exceptions do not apply.

## Builder 11.1.1-rc1

### Development review · 52–55

- Play · With 2,000 synthetic snapshots and five searches in alternating date orders, median time for 100 filter changes fell from 58.0 to 20.1 ms across seven local Node runs against 5a6ca497. Matching IDs and counts agreed. This isolates filtering and grouping, excluding initial indexing, rendering and storage. Keep the 20-row batches and separate archived group.
- Settings · A paused first download can leave assets without an index. Keep browser download controls hidden per the [current decisions](DESIGN_DECISIONS.md#current-decisions--2026-12-30). Test resume and removal internally after reopening. Verify existing assets before committing the index, including on resume. Use the verified HTML buffer once. Keep offline files separate from saved games.
- Recovery · Check the number of maps with armies before restoring a private backup. Keep map-only copies valid and reject missing scenario links. Keep schema 1 and rules 0.9.8.
- Layout · Run the eight-route audit and desktop and tablet browser fixtures. Check the rule search beside results, Play controls, fit-width sheets, map zoom and touch placement. The earlier 1024 × 900 Reference check moved the first result from y=386 to y=158.

### Release decision

Keep production on Builder 11.1. Use [RC1 acceptance](TESTING.md#builder-1111-rc1-acceptance) to review the frozen feature set and record the tested build. Record real tablet handoff, assistive technology, printer and map scale evidence or explicitly accept outstanding limitations for the selected build. Four map sources and A02–A04 remain open. Keep private orders, saves and source manuals out of release files.

For a separately authorized release, freeze the version, run full release verification on the versioned build and confirm Web, Offline and Source packages share the intended revision. Back up local data before updating. Keep the [11.1 release](https://github.com/Senesar/Firelock-Companion/releases/tag/v11.1) available for rollback and retain the original backup for older clients. Verify hosted startup and offline reload after publication.

## Builder 11.1 · Milestones 28–32

Workflow review in order of impact. These observations come from the application and scripted checks. In-person review remains open.

1. **Organizer** · Download scope used an ordinal different from the printed ID. Use the actual key and cutout order in the selector and confirm the selection in print review. Keep paired blind assignments private. Retain the existing paper, label stock, marker, base and condensed layout checks.
2. **Tablet player** · Private lookup required opening cards to find casualties or linked units. Show current status and filters within the private dialog. Preserve the existing score controls, active seat, pass receipt and undo. Offer a named snapshot from the finished result outside Game Night.
3. **New player** · Returning to Home with prepared sheets offered a generic setup link. Offer the current layout directly before the first game. Show both force sizes and the round limit or an ending reminder in Scenarios. Protect pasted text during export.
4. **Army builder** · Covered collection groups buried shortages. Sort by deficit, distinguish unknown counts and offer a shorter list. Clarify exceptions and revision direction. Fade the illustration edge beneath text. Keep existing faction labels, high contrast and reduced artwork options.

Use [Design standards](DESIGN_SYSTEM.md) for acceptance criteria, [Progress](PROGRESS.md) for the active milestone, [Roadmap](ROADMAP.md) for remaining work and [Decisions](DESIGN_DECISIONS.md) for rationale. The [original review](ARCHIVE_UI_REVIEW.md) is historical.
