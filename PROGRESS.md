# TACOM 198X development index

Use [AGENTS.md](AGENTS.md) automatically. Integrate on develop only. [Development preview](https://senesar.github.io/Firelock-Companion/development/).

## Active queue · UI review 10

- [Active Play and Game Night](FEATURE_PARITY.md#active-play-and-game-night) cover phase priority, handoff, long names, clocks, public objectives, scores and history controls. Verify gesture comfort and handoff with a group on a physical tablet.
- [Interface consistency](FEATURE_PARITY.md#interface-consistency) covers inline rules, responsive headings, empty results and confirmations.
- Next batch · Milestone 3 · Validate Hackensack end to end from scenario selection and force setup through live play, save and resume, scoring and game end. Record rule discrepancies separately.
- Defer new keyboard navigation and Army background artwork. Physical devices, assistive technology and print remain unverified. No production approval.

## Delivery and evidence

- Use [milestone delivery](TESTING.md#milestone-delivery) with automatic route selection, UI auditing and [efficiency reporting](TESTING.md#efficiency-tools). Review the next application batch before adding more tooling. Latest locally confirmed develop SHA is in `check/verified-develop` after delivery. On a fresh checkout consult [successful develop runs](https://github.com/Senesar/Firelock-Companion/actions/workflows/verify.yml?query=branch%3Adevelop+is%3Asuccess). Compare to the fetched SHA before assuming verification.
- Last verified app batch · [Active Play and Game Night #158](https://github.com/Senesar/Firelock-Companion/pull/158) at `cbcd366f`. See [feature evidence](FEATURE_PARITY.md) for completed work and [roadmap](ROADMAP.md) for backlog. Replace this queue once per milestone. Keep historical detail out of the index.
