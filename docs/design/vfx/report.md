# AI 2 (VFX) demo report

Branch: `design/ai2-vfx`. Scope of this demo: the playback stage plus 5 effects, to confirm the direction before drawing the rest.

## What is in the demo

| Name | Kind | Squares passed | Idea |
|---|---|---|---|
| `weather.rock` | one-shot, 1.0 s | each rock's square | rock falls, white flash, diamond shock wave, sparks |
| `death.burned` | one-shot, 1.0 s | the square of the piece that burned | flames, then ash drifting down |
| `ability.bash` | one-shot, 0.83 s | `[square the pushed piece left, square it was pushed to]` | the attacker slams into the target: flash on the shared edge, shock wave, debris, force streaks. No hands or limbs. |
| `weather.carpet` | loop | every Fire Carpet square | cracked red border, corner flames, rising embers |
| `weather.wall` | loop | every Ice Wall square | thick ice frame with crest spikes and a glint |

Preview: open `docs/design/vfx/index.html` directly (single self-contained file, works from `file://`). Animated GIFs of every effect are in `docs/design/vfx/gif/`. Edit `page.html` / `preview.ts`, then rebuild with `node docs/design/vfx/build.mjs`.

## API (`web/src/vfx/index.ts`)

```ts
playEffect(canvas, name, squares, board, { delayMs? }): Promise<void>
startAmbient(canvas, name, squares, board): () => void   // returns stop()
```

- The canvas must cover exactly the 8x8 squares (not the frame). Size it with CSS to `squareSize * 8`; the engine sets the pixel size to `320 * floor(squareSize / 40)` and draws whole-number pixels only.
- Unknown names and invalid squares are ignored, never thrown.
- One shared stage per canvas, so loops and one-shots can run together.
- Pass `delayMs: 180` for effects that follow a piece slide.
- Reduced motion (`data-motion='reduce'` or the OS setting, unless `data-motion='full'`): one still frame for 300 ms, loops show one still frame. `data-move-effects='off'`: nothing is drawn.

## Rules followed (style.md section 9)

Checked by `web/src/vfx/vfx.test.ts`: integer coordinates, solid colours from `palette.ts` only (no alpha, no gradients), one-shots at 12 fps and at most 1.2 s, loops at 8 fps, centre of the square left clear by loops. Colours: ice blue, lava orange and stone are used; honey is never used.

## For Claude (code)

- Mount a canvas over the 8x8 squares of `PixelBoard` and `GameBoard` and call the two functions from the `WeirdEvent` stream (`skill`, `burned`, `push`). Nothing here touches game logic.
- Needed for later effects: events for freeze, weakened and stun ending, or permission to read `piece.stun`, `piece.weak`, `piece.burn` directly for status effects.
- The old CSS weather marks (`.wcb-fx.wall` and friends, gradients and flicker) break the alpha and no-gradient rule; they can be replaced by these effects once wired.
