# TACOM 198X development index

Use [AGENTS.md](AGENTS.md) automatically. Integrate on develop only. [Development preview](https://senesar.github.io/Firelock-Companion/development/).

## Active queue · UI review 10

- Next batch · Active Play, Game Night and turn summaries. Check long player names, scrolling, touch targets and wrapping together. Preserve private handoffs and keep current actions reachable at 320 px, tablet widths and 200% text.
- Start with src/dashboard.js, src/game-night.js and src/style.css. Use the [workspace lookup](TESTING.md#workspace-lookup), Play rows in FEATURE_PARITY.md and D05, D07, D11. Include the relevant mobile cases in browser_smoke.py before combined verification.
- Defer new keyboard navigation and Army background artwork. Physical devices, assistive technology and print remain unverified. No production approval.

## Delivery and evidence

- Use [milestone delivery](TESTING.md#milestone-delivery) with automatic route selection, UI auditing and [efficiency reporting](TESTING.md#efficiency-tools). Review the next application batch before adding more tooling. Latest locally confirmed develop SHA is in `check/verified-develop` after delivery. On a fresh checkout consult [successful develop runs](https://github.com/Senesar/Firelock-Companion/actions/workflows/verify.yml?query=branch%3Adevelop+is%3Asuccess). Compare to the fetched SHA before assuming verification.
- Last verified app batch · [Play and Scenarios #155](https://github.com/Senesar/Firelock-Companion/pull/155) at `a1214ab`. See [feature evidence](FEATURE_PARITY.md) for completed work and [roadmap](ROADMAP.md) for backlog. Replace this queue once per milestone. Keep historical detail out of the index.
