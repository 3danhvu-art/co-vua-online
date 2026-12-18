# APP-04 · Account lifecycle
Chrome 159.0.8154.60 on Windows, isolated Docker internal network, loopback browser gateway. GoTrue 2.199.0, Mailpit 1.31.3, PostgREST 16.7, PostgreSQL 17.12; fresh DB34 (34 migrations, staged git tree 80a38eae8251ca3435fd6af0d0e383e0adc9836c), separate unmodified web DB34 (tree 9488e6029a32b4801474292bf529146c6e0e7b11; web cf21953e0362ae4738cceab60f3cff101ff19fdd). Mail uses disposable internal Mailpit SMTP and public fake domain example.test; auto-confirm disabled. No service published to external interfaces. No real email, production, credentials or tokens in evidence.

| ID | Status | Evidence |
|---|---|---|
| APP04-SIGNUP | PASS | Targeted recheck: native Chrome signup, GoTrue 200, one identity, no session, local Mailpit message, generic verification prompt. Initial text-filter FAIL retained separately. |
| APP04-BEFORE-CONFIRM | PASS | GoTrue 400 email_not_confirmed, no session, visible verification prompt. |
| APP04-CONFIRM | PASS | Real local mail confirmation link; verify HTTP303, landed in signed-in menu on same browser. |
| APP04-RELOAD | PASS | Signed-in menu after reload; native PostgREST profiles HTTP200 recorded across signed-in stages. No per-reload isolation of profile timing. |
| APP04-LOGOUT | PASS | GoTrue logout HTTP204, guest landing persisted through reload. |
| APP04-REPEAT-SIGNUP | PASS | Same previously confirmed fake address; GoTrue redacted-style 200, identities length 0, no session and no additional local mail. Web explicitly indicated already registered. |
| APP04-SIGNIN | PASS | Explicit password sign-in HTTP200 and signed-in menu. |
| APP04-PASSWORD-RECOVERY | NOT RUN | No recovery affordance in login flow and no resetPasswordForEmail, forgot password, PASSWORD_RECOVERY, or reset-password match in the exact built web src. GoTrue-only direct calls not substituted for product UI. |

Distinct functional results: 7 PASS, 0 product FAIL, 1 NOT RUN. One initial infrastructure preflight BLOCKED before Chrome because exact build had not completed; retry after gateway readiness. First full flow exit 0 with signup FAIL due harness text matching despite native signup and mail passing; one targeted Chrome signup recheck with correct status-role assertion, on a different fake account; no broad rerun. Confirmation-click UI relays the normal local app redirect. No email payload, verification URLs, raw HAR/browser trace, raw GoTrue response bodies or authentication headers published. Crop, if used, is just the product prompt. Auth table count 2 accounts, one confirmed (the initial full-flow account). Application route and no forbidden origins enforced in Playwright; no Socket.IO/worker run in this lane.

One Docker stats point-after-flow sample (not load/performance): web 0.00%/343.6 MiB, PostgREST 0.17%/16.23 MiB, GoTrue 0.03%/13.32 MiB, Mailpit 0%/9.676 MiB, PostgreSQL 0.46%/121.4 MiB; local DB 12,334,771 bytes. No production extrapolation.
