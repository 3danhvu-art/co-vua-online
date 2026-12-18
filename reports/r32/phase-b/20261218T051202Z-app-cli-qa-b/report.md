# WeirdChess · QA 18-12-2026 B · App/CLI

Assignment: [coordinator checkpoint 9c6e43a](https://github.com/3danhvu-art/co-vua-online/blob/9c6e43a919991532120fd86feafa2ec016e3d08e/reports/public-progress.md#qa-18-12-2026-b). Evidence only; **Gate 01 remains BLOCKED**. Historical W04-W01 `40P01` FAIL retained. No gate decision, score change, merge, deploy, product change or progression to W05/W06/PR2/P04.

## APP-B1 · Chest receipt after lost reply, pause and +321

**2/2 PASS** on Chrome 159 for Windows, original Web `9488e60`, DB34 and native GoTrue/PostgREST/PostgreSQL. One synthetic owner per case. Common shelf fixture fixed only the offered SKU; the draw and odds were unchanged. Each normal Chrome checkout committed before the browser-only lost reply. The original receipt was recovered during `paused`. The separate +321 ledger entry was not part of the receipt.

| Case | Original receipt | Wallet after +321 |
| --- | --- | ---: |
| [New grant](images/APP-B1-chest-new-after-receipt.png) | Debit 5,000, no refund, one Pet Board board | [55,321](images/APP-B1-chest-new-paused-wallet.png) |
| [Duplicate](images/APP-B1-chest-duplicate-after-receipt.png) | Debit 5,000, refund 1,750, no new item | [57,071](images/APP-B1-chest-duplicate-paused-wallet.png) |

Each case: one native committed checkout and one initial quote; zero repeat quotes/writes after reload. Two receipt lookups across pause/reopen per case. Same original purchase, exact wallet/ledger, matching visual region and accessibility text. [Pending crop](images/APP-B1-chest-new-before-receipt.png) · [native and UI assertions](logs/app-b1-chest.json). The previous Windows locator result and separate Linux `quoted_only` results retain their original interpretation. B1's owned containers/network and host listener were removed.

## APP-B2 · Keyboard focus and bundle acknowledgement

Chrome Windows with real services, fixed sample of three scenarios per web tree. [Baseline `15af751`](logs/app-b2/app-b2-baseline.json): **1 PASS / 2 FAIL**. [Proposed `5fa2605`](logs/app-b2/app-b2-proposal.json): **2 PASS / 1 FAIL**. The setup attempts that could not bind their first loopback port remain NOT RUN in the [plan](logs/app-b2/plan.txt).

| Viewport, language | Baseline | Proposal |
| --- | --- | --- |
| 390×844, Vietnamese | Compound FAIL. No expanded terms captured. Escape left focus on BODY; Later restored focus. | Compound FAIL: expanded terms not observed. Escape and Later restored focus, with zero checkout writes. |
| 320×640, German | Compound FAIL: expanded terms not observed. Both close paths restored focus. | PASS: collapsed and expanded traversal reached both actions, both close paths restored focus, zero checkout writes. |

All four dialogs fit, and both controls were reached with terms collapsed. The missing expansion observation is not proof that terms cannot be expanded. The traces retain BODY and other intermediate focus states; locale labels affected by console decoding are preserved in original bytes, with locale and structural checks recorded separately. Chrome viewports are not physical mobile devices. Prior failures and Web’s separately reported mocked results are not replaced.

**Paused bundle 2/2 PASS** (one per tree). Native checkout committed before pause, with the browser response held until pause was confirmed. Each recorded exactly one −32,000 debit and six grants, wallet 28,000. The dialog closed after the original HTTP 200 and the receipt showed live. The pause banner was observed on reload, not in the live sample; after reload the receipt and wallet remained correct, one receipt lookup and no repeat checkout. This does not prove overlapping SQL writes.

## D2 · Native read checks and browser

**44/44 native cases PASS** on Windows Docker PostgreSQL/GoTrue/PostgREST. Three authenticated synthetic actors and one guest, across 11 datasets. Signed-in actors all saw public profile fields. Each account saw only its own wallet and ledger; only A saw A's skin/part. Both participants saw the A–B game, friendship, message and invite; unrelated C saw none. Only A saw its A-initiated block; only addressed B saw its social event. Guest had eleven upstream 401/42501 responses, not merely empty or hidden UI.

[The corrected Chrome round](logs/d2-ui-corrected.json) was **11 PASS / 1 NOT RUN** across Shop, History and Friends. A/B/C signed in normally: each Shop showed only its own synthetic balance, A/B saw each other in their match history and friends list, and C saw neither paired fixture. Guest was gated on History/Friends. The corrected guest Shop observation was inconclusive (no private balance, but sign-in form not observed at sampling), so that path is NOT RUN in this round; the guest native 401 result still stands. The earlier UI attempts and their gaps are retained, with the loopback origin mismatch and fix in [setup attempts](logs/d2-setup-attempts.md).

See [method and limits](logs/d2-method.md) and [native evidence](logs/d2-native-and-ui-attempt1.json). The UI sample does not cover each native dataset individually: full replay detail, separate inventory/ledger, social chat/invite/event UI and Realtime remain NOT RUN at that layer. Storage and authorization of writes are outside the test. The comparison used selected fields, not a complete column-level review. [Web’s D2 analysis](https://github.com/3danhvu-art/co-vua-online/blob/9af8385e4e1413282cd2e83f0e0a72953b5bec04/reports/r32/web/20261218T051126Z-web-qa-b/d2/checkpoint.md) flags participant-visible history metadata for minimization review; this native check does not dismiss that finding. All work used isolated QA data; the existing staging DB reported healthy after cleanup.

## Previous lease proof

The prior in-memory +10 s comparison was reported, but the second snapshot/timestamp was not persisted. [Recheck](logs/lease-evidence-recheck.md) is NOT RUN for independent two-snapshot proof. No duplicate game or recovery retest was run.

## Handoff

See [matrix](matrix.csv) and [SHA-256](SHA256SUMS). Synthetic data and read/operation summaries only. These results are for coordination review, not release approval.
