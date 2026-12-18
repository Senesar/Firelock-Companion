# Data maintenance

data/game.json contains the application version, rules version and faction registry. Files named after lowercase hyphenated faction names hold the unit records. Read README.md for fields and conventions. Keep permanent identifiers stable. Never infer purchase costs from zero-price scenario allocations. Record printed purchase cost separately from applied army cost.

Keep the original 1,760 assets in art/ unchanged. Run python prepare.py before building. For new JPEGs use the first 24 hexadecimal characters of the SHA-256 digest as the stem. Place the file in assets/ and explicitly stage that file with git add -f assets/NAME.jpg. The baseline restore leaves additional files alone. Update the corresponding JSON reference and record origin, artist, rights, rules version and official or alternate status.

For v9, distinguish source-sheet entries from logical units. Plan versioned records for categories, weapons, abilities, command allowances, transport, required markers, scenario exceptions and terrain. Record source book and page. Distinguish missing data from zero. Preserve historical booklet labels. Check ambiguity about free commandos versus commanders against the source materials. Add fixtures per rules version before enabling calculations.
