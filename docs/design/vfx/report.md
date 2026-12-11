# AI 2 (VFX) demo report

Branch: `design/ai2-vfx`. Scope of this demo: the playback stage plus 5 effects, to confirm the direction before drawing the rest.

## What is in the demo

| Name | Kind | Squares passed | Idea |
|---|---|---|---|
| `weather.rock` | one-shot, 1.08 s | each rock's square | rock falls from over three squares away on a diagonal, growing as it nears; its shadow grows under the target; impact, debris, scorch under the piece |
| `death.burned` | one-shot, 1.17 s | the square of the piece that burned | burning cracks spread from the body, the piece glows, turns to ash, collapses into a heap that blows away. Pass `sprite` and remove the piece when it starts. |
| `ability.bash` | one-shot, 0.75 s | `[square the pushed piece left, square it was pushed to]` | hard impact bar and clash lines at the contact edge (no explosion), dust, wind streaks trailing the pushed piece. No hands or limbs. |
| `weather.carpet` | loop | every Fire Carpet square | the whole square is a flowing fire carpet under the piece; small flames flicker at its foot |
| `weather.wall` | loop | every Ice Wall square | rounded ice block; blue frosted glass (dither) over the piece, ice floor under it |

Preview: open `docs/design/vfx/index.html` directly (single self-contained file, works from `file://`). Animated GIFs of every effect are in `docs/design/vfx/gif/`. Edit `page.html` / `preview.ts`, then rebuild with `node docs/design/vfx/build.mjs`.

## API (`web/src/vfx/index.ts`)

```ts
playEffect(canvas, name, squares, board, { delayMs? }): Promise<void>
startAmbient(canvas, name, squares, board): () => void   // returns stop()
```

- Layers: pass `{ under, over }`. `under` sits between the squares and the pieces, below the skin's board and piece effects (AI 3); `over` sits above everything. Z-order: squares, VFX under, skin effects, pieces, VFX over. A single canvas also works (under is drawn first on it).
- Each canvas must cover exactly the 8x8 squares (not the frame). Size it with CSS to `squareSize * 8`; the engine sets the pixel size to `320 * floor(squareSize / 40)` and draws whole-number pixels only.
- Unknown names and invalid squares are ignored, never thrown.
- One shared stage per canvas, so loops and one-shots can run together.
- Pass `delayMs: 180` for effects that follow a piece slide.
- Reduced motion (`data-motion='reduce'` or the OS setting, unless `data-motion='full'`): one still frame for 300 ms, loops show one still frame. `data-move-effects='off'`: nothing is drawn.

## Rules followed (style.md section 9)

Checked by `web/src/vfx/vfx.test.ts`: integer coordinates, solid colours from `palette.ts` only (no alpha, no gradients), one-shots at 12 fps and at most 1.2 s, loops at 8 fps and inside their own square, fire carpet over-layer limited to the piece's foot, rock starting at least three squares away. The ice glass "blur" is a dither, because style.md forbids transparency. Colours: ice blue, lava orange and stone are used; honey is never used.

## For Claude (code)

- Mount two canvases (under and over the pieces) on `PixelBoard` and `GameBoard` and call the two functions from the `WeirdEvent` stream (`skill`, `burned`, `push`). For `burned`, pass the piece image as `sprite` and remove the piece at once. Nothing here touches game logic.
- Needed for later effects: events for freeze, weakened and stun ending, or permission to read `piece.stun`, `piece.weak`, `piece.burn` directly for status effects.
- The old CSS weather marks (`.wcb-fx.wall` and friends, gradients and flicker) break the alpha and no-gradient rule; they can be replaced by these effects once wired.
