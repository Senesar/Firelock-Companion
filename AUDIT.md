# TACOM 198X — rules and reliability audit

Baseline 14f7c86, rules 0.9.8, 2026-12-28. Maintain one row per finding. Severity reflects the consequence of a wrong play or corrupted save. Sources use PDF page numbers. Never package the books.

| ID | Severity | Evidence and finding | Resolution and verification |
| --- | --- | --- | --- |
| A01 | High | FM 1-8X-1 Group Demo Packet, 28-page copy, p. 22. The Reunión scenario standee lacked its independent command profile. The 20-page copy lacks the card. | Added the 25-point C3 profile to the existing ID, including modified missile and megaphone targets. Removed the source-audit and packaged-test exemptions. |
| A02 | Medium | Same packet pp. 3 and 22. Bauza lists Don while the later card identifies Xinete’s gunship as Reunión. | Open. Keep the printed list and both profiles separate pending clarification. No automatic substitution in saves. |
| A03 | Medium | FM 100-1-AP pp. 11, 70, 74. Combined higher Mandate and Witness interpretation remains provisional. | The Witness exception addresses values below nine. The general highest-value rule does not explicitly resolve their interaction with a higher Mandate. Preserve advisory wording pending a ruling. |
| A04 | Medium | FM 100-2-AP, Sandpiper. Airborne desant permission does not establish a numeric capacity in the present evidence. | Core p. 5-14 specifies two team spaces for vehicles and excludes aircraft. The Sandpiper card explicitly permits airborne riders but supplies no number. Keep unknown pending a ruling. |
| A05 | High | The game save reader checked duplicate printed IDs only when a link or caller existed. A blind could also be loaded as a real unit. | Reject blank or duplicate piece keys and blind records on import. Repeated catalogue IDs with distinct printed keys remain valid. |
| A06 | Medium | FM 1-8X-2 pp. 43, 49–50. Insertion belongs to Tabchak, arrivals and tripwires to Zarój. Well-formed fields previously crossed missions. | Check mission identity on active, undo and redo boards. Keep ordinary older saves without optional fields. |
| A07 | Medium | FM 1-8X-2 pp. 41, 54. Tabchak Blue lists 380 against 400 in the headings. Manoel Gray lists 290 against 300. | Apply A08 consistently to new presets. Three Bantams each carry a 10-point MANPADS team, giving 205 active plus 195 reserve. Two Veldjens each tow a 10-point Field Gun, giving 300. Repeating the indented assignment explains both gaps exactly. This is an interpretation of the lists, not published errata. Preserve saved quantities. |
| A08 | Low | FM 1-8X-2 p. 21 and FM 1-8X-1 p. 3. Repeated carriers have one printed passenger line. | Preserve three embarked teams for the three Tanners in each case. This matches the printed totals and is an interpretation. |
| A09 | Medium | Sequential token placement left usable space on earlier sheets. | Fit intact rows into remaining height only when it reduces the page count. Letter (6 long, 17 short, 120 round) and A4 (1 long, 23 short, 113 round) fell from three sheets to two in layout tests. Printed registration remains open. |

## Regression coverage

- Army accounting checks free and paid Node Teams, District Captain deputies, Constitution Rifles pairs across split rows, and fixed command choices in both orders. FM 100-3-8X p. 8 and FM 100-2-AP pp. 8, 12. Rounding partial hundreds up is an existing convention, not a newly verified ruling.
- Transport checks the multiplied tow load through a War Wagon chain, aircraft restrictions, separate exterior and compartment seats, and rollback after cyclic or cross-seat links. FM 1-8X pp. 44, 74–75 and FM 100-4-8X p. 29. Movement history and physical contact remain player checks.
- All nine fixed rosters have count and item-cost fixtures for both sides. These protect totals, not every individual deployment. Zarój Blue includes five infantry dummies and one vehicle dummy in its 33 pieces. They are printed but never active units. The Nail counts as a standee. Manoel’s three Shot-callers are markers. The tripwire matrix exercises 168 combinations, including the round-five boundary and the automatic arrival outside the dice pool.
- Verify public lookup with a core battle and a different expansion roster, then an expansion unit joining and leaving. Existing tests cover linked rules and public entries. Physical shared-device handoff remains open.

## Reproduction

Run `python audit_profiles.py /path/to/manuals` with PyMuPDF, the seven faction books, FM 3-AP and both scenario books. Use only one edition of each. The initial run checked 314 profiles. The updated run checked 315 with zero unexpected mismatches plus five derived purchase prices. Four previously documented paraphrases still require judgment. Page-level matches cannot establish every qualifier, omission or column association. Keep expansion edition labels. See [data notes](GAME_DATA.md).

Run `python verify.py --release` for packaged and browser checks. A passing test is separate from a rulebook decision. See [delivery ledger](DESIGN_DECISIONS.md) and [testing](TESTING.md).

## Print and compatibility checks

The nine complete packets at #99 totalled 280 Letter and 274 A4 pages. Measure each separately. Keep profile type sizes and reading order, use a 16 pt gutter, and keep private sides and public instructions separate. Cutout bounding boxes measure placement, not ink coverage. Physical calibration and guillotine trials remain open.

TACOM 198X is the selected name. Defer visible changes until design review. Keep existing firelock.* storage keys, schema 1 Firelock Companion backups, Firelock scenario 1 imports, stable unit IDs and Pages paths during migration. Before release, restore a pre-rename backup and test both hosted and offline copies. Keep map work focused on preparing existing images for play.

### Full packet measurements

[Run 52401508034](https://github.com/Senesar/Firelock-Companion/actions/runs/52401508034) agreed across hosted and offline builds. Counts include unchanged cutout sheets. The savings here come from private references. Use the new totals as per-scenario ceilings in test.cjs.

| Scenario ID | Letter before | Letter after | A4 before | A4 after |
| --- | ---: | ---: | ---: | ---: |
| hackensack | 20 | 19 | 20 | 18 |
| hill9 | 27 | 23 | 26 | 22 |
| dowager | 33 | 29 | 32 | 28 |
| ghent | 21 | 19 | 19 | 17 |
| beast | 26 | 23 | 26 | 23 |
| tabchak | 33 | 29 | 33 | 29 |
| zaroj | 43 | 39 | 43 | 39 |
| manoel | 32 | 28 | 32 | 27 |
| bauza | 45 | 39 | 43 | 38 |
| Total | 280 | 248 | 274 | 241 |

Hosted HTML increased from 1,575,366 to 1,577,208 bytes. Deferred base64 stayed at 2,859,512 bytes. These are build sizes, not measured mobile transfer times.

## Compact performance and digital print verification

Compared with #101 under local Node using 240 deterministic varied jobs across both stocks, three orientations and three mixes. Serialized compact placements including IDs matched exactly. Median ms per 180-piece Letter auto job across nine alternating batches of eight runs were 2.01 → 0.68 for uniform pieces, 2.67 → 1.85 for mixed sizes, and 2.63 → 2.31 for mixed factions. These timings cover layout only. Real tablet performance remains unmeasured.

The full-packet tests check exported standee and token page dimensions, physical piece counts and sizes, margins, clearance between strips, rotation and uniform marker rows in the layout model. This does not test printer scaling, artwork registration or the physical blade. See [test procedure](TESTING.md).

## Builder 11.1

[Full RC1 regression](https://github.com/Senesar/Firelock-Companion/actions/runs/53051003727) covered the tree at 89eba1d3. The final version changes only the builder identity and documentation. Verify both package fingerprints against Settings and keep the previous production revision 25973093 available for rollback. Use the [physical checklist](TESTING.md#builder-111-rc1-acceptance) with the actual tested version. Previous positive feedback does not establish individual 11.1 measurements.

## Builder 11.1-rc1

Milestones 33–37. A02–A04 remain open. Existing print and faction evidence supports advisory prompts only. The Bauza preset still uses Don, mixed Mandate remains an estimate and Sandpiper has no inferred capacity. Check nine table sizes and five supported Compendium layouts. Tabchak, Zarój, Manoel and Bauza require separate map sources. No diagrams were inferred.

[Candidate acceptance](TESTING.md#builder-111-rc1-acceptance) covers upgrade recovery, paired prints, privacy and physical map scale. Keep 11.0-rc3 available for comparison. No production approval.

## Builder 11.0-rc3

RC2 H1 · Reloading a stale tab reverted a saved 7–0 score to 0–0. Check two tabs on RC3. Reload and close the older tab, attempt edits, replacement and clock saves from a stale copy, and verify the newer save survives. Export local changes privately before reload. Storage checks cannot serialize simultaneous writes. Early printing and gameplay feedback was positive. Physical acceptance and source comparisons remain open. See the [RC3 checklist](TESTING.md#rc3-acceptance-record).

## Builder 11.0-rc2

RC2 includes [preparation #165](https://github.com/Senesar/Firelock-Companion/pull/165) and [live recovery #166](https://github.com/Senesar/Firelock-Companion/pull/166). Keep RC1 files separate. Check the candidate identity in Settings and compare the Web and Offline fingerprints. Run the [acceptance record](TESTING.md#rc2-acceptance-record) with a new player. Keep production on hold for physical evidence, outstanding source comparisons and owner approval.

## Builder 11.0-rc1

The candidate resolves the previous ZIP naming conflict with the prefix `Firelock_Builder_v11_0-rc1_`. Settings fingerprints now include the builder version. Release verification compares both packages against data/game.json and checks matching fingerprints. Keep production on hold pending [physical acceptance](TESTING.md#rc2-acceptance-record), outstanding source checks and owner approval.

## Develop release review

**Decision · Hold production.** The software passed automated verification on develop. Physical acceptance, source checks and release naming remain open. No production promotion was requested.

**Candidate** · [PR #161](https://github.com/Senesar/Firelock-Companion/pull/161), develop `ffe4835`, rules 0.9.8. The tested PR head `f2344de` and merge have identical Git tree `d70c7ec8`. Comparison baseline for milestones 6–12 was `68b5298`.

**Verification** · [Full regression](https://github.com/Senesar/Firelock-Companion/actions/runs/52968904655), [develop verification](https://github.com/Senesar/Firelock-Companion/actions/runs/52969381523) and [development deployment](https://github.com/Senesar/Firelock-Companion/actions/runs/52969381592) passed. The release job requires Chrome and Firefox on both Web and Offline, matching package contents and a reproducible build from the Source archive. Local hosted tests covered 630 entries and nine scenarios. The eight-workspace Chromium audit returned zero findings. These results apply to the candidate above. The subsequent guide edits correct the Play and backup labels.

**Packaging risk** · The candidate is 71 commits ahead of main `2597309` and both builds identify as Builder 10.0. Web, Offline and Source ZIP filenames would collide if placed in the same directory. Assign a distinct approved builder version and rerun the release suite on that final tree before distribution. Keep rules IDs independent of package naming.

| Area | Review and regression coverage | Remaining evidence |
| --- | --- | --- |
| 6 · Armies | All 49 ordered faction pairs in standard and exception modes, cap rounding, free command slots, pair prices, special transports, tow loads and aircraft. Compare grouped allocation with prior behavior. | A03 and A04 remain advisory. Scenarios can override standard composition. |
| 7 · Print | Preparing a complete packet with matching blinds enabled could keep a reprint active and omit paperwork. Exercise both paths in the Hackensack browser rehearsal. Check pairing, page ceilings, labels and both stock sizes in test.cjs. | Measure actual stock, folds and registration. Independent comparison of alternate art with original sheets remains open. |
| 8 · Scenarios | Nine paired force fixtures, entry boundaries, control and victory fixtures, six-round Hackensack rehearsal. Check zero versus unreported road totals and explicit Manoel fields in public recaps. No private roster inference. | A02 remains open. Only Hackensack has a full six-round browser rehearsal. |
| 9 · Reference | Four additional links use the cited transport exceptions in [game data](GAME_DATA.md#adjudication-and-follow-up). Check edition labels and expansion filtering. | No separate community errata or source manuals in this checkout. No new ruling inferred. |
| 10 · Maps | Check dimensions for all nine templates, out-of-bounds points, measured roads and exclusion zones. Clip the Dowager radius to resized boards and count a ruler starting on a boundary. | Diagram-only entries require player measurements. Remaining official map files and a real simulator import are outstanding. |
| 11 · Scale | Exercise 10,000 units, a named snapshot, overflow rejection and 500 terrain pieces. Archive and delete validate metadata after full validation at load. New copies and imports still parse games. | Browser quota varies. A serialized file fitting the import ceiling does not guarantee local storage space. |
| 12 · Compatibility | Check legacy backup, interrupted restore, privacy, disconnected launch, prior checkpoint and both packages. Verify source ZIP rebuild, documentation links and recovery instructions. | [Physical checks](TESTING.md#physical-verification-pending), installed-device restart, group handoff and owner approval remain open. |

Local Node comparison of analyzeForce against the baseline gave identical reports for 75 combinations of Steam Tractor, Field Gun and War Wagon counts. For 4,999 tractors and 5,001 guns, 25 calls per version gave median times of 3.16 ms before and 0.013 ms after. Synthetic grouped inputs isolate the calculation and exceed individual picker limits. Timings are informational.
