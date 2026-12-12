// Royal Crimson pieces, round 5 (owner feedback on round 4):
//  - one grey armour on every piece looked repetitive; pauldrons too big for the body; reds were swapped in feel
//  - pauldrons only on the pawn, longer cuirass; rook in a different armour and colour; bishop as a robed mage;
//    knight keeps the dot eye and gets a crimson mane; king in royal silk (no armour); queen richer.
// Each piece keeps the default structure (base, proportions). Geometry in 0..100, margin 2 (a little taller).
import { Canvas } from './pixel.mjs';
import { circle, ellipse, rect, poly, capsule, drawLayer } from './vector.mjs';
import { PIECES } from './shapes.mjs';

const T = (H, B, S) => ({ H, B, S });
// white side: light materials, bright crimson; black side: dark materials, deep wine (never brighter than its gold)
const MAT = {
  w: {
    o: '#3a2030',
    body: T('#fffaf0', '#ebe2cf', '#c4b596'),
    steel: T('#f4f4fa', '#ccccd8', '#9494a6'),
    brass: T('#fff8e0', '#f2dca8', '#c8a46a'),
    silk: T('#ffffff', '#f6eedd', '#d6c4a2'),
    red: T('#f27c94', '#d23a5a', '#a02646'),
    gold: T('#fffbe0', '#f4d070', '#c4943a'),
    fur: T('#ffffff', '#f4eee4', '#d0c6b8'),
    dark: T('#5a3a4a', '#3a2030', '#2a1420'),
    eye: T('#2a1420', '#2a1420', '#2a1420'),
  },
  b: {
    o: '#0a060c',
    body: T('#46424f', '#1f1c26', '#0f0d14'),
    steel: T('#54525e', '#302e3a', '#1a1822'),
    brass: T('#5a3c20', '#34200e', '#1e1208'),
    silk: T('#3a1c2e', '#1c0c16', '#0c0508'),
    red: T('#d0506e', '#a82a4a', '#701830'),
    gold: T('#ffe88a', '#d8a838', '#8a6018'),
    fur: T('#5e5a68', '#3a3644', '#24202c'),
    dark: T('#1a1620', '#0a060c', '#050307'),
    eye: T('#ffffff', '#ffffff', '#ffffff'),
  },
};
// one seamless foot, flaring gently into the plinth like the default pieces (drawn in the piece's own material)
const BASE = [poly([[30, 70], [70, 70], [73, 76], [78, 80], [82, 84], [83, 89], [81, 93], [19, 93], [17, 89], [18, 84], [22, 80], [27, 76]])];
// a thin gold inlay on the plinth, no outline, so the foot stays one piece
const rim = { k: 'gold', add: [rect(19, 85, 81, 87.5)], o: 0 };
const L = (k, add, extra = {}) => ({ k, add, ...extra });

const DESIGN = {
  // foot soldier: round helm, small pauldrons, a longer steel cuirass, crimson tabard tail, steel legs = default bell
  p: [
    // pawn: the default pawn (round head, collar, bell) in its side colour, crimson scarf, holding a short spear
    L('body', [circle(50, 27, 13), poly([[38, 47], [62, 47], [66, 60], [72, 75], [28, 75], [34, 60]]), ...BASE]),
    L('steel', [ellipse(50, 22, 14, 11)], { line: [] }),
    L('gold', [rect(31, 24, 69, 29, 2.5)], { o: 1 }),
    L('steel', [capsule(50, 9, 50, 13, 3.5)]),
    L('red', [rect(31, 40, 69, 49, 4)], { o: 1 }),
    L('red', [poly([[56, 47], [63, 47], [60, 60], [55, 58]])], { o: 1 }),
    L('steel', [poly([[80, 10], [85, 20], [80, 26], [75, 20]])]),
    L('brass', [rect(78, 25, 82, 78, 1)], { o: 1 }),
    L('gold', [rect(76.5, 50, 83.5, 56, 1.5)], { o: 1 }),
    rim,
  ],
  // castle warden: brass fortress armour, big square chest, crimson tower tabard, battlement great helm
  r: [
    L('brass', [poly([[27, 38], [73, 38], [75, 76], [25, 76]]), ...BASE]),
    L('red', [poly([[38, 44], [62, 44], [62, 70], [50, 76], [38, 70]])], { o: 1 }),
    L('gold', [rect(44, 52, 56, 66, 1), rect(42, 48, 46, 53, 0.5), rect(48, 48, 52, 53, 0.5), rect(54, 48, 58, 53, 0.5)], { o: 1, line: [rect(48, 59, 52, 66, 1)] }),
    L('brass', [rect(24, 6, 36, 22, 1.5), rect(44, 6, 56, 22, 1.5), rect(64, 6, 76, 22, 1.5), rect(27, 18, 73, 38, 3)], { line: [capsule(36, 28, 64, 28, 3.4)] }),
    L('gold', [rect(24, 18, 76, 23, 2)], { o: 1 }),
    L('gold', [rect(27, 36, 73, 41, 2)], { o: 1 }),
    rim,
  ],
  // mage bishop: teardrop hood with the crimson slit, shadowed face with two glints, flowing robe with a gold stole
  b: [
    L('silk', [poly([[36, 48], [64, 48], [74, 78], [26, 78]]), ...BASE]),
    L('gold', [poly([[43, 50], [47, 50], [44, 78], [39, 78]]), poly([[53, 50], [57, 50], [61, 78], [56, 78]])], { o: 1 }),
    L('silk', [circle(50, 36, 18), poly([[50, 3], [67, 28], [33, 28]])]),
    L('dark', [ellipse(50, 42, 10, 8)], { o: 1 }),
    L('red', [capsule(63, 12, 49, 28, 5.5)], { o: 1 }),
    L('gold', [circle(50, 4, 4.5)], { o: 1 }),
    L('gold', [circle(45, 42, 1.8), circle(55, 42, 1.8)], { o: 0 }),
    L('red', [circle(50, 58, 3.6)], { o: 1 }),
    rim,
  ],
  // warhorse: default head in side colour, steel chanfron with gold trim, black dot eye, crimson mane, caparison
  n: [
    L('red', [circle(60, 6, 6), circle(68, 12, 6.5), circle(76, 20, 7), circle(82, 30, 7), circle(86, 42, 7), circle(87, 54, 6.5), circle(84, 65, 6)]),
    L('body', [PIECES.n.add[0], ...BASE]),
    L('steel', [poly([[34, 23], [38, 20], [31, 33], [22, 44], [16, 48], [15, 43], [24, 32]])]),
    L('gold', [capsule(35, 23, 19, 44, 2.2)], { o: 1 }),
    L('eye', [circle(51, 30, 4.2)], { o: 0 }),
    L('red', [poly([[47, 54], [80, 52], [79, 66], [75, 76], [29, 76], [32, 67], [41, 59]])], { o: 1 }),
    L('gold', [poly([[46, 53], [80, 50], [80, 55], [46, 58]])], { o: 1 }),
    rim,
  ],
  // king: royal silk robe on the default round body, ermine mantle, diagonal sash, big crown with a cross (no armour)
  k: [
    // king: royal silk robe; a big gold crown grows straight out of the body (no hat line), cross on top;
    // a gold belt with a crimson brooch and a gold hem panel instead of the sash
    L('silk', [ellipse(50, 52, 32, 20), poly([[38, 64], [62, 64], [68, 77], [32, 77]]), ...BASE]),
    L('gold', [poly([[24, 44], [22, 18], [33, 27], [41, 13], [50, 22], [59, 13], [67, 27], [78, 18], [76, 44]])], { o: 1 }),
    L('red', [circle(50, 35, 3.6), circle(36, 37, 2.6), circle(64, 37, 2.6)], { o: 0 }),
    L('gold', [rect(43.5, -1, 56.5, 17, 1.5), rect(37, 3, 63, 10, 1.5)], { o: 1 }),
    L('gold', [rect(20, 56, 80, 61, 2)], { o: 1 }),
    L('red', [poly([[50, 53], [55, 58.5], [50, 64], [45, 58.5]])], { o: 1 }),
    L('red', [poly([[43, 64], [57, 64], [62, 79], [38, 79]])], { o: 1 }),
    L('gold', [capsule(50, 66, 50, 77, 2.4)], { o: 0 }),
    rim,
  ],
  // queen: the default queen (cup crown with five balls) in silk, wearing a crimson mantle with gold clasps,
  // a gold crown band with gems, a pearl necklace with a crimson pendant
  q: [
    L('red', [poly([[24, 62], [76, 62], [88, 86], [12, 86]])]),
    L('gold', [poly([[12, 86], [16, 70], [20, 70], [17, 86]]), poly([[88, 86], [84, 70], [80, 70], [83, 86]])], { o: 1 }),
    L('silk', [poly([[15, 23], [29, 47], [33, 20], [42, 45], [50, 18], [58, 45], [67, 20], [71, 47], [85, 23], [76, 67], [24, 67]]), rect(26, 62, 74, 71, 3), ...BASE]),
    L('gold', [circle(15, 21, 6), circle(33, 18, 6), circle(50, 16, 6), circle(67, 18, 6), circle(85, 21, 6)], { o: 1 }),
    L('red', [circle(50, 16, 2.6)], { o: 0 }),
    L('gold', [rect(26, 60, 74, 67, 2.5)], { o: 1 }),
    L('red', [circle(38, 63.5, 2.2), circle(50, 63.5, 2.6), circle(62, 63.5, 2.2)], { o: 0 }),
    L('red', [poly([[23, 62], [33, 62], [32, 72], [28, 87], [13, 87], [17, 72]]), poly([[67, 62], [77, 62], [83, 72], [87, 87], [72, 87], [68, 72]])]),
    L('gold', [poly([[31, 64], [33, 64], [31, 72], [28, 86], [26, 86], [29, 72]]), poly([[67, 64], [69, 64], [71, 72], [74, 86], [72, 86], [69, 72]])], { o: 0 }),
    L('gold', [capsule(34, 50, 50, 55, 2.6), capsule(50, 55, 66, 50, 2.6)], { o: 0 }),
    L('red', [poly([[46, 54], [54, 54], [50, 60]])], { o: 1 }),
    L('gold', [circle(26, 64, 4), circle(74, 64, 4)], { o: 1 }),
    rim,
  ],
};

export function royalV5(type, side) {
  const P = MAT[side];
  const c = new Canvas(40, 40);
  for (const ly of DESIGN[type]) drawLayer(c, { add: ly.add, cut: ly.cut, line: ly.line, tones: { ...P[ly.k], o: P.o }, outline: ly.o ?? 2 }, { m: type === 'n' ? 3 : 2 });
  return c;
}
