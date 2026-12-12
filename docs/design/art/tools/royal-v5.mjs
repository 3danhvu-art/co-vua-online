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
    gold: T('#fff0a0', '#e6b440', '#ac7a1e'),
    fur: T('#ffffff', '#f4eee4', '#d0c6b8'),
    dark: T('#5a3a4a', '#3a2030', '#2a1420'),
  },
  b: {
    o: '#0a060c',
    body: T('#46424f', '#1f1c26', '#0f0d14'),
    steel: T('#54525e', '#302e3a', '#1a1822'),
    brass: T('#5a3c20', '#34200e', '#1e1208'),
    silk: T('#46243a', '#26121e', '#14080e'),
    red: T('#7a1e3a', '#521028', '#340818'),
    gold: T('#e2be5e', '#b0842a', '#74500f'),
    fur: T('#5e5a68', '#3a3644', '#24202c'),
    dark: T('#1a1620', '#0a060c', '#050307'),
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
    L('steel', [poly([[38, 52], [62, 52], [66, 62], [72, 75], [28, 75], [34, 62]]), ...BASE]),
    L('red', [poly([[42, 64], [58, 64], [61, 76], [39, 76]])], { o: 1 }),
    L('steel', [poly([[35, 42], [65, 42], [66, 58], [59, 67], [41, 67], [34, 58]])], { line: [capsule(50, 46, 50, 63, 2.6)] }),
    L('steel', [circle(31, 45, 6.5), circle(69, 45, 6.5)]),
    L('gold', [rect(25, 41, 37, 45, 2), rect(63, 41, 75, 45, 2)], { o: 1 }),
    L('steel', [circle(50, 27, 13), rect(37, 27, 63, 39, 2)], { line: [capsule(42, 30, 58, 30, 3.4)] }),
    L('gold', [rect(37, 38, 63, 43, 2)], { o: 1 }),
    L('gold', [capsule(50, 12, 50, 21, 5)], { o: 1 }),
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
    L('steel', [poly([[37, 21], [41, 18], [35, 33], [23, 45], [16, 48], [15, 43], [25, 32]])]),
    L('gold', [capsule(39, 21, 21, 43, 2.4)], { o: 1 }),
    L('dark', [circle(45, 31, 4.2)], { o: 0 }),
    L('red', [poly([[47, 54], [80, 52], [79, 66], [75, 76], [29, 76], [32, 67], [41, 59]])], { o: 1 }),
    L('gold', [poly([[46, 53], [80, 50], [80, 55], [46, 58]])], { o: 1 }),
    rim,
  ],
  // king: royal silk robe on the default round body, ermine mantle, diagonal sash, big crown with a cross (no armour)
  k: [
    L('silk', [ellipse(50, 50, 32, 21), poly([[38, 64], [62, 64], [68, 77], [32, 77]]), ...BASE], { line: [capsule(50, 40, 50, 76, 2.6)] }),
    L('red', [capsule(28, 42, 64, 66, 7)], { o: 1 }),
    L('gold', [circle(64, 66, 4)], { o: 1 }),
    L('fur', [ellipse(50, 36, 27, 8)], { o: 1, line: [circle(32, 36, 1.7), circle(44, 39, 1.7), circle(56, 39, 1.7), circle(68, 36, 1.7)] }),
    L('gold', [poly([[30, 32], [30, 16], [38, 22], [44, 12], [50, 19], [56, 12], [62, 22], [70, 16], [70, 32]])], { o: 1 }),
    L('red', [circle(50, 26, 3.2), circle(38, 27, 2.4), circle(62, 27, 2.4)], { o: 0 }),
    L('gold', [rect(45, 0, 55, 13, 1.5), rect(39.5, 3, 60.5, 9, 1.5)], { o: 1 }),
    rim,
  ],
  // queen: the default queen (cup crown with five balls) in silk, wearing a crimson mantle with gold clasps,
  // a gold crown band with gems, a pearl necklace with a crimson pendant
  q: [
    L('red', [poly([[24, 50], [76, 50], [88, 86], [12, 86]])]),
    L('gold', [poly([[12, 86], [16, 70], [20, 70], [17, 86]]), poly([[88, 86], [84, 70], [80, 70], [83, 86]])], { o: 1 }),
    L('silk', [poly([[15, 23], [29, 47], [33, 20], [42, 45], [50, 18], [58, 45], [67, 20], [71, 47], [85, 23], [76, 67], [24, 67]]), rect(26, 62, 74, 71, 3), ...BASE]),
    L('gold', [circle(15, 21, 6), circle(33, 18, 6), circle(50, 16, 6), circle(67, 18, 6), circle(85, 21, 6)], { o: 1 }),
    L('red', [circle(50, 16, 2.6)], { o: 0 }),
    L('gold', [rect(26, 60, 74, 67, 2.5)], { o: 1 }),
    L('red', [circle(38, 63.5, 2.2), circle(50, 63.5, 2.6), circle(62, 63.5, 2.2)], { o: 0 }),
    L('red', [poly([[22, 49], [33, 49], [32, 70], [28, 87], [13, 87], [17, 70]]), poly([[67, 49], [78, 49], [83, 70], [87, 87], [72, 87], [68, 70]])]),
    L('gold', [poly([[31, 51], [33, 51], [31, 70], [28, 86], [26, 86], [29, 70]]), poly([[67, 51], [69, 51], [71, 70], [74, 86], [72, 86], [69, 70]])], { o: 0 }),
    L('gold', [capsule(34, 50, 50, 55, 2.6), capsule(50, 55, 66, 50, 2.6)], { o: 0 }),
    L('red', [poly([[46, 54], [54, 54], [50, 60]])], { o: 1 }),
    L('gold', [circle(25, 52, 4), circle(75, 52, 4)], { o: 1 }),
    rim,
  ],
};

export function royalV5(type, side) {
  const P = MAT[side];
  const c = new Canvas(40, 40);
  for (const ly of DESIGN[type]) drawLayer(c, { add: ly.add, cut: ly.cut, line: ly.line, tones: { ...P[ly.k], o: P.o }, outline: ly.o ?? 2 }, { m: type === 'n' ? 3 : 2 });
  return c;
}
