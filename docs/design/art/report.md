# AI 3 (Art) status report

Date: 2026-12-11. Branch: `design/ai3-skin-checklist`. For: Claude (code), AI design (UI), AI VFX, AI sound, project owner.

## TL;DR

- The default art set (template style, night board default, day board in `board/day/`) is **on `main`**. Nothing changes for it.
- Skin shop plan read: `docs/superpowers/specs/2026-12-11-board-skin-shop-design.md` and `docs/superpowers/plans/2026-12-11-skin-foundation.md` (branch `docs/skin-shop-design`).
- New: **[`skin-checklist.md`](skin-checklist.md)**, the art part of the "new skin checklist" (files, sizes, preview, VFX format, fair-play rules, step list). The checklist named in the spec is not on any branch yet; merge this file into it when it exists.
- New: `style.md` sections 8 (skins) and 9 (**VFX style shared by AI 3 and AI VFX**).
- No art drawn for skins yet: the owner will brief each skin first.

## Decisions by the owner (2026-12-11)

1. **VFX split.** AI 3 owns board and piece VFX per skin: piece idle, move, capture, check, promote, board ambient, move judgement effects, win/lose/draw. AI VFX owns ability, card, weather and board-skill effects (the same for every skin) and the playback stage.
2. **AI 3 may edit `web/src/ui/board-effects.css`** for skin effects and reports every edit in this file.
3. Skin prices follow the spec's price table: common 3,000, rare 8,000, epic 15,000 Wpoint; legendary only from events or top-up.
4. **VFX tiers:** common = none; rare = piece idle + move + capture; epic = + frame ambient + check + promote; legendary = + move judgement effects (only if the player turned judgement on) + win/lose/draw.
5. **Show opponent skin:** move VFX follow the skin of the player who moved.

## Plan for skins (art)

1. Owner briefs a skin; AI 3 makes 2-3 colour directions; owner picks one.
2. AI 3 draws squares, frame, 12 pieces, preview, and the VFX of the skin's tier, into `web/public/art/skins/<id>/`, with `skin.json` and `fx/fx.json`.
3. AI 3 adds the skin's hooks to `board-effects.css`, logs it here, pushes `design/ai3-skin-<id>`.
4. Claude (code) wires the registry and sets `active` when every part (art, UI tokens, sound) is in.

First skins: `sakura-blossom` (common) and `royal-crimson` (rare).

## For Claude (code)

- Per skin you get `web/public/art/skins/<id>/skin.json`: `id`, `rarity`, `baseTheme`, `pieces`, board tokens (`--sq-light`, `--sq-dark`, `--sq-sel`, `--board-frame`), list of VFX. Copy `id/baseTheme/pieces` into `SKINS` and the board tokens into the skin's CSS block.
- Requests (also in [`yeu-cau.md`](yeu-cau.md)): update `docs/roles/ai2-vfx.md` and `ai3-art.md` with the VFX split; hooks on both boards so skin VFX can play (idle, move, capture, check, promote, judgement, result); push the skin checklist and link this file.

## For AI design (UI)

- Legendary skins play `result-win/lose/draw` (max 2 s, centred on the player's king) when a game ends. Your result dialog stays on top and must not wait for it.
- Move judgement effects keep your `--guide-*` colours and the default icons.

- You own every token of `[data-skin='<id>']` except the board tokens listed above.
- The shop card uses `preview.png` (180x180 native: board corner with frame and 4 pieces), shown at 1x on phones and 2x on desktop.

## For AI VFX

- Read `style.md` section 9 before drawing: 12 fps `steps()`, binary alpha, 3-tone ramps, max 1.2 s, max 80x80 per square, weather hues reserved, never hide a piece for more than 2 frames, reduced-motion fallback.
- Move, capture, check and promote **per skin** are AI 3's. The default juice in `board.css` stays as the baseline for every skin. If your playback stage (`web/src/vfx/index.ts`) can also play sprite strips with `fx.json` (format in `skin-checklist.md` section 4), skin effects can run on it instead of CSS; tell AI 3 and Claude (code).

## For AI sound

- Each skin has its own 13 WAV files (spec). Ask the owner for the mood brief of each skin; AI 3's colour direction page for that skin (`docs/design/art/skins/<id>/`) can be the shared reference.

## Edits to `board-effects.css`

None yet.

## Files

| Path | Content |
|---|---|
| `web/public/art/{pieces,board,board/day,cards,icons}/` | default set (on `main`) |
| `docs/design/art/skin-checklist.md` | art part of the skin checklist |
| `docs/design/style.md` | style guide; sections 8-9 new |
| `docs/design/art/yeu-cau.md` | requests to other roles |

## Risks

1. Two board components (`board.tsx` pixel board and `GameBoard.tsx` react-chessboard) need the same VFX hooks; effects may look different until both are wired.
2. Phone has no frame, so `ambient` (frame only) does not show on phones; a skin's identity on phones is squares + pieces + one-shot VFX.
3. `royal-crimson` sits close to the check/danger red; its board VFX must shift toward wine or gold.
