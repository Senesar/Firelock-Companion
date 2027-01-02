# Data maintenance

data/game.json contains the application version, rules version and faction registry. Files named after lowercase hyphenated faction names hold the unit records. Read README.md for fields and conventions. Keep permanent identifiers stable. Never infer purchase costs from zero-price scenario allocations. Record printed purchase cost separately from applied army cost.

Keep the original 1,760 assets in art/ unchanged. In a Git checkout, run python prepare.py before building. The source ZIP already contains expanded assets. For new JPEGs use the first 24 hexadecimal characters of the SHA-256 digest as the stem. Place the file in assets/ and explicitly stage that file with git add -f assets/NAME.jpg. The baseline restore leaves additional files alone. Update the corresponding JSON reference and record origin, artist, rights, rules version and official or alternate status.

Distinguish source-sheet entries from logical units. Use versioned records for categories, weapons, abilities, command allowances, transport, required markers, scenario exceptions and terrain. Record source book and page. Distinguish missing data from zero. Preserve historical booklet labels. Check ambiguity about free commandos versus commanders against the source materials. Add fixtures per rules version before enabling calculations.

## 9.0 registry

The builder field controls packaging. The version field selects the default key of rulesets. Each key is a semantic version at least 0.9.8. Its factions map supplies the filter order, expansion flag and key prefix. Each prefix is prepended to faction, presets and resources filenames. The empty prefix keeps 0.9.8 files intact. For a new release use a unique prefix such as 0.9.9- and a matching supplement basename. Keep JSON files directly under data/. The supplement holds source credits, classification vocabulary and maps for weapons, abilities, rules and terrain. Empty maps mean unverified, never an absence of a capability.

The browser stores one roster per firelock.roster.VERSION key. Schema 1 records the version, stable selections, preset sides and print preferences. An absent 0.9.8 record can read the old firelock-sheet-builder.v1 key on the same browser origin. File URLs may have independent storage. Unknown newer schemas are protected against overwrite. Token counts and manual positions remain session-only.

## 9.1 field manual profiles

The profiles basename in each edition selects a faction and printed-name lookup. Roster identity remains the original standee ID. Each entry includes the printed stat line, card text, role, manual and PDF page. Command tank variants use FM 100-1-8X p. 10 with the corresponding vehicle profile. Category and role tags are editorial filters. Anti-tank includes weapons tagged for armored targets, shaped charges, penetrators and high strength profiles. A missing tag is not proof that a target cannot be engaged.

Core FM 1-8X 4-1 defines TACOM slots. extraPrice marks units that may exceed normal slots for a fee. pairPrice marks a paired purchase. The two printed District Captain and Constitution Rifles rows share quantity controls. Printed unit prices stay separate from force totals. PC and Tow summaries use Appendix A and do not model actual deployment. Scenario variants use the cited scenario pages. The supplied Hama and New Constitution books are edition 0.9.7 and are identified as such inside the optional expansion.

## Booklet library

[Firelock 198X public download page](https://drekfortmdc.itch.io/firelock-198x-09-public) · User-supplied source for the official booklets. Check the edition inside each file. The current download contents and permissions have not been verified. The unofficial Antipodes references below may require separate sources.

For repeat reviews, use the tracked `firelockmaterials/` library first. For the flat filename audit, collect matching files in `check/booklets/`. This checkout-local directory is ignored by Git and absent from fresh clones. Keep a separate copy outside the checkout. Restore PDFs from supplied files or the publisher when available. Never treat generated print proofs as original books.

| Review | Source references | Filename prefixes for the existing audit |
| --- | --- | --- |
| Core rules | FM 1-8X | Review separately |
| Demo and scenario art | FM 1-8X-1 and FM 1-8X-2 | `FM 1-8X-1`, `FM 1-8X-2` |
| Official army plates | Federal, Ebon Forest, Rygolic Host, Santagria | `FM 100-1`, `FM 100-2`, `FM 100-3`, `FM 100-4` |
| Unofficial expansion | Sinh Lam Ta, New Constitution, Hama, Amphora | `IMMORTAL`, `THE NEW ` (including the space), `HAMA TYR`, `OVERSEAS` |

Use one matching lowercase `.pdf` per prefix in the directory root for the full profile audit. Keep other editions in separate subdirectories. A partial set still supports individual page reviews. For [artwork selection](UI_REVIEW.md#artwork-inventory), record edition, PDF page, printed page, subject, resolution, cropping notes and redistribution terms. Distinguish the rights to review a booklet, reuse individual illustrations and redistribute the entire PDF.

### Reviewed scenes · 83

FM 1-8X, edition 0.9.8 (98 PDF pages). Dimensions describe the embedded image before cropping. These are review candidates only. The owner confirmed permission for PDF redistribution and for cropped illustrations in both TACOM builds. Keep the manuals separate from the app payload. See [scene assignments](UI_REVIEW.md#illustrated-workspaces).

| PDF page | Printed page | Subject | Pixels | Display recommendation |
| --- | --- | --- | --- | --- |
| 5 | iii | Blue armor advancing through smoke | 2116 × 2743 | Home first choice. Keep both tanks in the central horizontal band and place text outside the scene. |
| 10 | 1-4 | Blue infantry in close combat | 2116 × 2743 | Armies portrait panel. Keep the figures together and avoid a shallow banner. |
| 30 | 4-8 | Red rocket and opposing troops | 2117 × 2744 | Scenarios portrait panel. Preserve the diagonal from the lower left to the rocket nose. |
| 70 | 7-12 | Figure framed in a circular sight | 2117 × 2742 | Round guide. Preserve the complete circle in a square inset. |

FM 1-8X-1, Group Demo Packet (cover dated 10/21/85, edition number unconfirmed). Reviewed all 28 pages. PDF pages 2 and 8 show maps or diagrams. Pages 15–28 contain faction and unit references. No full-page scene selected. Use these references for scenario or unit identification only.

## 0.9.8 source audit after PR 25

Run `python audit_profiles.py check/booklets` with PyMuPDF installed in the development environment. Supply the original PDFs locally. The app and normal build do not depend on this package. Avoid duplicate copies. The audit checks prices across printed variants, normalized statistics and whether recorded weapon and ability lines occur on their cited pages. Each profile’s source applies to its card lines and price unless a variant overrides it. This test cannot detect every omission, column mix-up, qualifier or rules interpretation.

| Source | Edition | Profiles |
|---|---|---:|
| FM 100-1-8X, Federal | 0.9.8 | 47 |
| FM 100-2-8X, Ebon Forest | 0.9.8 | 43 |
| FM 100-3-8X, Rygolic Host | 0.9.8 | 42 |
| FM 100-4-8X, Santagria | 0.9.8 | 46 |
| FM 1-8X-2, Tormenta and Nail | No numbered edition identified | 2 |
| FM 100-3-AP, Hama | Unofficial 0.9.7 | 43 |
| FM 100-1-AP, Sinh Lam Ta | Unofficial 0.9.8 | 47 |
| FM 3-AP, Amphora | Unofficial 0.9.7 | 1 |
| FM 100-2-AP, New Constitution | Unofficial 0.9.7 | 43 |

The current set has 315 audited profiles plus five derived Royal Navy options. All 614 non-blind entries resolve. The other 16 entries are blinds. Use the 28-page FM 1-8X-1 Group Demo Packet. Its PDF p. 22 identifies ALL-SCN-REUNION, with a modified missile and different megaphone targets. The older 20-page packet lacks this card. Keep the Bauza roster on Don per p. 3 pending clarification. See [audit findings](AUDIT.md).

Manual comparisons covered the Baronial Tenant’s alternate traits and replacement rifle (FM 100-4-8X p. 66), the Tormenta clearing summary and Nail restrictions (FM 1-8X-2 pp. 50 and 25), and Amphora restrictions (FM 3-AP). Restored the missing Hi-10 launcher heading on the Baronial Tenant. The six Federal command variants use p. 10 prices, +1 Quality, C4 and Brigade in addition to the cited hull card. No price changes were necessary.

### Adjudication and follow-up

- FM 1-8X pp. 41, 44, 74–75. Count exterior teams separately from PC seats. Aircraft cannot extend tow chains. Direct aircraft allocations leave no capacity for additional War Wagons.
- FM 100-2-8X p. 31 prohibits mixed loads on Denmother. FM 100-3-8X p. 69 extends Active Camouflage to riders. FM 100-4-8X pp. 15, 30, 38 cover Mounted Serjeants, Miséricorde (three exterior spaces and firing) and Vauban (four).
- FM 100-1-AP p. 43 allows six exterior spaces on Basket. FM 100-2-AP (0.9.7) pp. 29, 40, 46 bars riders on Osuang-II and Kappa but permits Sandpiper riders even airborne. Leave its numeric allowance open. FM 100-3-AP (0.9.7) pp. 15, 20, 27 prohibit Prizehounds and Pack Mules from riding outside and allow Ogogoro to fire. Nail and Amphora are excluded by their scenario profiles.
- FM 1-8X pp. 23, 74–75. TACOM slots use the agreed limit rounded up per hundred. Interior seat counts exclude riders. War Wagon capacity uses remaining direct Tow ratings in the current allocation, with three points per wagon. This is an estimate, not an optimizer. Check each intermediate hitch and vehicle position at the table. Cuttle adds a seat only while hitched.
- FM 100-1-AP pp. 11, 24–25, 70, 74. Duplicate Mandates cancel before selecting the highest. A Witness contributes zero and protects lower TACOMs. The implementation adds protected TACOM values to a higher surviving Mandate if present. Confirm unusual mixed fleets manually. Relay Teams contribute their fixed C1 independently. The five p. 28 purchases derive from the p. 19–22 and 24 teams via data/immortals-098.json. R.R. maps to the anti-tank Stovepipe Team with its recoilless launcher. Kin Lam replaces Mandate (3) with (5) and remains outside TACOM slots per p. 74. These five purchases reuse the base artwork. The audit checks their prices separately.
- FM 100-2-AP (0.9.7) pp. 8, 23. Acting caller choices follow the same living-force exception as the command pool. A call is tracked by round and unit. Paid deputies require player identification.
- FM 100-2-AP pp. 8, 23. Deputies cannot call missions. One Sergeant at Arms can substitute in the absence of other TACOMs. Players verify caller eligibility. Scenario constraints, deployment, optional variants and inferred role tags still need judgment.
- Booklet dimensions available through Use booklet base sizes. Cuttle, Ziphid, Helot, Zizit, Osuang, Osuang-II and Kappa specify 40 × 40 mm. West Wind, Sandshell and Guiding Light specify 50 × 100 mm. Their catalog footprints remain 40 × 60 mm. The builder flags these discrepancies. Automatic blinds, cut geometry and printed keys follow the chosen bases. Verify physical scale and folds before making these the default.

### Embarkation and tow exceptions

- FM 1-8X, Appendix A, PC and Tow. Count rated compartments separately from exterior riders. Count a squad as two spaces. Sum each towed vehicle’s highest facing through a chain. Aircraft cannot form chains.
- FM 100-4-8X pp. 15, 29–30, 38. Mounted Serjeants cannot embark. A War Wagon has unlimited intermediate Tow capacity but no movement. Miséricorde and Vauban list exterior limits only.
- FM 100-3-AP (0.9.7) pp. 15, 20, 35. Prizehounds cannot embark. Pack Mules take two spaces. A live hitched Cuttle adds one rear space to the towing unit. Players resolve damage to the occupants.
- FM 100-1-AP pp. 43, 47. Basket carries exterior riders. Sandshell can embark non-watercraft vehicles at four spaces each. Its vehicle allowance is applied to actual private links. Army analysis estimates availability before vehicles are assigned.

Eligibility warnings are advisory. Players determine contact, movement history, hitch order, disembarkation arcs and aircraft state.

### Equipment field notes

FM 1-8X (0.9.8) pp. 36, 71–72, 74, 78, 80–81. These notes cover the ordinary fire cost, swimming, assault priority, NBC protection, resupply and weapon traits. A unit link describes equipment on its profile. Players still choose which weapon applies.

### Command losses

FM 1-8X p. 20. Check surviving TACOMs at round end. The reminder uses allied command tags and the Sergeant exception, independently of token output. Scenario rules override the standard outcome. Results remain manual.

### Transport field notes

The rules index cites FM 1-8X pp. 41 and 44 for exterior riders and pp. 74–75 for passenger compartments, hitches, aircraft and watercraft. The profile-specific entries use the booklet editions listed above. The same rule keys drive saved favorites, quick lookup and printed field notes. Preserve keys when revising the text.
