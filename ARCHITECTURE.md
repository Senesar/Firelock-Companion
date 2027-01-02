# Architecture

The hosted and standalone print path uses `src/packet.js`, `src/pdf.js` and `src/print-review.js`. Root-level packet.js and pdf.js are historical copies outside the build. Edit the modules listed in build.py. Full unit keys carry matched blind positions whether printed with a roster or separately. The private-only key is an alternative when the full key is disabled.

See [TACOM 198X decisions](DESIGN_DECISIONS.md) before changing application identity, navigation, saved data or cache paths.

The builder uses a shared source tree for the hosted and standalone applications. prepare.py restores baseline JPEGs from small immutable archives in art/. build.py consumes assets/ and combines data, HTML, CSS, ordered browser scripts and the local PDF dependency. The hosted build adds a manifest, service worker and optional offline pack. The standalone HTML embeds its artwork. The source ZIP includes expanded art and runs independently of repository tooling.

## RC1 maintenance review

78 · Trace the current job through these ownership boundaries before changing the model.

| Boundary | Finding and priority | Verification |
| --- | --- | --- |
| Army → Print | High. The cap handler in `src/army.js` updates the roster while the mounted review survives navigation. Centralize review invalidation for cap, composition exceptions, stock and packing changes. Avoid repacking just to clear a report. | [Reproduction](UI_REVIEW.md#rc1-workflow-review). Compare IDs, positions and undo state before and after. |
| Draft → roster | Medium. `src/missions.js` parses text, serializes quantity edits and parses again. Keep `parseArmy` and `analyzeForce` authoritative. Profile large drafts before introducing another representation. | Round trip copied forces, alternate IDs, mixed-side rejection and capped quantities. |
| Layout → PDF → Play | Preserve `makeKeyRows` as the pairing source. Reprints use the full job stamp from `refreshReprints`. A prepared snapshot retains identifiers and orders, while the editable layout remains transient. | Compare single replacements and restored copies with the original packet. Never expose private orders in shared summaries. |
| Recovery | Hidden map navigation still has stored data dependencies. Keep backup validators and stable IDs independent of route visibility. | Restore in an isolated profile. Check old armies, maps and prepared sessions before changing schemas. |

No broad rewrite is justified by this review. Investigate measured slow paths separately from the correctness fix.

## Current responsibilities

- src/roster.js normalizes data and restores selections. catalog.js and scenarios.js handle filtering and scenario choices. startup.js binds the controls.
- layout.js computes geometry in points independently of the DOM. preview.js maps that geometry to the screen. pdf.js converts the top-left origin to PDF coordinates.
- assets.js resolves hosted and embedded media. token-picker.js manages selection. token-print.js draws stock layouts. download.js snapshots the print job.
- src/index.html and style.css contain presentation. The map editor uses its own model and export pipeline.

## Design boundaries

Use versioned data and pure rules functions shared by builder, printing, reference and game screens. Keep user saves separate from immutable datasets. Resolve version before validating a save. Use explicit migrations and retain the original on failure. Maintain a public presentation model that omits concealed information. Store map geometry in physical coordinates independently of zoom or export resolution. Share navigation and persistence, keeping the map editor independent of standee packing.

## Navigation

interface.js handles hash navigation, display preferences, confirmation dialogs and version changes. Army and print routes reuse the same mounted preview. The catalog registry loads before the roster. Each edition owns its metadata and shares content-addressed artwork. Switching versions reloads the chosen dataset after confirmation.

## Army management

army.js groups stable selections for pricing and exposes category, ability, comparison and inventory controls. analyzeForce takes one side at a time. lists.js handles versioned snapshots and text interchange. Validate a complete list before replacing live state. Named revisions, preferences and the active autosave use separate storage keys. Do not include print positions or local inventory in a shared army.

## Print Workshop

workshop.js builds the derived print selection without changing saved units. Each side/faction/base tuple receives only its missing blinds. Token overrides and manual picks remain separate from suggestions. packet.js handles local tab coordinates, private paperwork, scenario summaries, calibration and page finishing. cutting.js merges coincident edges in PDF points and outputs physical SVG dimensions. All print preferences used by an export are captured before image loading. Color artwork uses the original encoded bytes. Other modes use a transient canvas.

## Edition storage

The first generation uses the historical localStorage keys. The edition pointer records the active and previous prefixes. Restores validate the complete package, write only whitelisted keys to a fresh prefix and commit by changing the pointer last. Readers capture the prefix at startup. Writers reject a changed pointer so a stale pagehide event cannot change the recovery set. Only the edition selector and restore pointers bypass this routing. Add new persistent records to backupKeys and checkBackup together.

## Multiplayer sessions

The first two player indices retain the original Blue and Gray assignments. Optional teams maps each player index to a side. The existing unit.team field indexes the owning player. Scores and orders remain two-element arrays indexed by side. Each board snapshot may carry an initiative permutation. Older two-player records infer it from first. Validate the live board, history and redo stack together.

## Map Workshop

Deferred in 11.2. The following describes retained internals.

map-model.js validates dimensions and layer visibility in physical inches. map-editor.js converts display units and coordinates edits. map-tools.js handles groups and polygon edits. map-import.js and map-vector.js convert supported paths. deployment.js adds temporary measurement guides. map-output.js generates printable PDFs and image exports. Public exports filter terrain before serialization. Project files retain private layers.

## Local sharing and verification

army-qr.js encodes a validated roster using the bundled QR library. The receiving device imports the decoded JSON with the same validator used for files. No roster service is involved. The Git verification workflow extracts the source ZIP and rebuilds it in a fresh directory with downloads disabled.
