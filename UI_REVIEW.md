# UI review index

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
