# H04 pending resolution: independent Chromium acceptance

Coordinator input `df048e2e2d7340387f98216b09642d3c0c72df36`. Web source starts at the frozen DB32 quote Web tree `31dce51c085c834af462dfbcf3b3bcc23169a034`, and applies a separate patch SHA-256 `ff0ed5424d4e94081b6db8288327c601d7df5b420d136aeb51684b9ea9e58c6a` to tree `8662ad67e54cbf1b47d6d451021e391722724014`. Independent clean patch application and ten Web file digests are recorded separately. No changes were made to older artifacts, product source or remote.

**Chromium 158.0.8127.0, Node 22.24.0, real built Web application and mocked RPC/economy:** 1 TAP suite passed; 8 observation groups; exit 0. All browser/mock traffic was confined to a loopback-only Linux namespace with no outside routes. The mocked resolver shape mirrors the proposal; it is not proof of a database commit, PostgreSQL isolation, server ACL, or production behavior. A simulated late event was handled only in the local fixture; no normal production writer was called and no prior vulnerability, lock failure or deadlock was exercised.

| Observation | Browser evidence |
| --- | --- |
| Bundle request pending, explicit terminal result, simulated late event | Checking was read-only. Opening the confirmation dialog itself had no mutation. An explicit resolver call returned terminal canceled for the original ID, and only a new explicit confirmation sent a distinct request. The fixture blocked its queued old event. |
| Chest, two tabs, lost resolver response | Two visible confirmation views produced one resolver call. The tab receiving the unusable response did not claim cancel. Reload in both tabs read the terminal canceled result, without replaying checkout or resolver. Simulated late action stayed blocked. |
| Chest and bundle already committed | Explicit resolve recovered the old paid receipt, without a cancellation or a fresh purchase; one mock debit and exact grants remained. |
| No resolver RPC; unknown response; wrong ID | Checking, reload, and the explicit non-terminal response never unlocked either kind of Shop purchase. No extra checkout and no legacy fallback. |
| Same browser, different artificial account | Switching principal showed neither the old pending panel nor a lookup using it. This is an application boundary test, not server ACL proof. |

No absolute source paths, live logs, raw credentials, cookies or production ingress in evidence. The historical W04 result remains FAIL; this browser evidence alone does not close H04/B3, B2 or Gate 01. See separate database evidence for real transaction ordering and ACL, and the static compatibility notes for old client and lock limits.

## Isolated reproduction

Use Node 22.24.0, Chromium 158.0.8127.0, Playwright and serve-handler from dependencies matching lock SHA-256 `0735261729a7fd783f963630cd8d36db416b1bdc6439c7e8aed7a65942b8b3b1`. On temporary scratch, reconstruct the exact receipt + quote Web base, apply the exact H04 Web patch and verify the stated Git tree. Build `npm run build -w web` with `VITE_SUPABASE_URL=http://127.0.0.1:43962`, `VITE_SERVER_URL=http://127.0.0.1:43962`, and a dummy publishable string inside a verified loopback-only namespace. Provide local absolute `QA_PLAYWRIGHT`, `QA_STATIC` (serve-handler), `QA_CHROMIUM`, and `QA_WEB_DIST`. Run `unshare --user --map-root-user --net python3 loopback-only.py "$NODE22" --test browser-acceptance.cjs`; record shell status independently of parsing TAP/JSON. Do not run against an existing service or frontend. The helper and test reject non-loopback interfaces and routes, and browser HTTP is limited to the two fixture origins.
