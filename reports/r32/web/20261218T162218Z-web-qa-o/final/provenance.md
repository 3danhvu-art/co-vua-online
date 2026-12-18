# Provenance and isolation

- Coordinator and starting `reports/gate01`: `44c5bfd4eee678dc72c8ff68023de2a7cd399f11`, tree `228a695c45e21063338bd583ec9ebde2c55b01ee`. Read README, the QA O handoff, and prior QA N results; the README header reflects an older 70/100 milestone.
- Initial read-only branch references: `main=1f3d99d4d8eff01aaa9d341870ea514afe8812ef`, `security/hardening=6ba0e71b3dfab25d5df29201c4aead58c51c7d82`.
- Account track: K1 `29b7207c1abb4fc0e5f5de3275ba73ae755785e2`, DB34 `80a38eae8251ca3435fd6af0d0e383e0adc9836c` (34 migrations), and GoTrue v2.199.0 under [QA N provenance](https://github.com/3danhvu-art/co-vua-online/blob/44c5bfd4eee678dc72c8ff68023de2a7cd399f11/reports/r32/phase-b/20261218T141614Z-app-cli-qa-n/provenance.json). These are static input references, not services started in the Web lane.
- Guest track: independent local #118 only, `1f3d99d4d8eff01aaa9d341870ea514afe8812ef`; compare shared files to `635a3ce`. No guest tests on K1, DB34 or R3.2.
- GCP track: compare #112, main at #118, R3, standalone R3.2 patch; no integrated or deployed target, no Cloud/account/network validation. No prices, billing, IAM, DNS, Render or production touched. No changes to schema, rights, timelines or product code.
- Public evidence is allowlisted text or an additive test-only patch. Raw logs, secrets, session data and configuration excluded. Checksums attest exact artifact bytes, not service readiness.
