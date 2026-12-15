# Lobby carousel banners

These files are for the large carousel at the bottom of `/menu` only. The small event banners, event covers and Events overview keep their own assets.

| Slide ID | Asset stem | Destination |
| --- | --- | --- |
| `horrorfic-skin` | `horrorfic-lobby` | `/shop` |
| `weird-mode` | `weird-hero` | `/weird-bot` |
| `courses-puzzles` | `puzzle-streak` | `/puzzles` |
| `update-news` | `update-news` | `/events?tab=notices` |

- Asset directory: `web/public/art/banners/lobby-localized`.
- File style: `<locale>/<stem>-1200x156.{gif,png}` (desktop) or `<locale>/<stem>-640x200.{gif,png}` (mobile).
- `en-GB` reuses `en-US` image bytes because both use the same title. The UI continues to use its selected locale. The `shared` directory contains the unchanged WeirdChess wordmark art used by all six locales.
- GIFs are animated; each PNG matches its GIF's first frame for reduced motion or animation failure. Use the matching static art before falling back to the old, title-free banner. Keep the clickable label, subtitle and player progress in the UI rather than baking them into the image.
