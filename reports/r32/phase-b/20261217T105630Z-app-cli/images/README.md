# Candidate result-receipt UI evidence

The two PNGs are from the same serial R3.2/R3.2 checkmate on Chrome for Windows. The browser captures were cropped to the game panel, with opaque overlays over title/player panels and no account, room, URL, token or personal path. PNG metadata and trailing bytes were checked.

- [Before result ACK](r32-before-result-ack.png): the row was already committed by the real disposable PostgreSQL path. The test gateway was holding the PostgREST response from the app. No win/loss, result sounds, replay or new-match controls were observed, and the clock was frozen. The final SAN is allowed on the board.
- [After result ACK](r32-after-result-ack.png): same game, response released, result and controls visible.

The other player's state was independently inspected by test assertions. A screenshot does not establish server/database behavior by itself.
