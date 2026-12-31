# TACOM 198X development handoff

## Current milestone · UI polish

2026-12-30 · Work item UI review 10. Work on develop. The [development preview](https://senesar.github.io/Firelock-Companion/development/) is separate from production.

- [Shared controls and Maps](FEATURE_PARITY.md#ui-review-10) cover hover feedback, checkbox focus and reference label wrapping. Integrated in [#149](https://github.com/Senesar/Firelock-Companion/pull/149).
- [Rule search recovery](FEATURE_PARITY.md#rule-search-recovery) covers empty rules, favorite removal and Quick lookup scroll boundaries. Local Chromium passed at 320, 768 and 3440 px including enlarged text.
- [Army and Print recovery](FEATURE_PARITY.md#army-and-print-recovery) covers empty catalogues, rosters and sheet previews. Chromium checked search focus at phone, tablet and ultrawide widths.
- [Populated panel navigation](FEATURE_PARITY.md#populated-panel-navigation) covers Enter in quantity fields and the sheet toolbar. Local Chromium exercised 12 roster rows and multiple sheets at 320 px.
- [Play and Scenarios](FEATURE_PARITY.md#play-and-scenarios-layout) cover setup, session filters, checkpoint availability and responsive scenario actions. Further keyboard navigation work is deferred by request.
- Next review active Play layouts, long turn summaries and mobile scrolling. Real-device, screen-reader and physical print checks remain open.
- Preserve the primary working area and touch targets. Reuse existing controls before adding components.
- Keep army background artwork deferred. Physical device and print checks remain open. No production approval.

## Last verified milestone

Army, printing, Play entry, Maps, Reference and Settings are integrated on develop. [Issue 141](https://github.com/Senesar/Firelock-Companion/issues/141) closed after [Details #145](https://github.com/Senesar/Firelock-Companion/pull/145) and [tooltips #146](https://github.com/Senesar/Firelock-Companion/pull/146). [Verification](https://github.com/Senesar/Firelock-Companion/actions/runs/52840189515) and [preview deployment](https://github.com/Senesar/Firelock-Companion/actions/runs/52840599792) passed. Printed field notes keep their original page budgets.

## Development efficiency

Use the [verification levels and workspace lookup](TESTING.md#choosing-checks). Batch related UI fixes into one PR. Run the full Chrome and Firefox suite on the PR. Develop reuses its successful run for an identical tree. Check the run summary if verification repeats.

## Working agreement

[Milestone batching #147](https://github.com/Senesar/Firelock-Companion/pull/147) is standard. Use [AGENTS.md](AGENTS.md) and update this handoff in place. Keep the remaining work in the [roadmap](ROADMAP.md). Consult the [previous handoff](ARCHIVE_PROGRESS.md) only for older evidence.
