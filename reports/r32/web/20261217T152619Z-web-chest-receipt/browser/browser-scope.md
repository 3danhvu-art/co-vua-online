# Patched chest receipt: independent Chromium acceptance

The base is main #112 `19967977a38fafa9b2faffea4bf867ac34eb0462`; the exact checked UI tree is `79b36a6d4847283786434a05d2cd00b4de270fe9`. Web patch SHA-256: `5f7539eca8aa40ca63da09a845ec90e99e7154236b1e5c7c5d8f8019e854a15a`. Final source was archived from its exact Git tree. The eleven changed Web paths are hashed separately. Common dependency lock SHA-256: `0735261729a7fd783f963630cd8d36db416b1bdc6439c7e8aed7a65942b8b3b1`. Neither product source nor frozen SQL artifacts were changed. Coordinator read at `eddfee297aee32e79d60e2bf51281bf4c0272c05`. Browser: Chromium **158.0.8127.0**, Node **22.24.0**. Vite production build and browser runner each exited 0.

Scope: isolated actual Chromium driving the patched built app, loopback-only network namespace, with synthetic in-memory Supabase-compatible **mock responses**. No original unpatched app, live service, database, RLS enforcement, real user tokens, actual network outage, background worker, checkout outside the fixture, product changes or deployment. A lost-response scenario means the synthetic fixture applied one normal in-memory transaction and returned no usable response to the client; it is not a failure injected into infrastructure. Fixture balance, rows and receipt counters are a deterministic oracle, not evidence of a PostgreSQL commit. A legacy fixture stores an outcome stub to model a ledger-only result; its `receiptCount` is not a new durable SQL receipt.

| Fixture observation | What actual Chromium demonstrated |
| --- | --- |
| H01 | Acknowledge an explicit opening; exact receipt prize appears and current wallet is 55,000. Fixture shows one debit, one new item, no refund. |
| H02 | Duplicate outcome after mock uncertainty: pending remains until read. Reload restores the exact receipt even after the original shelf entry was removed; UI history shows −5,000 and +1,750, no new item, current wallet 56,750. Same-account second tab does not open again. |
| H03 | New item after mock uncertainty: reload restores the exact winning item, one displayed debit and current wallet 55,000. Same-account second tab does not open again. |
| H04 | Read temporarily unavailable then no outcome observed: remains pending, checked through read endpoint only, no second write. Fixture contains no spend or grant in this test. No inference about an unknown outcome in the real system. |
| H05 | Two tabs with confirmation views only sent one accepted write in this run. Same browser storage switched to a separately seeded account; its Shop did not show or read the preceding account's outstanding intent. Legacy ledger-only data displayed money and no invented prize. These are browser boundaries, not proof of server ACL or mismatched-SKU rejection. |
| H06 | Later +25 credit remained visible (55,025) after recovering the previous receipt; no automatic reopen. A second explicit confirmation used a distinct request ID and finished at 51,775 (one added debit/refund, no added ownership). |
| New UI + old-schema fixture | Missing receipt RPC did not send a write to the old `open_chest` endpoint and did not charge the fixture. Actual legacy client compatibility is a separate SQL/browser layer. |

One TAP suite, 9 recorded observation groups, no skipped TAP tests. No Q01–04 quote changes or verification; W04 historical findings remain open, and the results do not change Gate 01 or authorize rollout.

## Safe handoff and rollback

A rollback plan must preserve committed receipt rows, exact owner-read access, and the debit/refund/ownership ledger. If new writes need pausing, do not restore an old writer path for outstanding new intents or clear the client intent on an absent read. Keep a compatible reconciliation UI or owner-scoped read path for persisted IDs before downgrading UI. Do not delete migration history, rewrite committed grants or infer charge absence from a missing response. Prove old writer/effective ACL and database behavior separately on disposable data.

## Reproduce in an isolated scratch directory

1. Apply the pinned Web-only proposal to exact #112 in a clean disposable archive; verify the tree and changed-file manifest above. Prepare exact Node 22.24.0, Chromium 158.0.8127.0, Playwright, dependencies from the unchanged project lockfile, and a previously checked Linux loopback-only namespace helper. No hosted credentials or URLs.
2. Within the loopback-only namespace, build the app from that source with `VITE_SUPABASE_URL=http://127.0.0.1:43962`, a dummy publishable key, and `VITE_SERVER_URL=http://127.0.0.1:43962`: use `npm run build -w web` and record status.
3. Run `unshare --user --map-root-user --net python3 loopback-only.py "$NODE22" --test browser-acceptance.cjs` with `QA_PLAYWRIGHT`, `QA_STATIC` (serve-handler), `QA_CHROMIUM`, and `QA_WEB_DIST` set to absolute local paths. The test rejects non-loopback interfaces or routes and aborts browser requests not directed to the two fixture addresses. Capture runner exit before filtering output. Observe H01–06 in the generated JSON and terminal TAP independently.
