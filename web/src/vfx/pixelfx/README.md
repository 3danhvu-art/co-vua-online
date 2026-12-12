# pixelfx (vendored)

Part of [pixelfx](https://github.com/patch-gg/pixelfx) by Patch and Hugo Duprez, MIT License (see `LICENSE`).

- `core/`: the pixelfx core, unchanged. `core/sim.js` adapts Sprite Fusion's open-source pixel art VFX
  (https://www.spritefusion.com/pixel-art-vfx), Copyright (c) 2026 Hugo Duprez, MIT License.
- `fx/fire/_lib.js`: the library's fire helpers, unchanged.
- `fx/weird/`: WeirdChess effects made for this game with pixelfx (lava floor, ice block, fire rock). Their
  sources, with sample pieces for previews, are kept in a pixelfx checkout; `_pieces.js` here is an empty stub.
- `*.d.ts`: types for the parts the game imports.

`../bridge.ts` bakes these effects into RGBA frames and hands them to the VFX stage.
