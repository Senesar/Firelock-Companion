# Project handoff

Current application is 8.7, rules 0.9.8. The baseline branch preserves the original editable project with a separate artwork restoration step. Use python verify.py on develop. The original source ZIP rebuilt byte for byte during import. Both simulated browser suites passed. Native browser, mobile and physical printer checks remain open.

Netlify is configured to use the existing Python build and serve only the extracted web package from `dist/netlify`. The offline and source ZIPs stay outside the publish directory.

Next milestone is 9.0. Start with version-aware data access and compatibility fixtures, then responsive navigation and theme controls. Keep 8.7 selections readable. No new game features have shipped. Use ROADMAP.md for the agreed scope. Rules and faction booklets must be verified before implementing costs or mechanics.
