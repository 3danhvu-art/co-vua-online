// WeirdChess burn bar burning out: the fifth stack. The full burn bar in the square's left margin flashes white hot,
// then burns away from the top down into embers and flakes of ash, its frame blackening and breaking. Play it with
// the burned death effect on the same square.
// The square is x -20..20, y -40..0. All in draw.
import { hex, rng, clamp } from "../../core/index.js";
import { BAR, barFrame, barFill } from "./status.js";

export const meta = {
  name: "Burn bar burns out",
  desc: "A full fire bar at a square's edge flashes white hot and burns away from the top down into embers and ash, its frame blackening and breaking.",
  tags: ["weirdchess", "status", "burn", "bar", "one-shot"],
  size: [56, 72],
  origin: [28, 52],
  duration: 0.8,
  loop: false,
  fps: 30,
  bg: "ground",
  options: { seed: 3 },
};

const FIRE = ["#3a0c08", "#6e1a0e", "#b0300f", "#e8561a", "#ff8a2a", "#ffc23d", "#ffe680"].map(hex);
const ASH = ["#1a1716", "#3b3532", "#6b625c", "#9a918a"].map(hex);
const H = BAR.bottom - BAR.top + 1;

export function draw(p, t, o) {
  const burn = clamp((t - 0.12) / 0.4); // how far down the bar has burned
  const cut = BAR.top + Math.round(burn * H);
  if (t < 0.12) {
    barFill(p, BAR.top, BAR.bottom, t, true);
    barFrame(p, t < 0.06 ? hex("#ffffff") : FIRE[6]);
    p.glow(BAR.x + 2, (BAR.top + BAR.bottom) / 2, 14, FIRE[5], 0.5);
  } else {
    if (cut <= BAR.bottom) barFill(p, cut, BAR.bottom, t, false);
    // the frame below the burn line, scorched black just under it
    for (let y = Math.max(cut, BAR.top); y <= BAR.bottom; y++) {
      const c = y - cut < 3 ? FIRE[4] : y - cut < 6 ? ASH[0] : hex("#e9e4ef");
      p.px(BAR.x, y, c);
      p.px(BAR.x + 3, y, c);
    }
    const fade = 1 - clamp((t - 0.55) / 0.2);
    if (burn < 1) for (let x = BAR.x; x <= BAR.x + 3; x++) p.px(x, Math.min(cut, BAR.bottom + 1), FIRE[6]);
    else if (fade > 0) for (let x = BAR.x; x <= BAR.x + 3; x++) p.dot(x, BAR.bottom + 1, ASH[1], fade);
  }
  // embers flying off and ash flakes drifting down from where it burned
  const g = rng(o.seed, 1);
  for (let i = 0; i < 26; i++) {
    const born = 0.12 + g.next() * 0.4, life = g.range(0.18, 0.3), a = (t - born) / life, y0 = BAR.top + (born - 0.12) / 0.4 * H, x0 = BAR.x + g.int(0, 3);
    const ember = i % 2 === 0, dx = g.range(-2, 6), dy = ember ? -g.range(4, 10) : g.range(3, 8);
    if (a <= 0 || a >= 1) continue;
    const x = Math.round(x0 + dx * a), y = Math.round(y0 + dy * a);
    p.px(x, y, ember ? (a < 0.4 ? FIRE[6] : a < 0.75 ? FIRE[4] : FIRE[2]) : a < 0.5 ? ASH[3] : ASH[2]);
  }
}
