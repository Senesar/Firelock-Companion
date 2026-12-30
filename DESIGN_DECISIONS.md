# TACOM 198X — design decisions and delivery checklist

## Milestone delivery · 2026-12-30

Owner decision · Batch related changes in one reviewable milestone. Continue independent work during CI and verify the exact PR head before merging. Confirm deployment and summarize results at user-facing milestone boundaries. This supersedes the practice of waiting for a full deployment after each small revision. No change to release permissions or required checks.

## Army rule help · 2026-12-30

A06 and R01 · Following [Details #145](https://github.com/Senesar/Firelock-Companion/pull/145), complete [#141](https://github.com/Senesar/Firelock-Companion/issues/141) with approved summaries for Chemical Weapon and Nuclear. FM 1-8X edition 0.9.8 PDF pages 76 and 93. Use the shared rule index for unit records and Reference. Test click, citation, dismissal and delayed hover on Chemical Team and Atomic Pilgrims. [PR #146](https://github.com/Senesar/Firelock-Companion/pull/146) keeps both explanations in interactive help. Duplicating them in field notes increased Manoel from the 28-page Letter limit to 29. Retain the original printed profiles and page budgets. No combat automation or manual files added. Physical touch and visual review remain open.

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

Review opened 2026-12-28. This is the design record for the unofficial Firelock 198X tool. Read alongside [ROADMAP.md](ROADMAP.md) and [PROGRESS.md](PROGRESS.md). Keep this record when branches are reconciled.

**Current direction · 2026-12-29.** The owner accepted the [v11.0 sequence](ROADMAP.md#tacom-198x-v110-migration) for develop. The standalone review hold is superseded. Use the [shared design specification](DESIGN_SYSTEM.md). Keep production unchanged pending parity and release review.

## Decision register

| ID | Direction | Status |
| --- | --- | --- |
| D11 | Preserve compatibility and build one responsive component system. Complete phases 0–3 first, review the full army workflow, then proceed in roadmap order. | Approved for development · deployment separate |
| D01 | TACOM 198X is the selected name for the unofficial Firelock 198X tool. Change visible application branding in phase 2. Retain repository, Pages path, save keys and file compatibility. | Visible on develop in V11-07. Production rollout pending |
| D02 | Direction A, a restrained period field manual. The NASA Graphics Standards Manual is the selected visual reference. Warm paper, charcoal text, olive/navy emphasis, limited red warnings with text, compact headings, aligned figures, fine rules. Retain dark mode, readable text scaling and original project artwork. Avoid fake wear, stencils for body text, decorative badges and repeated boxed panels. | Accepted |
| D03 | Home, Armies, Scenarios, Print, Play, Reference and Maps. Army and Print share one selection and piece IDs. Keep settings, offline access and recovery reachable. Resume the current game directly. | Accepted direction |
| D04 | Search long lists locally. Keep short fixed choices native. Filter saved items, source sheets, stock and layers in context. Public Quick Lookup must never index private forces or saves. | Accepted direction |
| D05 | Design the entire application for phones and tablets first. Adapt it for desktop after core touch workflows work. Use a single workspace on phones, split panes on tablets and a dominant central inspector on wide screens. Preserve point totals, quick quantity changes, validation and access to rules. | Standalone direction approved |
| D06 | Complete print efficiency, component choice, preview and reprint work. Keep blind mapping private by side. | Accepted direction |
| D07 | Prioritize player handoff, current turn, next action, relevant rules, undo and recovery during play. Show Antipodes content only when applicable. | Accepted direction |
| D08 | Maps are the lowest major feature priority. Prepare existing images for tabletop gameplay through calibration, scaling, scenario alignment and print export. Preserve existing projects. New general editing features deferred. | Purpose and priority accepted |
| D10 | Use MekBay for the overall workflow, D&D Beyond for scannable results and filters, Quartermaster for mobile hierarchy, PatternFly for grouped tree selection and searchable comboboxes for long lists. Support progressive loading from local data without an online dependency. Carry NASA-inspired hierarchy, spacing and color into PDF design, with field-manual page references. | Reference direction reviewed. Implementation pending. |
| D09 | Preserve hosted and standalone builds, offline use, backups, stable IDs and prior saves. No new runtime service or UI framework needed for these concepts. | Accepted direction |

## Naming review — 2026-12-28

TACOM 198X fits the tactical command terminology in Firelock. No exact app or game match appeared in the initial public web and indexed store searches. The abbreviation overlaps [U.S. Army TACOM](https://tacom.army.mil/), [TACOM21](https://dicomcorp.com/tacom21/) and the [TACOM FR developer listing](https://apps.apple.com/us/developer/tacom-fr/id1540265693). The owner selected TACOM 198X after this preliminary search. No public rename or URL change has been made.

## Reference review

Open these with the same question in mind. How quickly can a player locate a unit, add two copies, check the cost and return to the roster? Borrow interaction patterns only. No third-party assets or code are required.

| Example | What to examine | Proposed use |
| --- | --- | --- |
| [MekBay](https://mekbay.com/) · [project overview](https://github.com/MegaMek/mekbay) | Search for a unit, inspect it, then manage the force. | Primary comparison for catalogue, roster and play continuity. Keep advanced controls out of the initial view. |
| [D&D Beyond monsters](https://www.dndbeyond.com/monsters) | Scan entries by name and attributes. Compare basic and advanced filtering. | Replace large unit cards with aligned rows. Keep artwork in a small thumbnail and expanded detail. |
| [PatternFly dual list](https://www.patternfly.org/components/dual-list-selector/) | Compare available and selected items side by side. | Adapt the split to catalogue and roster. Allow repeated copies with quantity controls. Avoid moving the source item out of view. |
| [Adobe Spectrum ComboBox](https://react-spectrum.adobe.com/react-spectrum/ComboBox.html) | Open, type a partial match, navigate, cancel and reopen. | Test stock number 5160 and saved armies. Require a valid choice. Preserve selection on Escape. |
| [Quartermaster](https://quartermaster.app/) | Inspect the phone and tablet images and naming overlap. | Compare how much of the force stays visible on a small screen. |
| [NASA 1975 manual](https://standardsmanual.com/products/nasa-graphics-standards-manual/) · [FM 21-76 page scans](https://commons.wikimedia.org/wiki/File:FM_21-76_Survival_June_1992.pdf) | Study hierarchy, page numbering, figures and printed rules. These are print references. | Adapt typography and spacing across the interface and PDFs. Keep the screen legible in poor light. |
| [Acrobat poster printing](https://helpx.adobe.com/au/acrobat/desktop/print-documents/booklets-posters-banners/posters-banners.html) | Review overlap, scale and assembly marks. | Show physical size, sheet grid and calibration together. |

## Responsive workspace review

2026-12-29 · D05 / D10 · The owner approved the lamp-shadow study for clarity and glare. Preserve the continuous paper grid, near-black unit name, soft directional charcoal shading (12.5–17%) and a single italic booklet title, number and page. Use dark surfaces for surrounding controls. Avoid large bright fills elsewhere.

**Historical, superseded by [UI review](UI_REVIEW.md).** The owner superseded scroll-triggered hiding. Fade the title bar after three idle seconds, even before scrolling. Return it on top-edge pointer movement, keyboard focus, Home or a downward swipe from the top. Keep it visible during interaction. A first-paint pointer entry alone must not pin it. Keep the phone workspace tabs visible. Consolidate footer preferences into display controls and align add and point feedback horizontally where space permits. Preserve focus, quantities and selection during resizing.

Start at 320 × 568 and 375 × 667 and include both landscape orientations. Check portrait and landscape tablets, 1366 × 768, 1920 × 1080, 2560 × 1440 and 3440 × 1440. Test 100%, 112.5% and 125% text. The study uses a 140rem desktop maximum, 28 / 45 / 27 target proportions and a shorter side-by-side art layout below 451px height. Local width calculations and simulated header events passed. Browser rendering, keyboard overlays, safe areas, hardware and screen readers need review. No application rollout.

## Inspector accessibility review

2026-12-29 · D05 / D10 · Keep the centre record largest. Protect readable widths for both side panes and collapse the layout as text grows. The standalone study tries 22 / 27 / 21 rem minima and a 27 / 47 / 26 proportional split. The two-pane inspector replaces the right pane without obscuring catalogue entries. Keep type size unchanged when a pane narrows.

Use a hatched [N/A] in unused stat grid space, hidden from assistive technology. Preserve real zeroes, including Hardnose Evasion. Allow more room between labels and values. Pair selection colour with underlining, filter state with a check mark, and budget warnings with explicit wording. Keep keyboard focus visible on light and dark surfaces.

Standalone checks cover 35 profile records and layout thresholds at 100%, 112.5% and 125% from 320 to 1920 CSS pixels. Calculated contrast for labels on the stat background is 9.21:1. Verify actual rendering, text spacing, high contrast, screen reader announcements and touch on hardware before release. No production edits.

## Army builder readability review

D05 / D10 · The owner endorsed the second study’s direction and requested a readability pass. Preserve the illustrated record, grouped catalogue, visible selection and direct quantity controls. Review larger unit names, secondary labels, score feedback and equipment text at several scales. Separate weapon names and ammunition variants, retain source notation and keep totals visible. Validate narrow screens, enlarged text and touch before implementation. This feedback does not select a final layout or authorize deployment.

## Army builder interaction study

2026-12-28 · D05 / D10 · The first study felt stiff and gave too little feedback. The second standalone study tests the following proposals before any application edits.

- Keep search, category, favourites and scroll position while inspecting a unit. Separate selection from adding a copy. Show quantity in the catalogue and extended cost on the roster.
- Use Federal illustrations and profile data to anchor the record. Use a clearly selected row, compact group headings and a restrained change highlight. Keep all information available with reduced motion and without hover.
- Preview the point balance after the next addition. Keep over-limit builds editable, identify the excess in text and offer undo. Keep feedback close to the affected control.
- Test a dedicated record on desktop, a temporary inspector over the roster on a tablet and a single workspace with direct unit, record and force navigation on a phone. No winning layout selected.
- Standalone test only. Scripted checks covered 35 sample records, search, budget, quantities, undo and redo. Visual browser verification, touch and screen reader review remain open. Keep manual illustrations out of distribution pending an asset review.

## Army builder review protocol

2026-12-28 · D05 / D10 · Standalone comparison requested. Start with C on phones, A on landscape tablets and B on wide desktops. Compare A and C in portrait. Use a 200-point sample force, search Tusker, add two Tusker-Ks, remove one and undo. Preserve the same quantities and search when switching. Test an over-budget addition. This exercise covers interaction only. Full army legality, asynchronous loading, screen readers and physical device testing remain open. The responsive design above supersedes this initial comparison.

Compare the same roster, point cap and search results in each concept. Keep the field-manual style constant. Evaluate a narrow phone and portrait and landscape tablets first, then desktop. Test touch without hover, the on-screen keyboard, rotation and resuming after interruption. Use the same saved roster after rotation.

| Candidate | Interaction | Main tradeoff |
| --- | --- | --- |
| A, two panes with expandable rows | Catalogue and roster stay visible. Tap a name to reveal details. Tap plus to change quantity. | Preferred first concept for tablets. Expanded rows may move nearby entries. |
| B, three panes | Catalogue, roster and selected unit inspector remain visible. | Useful for comparing weapons on wide screens. Can crowd the roster on tablets. |
| C, roster first | Open an add-unit sheet from the roster. Keep search and scroll position when returning. | More space on phones. Extra steps when adding many different units. |

The standalone study combines these patterns by available width. Production checks remain open.

- [ ] Find a Tusker variant by partial name, add two, remove one, undo and confirm cost and quantity.
- [ ] Filter by AA or AT where supported by verified data. Distinguish a rules violation from a capability warning. Never recommend tactical decisions automatically.
- [ ] Inspect a special rule and return without losing filters, position or selected side.
- [ ] Load Hackensack and prepare a packet without accidentally replacing a saved army or active game.
- [ ] Select Avery 5160 by typing 5160. Check touch, keyboard, screen reader labels, clear, no results, and Escape.
- [ ] Repeat offline and with expansion content hidden. Confirm no private data appears in public search or handoff.

Record time, taps, mis-selections, lost position and horizontal overflow against the current version. Reject any concept that loses state or reveals private data. Keep separate actions for viewing details and adding a unit.

## Map boundary

Use an image editor for painting terrain, compositing and retouching. Make the game-specific path import, calibrate against a known distance, select playable area, preview, then export at actual size. Preserve existing scenario alignment, saved layers and exports. Retain access to existing tools under advanced options pending review. Defer drawing tools, new layer effects and terrain libraries.

Test the common 72 × 48 inch table. Distinguish playable area from total paper including margins. Warn when a 48-inch roll cannot fit the requested margins. Never silently shrink. Compare Letter, A4 and plotter output, overlap, registration, one-inch test bar and original aspect ratio.

## Delivery ledger

Update this table in every related PR. Record the decision ID, branch/PR, test evidence, remaining limitations and date. Mark merged and deployed separately. Reopen a row if verification regresses. Add a dated rationale before superseding any decision.

| Order | Work and exit condition | State / evidence |
| --- | --- | --- |
| V11-01 | 2026-12-29 · D01–D11 · [Planning PR](https://github.com/Senesar/Firelock-Companion/pull/110) | Merged 01fdade. [Verification](https://github.com/Senesar/Firelock-Companion/actions/runs/52464546477) passed both packages and source rebuild. No deployment. |
| Phase 3 composition | D02 / D05 · [PR 134](https://github.com/Senesar/Firelock-Companion/pull/134) | Present existing seat calculations in aligned rows. Size Army tools below the measured toolbar. [Chrome and Firefox passed on both builds](https://github.com/Senesar/Firelock-Companion/actions/runs/52672424323). | Device and owner review pending. |
| Phase 3 briefing | D02 / D03 / D04 / D05 · [PR 133](https://github.com/Senesar/Firelock-Companion/pull/133) | Use public Home artwork independent of roster contents. Separate scenario controls, briefing and force lists. | Image and side checks. [Chrome and Firefox passed on both builds](https://github.com/Senesar/Firelock-Companion/actions/runs/52666941298). Device review pending. |
| Phase 3 toolbar | D04 / D05 / D10 · [PR 132](https://github.com/Senesar/Firelock-Companion/pull/132) | Anchor tools to a common row and show one picker per long catalogue field. | Composition and search checks. [Chrome and Firefox passed on both builds](https://github.com/Senesar/Firelock-Companion/actions/runs/52657136203). Physical review pending. |
| Phase 3 inspector | D04 / D05 / D10 · [PR 131](https://github.com/Senesar/Firelock-Companion/pull/131) | Default preview follows the catalogue until explicit selection. Prefer packaged booklet variants independently of print. Delayed hover and tap show matching rules. | Inspector and citation checks. [Chrome and Firefox passed on both builds](https://github.com/Senesar/Firelock-Companion/actions/runs/52652527062). Device review pending. |
| Phase 3 filters | D04 / D05 / D10 · [PR 130](https://github.com/Senesar/Firelock-Companion/pull/130) | Union of factions, intersection of abilities. Collapse forces independently across roster redraws. | Filter and roster checks. [Chrome and Firefox passed on both builds](https://github.com/Senesar/Firelock-Companion/actions/runs/52647033656). Touch review pending. |
| Phase 3 shell revision | D02 / D03 / D05 · [PR 129](https://github.com/Senesar/Firelock-Companion/pull/129) | Owner review supersedes the idle title and separate Scenarios utility. Keep one permanent row. Give Army panels independent scrolling. | Navigation and pane checks. [Browser and source archive checks passed](https://github.com/Senesar/Firelock-Companion/actions/runs/52641727704). Physical review pending. |
| Phase 3 settings | D02 / D05 · [PR 128](https://github.com/Senesar/Firelock-Companion/pull/128) | Generate direct choices from existing preference options and underline the active value. Preserve backup safeguards. | Appearance and dialog checks. [Chrome and Firefox passed on both builds](https://github.com/Senesar/Firelock-Companion/actions/runs/52634560611) including live theme and scale changes at phone width. Device review pending. |
| Phase 3 combat reference | D02 / D05 / D10 · [PR 127](https://github.com/Senesar/Firelock-Companion/pull/127) | Preserve existing grade mapping and calculations. Enlarge cells within a scrollable viewport and keep fit mode as default. | Profile, volley and chart checks. [Chrome and Firefox passed on both builds](https://github.com/Senesar/Firelock-Companion/actions/runs/52632635289) including enlarged chart pointer checks at 320–3440 CSS pixels. Device review pending. |
| Phase 3 rules | D02 / D04 / D05 · [PR 126](https://github.com/Senesar/Firelock-Companion/pull/126) | Share heading and citation layout. Keep the existing public search boundary and expansion visibility. | Search, favorite and citation checks. [Chrome and Firefox passed on both builds](https://github.com/Senesar/Firelock-Companion/actions/runs/52629056121). Device review pending. |
| Phase 3 selection | D02 / D05 / D10 · [PR 125](https://github.com/Senesar/Firelock-Companion/pull/125) | Keep revision actions visible and group secondary tools. Repeat the scenario title outside the picker. | Check filtered armies and scenario sides. [Chrome and Firefox passed on both builds](https://github.com/Senesar/Firelock-Companion/actions/runs/52623639397). Device review pending. |
| Phase 3 Home | D02 / D03 / D05 · [PR 124](https://github.com/Senesar/Firelock-Companion/pull/124) | Keep public game status first during play and saved armies collapsed on entry. | Browser checks cover action bounds and saved counts. [Chrome and Firefox passed on both builds](https://github.com/Senesar/Firelock-Companion/actions/runs/52619866697). Device review pending. |
| Phase 3 records | 2026-12-29 · D02 / D05 / D10 · [PR 123](https://github.com/Senesar/Firelock-Companion/pull/123) | Keep existing distributed thumbnails untinted, continuous grid and shaded title. Use the range, accuracy, strength and dice key once per equipment section. Group printed ammunition without rewriting weapon values. [Chrome and Firefox passed on both builds](https://github.com/Senesar/Firelock-Companion/actions/runs/52602208958) with the 315-profile notation check. Owner review pending. |
| Phase 3 filters | 2026-12-29 · D04 / D05 · [PR 122](https://github.com/Senesar/Firelock-Companion/pull/122) | Keep the search field visible and show filter count and matching units separately. Reclaim screen height by moving faction buttons into the panel. Use measured tab height to position pagination. [Verification passed](https://github.com/Senesar/Firelock-Companion/actions/runs/52598487786) for panel state and clearance. Owner review pending. |
| Phase 3 roster | 2026-12-29 · D02 / D05 · [PR 121](https://github.com/Senesar/Firelock-Companion/pull/121) | Group by side, then category. Reuse calculated costs, label the budget and keep Clear below the list. Use limited motion on the changed row. [Verification passed](https://github.com/Senesar/Firelock-Companion/actions/runs/52591292957) including the two-side edit and populated roster matrix. Owner review pending. |
| Phase 3 UI | 2026-12-29 · D02 / D05 / D10 · [PR 120](https://github.com/Senesar/Firelock-Companion/pull/120) | Prioritize the Army interface. Keep live points in sight, use flat catalogue rows and give equipment and projected cost separate emphasis. Additional keyboard work, review downloads and Pages are outside this pass. [Chrome and Firefox passed on both builds](https://github.com/Senesar/Firelock-Companion/actions/runs/52588163859) for the initial layout. Owner visual review pending. |
| Phase 3 review | 2026-12-29 · D03 / D05 / D09 / D11 · [PR 119](https://github.com/Senesar/Firelock-Companion/pull/119) | The selected roster side controls both catalogue and inspector edits. Compare saved revisions by exact side and tile ID, with points from analyzeForce. Keep comparisons local and clear them on close. [Verification passed](https://github.com/Senesar/Firelock-Companion/actions/runs/52579553188) including mixed forces and the narrow record at 200% text. Use single-row stats and nonsticky controls below 18rem. Device and owner review outstanding. |
| V11-08 | 2026-12-29 · D02 / D05 / D09 / D10 / D11 · [PR 118](https://github.com/Senesar/Firelock-Companion/pull/118) | Use existing thumbnail assets and published profile strings. Preserve printed weapon notation. Use the force calculator for line and marginal costs. [Browser verification passed](https://github.com/Senesar/Firelock-Companion/actions/runs/52577280539) including favorites and quantity undo. Check artwork quality, booklet naming, assistive technology and device ergonomics before Army approval. |
| V11-07 | 2026-12-29 · D01 / D03 / D05 / D09 / D11 · [PR 117](https://github.com/Senesar/Firelock-Companion/pull/117) | TACOM 198X shell with six destinations. Preserve builder, assistant and sheet-panel hashes. Add armies, play and tokens aliases. Keep the compact picker and persistent Find. [Verification passed](https://github.com/Senesar/Firelock-Companion/actions/runs/52568676380) on hosted and offline builds, including shared history, idle title and legacy navigation. Device review pending. |
| V11-06 | 2026-12-29 · D04 / D05 / D09 / D11 · [PR 116](https://github.com/Senesar/Firelock-Companion/pull/116) | Preserve native controls and add contextual search at eight options. Use counted groups, 30-row batches and the original change handler. Keep private choices out of Quick Lookup. [Browser verification passed](https://github.com/Senesar/Firelock-Companion/actions/runs/52548551994) including hidden choices and stale result cleanup. Touch and screen reader checks open. |
| V11-05 | 2026-12-29 · D05 / D09 / D11 · [PR 114](https://github.com/Senesar/Firelock-Companion/pull/114) | Keep one reversible quantity edit separate from placement history. Reject invalid counts. Preserve native dialog cancellation and return focus. [Browser verification passed](https://github.com/Senesar/Firelock-Companion/actions/runs/52473837950) on both builds after waiting for the Print route change before testing cancellation. Screen reader and touch review remain open. No deployment. |
| V11-04 | 2026-12-29 · D05 / D09 / D11 · [PR 113](https://github.com/Senesar/Firelock-Companion/pull/113) | Apply first-load timing early to the existing header. Use 44rem and 71rem content thresholds. Test the future record column with a temporary pane. [Verification passed](https://github.com/Senesar/Firelock-Companion/actions/runs/52471358890) on both builds. The cached hosted iframe covered 320–3440 px and a synthetic visibility event. Device, gesture and Safari review open. No deployment. |
| V11-03 | 2026-12-29 · D02 / D05 / D09 / D11 · [PR 112](https://github.com/Senesar/Firelock-Companion/pull/112) | Shared CSS roles, installed Open Sans with system fallback, contrast and scale checks. Keep print colours separate. [Chrome and Firefox passed on both builds](https://github.com/Senesar/Firelock-Companion/actions/runs/52468491431). Hardware review outstanding. No deployment. |
| V11-02 | 2026-12-29 · D09 / D11 · [Inventory PR](https://github.com/Senesar/Firelock-Companion/pull/111) | [Feature inventory](FEATURE_PARITY.md), frozen backup, package measurements. [Both readers passed](https://github.com/Senesar/Firelock-Companion/actions/runs/52465169052). Device measurements and physical printing still open. No deployment. |
| 0 | Integrate main 2597309 into develop through [PR 96](https://github.com/Senesar/Firelock-Companion/pull/96). Verify packaged scripts and both browsers. | PR 96 merged. [Earlier Pages deployment](https://github.com/Senesar/Firelock-Companion/actions/runs/51212800258) is separate. |
| 1 | Owner reviews references before UI changes. Name confirmed. | References reviewed. See D10. |
| 2 | Prototype navigation and searchable controls. Pass keyboard, touch, privacy and offline checks. | Planned |
| 3 | Compare army layouts using the protocol and record decisions by screen width. Implement the approved layout. | 2026-12-29 · Standalone review complete. Simulated first load, tab restore, hover and 35 profile checks passed. Confirm the no-resize fix in a real browser before integration. |
| 4 | Benchmark all nine scenarios before and after changes on Letter and A4. Compare page totals, text fit, straight cuts and blank space. Separate key and Avery labels. Preview and select pages while preserving IDs. Trial two-column references only when legibility and page counts improve. | PRs 99–102 established packet limits and strip checks. [Repeat verification](https://github.com/Senesar/Firelock-Companion/actions/runs/52465169052) passed. Physical print checks open. |
| 5 | Review Play and Reference with a shared tablet. Check handoff, phase changes, contextual rules and recovery. | Planned |
| 6 | Verify hosted and standalone performance, cache upgrades, saved games and documentation. Preserve the current Pages path until a migration is tested. | Required for release |
| 7 | Assess map print workflow against the physical tests above. | Lowest major feature priority |

### Earlier work and follow-up

- [91](https://github.com/Senesar/Firelock-Companion/pull/91) combined keys and aligned cutting strips. [92](https://github.com/Senesar/Firelock-Companion/pull/92) added page estimates. [93](https://github.com/Senesar/Firelock-Companion/pull/93) separated recipient ranges. [94](https://github.com/Senesar/Firelock-Companion/pull/94) aligned printed tables. The later compact packet merge and hosted repair supersede the original implementations.
- [95](https://github.com/Senesar/Firelock-Companion/pull/95) was the integration into main. Numbers in earlier proposals were estimates. Track the five remaining print tasks under delivery item 4, including further token packing that preserves uniform strips.
- After review, compare saved armies, map layers, source sheets, scenario lists, eligible transports and label stock for searchable selection. Keep advanced controls secondary. Test keyboard navigation, touch, cancellation and offline use.
- Preserve the existing scenario and expansion filters. Review favorites, comparison, transport assignments, quantity editing, undo and warnings against the existing builder before proposing additions. Verify the rules source for each capability.
- Keep [historical scope](SCOPE.md), [open checks](ROADMAP.md) and [release requirements](TESTING.md) separate. Proposed version numbers are unassigned.

### Change log

- 2026-12-28 — Initial planning review. Owner selected the field-manual direction, requested deeper army-builder exploration and deprioritized general map editing. Public name, final layout and retirement of any map function remain undecided.

- 2026-12-28 — Owner retired Quartermaster, suggested TACOM 198X and required 198X in the name. UI paused for desktop review. Phone and tablet use takes priority across all workspaces. Existing image preparation for gameplay is the map scope.
- 2026-12-28 — Owner confirmed TACOM 198X. Desktop reference review is still pending. This supersedes the earlier naming proposals.

- 2026-12-28 — A01–A04. Reunión now uses its own FM 1-8X-1 p. 22 card. The independent audit checked 315 profiles. Bauza still uses the p. 3 roster. [Audit](AUDIT.md). No UI or branding changes.

- 2026-12-28 — [PR 97](https://github.com/Senesar/Firelock-Companion/pull/97) merged the verified profile. A05–A08 cover game-save identity, mission state and scenario exceptions. Added pricing, towing, reinforcement and expansion regression cases. [Audit](AUDIT.md). No UI or branding changes.

- 2026-12-28 — [PR 98](https://github.com/Senesar/Firelock-Companion/pull/98) merged the force and scenario checks. The print audit now covers both paper sizes per preset and reuses space for complete cutting strips. [Audit](AUDIT.md). No UI or branding changes.

- 2026-12-28 — Compare complete profile layouts per force and use two columns only for a sheet saving. Reuse key rows within preview and export. Exercise interrupted restores and invalid checkpoints. [Audit](AUDIT.md). No UI or branding changes.

- 2026-12-28 — New Tabchak Blue and Manoel Gray presets repeat their indented assignment per vehicle, matching 400 and 300 points. Preserve saved quantities. This follows the Tanner precedent and remains an interpretation. [Audit](AUDIT.md).

[PR #101](https://github.com/Senesar/Firelock-Companion/pull/101) [verification](https://github.com/Senesar/Firelock-Companion/actions/runs/52410512668) confirmed the extra assignments fit within the original packet limits for both stock sizes.

- 2026-12-28 — Skip equivalent compact orders and stop strictly losing candidates. Check actual PDF page sizes and modelled strip geometry for all 18 full packets. Physical calibration and mobile device timing remain open. [Audit](AUDIT.md).

[PR #102](https://github.com/Senesar/Firelock-Companion/pull/102) includes the repeatable placement comparison against #101. All 240 local cases matched before submission. Keep runtime measurements informational.

- 2026-12-28 — Exercise cached Game Night scoring in portrait, offline recovery and undo in landscape, then recovery and redo at phone width. Browser simulation only. Physical restart and touch checks remain open. See [offline recovery checks](TESTING.md). No interface changes.
