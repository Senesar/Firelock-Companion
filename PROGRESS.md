# TACOM 198X development index

Use [AGENTS.md](AGENTS.md) automatically. Integrate on develop only. [Development preview](https://senesar.github.io/Firelock-Companion/development/).

## Active queue · Builder 11.1

- 11.1 release preparation · Preserve the verified RC1 application code. Verify the final build identity before promotion. Review [candidate evidence](AUDIT.md#builder-111-rc1) and record [acceptance](TESTING.md#builder-111-rc1-acceptance) separately from earlier builds.
- Keep archived RC3 separate. Initial physical feedback is positive. See [RC3 acceptance](TESTING.md#rc3-acceptance-record). Record defects against the Settings fingerprint. Compare outstanding errata, source sheets and map files when supplied. Keep unresolved rules advisory.
- Defer new keyboard navigation. Verify new Army, scenario and replay workflows on physical devices. Assistive technology remains pending. Production promotion requires separate owner authorization.

## Delivery and evidence

- Use [milestone delivery](TESTING.md#milestone-delivery) with automatic route selection, UI auditing and [efficiency reporting](TESTING.md#efficiency-tools). Review the next application batch before adding more tooling. Latest locally confirmed develop SHA is in `check/verified-develop` after delivery. On a fresh checkout consult [successful develop runs](https://github.com/Senesar/Firelock-Companion/actions/workflows/verify.yml?query=branch%3Adevelop+is%3Asuccess). Compare to the fetched SHA before assuming verification.
- Last verified app batch · [Live play and offline recovery #166](https://github.com/Senesar/Firelock-Companion/pull/166) at `82141b2e`. See [feature evidence](FEATURE_PARITY.md) for completed work and [roadmap](ROADMAP.md) for backlog. Replace this queue once per milestone. Keep historical detail out of the index.
