# AI 2 (VFX) demo report

Branch: `design/ai2-vfx`. Scope of this demo: the playback stage plus 5 effects, to confirm the direction before drawing the rest.

## What is in the demo

| Name | Kind | Squares passed | Idea |
|---|---|---|---|
| `weather.rock` | one-shot, 1.17 s | each rock's square | (pixelfx) a boulder at least one square wide, rock faces lit from the top left with glowing lava cracks, falls on a slant from over four squares up in a comet of flame; its shadow grows under the target; white flash, it shatters into burning chunks, sparks and smoke; a scorched dent with glowing cracks under the piece |
| `death.burned` | one-shot, 1.17 s | the square of the piece that burned | burning cracks spread from the body, the piece glows, turns to ash, collapses into a heap that blows away. Pass `sprite` and remove the piece when it starts. |
| `ability.bash` | one-shot, 0.75 s | `[square the pushed piece left, square it was pushed to]` | hard impact bar and clash lines at the contact edge (no explosion), dust, wind streaks trailing the pushed piece. No hands or limbs. |
| `ability.shield` | one-shot, 1 s | `[defender, attacker]` | (pixelfx) an emerald lattice dome rings up over the defender, an impact star on the side facing the attacker, a ripple, sparks. |
| `ability.break` | one-shot, 0.95 s | `[target, capturer]` | (pixelfx) the target's ward rings up, a jagged strike from the capturer cracks it, it flashes and shatters into falling shards. |
| `ability.jump` | one-shot, 0.85 s | `[from, to, jumped square (optional)]` | (pixelfx) dust at take-off, a bright ribbon arc with a comet head, a chevron over the jumped piece, a landing ring. |
| `ability.quick` | one-shot, 0.6 s | `[from, to]` | (pixelfx) speed lines along the step, dust and skid puffs behind, a sparkle where it stops. |
| `ability.boom` | one-shot, 1.15 s | `[pawn's square, ...each square blasted]` | (pixelfx) a pop, a floor ring, fireballs along the diagonals, blasts on each square, chunks and soot. |
| `ability.confident` | one-shot, 0.95 s | `[capturer, ...each ally boosted]` | (pixelfx) a rose ring bursts over the squares round the capturer, then a double chevron rises from each boosted ally with sparkles. |
| `ability.zombie` | one-shot, 1 s | `[square the piece rises on]` | (pixelfx) the floor heaves and splits with a sickly green glow, dirt flies, a pale green flash, cold mist curls round it. Show the risen piece from frame 4 (about 0.3 s). |
| `ability.castle` | one-shot, 0.95 s | `[rook from, rook to, king to]` | (pixelfx) stone slabs thrust up one after another along the rook's path, dust streams along the rank, rings of stone dust where rook and king land. |
| `ability.struggle` | one-shot, 1.15 s | `[new king's square]` | (pixelfx) a shaft of light falls, a silver crown drops onto the piece with a small bounce, a floor ring and sparkles, a glint; it fades out. |
| `ability.fear` | one-shot, 1.1 s | `[captured piece's square, ...each enemy affected]` | (pixelfx) ink-dark shadow spreads in a ragged ring round the square, pale eyes open in it, each enemy touched gets a dark cloud and shivers. Not violet (portals). |
| `weather.carpet` | loop, 2 s | every Fire Carpet square | (pixelfx) the square broken into dark basalt slabs with lava flowing in the cracks, low flames and embers, all under the piece; taller flames lick up round the piece's foot over it. Crack pattern varies by square. |
| `weather.chill` | loop, 2 s | every Chill square | (pixelfx) a cold glaze, feathered frost creeping from the edges and low mist under the piece; snow sinking and frost crusted on the piece's foot over it. Pass that square's piece as `sprite`, one call per square. |
| `weather.quake` | loop, 2 s | every Quake square | (pixelfx) an earthy film with a jagged rift and corner cracks under the piece; twice a loop the rift gapes, a ripple runs out and dust bursts up; pebbles hop at the foot and tremor marks shiver at the square's sides (over). |
| `weather.collapse` | loop, 2 s | every hole | (pixelfx) the square fallen in: ragged rim, broken slabs, banded far wall, depth to black, crumbs dropping in. Under only. |
| `death.fell` | one-shot, 1.17 s | the hole the piece fell into | (pixelfx) the piece wobbles, drops into the hole darkening as it sinks out of sight, crumbs follow, dust puffs up. Pass `sprite` and remove the piece at once; keep `weather.collapse` running on that square. |
| `weather.wall` | loop, 2 s | every Ice Wall square | (pixelfx) the piece sealed in a softly rounded block of ice with fracture planes and a bright top face; frost crusts, ice caps and rime ticks on the piece itself; ice chunks at the foot; a glint slides across. Call once per square with that square's piece as `sprite` (or none for an empty square). |

Preview: open `docs/design/vfx/index.html` directly (single self-contained file, works from `file://`). Animated GIFs of every effect are in `docs/design/vfx/gif/`. Edit `page.html` / `preview.ts`, then rebuild with `node docs/design/vfx/build.mjs`.

## API (`web/src/vfx/index.ts`)

```ts
playEffect(canvas, name, squares, board, { delayMs? }): Promise<void>
startAmbient(canvas, name, squares, board, { sprite? }): () => void   // returns stop()
```

- Layers: pass `{ under, over }`. `under` sits between the squares and the pieces, below the skin's board and piece effects (AI 3); `over` sits above everything. Z-order: squares, VFX under, skin effects, pieces, VFX over. A single canvas also works (under is drawn first on it).
- Each canvas must cover exactly the 8x8 squares (not the frame). Size it with CSS to `squareSize * 8`; the engine sets the pixel size to `320 * floor(squareSize / 40)` and draws whole-number pixels only.
- Unknown names and invalid squares are ignored, never thrown.
- One shared stage per canvas, so loops and one-shots can run together.
- Pass `delayMs: 180` for effects that follow a piece slide.
- Reduced motion (`data-motion='reduce'` or the OS setting, unless `data-motion='full'`): one still frame for 300 ms, loops show one still frame. `data-move-effects='off'`: nothing is drawn.

## Weather warnings on squares

`startWarning(target, skill, squares, movesLeft, board)` frames each square a weather skill is about to hit, in that skill's look: `wall` ice bricks with a running glint, `chill` a rime edge with frost barbs, `carpet` a lava seam with embers, `rock` a dark rim with glowing nuggets and the rock's shadow growing in the middle, `quake` an earth rim with a crack that jolts with dust, `collapse` a dark rim crumbling into black notches. It grows as the skill nears: corner brackets at 8 to 6 moves left, long brackets at 5 to 3, a full frame that pulses with a faint tint at 2 and 1. It sits in the square's 4 px margin, under the piece, which never covers it. Call it again after every move (stop the old one). `warningIcon(skill, scale)` gives the skill's emblem as a canvas for the weather panel. The game must pick the squares when the warning starts: see `yeu-cau.md`.

## Piece status markers

Loops on a piece's square while it carries a count from `Piece` (`shared/src/weird/board.ts`). `statusEffects({ stun, weak, fear, boost, wait, burn })` returns the names to show; start each with `startAmbient(target, name, [square], board)`, and restart them when the piece moves or a count changes. They keep to the square's margin, the foot and the top few pixels over the head, so the piece stays readable (a test checks the body stays clear).

| Name | Shown while | Look |
|---|---|---|
| `status.stun` | `stun > 0` | warm yellow-orange stars circling the head with short trails, the back half behind the piece |
| `status.weak` | `weak > 0` | a dull slate shadow at the foot, down chevrons sinking at the right edge, a drop of sweat sliding at the left |
| `status.fear` | `fear > 0` | dark motes circling the head with trails (like stun), dark down arrows sliding over the piece's body, a shadow at the foot. The arrows are the one marker that crosses the body, as asked. |
| `status.boost` | `boost > 0` | a rose ring pulsing out at the foot, up chevrons rising at the left edge, sparkles at the sides |
| `status.wait` | `wait > 0` (zombie waiting) | sickly green mist curling at the foot, green motes drifting up the sides |
| `status.burn.1` .. `status.burn.4` | `burn` = 1 .. 4 | a fire ring at the foot and sparks, both stronger per stack; a progress bar in the left margin fills a quarter per stack; full (4) it flares and flames lick off it as a warning |
| `status.burnout` (one-shot, 0.83 s) | the 5th stack, the piece dies | the full bar flashes white hot and burns away top down into embers and ash. Play it together with `death.burned` on the same square, and stop the `status.burn.4` loop. |

GIF: `gif/status.gif` (top: stun, weak, fear, boost; bottom: wait, burn 1, burn 2, burn 4) and `gif/burn-bar.gif` (burn 1 to 4, then the 5th stack: burn-out with the burned death).

## pixelfx effects

Every weather effect (Fire Rock, Fire Carpet, Ice Wall, Chill, Quake, Collapse) and `death.fell` are made with [pixelfx](https://github.com/patch-gg/pixelfx) (MIT, Patch and Hugo Duprez), vendored in `web/src/vfx/pixelfx/` with its licence and a README of what was taken. `web/src/vfx/bridge.ts` bakes each effect once per seed and piece into RGBA frames (12 fps one-shots, 8 fps loops) and the stage draws them as images: pixelfx "back" on the under canvas, "front" on the over canvas. Loops are clipped to their own square.

Departures from style.md section 9, approved by the owner for these: pixelfx uses true translucency (the ice glass) and additive glow (lava, flash). Glow is kept low; it can be removed entirely by baking with `light: 0` if wanted.

## Rules followed (style.md section 9)

Checked by `web/src/vfx/vfx.test.ts`: for the painter effects (burn, bash), integer coordinates and solid colours from `palette.ts` only (no alpha, no gradients); for all, one-shots at 12 fps and at most 1.2 s, loops at 8 fps and inside their own square, fire carpet over-layer limited to the piece's foot, ice frost drawn on the piece given, rock starting at least three squares away and landing on its target. Colours: ice blue, lava orange and stone are used; honey is never used.

## For Claude (code)

- Mount two canvases (under and over the pieces) on `PixelBoard` and `GameBoard` and call the two functions from the `WeirdEvent` stream (`skill`, `burned`, `push`) and the weather tiles. For `burned` and a piece lost in a hole (`fell`), pass the piece image as `sprite` and remove the piece at once. For Ice Wall and Chill, start one loop per square with that square's piece (restart it when the piece changes). Nothing here touches game logic.
- Needed for later effects: events for freeze, weakened and stun ending, or permission to read `piece.stun`, `piece.weak`, `piece.burn` directly for status effects.
- The old CSS weather marks (`.wcb-fx.wall` and friends, gradients and flicker) break the alpha and no-gradient rule; they can be replaced by these effects once wired.

## Board skin VFX

Sprite strips per skin in `web/public/art/skins/<id>/fx/` (format: `docs/design/art/skin-checklist.md` section 4: 40x40 frames, alpha 0/255, at most 4 colours plus outline, 12 fps), played by CSS on the `.wc-fx` hooks in `web/src/ui/board-effects.css`. Each strip ends with one blank frame so the layer ends empty; the layer is invisible during the 180 ms slide. Hidden in reduced motion and with move effects off. Sources (pixelfx) and previews in `docs/design/vfx/skins/<id>/`.

| Skin | Effect | Frames | Layer | Look |
|---|---|---|---|---|
| `sakura-blossom` (rare) | `move` | 6 (0.5 s) | under | a ring of pollen dust, eight cherry petals burst from the foot and whirl half a turn round the piece's sides, shrinking away |
| `sakura-blossom` (rare) | `capture` | 8 (0.67 s) | over | a blossoming branch whips across the square corner to corner with a white streak and a flash ring, snaps away, the taken piece breaks into a storm of petals that flutter down to the edges; the middle 20x20 is clear from frame 3 |
| `royal-crimson` (epic) | `move` | 6 (0.5 s) | under | a gold royal seal stamps under the foot, four damask diamonds fly out, four-point glints pop at the sides; **pawns**: a plain wine carpet with gold hems rolls out and frays |
| `royal-crimson` (epic) | `capture` | 8 (0.67 s) | over | by the capturing piece (read from its image with `:has()`): queen and king a gold sword slash then gold coins; rook a shield ram; bishop gold lightning from above; knight hoof prints and clods; pawn a spear thrust, silver for white and black iron for black |
| `royal-crimson` (epic) | `idle` | 8 loop (6 fps) | over | rook, knight, bishop, queen: a small gold glint walks the upper outline, outside the silhouette, at most 6 px a frame; king: its crown gems twinkle in turn and a gold mote circles the crown; pawns none. Squares start at different frames |
| `royal-crimson` (epic) | `promote` | 12 (1 s) | over | gold beams rise up both edges, a ring at the foot, a laurel of glints closes over the head, glints rain down |
| `royal-crimson` (epic) | `mate` | 12 (1 s) | over | a gold crown pops off the king, spins as it arcs aside and clatters at the edge. On the checkmated king's square (hook added in PR #21) |
| `royal-crimson` (epic) | `result-win` / `result-lose` / `result-draw` | 24 (2 s) | over | gold fireworks and confetti / wine drapes fall from the top corners and lift / a silver and a gold sword cross over the head, then stand at the edges |
| `pet-board` (common, move only by request: starter skin, later an event skin) | `move` | 6 (0.5 s) | under | paw prints stamp into the free corners round the head-shaped piece: top left, top right, then the bottom pair as it sits, each kicking cream dust; toes wear away first, then the pads. 2 colours |
| `sun-moon-goddess` (epic) | `move` | 6 (0.75 s @ 8 fps) | over (`z-index: 3`) | (pixelfx) Sun (`move-sun.png`): expanding golden solar ring at the foot + short side sun-glints + rising sun motes around outer margins; Moon (`move-moon.png`): twin sweeping silver-blue crescent waves at the foot + rising starlight sparkles; Pawns (`move-pawn-sun/moon.png`): compact soft base ripple + 2–3 mini motes. Center 20×20 clear from frame 3 |
| `sun-moon-goddess` (epic) | `capture` | 8 (1.0 s @ 8 fps) | over (`z-index: 5`) | (pixelfx, split by side & piece class via `:has()`): Sun Royal (`wk/wq/wr` → `capture-sun-royal.png`): 8-ray white-gold solar flare burst → golden ring & 4 arc shockwaves + gravity embers; Moon Royal (`bk/bq/br` → `capture-moon-royal.png`): sweeping luminous lunar crescent slash → twin swirling silver arcs + shooting stars; Sun Light (`wb/wn/wp` → `capture-sun-light.png`): golden X-flare + 4 corner sun stars; Moon Light (`bb/bn/bp` → `capture-moon-light.png`): 4-point diamond star burst → twin lunar arcs + starlight shatter. Center 20×20 clear from frame 3 |
| `sun-moon-goddess` (epic) | `frame-vfx` (`idle` / `white` / `black`) | 24 (6×4 grid, 360×360, `frame-vfx.png`, `frame-win-sun.png`, `frame-win-moon.png`) | over frame (`holePx` 20,20,320,320 transparent) | `idle` (loop 130 ms): 4 glints orbit perimeter (silver-blue Moon top, gold Sun bottom), corners & crowns breathe softly; `white` / `black` (one-shot 90 ms, `holdFinal: true`): winning side's color wave sweeps along both rails and takes over the opponent's half of the frame |
| `sun-moon-goddess` (epic) | `ground-vfx` (`idle` / `white` / `black`) | 32 idle (8×4, 140 ms) / 24 win (6×4, 90 ms, `holdFinal: true`) | between `board.png` and `props-layer.png` | `idle-ground.png`: twin glints travel the zodiac ring, eclipse center breathes, 12 prop anchors twinkle; `win-white.png` / `win-black.png`: Solar or Lunar Eclipse wave sweeps from center across the opponent's half, recoloring the losing half into the winner's palette (ordered dither keeping 8×8 square contrast & piece readability intact) and lighting the zodiac/center emblem. Spec in `fx/ground-vfx.json` |
| `minimalist` (legendary, vector-sharp) | `move` | 8 (`0.3 s`, `128×288` per frame) | under (`z-index: 0`) | pixel-stretch directional blur trail kéo dài `2.25` ô rút nhanh lên thân quân cờ, nằm dưới layer quân cờ (`[data-piece]` nâng `z-index: 2`); màu theo phe qua `:has()`: `move-white.png` (Trắng, kéo từ dưới lên) & `move-black.png` (Đen, kéo từ trên xuống) |
| `minimalist` (legendary, vector-sharp) | `capture` | 8 (`0.5 s`, `128×128` per frame) | over (`z-index: 5`) | đỏ kiểu target (`#e53935`), chia 2 kiểu theo quân qua `:has()`: `capture-slash.png` (lát cắt chéo 45° + thoi + 4 tam giác) cho **Tốt, Xe, Vua**; `capture-target.png` (vòng ngắm + 4 góc chữ L + 4 tick ngắm + chấm khóa tâm) cho **Mã, Hậu, Tượng** |
| `minimalist` (legendary, vector-sharp) | `target` (ô đi) | CSS pulse (`2.6 s`, `0.92 ↔ 1.08`) | `::after` | hình vuông 4 cạnh đều nhau xoay 45°, 2 lớp không viền (`target-white.png` / `target-black.png`), tự đổi màu theo phe đang chọn trên cả `PixelBoard` & `GameBoard`; tắt animation khi `prefers-reduced-motion` |

Log of `board-effects.css` edits:
- 2026-12-12: sakura-blossom `move` and `capture` rules (owner-approved draft).
- 2026-12-12: royal-crimson `move` and `capture` rules, capture chosen per piece with `:has(img[src$='/<code>.png'])` (owner-approved draft); shared `wc-fx-strip` keyframes.
- 2026-12-12: royal-crimson `idle` (per piece via `:has()`, phase by `:nth-child(5n+k)`), `promote`, `mate`, `result-*`; shared `wc-fx-loop8` keyframes.
- 2026-12-12 (Claude code, owner reported the skin VFX could not be seen): sakura-blossom and royal-crimson `move` layer moved over the piece (z-index 3; under the piece only 1 to 4 percent of the square stayed visible on the pixel board), and all four strips slowed to 8 fps (move 0.75 s, capture 1 s, still inside the 1.2 s hook). AI 2 may redraw the move strips larger instead.
- 2026-12-13 (Role 3): sun-moon-goddess (epic) `move` and `capture` rules (8 pixelfx strips split by Sun/Moon & piece class via `:has()`, 8 fps, binary alpha, center 20×20 clear from frame 3, hidden under reduced-motion & `data-move-effects='off'`), metadata in `web/public/art/skins/sun-moon-goddess/fx/piece-vfx.json`.
- 2026-12-14 (Role 3): minimalist (legendary, vector-sharp) — `image-rendering: auto`, pulsing square-diamond targets per side (`target-white.png` / `target-black.png`, `2.6 s`), `move` blur trail under piece (`z-index: 0`, `move-white.png` / `move-black.png`, `300 ms`), and split red target `capture` VFX (`capture-slash.png` for P/R/K, `capture-target.png` for N/Q/B).

