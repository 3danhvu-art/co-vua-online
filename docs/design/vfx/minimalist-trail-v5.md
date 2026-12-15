# Minimalist · Trail V5

Runtime: `web/src/ui/skins/minimalist-trail-shape.ts` and `MinimalistTrail.tsx`.
Exact approved reference: `Minimalist-Trail-Toan-Than-V5-Source.zip`;
SHA-256 `dbde99afd0a20851fc8bc778a74486bdb7b2f71cca795419551d7234bc3b3fc8`.

| Quân | Di chuyển (ms) | Đuôi rút sau khi tới (ms) | Chiều dài tối đa (ô) |
| --- | ---: | ---: | ---: |
| Tốt | 160 | 120 | 0.88 |
| Mã | 200 | 140 | 2.10 |
| Tượng | 180 | 140 | 2.28 |
| Xe | 220 | 160 | 2.52 |
| Hậu | 220 | 160 | 2.49 |
| Vua | 160 | 125 | 0.94 |

V5 uses the board's actual stock piece PNG. It blends 68 normalized samples of the already traversed path with premultiplied alpha and a mild uncolored blur. The live piece stays sharp and ahead of its dissolving wake. The preview references at 50 fps; runtime samples at the display's animation clock. Only a bounded swept rectangle is painted, not an 8×8 framebuffer. No new images or network resources are required for V5.

Only fresh, visibly disclosed quiet moves qualify. Weird never infers an unseen or disguised identity or paints through thick fog. Existing capture, promotion, castling and gameplay paths are unchanged. A legal hand-drag lands immediately and uses only the brief retracting tail; cancel/illegal drop cannot trigger a trail. Review, disabled/reduced motion, a superseding move and changed facing clear the effect. No input handlers are gated on the visual clock.
