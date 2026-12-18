# WeirdChess · QA 18-12-2026 C · App/CLI

[Coordinator 4be0b51: QA C](https://github.com/3danhvu-art/co-vua-online/blob/4be0b51d8758abff82efe548fafcc9bdf9e7ae71/reports/public-progress.md#qa-18-12-2026-c).
Gate 01 remains BLOCKED; no score or approval change. QA B and historical W04-W01 (40P01) evidence unchanged. Windows Chrome headless is viewport emulation, not physical mobile. No product branch modifications, DB35, production, merge, deploy, or W05/W06/PR2/P04.

## Scope

APP-C1 is a fresh, fixed two-case keyboard observation of proposal tree `5fa26051bea76e0beaf4a5b9929801f3e0f9a8d7`. D2 is separate, on original web `9488e6029a32b4801474292bf529146c6e0e7b11`. Both target the pinned SQL DB34 tree `80a38eae8251ca3435fd6af0d0e383e0adc9836c` with 34 migrations, disposable local services, loopback only. No chest receipts or prior lease run repeated. No DB permissions or product code edited.

## APP-C1 · Expanded terms lost on successful recheck

**0 PASS / 2 FAIL**. One native DB34 run each at 390×844 Vietnamese and 320×640 German, real Windows Chrome 159. In both, a Common chest quote was present (four eligible disclosed parts), the summary was reached and opened by ordinary Tab and Enter, and the quote remained valid during the real periodic mode recheck. An HTTP 200 reported the same `quoted_only` revision 1. The terms and details nodes were replaced; the new details node was closed and focus was on BODY. Escape still returned focus to the exact opener immediately and at +250 ms.

- Vietnamese [opened](app-c1/vi390-terms-open.png) → [after recheck](app-c1/vi390-after-recheck.png) → [opener focus](app-c1/vi390-opener-focus.png).
- German [opened](app-c1/de320-terms-open.png) → [after recheck](app-c1/de320-after-recheck.png) → [opener focus](app-c1/de320-opener-focus.png).

One quote and zero purchase writes / purchase or refund entries each; balance unchanged. [Native/per-key evidence](app-c1/app-c1.json). This is direct evidence in QA C, not a new interpretation of a specific earlier QA B failure. It separates opening/persistence from the already improved close focus. Web owns any proposal; this App/CLI round did not edit product code.

## D2 · Guest, history/replay and economy

[Chrome and native service evidence](logs/qa-c-d2.json). Clean guest and normal Settings → Sign out each showed the transient loading state and reached the login form, with zero observed requests for private Shop data and no private balance. This is new evidence; the earlier QA B guest NOT RUN remains unchanged.

A, B and unrelated C each saw the expected own balance and one own ledger entry. Only seeded owner A saw the fixture part in the locker; native item/skin reads also returned only that actor's permitted rows. Each participant could open the old match replay before and after blocking. C saw no game in the normal History list and no replay entry, with an empty native result. The game card showed the opponent's name and Elo; replay showed the name and ordinary match/position information, with no tested private wallet/ledger/locker markers.

Participant History still requests a wide row: 28 top-level keys in this sample (26 game columns plus the two embedded profile aliases), and the embedded profiles each contained only the display-name key. The JSON also records the count of keys matching review/integrity/analysis/engine/settlement groups. This is not evidence outsiders can read the game, and not a complete column-level privacy clearance.

## D2 · Blocking the same pair with old history

One synthetic A–B friendship, one old message, one old game and one pending invite; C is an unrelated search control. With real GoTrue/PostgREST/DB34 services, the normal Friends → Block flow made exactly one successful write. Before blocking, the pair could find each other and open their chat, including the existing message. After blocking:

- **Search PASS:** native search returned zero for the other party in both directions; UI agreed. C remained discoverable to A.
- **New contact: UI only.** The composer was absent for A and B and zero new message/invite writes came from that flow. No blocked action was forced. This is not proof of server refusal to a new send. B's old pending invite disappeared from the real list and the DB recorded it cancelled. A new invitation attempt is NOT RUN in this stack.
- **Old chat FAIL on both sides:** the same ordinary chat link that previously showed one message no longer showed it for either participant. The old row remained stored and still returned HTTP 200 with one readable row to each participant. That distinguishes missing UI access from data loss. Rule gap: preserve a read-only path for historical chat; keep new send/invite interactions disabled. This is a recommendation, not a patch.
- **Replay PASS:** both participants still opened the old replay after blocking; unrelated C remained without a replay entry.

## D2 · Local Realtime

**3/3 PASS on the separate, corrected local stack.** First-attempt RT NOT RUN rows remain in the original JSON. A fresh disposable DB34 stack included its missing internal Realtime schema and native Realtime 2.190.3. With all three normal browser subscriptions acknowledged:

1. A QA-only synthetic event addressed to B produced one native `postgres_changes` frame in B's context and none in A or unrelated C. Event delivery was measured on the WebSocket, not the 60-second refresh.
2. In the same browser context, normal logout of A and login as C acknowledged a new subscription. A synthetic event for C was received once in the switched context; the event to the old account A was not received there, within the recorded observation.
3. Ordinary offline → online and navigation established another acknowledged subscription. This verifies subscription recovery, not backfill or replay of missed events.

Only synthetic event rows were used for this channel check; no user message content or identifiers are recorded. [Realtime evidence](logs/qa-c-realtime-only.json) · [setup and cleanup](logs/isolation-and-setup.md).

## Handoff

[Matrix](matrix.csv) · [SHA-256](SHA256SUMS). Synthetic data only; evidence records groups, counts and observed outcomes, excluding message contents, account identifiers, credentials and invitation codes.
