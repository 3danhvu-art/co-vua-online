// Piece silhouettes of the default set, as geometry in a 0..100 space (see vector.mjs).
// Shared by gen-final.mjs and the skin generators so skins keep the same shapes.
import { circle, ellipse, rect, poly, capsule } from './vector.mjs';

export const BASE = [rect(17, 80, 83, 93, 5), rect(24, 73, 76, 82, 3)];
export const sw = 4; // detail stroke width (units) at 40px ≈ 1.6px
export const PIECES = {
  p: { add: [circle(50, 27, 13), rect(32, 41, 68, 49, 4), poly([[40, 48], [60, 48], [62, 58], [67, 68], [72, 75], [28, 75], [33, 68], [38, 58]]), ...BASE] },
  r: {
    add: [rect(24, 12, 37, 28, 2), rect(43.5, 12, 56.5, 28, 2), rect(63, 12, 76, 28, 2), rect(24, 22, 76, 34, 3), poly([[30, 33], [70, 33], [73, 75], [27, 75]]), ...BASE],
    line: [capsule(28, 34, 72, 34, sw)],
  },
  b: {
    add: [circle(50, 42, 19), poly([[50, 5], [67, 34], [33, 34]]), rect(40, 58, 60, 66, 3), poly([[38, 65], [62, 65], [68, 75], [32, 75]]), ...BASE],
    cut: [capsule(64, 16, 49, 40, 7)],
  },
  n: {
    add: [
      poly([[50, 14], [55, 3], [62, 13], [72, 22], [79, 37], [81, 54], [78, 68], [75, 76], [29, 76], [32, 67], [41, 59], [47, 53], [42, 52], [33, 55], [23, 57], [15, 52], [14, 45], [19, 38], [29, 28], [40, 19]]),
      ...BASE,
    ],
    line: [circle(44, 31, 3.6)],
  },
  k: {
    add: [rect(43.5, 0, 56.5, 28, 2), rect(32, 6, 68, 18, 2), ellipse(50, 46, 31, 19), poly([[39, 62], [61, 62], [67, 75], [33, 75]]), ...BASE],
    line: [capsule(50, 29, 50, 63, sw)],
  },
  q: {
    add: [
      poly([[15, 23], [29, 47], [33, 20], [42, 45], [50, 18], [58, 45], [67, 20], [71, 47], [85, 23], [76, 67], [24, 67]]),
      circle(15, 21, 6), circle(33, 18, 6), circle(50, 16, 6), circle(67, 18, 6), circle(85, 21, 6),
      rect(26, 62, 74, 71, 3), poly([[34, 70], [66, 70], [70, 76], [30, 76]]), ...BASE,
    ],
    line: [capsule(26, 63, 74, 63, sw)],
  },
};
export const PIECE_ORDER = ['k', 'q', 'r', 'b', 'n', 'p'];
