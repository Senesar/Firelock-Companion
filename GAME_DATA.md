# Data maintenance

data/game.json contains the application version, rules version and faction registry. Files named after lowercase hyphenated faction names hold the unit records. Read README.md for fields and conventions. Keep permanent identifiers stable. Never infer purchase costs from zero-price scenario allocations. Record printed purchase cost separately from applied army cost.

Keep the original 1,760 assets in art/ unchanged. Run python prepare.py before building. For new JPEGs use the first 24 hexadecimal characters of the SHA-256 digest as the stem. Place the file in assets/ and explicitly stage that file with git add -f assets/NAME.jpg. The baseline restore leaves additional files alone. Update the corresponding JSON reference and record origin, artist, rights, rules version and official or alternate status.

For v9, distinguish source-sheet entries from logical units. Plan versioned records for categories, weapons, abilities, command allowances, transport, required markers, scenario exceptions and terrain. Record source book and page. Distinguish missing data from zero. Preserve historical booklet labels. Check ambiguity about free commandos versus commanders against the source materials. Add fixtures per rules version before enabling calculations.

## 9.0 registry

The builder field controls packaging. The version field selects the default key of rulesets. Each key is a semantic version at least 0.9.8. Its factions map supplies the filter order, expansion flag and key prefix. Each prefix is prepended to faction, presets and resources filenames. The empty prefix keeps 0.9.8 files intact. For a new release use a unique prefix such as 0.9.9- and a matching supplement basename. Keep JSON files directly under data/. The supplement holds source credits, classification vocabulary and maps for weapons, abilities, rules and terrain. Empty maps mean unverified, never an absence of a capability.

The browser stores one roster per firelock.roster.VERSION key. Schema 1 records the version, stable selections, preset sides and print preferences. An absent 0.9.8 record can read the old firelock-sheet-builder.v1 key on the same browser origin. File URLs may have independent storage. Unknown newer schemas are protected against overwrite. Token counts and manual positions remain session-only.

## 9.1 field manual profiles

The profiles basename in each edition selects a faction and printed-name lookup. Roster identity remains the original standee ID. Each entry includes the printed stat line, card text, role, manual and PDF page. Command tank variants use FM 100-1-8X p. 10 with the corresponding vehicle profile. Category and role tags are editorial filters. Anti-tank includes weapons tagged for armored targets, shaped charges, penetrators and high strength profiles. A missing tag is not proof that a target cannot be engaged.

Core FM 1-8X 4-1 defines TACOM slots. extraPrice marks units that may exceed normal slots for a fee. pairPrice marks a paired purchase. The two printed District Captain and Constitution Rifles rows share quantity controls. Printed unit prices stay separate from force totals. PC and Tow summaries use Appendix A and do not model actual deployment. Scenario variants use the cited scenario pages. The supplied Hama and New Constitution books are edition 0.9.7 and are identified as such inside the optional expansion.
