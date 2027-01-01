# TACOM 198X

[Download stable Builder 11.1 for offline play](https://github.com/Senesar/Firelock-Companion/releases/download/v11.1/Firelock_Builder_v11_1_Offline.zip).

Builder 11.1.1-dev uses Firelock 198X rules 0.9.8. Test the [development preview](https://senesar.github.io/Firelock-Companion/development/) and check the builder and rules in Settings. The [stable web app](https://senesar.github.io/Firelock-Companion/) remains available. Back up private data before testing. Use a separate browser profile for restore tests. For local play, extract the offline ZIP and open its HTML file in a browser. Both builds share the same catalogue, illustrations and print layouts.

[Armies](#building-an-army) · [Printing](#printing-sheets) · [Rules and scenarios](#rules-and-scenarios) · [Play](#play) · [Maps](#maps) · [Recovery](#backup-and-recovery) · [Build instructions](#build-and-verify)

## Upgrading to Builder 11.1

Back up the current edition under Settings. Open Builder 11.1 in a separate browser profile for restore testing and check **11.1** in Settings. If a second tab reports a changed game, export local edits privately before reloading. If an offline install shows an older build, reconnect and check for updates. Keep the previous backup until the roster, active game and checkpoint have been verified.

For a first game follow the steps below. Returning players can compare collection shortages under Army list, find a replacement in Print by sheet/cutout and save a finished game for replay. Advanced private filters cover pins, activation, casualties and transport links.

## First game on the Hackensack

1. On Home, expand **First game** and choose **Review Hackensack · Both sides**. This opens the briefing without replacing your army or table. Choose **Load for printing** when ready. The battlefield is 72 × 48 inches. See the Scenario Compendium, pages 11–13, for setup.
2. In **Print → Sheets**, choose **Prepare complete packet** before adjusting placement. Check the blind counts and label stock, then **Download PDF**. Print at actual size. Separate both sides’ private keys.
3. Choose **Start with this layout** in Print → Sheets. You can also use **Start from builder** under **Game setup and saves** in Play. This keeps the sheet and cutout IDs you just printed. Loading the preset again repacks the pieces.
4. Under **Table and players**, choose **Guided** for setup or **Advanced** for private tracking. Check each side’s first blind against its printed key. Use **Hide and return** before passing the device.
5. Use **Save checkpoint** before a break. **Export private save** creates a separate recovery file for the game runner. Check the crossings at the end of each round and review the result by round six.

If you already have the pieces and do not need matching print IDs, choose **Start scenario** directly in Scenarios.

## Building an army

Choose **Clear scenario** beside the army list or in **Force settings** to continue with a custom army. This clears the preview and removes the scenario briefing from future prints and games. It keeps units, sides, limits and current sheet positions. Standard faction and TACOM checks resume. Re-enable custom exceptions if needed. Existing games and saved revisions stay unchanged.

In Scenarios, **Clear preview** closes only the selected briefing. **Clear army** removes the pieces as well and asks for confirmation.

Remove any active filter with its × button. **Clear filters** appears when several filters are active. It preserves your roster, sheet layout and optional content settings. Each force shows its first warning beside its points. Open **Composition** for the full breakdown.

Choose Main force, BLUFOR or GRAYFOR before adding pieces. Each has its own point cap. Quantities are physical pieces, so enter two Constitution Rifles teams to print both for five points. Command slots are based on the selected cap. Composition checks never block printing. Missing profiles need a manual cost and ability check. Tow estimates use the highest toughness facing, including its grade. Equal-rated aircraft take direct loads first to keep ground tractors available for chains. Check actual links in the private view. Scenario exceptions suppress standard faction and TACOM warnings.

Under **Library**, sort by army name, folder or latest save. Choose a saved army and revision, then expand **Check collection for selected revision** to see shortages and unrecorded counts without loading it. Sorting keeps your selected revision and draft fields.

The collection review puts the largest shortages first. Select **Only shortages and unknown counts** to hide groups already covered.

Under Army list, expand **Compare with collection** to review recorded quantities across both forces. A blank count is unknown. Enter zero for a known shortage. These counts are private and do not change points or print quantities. Reduced artwork hides decorative Army backgrounds.

Open Profile & collection to compare two units, mark favorites or record owned counts. Tactical tags and categories are search aids, not official classifications. Check the cited manual for restrictions. Hama and New Constitution use supplied unofficial 0.9.7 material.

Open Save, load or share armies to save a named revision. For duplication or renaming, select the saved army, enter a new name and choose the action. Text export includes stable IDs, quantities, version and force settings. Simple lines such as `2 FED_INF_PLT-1` are also accepted. Use JSON to transfer a snapshot between devices. Local saves depend on browser storage and origin.

**Compare a revision** — Under Save, load or share armies, choose a saved army and revision, then select **Compare revision**. Each row reads from saved to current. The comparison includes quantities by side and sheet ID, points, limits, scenario and exceptions. Closing it leaves your roster and sheet positions intact.

**Editing the army list** — Removing a row moves focus to a nearby quantity field. After the last removal use Edit army in Print → Sheets to return to the catalog.

### Army folders and sharing

Enter a folder when saving a new army. Move to folder moves the selected army with its entire history. Leave the folder empty to unfile it. Names remain unique across folders. Check text validates pasted data without replacing your roster. Share army opens the device share menu where supported. Copy or download JSON for larger lists or when sharing is unavailable.

### Sharing an army by QR

**Show full army QR** displays every selected side, including hidden units. Keep the screen private when needed. The code is generated locally. Scan it with a QR reader, copy the decoded JSON into **Army text** on the receiving device, and choose **Check text** before importing. Use JSON or text if the list exceeds 2,000 encoded bytes or the reader cannot resolve a dense code. Army text, JSON and QR omit device-specific custom scenario links. Share the scenario separately through the scenario editor. Local revisions and full backups retain these links.

The bundled encoder uses Kazuhiko Arase’s QRCode from qrcode-terminal 0.12.0. The MIT and Apache 2.0 license text is included in vendor/army-qr.js.

## Printing sheets

Armies and Print share a roster. Open Print for Sheets or Tokens. Switching tools preserves manual placement. Existing print bookmarks open Sheets.

Choose Prepare complete packet before arranging pieces. This clears a previous single-piece or single-sheet reprint. If matching blinds are already enabled, your layout stays in place. This selects matching blinds and common markers, roster, reference pages, private keys, labels and the kill table. Review quantities, then Download PDF. Adding blinds repacks the sheet. Token suggestions alone preserve placement. The optional emplacement set provides one of each type for represented factions. Plain-paper markers print in straight strips by size and shape, then faction. Cut the horizontal strips first, then stack matching strips for the crosscuts. The PDF and cutter SVG use the same layout. Stock labels scale markers into the label area. Use plain paper when bases must be full size.

Special markers follow each piece’s printed Mandate rating, even when duplicate ratings cancel for command. Square Antipodes vehicles use matching faction wreck debris. Check the packet notes for missing Rygonet markers and oversized wrecks.

Use one pin per unit and one spent-ammo marker per eligible unit as starting estimates. Check special rules for additional markers. A manual adjustment of a suggested token overrides the suggestion until reset. The printer dialog should use actual size. Label position counts from 1 at top left, across rows. Avery 5160 ID sheets always use Letter. Keep private keys and army-specific pages separate from opposing players.

Choose **Check selection** to count matched blind pairs and spare blinds before printing a full packet. The wide unit sticker includes faction and scenario side. The **Unit key** lists the stand and its blind in separate sheet / cutout columns. Count from the top left across each row. Select **Private blind key** alone for a paired list without stickers. Selecting both produces one key per force. Rosters, unit profiles and field notes share space within each force. A shared scenario briefing and Avery sticker stock start separately.

Print the calibration square first. Adjust printer offsets in millimeters, then save the named profile. Select a reprint scope for one sheet or cutout only. SVG contains blade paths for the displayed standee sheet or a numbered plain-paper token sheet. Preserve document size and positioning in cutter software. This is a cut template, not an optical registration file. Registration crosses are manual alignment aids. Offsets can clip edge artwork on preformatted stock.

### Checking print alignment

Select **Check sheets** beside Download PDF, or open **Print checks and label alignment** and select **Check selection** after moving pieces or changing printer offsets. Print a numbered proof on plain paper at 100% and hold it against the label stock. The proof respects the first unused label. Maps show sheet count and orientation for tiled PDFs.

### Booklet base sizes

For a replacement, use **Download scope** to find the unit ID or the original sheet/cutout such as 2/3. Check the selected piece before downloading at 100%. Paired blinds show their own position only. Reprints omit keys and markers. Keep the original sheet layout until finished.

Use booklet base sizes repacks the sheets for ten Antipodes profiles with explicit base exceptions. Enable Add Equal Blinds for matching sizes. Manually selected blinds retain their original footprints. Resized pieces include fold guides. The 50 × 100 mm pieces have a 5 mm white margin on each side of the artwork. Cut the outer border and print at 100%. Check the marker notices for missing wreck sizes.

### Keyboard placement

In Print → Sheets, tab to a standee. Arrow keys move it in small steps. Hold Shift for larger steps. Shift + Page Up or Shift + Page Down moves the selected copy to an adjacent sheet using the same placement rules as dropping on a page number. This can move other pieces. Run **Check selection** again after editing.

## Rules and scenarios

Antipodes entries are labeled. During play, the table’s units determine whether they appear in rules, saved lookups and volley options. Before a game the selected roster determines visibility.

Search Rules Reference by name or phrase. Accents are optional. Unit reference pages include ammunition and weapon rules alongside related field notes for carrying infantry, hitching vehicles and special transport rules. Check the cited edition for exceptions.

In Rules Reference, select a chart cell or enter S and T. Use physical dice in hit, confirmation and kill order. Skip automatic rolls. Select Fresh infantry squad only until the first kill. Enter variable strength separately for each hit and each Air-Filling miss. Reset volley clears all modifiers. Resolve different weapons and rear hits separately. The assistant covers common modifiers. Check the cited manual for special cases.

A failed game replacement keeps the current army and sheet placement. Confirm before replacing edited drafts or clearing pasted scenario text.

Search scenarios by title, force name, table dimensions (for example 72x48) or published terrain notes. Choose a table size to narrow results. In Play, sort saved snapshots by date within active and archived groups. Counts reflect matching snapshots, including multiple saves of the same game.

In Scenarios, copy a preset into the editor or enter one army per side. Automatic copy uses the matching side or the main force when it is the only force. Select a specific source to copy a different force and its point limit. Use 1–999 rounds, or leave the limit blank for open play. Put conditional endings in Objectives. Editing the draft clears its generated package. Save creates a new local entry. If another tab has changed the library, export the draft before reloading. A session-only draft needs to be saved again or exported before closing. Export to text creates a portable package for the same edition. Private notes are omitted unless selected. Local storage is shared by users of the same browser profile and is not encrypted. Maps are references to separate files. Start scenario loads the selected forces and opens the briefing.

### Tap to move

Turn on **Tap to move** above the print preview. Select a standee and tap blank paper to center it there, or tap another piece to move it aside. Change sheets with the page controls and choose **Place on this sheet** for automatic positioning. Cancel move leaves the layout unchanged. Turn the option off to drag again.

### Standee placement history

Use **Undo move** and **Redo move** beside the preview to recover up to 20 manual moves, including other pieces displaced by a drop. Moving between sheets resets reprint selection to the entire packet. Check the selection before downloading. Repacking, changing the roster or reloading clears move history.

### Quick lookup

Use Find or press / outside a text field to look up public rules, weapon profiles or published scenarios. Choose a category with an empty search to browse. Unit headings show faction and cost. More results moves focus to the first new result. Search returns to the field and Clear resets both filters. Close the dialog with Escape to return to your place. The lookup follows the scenario unit and Antipodes filters. Settings shows the shared build identifier for troubleshooting across the web and offline packages.

### Checking a kill roll

In Rules Reference, choose **Chart strength** and **Chart toughness** to read the base result without editing the volley. **Use in volley** and tapping a chart cell both transfer the grades and set second strength to **Same**. Check the adjusted threshold in the volley calculator.

### Defensive rolls

Select Protection only for the eligible dice in one activation. For Active, enter the 6+ confirmation first. Decoy uses the original hit threshold. Confirm each hit once. Enter Immortals saves after all kill dice. Each ++ hit permits only one save. The calculator does not spend charges or change the private game roster.

### Using original scenario PDFs

Open Private view and reveal orders. Select the original 0.9.8 Scenario Compendium or, for Bauza, Group Demo Packet under Open original handout. Only the chosen side’s page is displayed. Closing Private view removes it. The exact PDF edition is checked locally to avoid displaying an unrelated page.

For Hackensack, Hill 9, Dowager, Ghent or Hunting the Beast select **Open map**, choose Buildable or Canonical, then load the original Compendium. Choose the playable half for Ghent. Map backgrounds are raster images at about 38 pixels per tabletop inch. Added terrain remains editable. Plotter, tiled, SVG and PNG exports include the background. Reattach it after loading a project or reimporting a map. Tabchak, Zarój, Manoel and Bauza start with blank tables at published dimensions. Use the original diagrams for terrain and deployment. Tracing overlays are excluded from exports. If the output review says **No booklet image**, check the dimensions and load the supported PDF before printing.

For Bauza agree on Don versus Reunión before setup. The list uses Don. The 28-page Group Demo Packet identifies Xinete’s aircraft as Reunión on page 22. For Sandpiper agree on rider capacity before play. The printed airborne permission gives no numerical limit.

<a id="game-assistant"></a>

## Play

For any of the nine presets, choose Guided under Table and players. Complete the suggested step to see the next one. Open **All setup checks** to work out of order or correct a check. At Initiative, enter rolls in the open panel. Confirm the player and seat before revealing orders. The checklist stays available through first-round Initiative. Submit dice before changing the checklist. When deployment initiative is required, roll again for round one. Scripted deployments follow the guide instead. Bauza keeps Blue initiative and uses manual team turns. Checking a step never rolls dice, moves pieces or advances the phase.

In any mode, choose Private view beside a player, pass the device, then select Show my orders for that side’s scenario handout summary. Choose Hide and return before passing it back.

Start a scenario or open Game setup and saves to copy the current builder list. Choose Standard for a shared scoreboard, Guided for phase reminders or Advanced for private piece tracking. A single unassigned list belongs to Blue. Set initiative after rolling at the table. Pass turn advances to the next player in initiative order, while Next advances the phase. All nine presets offer objective prompts. Players confirm the result and award points manually.

Rapid repeated taps on the same spot in the phase and pass controls count once. Check the active seat and phase after a handoff. Undo and redo cover the latest 100 table actions. Clocks, setup and private edits are independent. Restore a checkpoint to recover all fields. Use one tab per game. If another tab changes the save, export your local game privately before reloading. Simultaneous edits are not merged. Reloading resumes the saved table with clocks paused. Each edition stores one checkpoint and one current game in this browser. **Replace checkpoint** asks before overwriting the recovery copy. If another tab changes it during confirmation, review that copy before trying again.

Use fullscreen when passing the device. Private views protect against accidental display only. Anyone with the device can open either view. Builder, Scenarios, Print → Sheets and exported game saves can disclose both forces. A blind ID refers to the sheet and cutout at game start. Repacking later does not update that assignment.

The turn strip shows the round, phase and active seat. Use **Pass turn to** to change players or the phase button to move everyone forward. Support through Close combat offer a shortcut to the current player’s private handoff. Fire and Close combat also offer **Open volley**.

At Objective, check both scores and any pending actions. Choose a result and **End game**, or start the next round. Undo reopens a game ended in error. The round limit is advisory.

### Game Night and Teaching

Start or resume a game and choose Game Night for the shared scoreboard. It shows the phase, round, active player, initiative, clocks and one score per team. Pass turn names the next player. The phase button advances the whole table. Undo reverses the last action. These actions and score corrections use the same game history as the regular dashboard. Use Toggle fullscreen and Keep awake where supported.

Teaching adds a short explanation, a question for the table and a manual reference. Use it with or without Game Night. Choose **Rules & dice** to stay at the table. During Fire and Close combat the panel opens on Volley. In other phases it starts on Rules. Use Kill table to check grades and **Use in volley** to apply them. **Back to table** closes the panel. The same calculator is available in Rules Reference. Only the full workspace includes army profiles.

Choose Exit Game Night to resolve scenario events or open private orders. Stop screen sharing before leaving the scoreboard. Display choices do not restrict access to other workspaces. Player names, scenario titles and results are public. Reloading the app starts in the regular view.

At the next round, control selections, Fire turn counters and tripwire checks reset. Objective and reinforcement notes remain. When a game ends in the Objective Phase, the public summary includes the current control selections. It also includes recorded road totals for Beast or Pennant, shot-caller and Man-at-Arms status for Manoel. Blank road totals stay unreported. Review the summary before sharing. Check older saves against the table if a previous version carried selections forward.

### Shared screens

Use the workspace selector on narrow screens. Home links back to the current game and saved map. In Rules Reference during a game, select Show builder list before searching profiles. Returning to Rules Reference hides the list again. Keep the device with the game runner when viewing private information.

**Passing the tablet** — Select Hide and return before handing the device to another player. The button stays at the top of long private rosters.

### Multiplayer tables

Choose Play → Game setup and saves → Start empty table for separate armies. Alternatively start with a scenario or builder list. In Table setup, name the initial Blue and Gray players and add teammates. Up to 64 players share two sides. Each player has a clock, a turn and a private roster. Scores and orders belong to the side.

Use Private view → Show my orders → Import my army during setup. Load one force as text or JSON, check the preview and choose Replace my pieces. Imported pieces use local IDs. Enter printed blind assignments manually in Advanced mode. For a combined builder list, open a piece in its owner's private view and assign it to a teammate to retain the printed ID. Neither action changes Armies. Save a checkpoint before making private changes.

Enter physical initiative results in the order panel. Only tied players roll again. Set initiative moves a player to the front for manual corrections or scenario exceptions. Advancing to another phase restores the first player. Finish tie resolution before changing the dashboard. Unsubmitted rolls are temporary.

### Private command tracking

Choose Private view and Show my orders. Teammates share balances. In Advanced mode mark casualties before advancing to Support. The preview updates as you mark casualties or restore units. It includes numeric C ratings, Mandate and acting command. Losing the last recorded TACOM triggers a private reminder in open and custom games. Check the scenario before declaring a result. On first entering Support the app allocates fresh pools. Unspent tokens expire. Reopening the same round preserves its spending.

Use Mission or Close-in fire in Support and Move or Pass in Maneuver. Withdrawing a mission does not refund it. Advancing a phase or passing the device never charges tokens. Resolve eligibility and TACOM activation at the table. Use Correct remaining for manual totals, missing ratings and unusual units. Undo and redo inside the dialog affect only the chosen pool. Public Undo controls table events independently. Older mid-round saves need initialization and a check of already spent tokens.

Tabchak separates Blue commands until and after insertion. At Zarój record arrivals and mark only deployed Node Teams lost. At Manoel report cleared shot-callers and the Man-at-Arms status. At Hunting the Beast keep an exited Razorback-MC alive. Bauza counts Maneuver team turns and leaves Fire unlimited. Keep exported saves and backups private because they include balances.

**New Constitution Army** — In Advanced mode open Transport and TACOM checks during Support. Only one Sergeant at Arms may substitute across the side when no TACOM survives. Paid District Captain deputies cannot call missions.

### Sinh Lam Ta command

The army builder and private command panel show contributions from Mandate separately from fixed ratings. For a living Witness with protected TACOMs and a higher surviving Mandate, confirm the combined estimate before Support. Use the private correction control if the table rules differently.

### Mission schedule

During Support open Private view, enter a mission and caller beside the correct pool and press Mission −1 once. A blank name spends a token without scheduling. Add the target after declaration. Withdraw keeps the charge. Undoing the payment removes the linked call. Calls remain visible to teammates only in the private view. Check TACOM eligibility and resolve dice at the table.

During Fire open the caller’s private view on their turn, enter the effective time to target and select Fire mission. Track attack records other delayed weapons without spending command. Pass turn once per player turn. Only the incoming player’s existing timers advance. A zero lands immediately. Resolve remaining attacks in landing order before Maneuver. Equal times are simultaneous. The app does not resolve damage or move unfinished attacks into another round. Reopen attack corrects a resolution independently of public turn undo.

### Private logistics and results

Private view shows up to 40 unit cards per page. **Find my unit or blind** searches your entire roster. Use **Find piece** from anywhere in your private view. Enter a sheet and cutout as **1/2** or **1 / 2**. Filter by **Duplicate blind IDs**, **Revealed** or **Concealed**. Duplicate checks cover this player’s entire roster. **Clear search** resets both filters. Closing the private view discards your search.

In Advanced mode open Private view, Show my orders, then Transport and TACOM checks. Choose two pieces from your own roster and choose **Embark** for interior seats, **Desant** for exterior riders or **Hitch** for towing. The private report checks each capacity separately. It flags forbidden combinations and shows firing exceptions. The Sandpiper allows exterior riders, but its profile gives no separate numeric limit. Agree on capacity at the table. Detach removes the selected passenger or vehicle from its parent. Assigning a linked piece to a teammate during setup transfers the entire group. Existing transport notes remain independent. Older builds cannot open a game containing Desant links. Detach exterior riders before transferring to an older build.

The army estimate assumes interior spaces are available to infantry. In the private view, link a passenger using a Cuttle seat to the towing unit. Link a vehicle aboard Sandshell directly to the ship. The report applies these changes as you assign pieces.

Seat totals use the printed profile. Resolve depletion, casualties, external riders, arc restrictions, exceptional carriers and actual hitch eligibility at the table. At Support, update pins manually and check each TACOM that called a mission. These private changes are independent of public undo. Record Result to display a copyable summary of the public scores, players, objective notes and time.

### Finding a blind during play

In Advanced mode, filter private pieces by Ready, Spent, Pinned, Casualties or Transport links. Ready and Spent refer to the current phase. Transport links includes carriers and their passengers or tow loads.

Open **Show my orders** and use **Find my unit or blind**. Search by ID, unit name or sheet / cutout position. New games built from paired sheets use the unit ID printed on the blind. Older saves keep their original entries. In Advanced mode, edit **Blind ID** to match a physical label. Duplicate warnings apply to your own pieces.

### Session library

Use Play → Session library to save a named private snapshot. The library opens with up to 20 entries per group. Search covers all snapshots, including older entries. Enter another name before Duplicate. Open copy replaces the working table after confirmation and starts paused. Save further progress under a new name. Archive hides a snapshot from the active list. Unarchive or permanently delete it from the archived list. The working game and checkpoint remain separate.

The private edition backup includes all snapshots and their schedules. Export private save includes only the working game. Keep both files with the game runner. A full browser store can prevent new snapshots. Export before removing archived games.

### Reviewing a game

After recording a result, choose **Save for replay** outside Game Night. Confirm the name and choose **Save snapshot**. Keep this private.

Choose **Play again** on a finished snapshot for a fresh two-side game using the final roster, printed IDs, briefing and round limit. Review reserves and enter players and orders again. To preserve an exact custom starting setup, save a named snapshot before play and use **Open copy**.

Record the result and save a named snapshot. In Session library, filter by Finished and select Review result to copy or download a text recap without loading the private save. Search matches a session name, scenario or player. Scores are recorded when leaving Objective and show the last 1,000 completed rounds. Older saves have no retrospective score records.

During setup, open Private view and choose Transfer my roster. Select a teammate and confirm with a second press. All your pieces and private unit notes move together. Your seat and clock stay in place.

### Keyboard play

After a score or turn change, focus stays on the action you used. When Undo or Redo runs out of history, focus switches to the reverse action. The public status message includes the round, phase, active player or result, and both scores.

**Keyboard navigation** — Use Skip to workspace to bypass navigation. Go to print sheets moves focus to the preview section. Expand Related rules inside a unit profile to check a rule without leaving the catalog.

<a id="map-workshop"></a>

## Maps

Select terrain to see its center beside the map. West, East, North and South move the selection by one snap interval, or ⅛ inch when snapping is off. Each tap moves the entire same-layer group and can be undone. Locked pieces prevent group movement. Choose **Edit selection** for detailed changes or **Back to map** to return.

Choose table dimensions in inches or millimeters. Coordinates start at the top left of the playable area. Add an oval or rectangle, move it by dragging or editing the center coordinates, and set its height using the permitted values. FM 1-8X Appendix D supplies height and cover. Colors are illustrative. Check structure footprints and scenario deployment restrictions at the table.

Print plotter PDFs at 100%. The default 72 × 48 inch play area requires 74 × 50 inches of paper including margins. Extra deployment depth extends both ends. Letter and A4 choose the orientation with fewer tiles. Trim at registration marks and match the quarter-inch overlap. Verify the one-inch bar before assembling.

Save Project JSON to preserve both sides. SVG and PDF embed the visible map data for reimport. Opening one reconstructs the embedded project, so outside graphical edits are ignored. PNG exports just the playable field, capped at 8192 pixels per side and 32 megapixels. Keep a project file for editing. The browser retains one working map and one revision checkpoint per edition.

### Tracing and conversion

Under Maps, open Trace a reference or convert a PDF. Load a page, SVG, PNG, JPEG or WebP. Select the page and adjust rotation, zoom, opacity and offsets. The image stays local and is excluded from project and print files. Use a known distance to set scale. Pick a terrain type, choose Trace polygon, tap the outline and finish. Use a small snap interval or zero for fine detail. A trace accepts 3–256 points. Select Legend to print a separate Letter terrain key for visible layers.

Save vector SVG preserves supported PDF paths at the page’s physical size. For pages using unsupported operators such as text or images, Save raster SVG embeds a rendered PNG. Inspect the result before printing, especially for unusual fonts and large scans. Imported references do not become editable terrain automatically.

### Scenario tables and editing tools

In Scenarios, choose a published preset and create a blank table to load its playable dimensions and page reference. Load the indicated map separately as a tracing reference. The custom scenario editor can copy the saved table name, revision and size into a draft. Share the actual map separately.

Stamp terrain repeats the current settings at each tap. The grid shows snap intervals, skipping lines when very dense. Give pieces the same group name and visibility to move them together. Select a member as the alignment anchor. A locked member or out-of-bounds destination prevents the entire move. Red highlights the selection and blue outlines other group members. Neither appears in exports.

Drag the sight ruler to list visible terrain crossed, height and entry distance from the starting point. Use the rules to resolve visibility. The ruler uses drawn boundaries, including polygon approximations for ovals.

### Editable vector terrain

Load an SVG or a supported vector PDF page in the tracing panel. Set rotation, zoom and offsets first. Automatic matching uses the Workshop palette. For other maps, select a source fill and a terrain class. Each import adds a single undoable batch to the currently selected visibility layer. Assign building heights after import. Check the result against the source, especially when it uses CSS, clipping, masks or nonstandard aspect ratios.

Conversion handles filled rectangles, polygons, circles, ellipses and simple closed paths. Curves become sampled polygons. Open paths, compound paths, rounded rectangles, unsupported shapes and pieces extending outside the board require manual tracing. The reference overlay remains separate.

### Checking scenario entry points

Create a blank table from Scenarios and open Check deployment entry. Enter the group's initial point in inches from the top left. Published edges and distance limits are checked before movement. Diagram-only placements, unit footprints, reserves and special exceptions remain manual. The scenario association survives renaming, saving and reopening the project. Existing unlinked maps remain unlinked.

### Saved maps and terrain stamps

Use **Fit width** to fill the available space or **Fit table** to see the whole battlefield. On wide screens **Full width** moves the inspector below the map. **Terrain tools** jumps to the inspector. Zoom up to 300% and switch on **Pan** to scroll without editing. Switch Pan off to edit again. Preview zoom leaves print scale unchanged.

Under **Maps and stamps**, choose **Save map with army** to keep the current force and applied map together in a named private setup. **Open map and army** replaces both after confirmation and repacks the sheets. Map undo only affects the map. To keep the current army, use **Open map or place stamp** instead. The backup summary lists the number of maps with armies. Setups travel in full backups and exclude temporary scenario links, printed IDs, active games and reference files.

Apply edits first, then open Maps and stamps. Save a named copy for each version you want to keep. Autosave updates the working map only. Opening a copy starts in Public view. Backups include saved copies and all private layers. Reference images stay separate.

Select a piece and save a stamp to reuse its geometry and terrain settings. Set center X and Y before placing it on the visible layer. Use Stamp terrain for repeated placement. To reshape a traced piece, select an unlocked polygon, expand Edit polygon points and move, insert or remove a point. Undo reverses individual edits.

For a published scenario table, open Check deployment entry and turn on the entry guide. Tap near an edge to snap the point to it. Pink guides stay in the editor. To print red ticks, choose the edge and distance in Table size and print guides and apply dimensions.

### Measured deployment guides

Open **Check deployment entry** on a scenario map. Use the marked road or river limits from your table. Enter inches from the west for horizontal edges or from the north for the west edge. Tabchak uses the selected Gray entry point to show a 28-inch exclusion for Blue group 1. Verify the nearest point of the structure. The guide stays out of exports.

### Drawing a polygon by measurement

Choose **Trace polygon**. Enter X from the west and Y from the north in the current table units, then select **Add point**. Typed positions bypass the snap grid. Tap the map to mix in snapped points. **Finish polygon** joins the last point to the first.

## Storage and backups

### Hosted offline access

Open Settings and choose **Save for offline use** while connected. Keep the tab open until the header shows **Offline ready**. Retry interrupted downloads in the same browser profile to reuse verified artwork. If a saved image or the PDF reader fails, connect and choose **Repair download**. The app verifies stored artwork and reader files locally and fetches replacements for missing or damaged ones. Keep the tab open until **Offline ready** appears. Installation is optional. Browsers with an install prompt show **Install app**. Other browsers may provide an installation command in their menus.

Use **Pause download** to interrupt a save or repair. **Resume download** verifies cached assets and fetches missing or damaged files. If you reopen the site and see **Incomplete**, resume or choose **Remove offline files** to free space. Saved armies, games and maps remain in the browser. Wait for **Offline ready** before disconnecting. If storage fills, back up important data before freeing space.

The service worker handles only this directory’s app page, icons, manifest, artwork and PDF reader files. Save updates when convenient. The current table stays open until you reload. Browser storage can be evicted, so keep the standalone HTML for venues with unreliable connections. Removing the offline download leaves local projects intact. Clearing browser site data removes both.

The hosted site requires a secure origin or localhost. Serve sw.js as JavaScript and allow same-origin workers and Cache Storage. Deploy the complete Web ZIP together. PDF map and booklet imports load their reader on first use. Save for offline use includes it. For an offline installation from before this change, remove the old offline download in Settings while connected, close the app, reopen it and save again. Every deployment must include version.json, pack.json and the web manifest. The standalone HTML does not register a service worker.

### Backup and recovery

Under Settings, choose **Download private backup** to move saved data for the selected rules edition to another browser or device. This JSON includes both sides’ private orders, blind assignments and hidden terrain. Keep it with the game runner. The checksum detects accidental changes and provides no encryption or proof of origin.

Save drafts before exporting. Temporary print arrangements, token selections, reference images and cached application files are excluded. Keep the standalone HTML separately. The backup includes saved army revisions and collection counts, the current roster, scenarios, map and game with their checkpoints, rule bookmarks and recent entries, printer settings and appearance preferences.

Under **Choose a backup to check**, select the file. Review the validated contents before restoring. **Restore and reload** replaces the active set after confirmation. Close other tabs first. Restoring needs enough browser storage for both sets. If staging fails the current data stays active. **Switch to previous data** swaps the active and previous saved sets. A later import replaces the previous recovery option. Clearing site data removes both sets.

**If a snapshot fails to save**, keep the game open and export a private save before freeing space. Archiving a snapshot keeps it in storage. Back up the library before deleting archived copies.

**If a game fails to save** — Keep the tab open. Use Export private save in Play and keep the file private. Retry save after restoring storage access. Closing or refreshing the page can lose changes.

## Project documentation

**TACOM 198X** is the unofficial Firelock 198X tool formerly called Firelock Companion. The repository, package filenames and storage keys retain their original names. Existing links and saves remain in place. See [decisions and delivery status](DESIGN_DECISIONS.md) and [original scope](SCOPE.md).

[Progress](PROGRESS.md) · [Roadmap](ROADMAP.md) · [Design system](DESIGN_SYSTEM.md) · [Decisions](DESIGN_DECISIONS.md)

[Feature parity](FEATURE_PARITY.md) · [Architecture](ARCHITECTURE.md) · [Game data](GAME_DATA.md) · [Testing](TESTING.md) · [Changes](CHANGELOG.md)

Use baseline/v8.7 for historical comparison, develop for integration and main for stable revisions. Keep exported game saves and private backups private.

The builder release and game rules version are independent. Both packages use the same scripts, styles, roster and print geometry. Players need only a browser. Extract the offline HTML before opening it. The Pages workflow builds the hosted Web ZIP from the shared source and deploys its complete contents at the public site URL above. For other HTTPS hosts, deploy the entire extracted Web ZIP atomically, keep the supplied file names, and disable HTML rewriting or script injection because the download verifies the page checksum.

**Fresh checkout** — Run `python verify.py` with Python 3.10+ and Node 18+. For release verification use `python verify.py --release` with Chrome or Chromium and Firefox on PATH. For a build alone run `python prepare.py` followed by `python build.py`. The ZIPs appear in dist/. Players only need a browser. The first Git checkout build retrieves checksum-pinned PDF.js 5.6.205 from the npm registry. Source ZIPs include this cache and can rebuild offline with Python.

The source ZIP ships with artwork expanded and needs only `python build.py --offline`. The source ZIP includes the linked documentation and browser probes. Run the full verification workflow from a Git checkout.

## Build and verify

These commands are for an extracted source ZIP with its bundled .pdfjs folder. Use Python 3.10 or later. A fresh Git checkout needs the preparation steps above. The optional regression suite uses Node 18 or later.

    python build.py --offline
    python -m zipfile -e dist/Firelock_Builder_v11_1_1-dev_Web.zip check
    python -m zipfile -e dist/Firelock_Builder_v11_1_1-dev_Offline.zip check
    node test.cjs check/index.html
    node test.cjs check/Firelock_Builder_v11_1_1-dev_Offline.html

The build writes Web, Offline and Source ZIPs. Output names follow the builder version. Edit the sources here and rebuild. Never patch generated HTML. The suite runs packaged scripts with a simulated DOM and parses real PDF output. Before publishing, also check native pointer dragging, keyboard movement, downloaded filenames, browser storage and a 100% scale physical print in target browsers. Check the offline file with networking disabled.

## Updating the game

1. Register a ruleset in data/game.json before changing the default version. See GAME_DATA.md. Increment builder for application releases. Historical sheet names describe the actual source book.
2. Register each army under the applicable ruleset in game.json with a unique prefix, filter visibility and expansion flag. Reserve B for blinds and BL and GR for scenario sides. Copy an existing army file under data using the lowercase faction name with spaces replaced by hyphens. Set the exact faction name on every entry. Preserve IDs across releases and avoid colons because saved lists use side:id keys.
3. Use 40 or 60 mm bases. Face height is 40 mm. Supply artUrl and thumbUrl or paired booklet and alternate objects with both URLs. Store JPEGs under assets with the first 24 lowercase hex digits of their SHA-256 digest as the filename plus .jpg. Use the Python expression hashlib.sha256(path.read_bytes()).hexdigest()[:24] with a pathlib.Path. Only referenced assets ship.
4. Update blue and gray unit quantities, notes and points in data/presets.json. Update faction tokens and common print resources in data/resources.json. Rebuild and test. If retiring an ID, add its migration in readState before looking up saved entries.
5. Check that any new mechanics have corresponding logic and tests. A version change alone does not implement rules changes.

## Code guide

- build.py validates references and checksums, orders scripts and packages the two asset strategies. vendor/pdf-lib.js is the bundled PDF dependency.
- src/roster.js owns catalog normalization, IDs, saved selections and state. catalog.js and scenarios.js handle selection. startup.js binds controls and view navigation. index.html and style.css define the interface.
- layout.js is independent of browser controls. It uses points from the upper left. Straight rows prioritize aligned cuts. Condensed mode also tries free rectangles and ranks by page count, cut edges and faction runs. preview.js handles navigation, snapping and displacement.
- assets.js resolves artwork. pdf.js handles PDF coordinates, keys and labels. token-picker.js manages selections and imports. token-print.js defines label stock and draws token pages. download.js snapshots active pages and handles browser downloads.
- Add view code before startup in MODULES. Keep new tools separate from standee packing and reuse the existing view switch.
