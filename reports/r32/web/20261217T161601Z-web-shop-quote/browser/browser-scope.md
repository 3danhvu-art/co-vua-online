# Q01–Q04: Chromium acceptance of the final quote proposal

Input report `4182b854a8b02edf5a08a9ab9ccc5fb2adca776e`. Starting Web #112 plus the frozen receipt patch has tree `79b36a6d4847283786434a05d2cd00b4de270fe9`. Quote patch SHA-256 `2c84893d7f5d080a6ddd92a6b8381b752ce2e8c00e9398090347126e12d4e628` applied in isolated Git scratch to the exact Web tree tested, `31dce51c085c834af462dfbcf3b3bcc23169a034`. Nine scoped Web files are hashed separately. No changes to the frozen receipt artifacts, old SQL, product branches or remote repository.

**Chromium 158.0.8127.0, Node 22.24.0, built Web app with loopback RPC mocks:** one TAP suite, seven observed groups, zero failure/skip, process exit 0. The browser was real. Authentication, quote state, checkout, wallet, and ledger were independent synthetic fixtures. No live traffic, PostgreSQL or RLS enforcement, old vulnerable build, infrastructure fault, browser connection to a worker, DB overlap or deployment. A lost-response fixture applies one mock transaction then gives no usable response; it does not change infrastructure.

| Case | What the final patched browser demonstrated |
| --- | --- |
| Q01, smaller and larger price | The 32,000 quote refreshed to 28,800 or 35,200. No debit/grant on the first attempt. The second explicit click used a new quote and distinct intent and deducted once. |
| Q02, bundle extras | Still 32,000; the bonus shown changed. No charge on the stale attempt. Separate confirmation charged once. |
| Q02, chest terms + receipt regression | Price 5,000, same skin pool and rounded rate. Expanded eligible parts changed from two to one; visible exact refund changed 1,750 → 1,749 Wpoint. The stale attempt did nothing. The mock discarded the response to the explicit replacement; reload showed the saved winning item, with no extra checkout. The transaction was a new-item outcome, not a test of paying out the changed refund. |
| Q03, server expiry and shelf removal | Mock returned quote expiry or unavailability after the quote was shown; browser visibly notified. No further checkout and no fixture changes to balance, ledger or grants. |
| Q04, two tabs / rapid confirmation | Two browser tabs loaded distinct quotes. Their confirmations yielded one checkout request and one fixture debit; the separate +25 credit after quoting was retained, leaving 28,025 and five grants. No worker or simultaneous SQL inference. |

No legacy writer requests. The single mock chest receipt path is not a full H01–H06 rerun. This evidence alone does not satisfy independent App/DB integration or release. Legacy bundles still need rollout compatibility checks. Q03 browser demonstrates reactions to mocked decisions, not a measurement of database timing or lock correctness. Fetching a replacement quote makes no economic changes; on DB32 the quote RPC can still save private quote metadata.

**Safe pause/rollback:** keep persisted checkout and chest receipts and their owner-scoped lookup. Do not clear unresolved browser intents or consider timeout a terminal no-write. Without Web Locks, block new writes and keep reads. Avoid any expiry policy that turns an old request ID into a fresh debit. Keeping old paths for compatibility does not make them quote-guarded; prove rollout and lock/latency suitability before production.

## Local reproduction

1. Use Node 22.24.0, Chromium 158.0.8127.0, Playwright and serve-handler with dependencies matching lock SHA-256 `0735261729a7fd783f963630cd8d36db416b1bdc6439c7e8aed7a65942b8b3b1`. Apply the exact quoted Web patch to the stated receipt tree; verify Git tree and `scoped-web-quote.sha256`.
2. Build `npm run build -w web` in a verified loopback-only network namespace with `VITE_SUPABASE_URL=http://127.0.0.1:43962`, `VITE_SERVER_URL=http://127.0.0.1:43962`, and a dummy fixture publishable value. No signed-in session or hosted config.
3. In isolated scratch set `QA_PLAYWRIGHT`, `QA_STATIC` (serve-handler), `QA_CHROMIUM`, and `QA_WEB_DIST` to local directories/binaries. Run `unshare --user --map-root-user --net python3 loopback-only.py "$NODE22" --test browser-acceptance.cjs` with a verified namespace helper. Capture runner status before filtering logs; confirm TAP and JSON separately. The test aborts browser requests outside the two fixture loopback origins.
