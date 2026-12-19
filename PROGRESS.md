# Development handoff

Mission events on feature/mission-events after PR 18. Run python verify.py. All nine scenarios now include objective prompts. Search locations stay on the map. Players adjudicate TACOM losses, movements and final results. No deployment.

Scenario scoring on feature/scenario-scoring after PR 17. Run python verify.py. Public reports only. Road totals require Save road totals. Other victory routes and final results remain manual. No deployment.

Objective checks on feature/objective-checks after PR 16. Run python verify.py. Hackensack, Hill 9 and Ghent use public reports. Missing reports break streaks. TACOM losses, VP and results remain manual. No deployment.

Reinforcement prompts on feature/reinforcements after PR 15. Run python verify.py. Tabchak and Zarój use public event input and manual dice. Existing saves without a mission ID retain manual notes. Other scenarios remain manual. No deployment.

Multiplayer follow-up on feature/multiplayer after PR 12. Run python verify.py. Extra players share team orders and points with separate clocks and roster ownership. Imported forces use local IDs. Scenario trigger automation and physical testing remain open. No deployment.

Tablet review on feature/tablet-review from merged PR 11. Run python verify.py. The hosted cache probe now exercises phone, tablet and desktop widths and synthetic touch. Verify on physical tablets before release. No deployment.

Backup and recovery on feature/backups from merged PR 10. Run python verify.py. Storage tests cover validation, revisions, checkpoints, interrupted restores and stale writes. Browser checks restore and switch back across reloads. No deployment. Keep physical tablet tests and cross-edition migrations open.

Hosted offline access on feature/offline-web from merged PR 9. Run python verify.py. The browser probe exercises full downloads and navigation with the server returning 503. Verify installation on actual tablets and hosting without HTML rewriting. No deployment.

10.0 vector follow-up on feature/v10-vector after PR 8. Includes shape conversion and entry point checks for linked templates. Run python verify.py. Check browser results for skips. Chrome and Firefox were unavailable locally. Confirm actual published maps and physical scale before release. No deployment.

10.0 table tools on feature/v10-table-tools after PR 7. Includes scenario-sized templates and references, group operations, stamp placement, grid and geometric sight ruler. Run python verify.py. No deployment.

10.0 tracing follow-up on feature/v10-tracing from merged PR 6. External PDF and image overlays, compatible path conversion, polygon tracing and a separate legend are implemented. Verify real-browser module loading and touch input. The renderer is pinned in pdf_assets.py. Run python verify.py. No deployment.

10.0 on feature/v10-maps from merged PR 5. Run python verify.py. No deployment. Workshop SVG and PDF imports require embedded map data.

9.4 on feature/v9-assistant based on merged PR 4. Run python verify.py. No deployment. The assistant supports two sides with manual scenario adjudication. Automated scenario triggers remain open. Verify fullscreen, privacy, clock persistence and speech in a real browser.

Both builds share combat, reference and mission modules. The index covers selected core rules and links to existing army profiles. Remaining work includes faction-specific exceptions, additional special abilities, any supplied errata and scenario-specific private instructions. Reunión still lacks a verified separate profile. Maps are manual references only. Confirm with real browsers and printers. Keep the 9.2 physical calibration and tablet checks open.
Netlify is configured to use the existing Python build and serve only the extracted web package from `dist/netlify`. The offline and source ZIPs stay outside the publish directory.

Next milestone is 9.0. Start with version-aware data access and compatibility fixtures, then responsive navigation and theme controls. Keep 8.7 selections readable. No new game features have shipped. Use ROADMAP.md for the agreed scope. Rules and faction booklets must be verified before implementing costs or mechanics.
