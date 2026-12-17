# Gate 01 · Phase A · R3 baseline evidence supplement

Scope: **local Docker only**. Here, ACK means acknowledgement that the game result was saved, not acknowledgement of a move.

The condensed Phase A results record **12 observations: 7 PASS, 5 FAIL**. All 12 report that the database write was observed before the result ACK and that the receipt ID stayed consistent in the same scenario. The five failures were in configurations that used an older backend and/or player interface: they failed the two-viewer waiting/result-visibility checks, and three also failed the both-clocks-freeze check. This does not establish staging or production readiness.

The full R3/R3 configuration passed checkmate, agreed draw, resignation, reconnect/reload and timeout. The two ranked-threshold cases also passed. No result here is evidence for the R3.2 candidate.

| Public image | Source capture | Scenario / viewer |
| --- | --- | --- |
| [before settlement ACK](images/r3-checkmate-before-ack.png) | `r3-r3-mate-before-ack-a.png` | r3-r3-mate, white (R3) |
| [after settlement ACK](images/r3-checkmate-after-ack.png) | `r3-r3-mate-after-ack-a.png` | r3-r3-mate, white (R3) |
| [before settlement ACK](images/mixed-r3-view-before-ack.png) | `mixed-old-white-mate-before-ack-b.png` | mixed-old-white-mate, black (R3); white used legacy frontend |
| [after settlement ACK](images/mixed-r3-view-after-ack.png) | `mixed-old-white-mate-after-ack-b.png` | mixed-old-white-mate, black (R3); white used legacy frontend |

The mixed screenshots show **only the R3 viewer**. That viewer changes from “Đang chờ xác nhận lưu kết quả…” to the checkmate result after ACK. The complete mixed case is still **FAIL** because the legacy viewer did not meet the two-viewer checks.

The browser captures were already masked with opaque blocks for the header/player panels. The four copies were visually checked for readable identity, URLs, credentials or room codes. Their PNG streams contain only image data, with no metadata chunks or trailing bytes. No raw logs, traces, host paths, account identifiers or receipts are included. The machine-readable [Phase A summary](phase-a-summary.json) preserves the scenario checks and image hashes without including receipt values.
