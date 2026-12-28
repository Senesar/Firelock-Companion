# Firelock Companion design scope

Historical brief. Follow [TACOM 198X decisions](DESIGN_DECISIONS.md) for current priorities and [the roadmap](ROADMAP.md) for unresolved verification. Maps now focus on preparing existing images for play. Original feature lists do not imply approval or delivery.

Baseline 8.7 supports Firelock 0.9.8. This is the original scope. See [the roadmap](ROADMAP.md) for implementation status. Keep the app useful for physical play on one tablet or laptop. Each release must work independently in both distributions.

## 9.0 — Foundation and interface

- Separate application and rules versions. Add a selector starting with 0.9.8, versioned unit, faction, weapon, ability, cost, scenario, rule and terrain datasets, stable IDs, backward-compatible saves and migrations. Preserve historical armies. Track provenance, credits, official, unofficial and homebrew classifications. Validate imports and artwork. Document the schema, tests and changes.
- Home with recent projects, saved games and quick actions. Persistent navigation to Army Builder, Print Workshop, Map Workshop, Scenarios, Game Assistant, Rules Reference and Settings. Use collapsible panels, desktop density and portrait and landscape mobile arrangements.
- Review usability. Use visible checkboxes, minimum 44 by 44 pixel touch targets, accessible quantity inputs, keyboard access, no hover-only actions, clear feedback, in-page dialogs, fullscreen, adjustable text and UI scale, reduced motion and colorblind-friendly indicators.
- Drekford field-manual theme with faction colors and insignia, restrained textures, readable text, light, dark and high-contrast options. Test contrast. Dark palette candidates are #171B19 background, #222925 panels, #2D3630 raised, #E8E5D6 and #B5BBAE text, #C8A66A brass, #76987A active, #E2AD58 warning and #DF7970 critical.
- Place (Unofficial) Antipodes Expansion beside Show Scenario Units. Both default off. Expansion faction buttons occupy their own row.

## 9.1 — Army Builder

- Multiple forces, teams, configurable points and remaining allowance, organizational restrictions, free units, command allocations and paid commanders. Separate purchase price from actual cost. Check transport and towing. Show point and category breakdowns and allow scenario or homebrew exceptions.
- Group by infantry, special infantry, vehicles, special vehicles, command, aircraft, artillery, support, scenario and additional applicable categories. Combine text, faction, category and ability filters including anti-air, anti-tank, anti-infantry, artillery, reconnaissance, transport, command, engineering and ruleset-specific capabilities.
- Expandable statistics, weapon profiles, special abilities, linked sources, comparisons, favorites, recent units and physical collection inventory.
- Compact, dismissible, nonblocking analysis. Separate rules violations, tactical gaps and information. Evaluate command, air defense, armor threats, infantry, objective capture, reconnaissance, mobility, transport, spare points and unused free allowances in faction and version context. Never prevent saving or printing.
- Plain-text clipboard import and export, validated structured files, local sharing, save, rename, duplicate, delete, history, version preservation and QR transfer where practical.

## 9.2 — Print Workshop

- Standardize every standee using the Antipodes name, purchased cost and information format. Preserve faction style, original and alternate art, folds and 40 by 40 or 40 by 60 mm footprints.
- Sort tokens naturally by number and faction. Separate unit tokens from husks and emplacements with a thin divider. Maintain readable previews, unique art and attribution.
- Add Equal Blinds matches faction, size and count. Optional matching corpses, husks, emplacements, recommended pins, special ability and ammunition markers, IDs and manually adjustable counts.
- Generate Complete Print Packet with selectable standees, blinds, casualties, husks, status, emplacements, labels, keys, private blind keys, army roster, army references, scenario instructions and Optimore's kill table. Credit Walesgrey for tokens. Include game version, timestamp and dated filenames.
- Preserve aligned edge-to-edge guillotine cuts, faction grouping, condensed packing, cross-page drag and snapping. Add individual reprints, sheet estimates, calibration sheets, printer offsets and profiles, partial label sheets, optional fold and cut guides, duplex registration, toner-saving and grayscale modes and Cricut SVG templates. Verify Letter, A4, Avery and other stock at physical scale.

## 9.3 — Rules and scenarios

- Searchable offline rules by version with page and source references, definitions, abbreviations, linked special abilities, favorites, recent views, errata, clarifications and contextual links.
- Interactive color kill table and combat assistant. Explain strength and toughness, hit rolls, blind fire, cover, range, pins, weapon modifiers, targeting and pin generation with citations. Default physical dice and optional digital roller.
- Printable and onscreen army-specific special rules, faction abilities, weapons, unit cards and condensed references.
- Official scenario packages with briefing, players, assignments, dimensions, terrain, deployment, special rules, victory, reinforcements, private instructions, forces, maps and components. Connect builder and print views and Start Scenario.
- Custom scenario editor for asymmetric forces, rules, restrictions, objectives, scores, turn limits, reinforcement schedules, deployment, private notes and linked maps. Import and export scenario packages.

## 9.4 — Game Assistant

- Shared, guided session flow inspired by TI Assistant and Extracomputer. Default Standard for turns, scoring, timers and objectives. Guided adds explanations and rule references. Advanced enables optional individual tracking. Never require logging every physical action.
- Select rules, scenario, players, teams, imported armies, factions, table and map. Walk through terrain, deployment and setup. Guide phases with current and upcoming actions, scenario and reinforcement prompts, scoring and victory checks, manual advancement, backward corrections and optional audio.
- Dashboard for turn, limit, initiative, active player, phases, points, ownership, victory conditions, reinforcements, elapsed and optional player clocks. Include history, undo, redo, pause, resume and references.
- Optional roster with stats, pins, activation, ammunition, casualties, conditions, transport, passengers, concealment, notes and applicable turn resets.
- Private blind mapping, concealed rosters, private instructions, public and private views, pass-device privacy screen, selective reveal and private printed keys. Verify no accidental exposure.
- Distance-readable fullscreen mode for tablet, laptop, TV and projector. Landscape layout, faction branding, minimal controls and optional screen wake lock. Checkpoint, save, resume, export and import sessions with original version, results and history.

## 10.0 — Map Workshop

- Create and edit maps under version-specific official terrain standards. Preserve scale and ratio. Editable projects, revisions, recovery, SVG import and export, compatible PDF to SVG conversion, tracing and reference images.
- Terrain library, brushes, templates, locked layers, grouping, rotation, duplication, alignment, configurable grid snapping and increments, imperial and metric dimensions, distance, area, opacity, boundaries, undo and redo.
- Optional configurable printed deployment zones with reserved space, infiltration marks, edge measurements, objective placement, terrain classes, elevation, sight aids, deployment validation, private annotations, attacker and defender variants and printable legends.
- Plotter PDFs, standard and custom physical sizes including 4 by 6 ft, tiled Letter and A4, SVG, high-resolution PNG, Tabletop Simulator and editable project export. Add safety and annotation margins outside playable dimensions, scale check, registration and alignment marks.

## Every release

- Keep offline HTML and static Netlify-compatible web builds from one source. Add installable PWA, explicit offline asset download, availability indicator, update notices and deferral during play. No runtime dependency on remote fonts, libraries, artwork, accounts or service access after preparation.
- Local autosave, recovery, manual backups, full data export and restore, migrations and validation.
- Test Chrome, Firefox, touch, tablet, mobile, accessibility, connection loss, reload and crash recovery, performance and memory on large armies and maps, lazy assets, PDF scale, labels, collisions, scenarios, calculations, saves and version parity. Maintain reproducible builds, documentation and tests.

## Withheld

Exclude live network synchronization, cloud accounts, matchmaking, AI army recommendations, automated tactical decisions, simulated digital battles and community content hosting.
