// Shared by weird/pit (the hole, a loop) and weird/pit-fall (a piece dropping into it): the hole's shape and its
// near rim. Files starting with _ are helpers, not effects. The square is x -20..20, y -40..0.
import { noise } from "../../core/index.js";

export const PIT = { cx: 0, cy: -19, rx: 16, ry: 14 };
export const EARTH = ["#07050a", "#140d0b", "#2b1e17", "#4a3628", "#6f5640", "#9b8062", "#c7ad88"];

/** The hole's radius at angle a (ragged), as a share of its ellipse. */
export const edge = (a, seed) => 1 + 0.1 * noise(a * 1.7 + 4, seed) + 0.06 * noise(a * 4.1, seed + 7);

/** How far (x, y) is inside the hole: < 1 inside, the angle round it. */
export function inHole(x, y, seed) {
  const dx = (x - PIT.cx) / PIT.rx, dy = (y - PIT.cy) / PIT.ry, a = Math.atan2(dy, dx);
  return [Math.hypot(dx, dy) / edge(a, seed), a];
}

/** The lowest y of the hole at column x (its near rim), or -Infinity where the hole doesn't reach. */
export function nearRim(x, seed) {
  for (let y = 0; y > -40; y--) if (inHole(x + 0.5, y + 0.5, seed)[0] < 1) return y;
  return -Infinity;
}
