# TACOM 198X development index

Use [AGENTS.md](AGENTS.md) automatically. Integrate on develop only. [Development preview](https://senesar.github.io/Firelock-Companion/development/).

## Active queue · Builder 11.2-rc1

- [75–80 review](UI_REVIEW.md#rc1-workflow-review) complete against develop 1ce53ff2. [Production 11.1.1](https://github.com/Senesar/Firelock-Companion/releases/tag/v11.1.1) stays at 9ca37e19.
- **81** Fix stale point limits in Print after army edits. Check related inputs and protect sheet IDs. See the [reproduction](UI_REVIEW.md#rc1-workflow-review).
- **82** Assess the corrected candidate against the [release checks](ROADMAP.md#open-checks). No production approval. Maps and campaigns remain deferred.

## Previous work

- [60–74 · Army preparation through RC1](ROADMAP.md#builder-112--prepare-for-game-night).

- [Builder 11.1](https://github.com/Senesar/Firelock-Companion/releases/tag/v11.1) shipped at 45738b75, fingerprint 225b0bf82134. The owner accepted the remaining physical checks as limitations. Keep future changes on develop unless separately authorized.
- Phase IV · Scenario detachment, release housekeeping and PR verification recovery. See [maintenance evidence](FEATURE_PARITY.md#phase-iv).
- [44–45](FEATURE_PARITY.md#saved-army-readiness) · Check saved revisions against the collection and sort the library.
- [46–47](FEATURE_PARITY.md#history-and-discovery) · Snapshot history and scenario search.
- [48–49](FEATURE_PARITY.md#map-preparation) · Paired setups and map sizing.
- [50–51](FEATURE_PARITY.md#workspace-layout) · Reference layout, live table controls and print preview.
- [52–55](FEATURE_PARITY.md#development-readiness) · Development readiness review. [RC1 testing](TESTING.md#builder-1111-rc1-acceptance).
- [56–59](FEATURE_PARITY.md#builder-1111-release) · 11.1.1 shipped. Its approval covered that release only. Future work stays on develop.
- Keep [A02–A04](AUDIT.md) advisory and four missing map sources pending. Physical tablet, printer, assistive technology and map checks remain open. Defer new keyboard navigation.

## Delivery and evidence

Use [milestone delivery](TESTING.md#milestone-delivery). Compare `check/verified-develop` with the fetched revision or consult [develop runs](https://github.com/Senesar/Firelock-Companion/actions/workflows/verify.yml?query=branch%3Adevelop+is%3Asuccess). Keep [efficiency measurements](TESTING.md#efficiency-tools) local and record evidence once.
