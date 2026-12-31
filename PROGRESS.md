# TACOM 198X development index

Use [AGENTS.md](AGENTS.md) automatically. Integrate on develop only. [Development preview](https://senesar.github.io/Firelock-Companion/development/).

## Active queue · Stabilization after RC1

- [Milestones 13–16](FEATURE_PARITY.md#first-game-and-recovery) cover the first-game path, safe checkpoint replacement, library loading and responsive save controls. The packaged RC1 at `a9e1240` predates these changes. Distinguish the development preview by its Settings fingerprint. RC2 remains separate.

- [Milestones 6–12](AUDIT.md#develop-release-review) cover Army, Print, Scenarios, Reference, Maps, large saves and compatibility. See [Hackensack](FEATURE_PARITY.md#hackensack-and-recovery) for the end-to-end rehearsal.
- Next · Complete the [RC1 acceptance record](TESTING.md#rc1-acceptance-record). Keep rules at 0.9.8. Compare outstanding source sheets, errata and remaining map files when supplied. Rehearse [physical checks](TESTING.md#hackensack-rehearsal) with printed blinds and a tablet. Keep unresolved rules advisory.
- Defer new keyboard navigation and Army background artwork. Physical devices, assistive technology and print remain unverified. No production approval.

## Delivery and evidence

- Use [milestone delivery](TESTING.md#milestone-delivery) with automatic route selection, UI auditing and [efficiency reporting](TESTING.md#efficiency-tools). Review the next application batch before adding more tooling. Latest locally confirmed develop SHA is in `check/verified-develop` after delivery. On a fresh checkout consult [successful develop runs](https://github.com/Senesar/Firelock-Companion/actions/workflows/verify.yml?query=branch%3Adevelop+is%3Asuccess). Compare to the fetched SHA before assuming verification.
- Last verified app batch · [Builder 11.0-rc1 #163](https://github.com/Senesar/Firelock-Companion/pull/163) at `a9e1240`. See [feature evidence](FEATURE_PARITY.md) for completed work and [roadmap](ROADMAP.md) for backlog. Replace this queue once per milestone. Keep historical detail out of the index.
