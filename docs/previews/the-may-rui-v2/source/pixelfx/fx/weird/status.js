// WeirdChess status markers: small loops on a piece's square that say what is wrong (or right) with it, kept to the
// square's margin, the foot and a little over the head so the piece stays readable (fear's arrows cross the body). Option kind:
//   stun   warm yellow stars circling the head with short trails, the back half behind the piece
//   weak   a dull slate haze at the foot, down chevrons sinking at the right edge, a slow drip of sweat
//   fear   dark motes circling the head with trails, dark arrows sliding down over the body, a shadow at the foot
//   boost  a rose ring pulsing at the foot, chevrons rising at the left edge, a sparkle now and then
//   burn   a fire ring at the foot and sparks, both stronger with more stacks; a bar in the left margin fills a
//          quarter per stack (level 1..4), and when full it flares and flames lick off it as a warning
//   wait   a zombie waiting to move: sickly green mist curling at the foot (under), a few green motes at the sides
// The square is x -20..20, y -40..0. Floor parts are in drawBack (under the piece), the rest in draw.
import { hex, TAU, WHITE, clamp } from "../../core/index.js";
import { cycle } from "../../core/particles.js";

export const meta = {
  name: "Piece status markers",
  desc: "Small looping markers on a chess piece's square: stun stars, a weak haze, a fear cloud, a rose boost ring, burn stacks as flame pips, zombie mist.",
  tags: ["weirdchess", "status", "marker", "loop"],
  size: [56, 64],
  origin: [28, 52],
  duration: 2,
  loop: true,
  fps: 30,
  bg: "ground",
  options: { kind: "stun", level: 2, seed: 1 },
};

const P = (a) => a.map(hex);
const STAR = P(["#5a3208", "#b86a12", "#ff9f3a", "#ffd36b", "#fff3c4"]);
const SLATE = P(["#1c2230", "#36405a", "#7d8bab", "#c8d2ea"]);
const INK = P(["#07060b", "#15121d", "#2a2533", "#4a4356", "#8a8298"]);
const ROSE = P(["#3a0f2a", "#6e1f52", "#b0347f", "#e05aa8", "#ff8ccc", "#ffd1ea"]);
const FIRE = P(["#3a0c08", "#6e1a0e", "#b0300f", "#e8561a", "#ff8a2a", "#ffc23d", "#ffe680"]);
const ROT = P(["#0e1a0c", "#1f3a17", "#3c6b22", "#6da832", "#a8e05a", "#e2ffb0"]);

const ph = (t) => (t / meta.duration) * TAU;

function sparkle(p, x, y, big, c, core) {
  p.px(x, y, core);
  for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) p.px(x + a, y + b, c);
  if (big) for (const [a, b] of [[2, 0], [-2, 0], [0, 2], [0, -2]]) p.px(x + a, y + b, c);
}

function chevron(p, x, y, dir, c, edge, k) {
  for (let i = 0; i < 4; i++)
    for (const sd of [-1, 1]) {
      p.dot(x + sd * i, y + dir * i - dir, edge, k);
      p.dot(x + sd * i, y + dir * i, c, k);
      p.dot(x + sd * i, y + dir * i + dir, c, k);
      p.dot(x + sd * i, y + dir * i + 2 * dir, edge, k);
    }
}

// things circling the head, each with a short trail behind it; the half with sin < 0 is behind the piece
const TRAIL = 4, STEP = 0.2;
function orbit(p, t, back, n, head, tail) {
  for (let i = 0; i < n; i++)
    for (let k = TRAIL; k >= 0; k--) {
      const a = ph(t) + (i / n) * TAU - k * STEP, s = Math.sin(a);
      if (back !== s < 0) continue;
      const x = Math.round(Math.cos(a) * 12), y = Math.round(-35 + s * 3);
      if (k === 0) head(p, x, y, s);
      else tail(p, x, y, 1 - k / (TRAIL + 1), s);
    }
}
const starHead = (p, x, y, s) => sparkle(p, x, y, s > -0.2, s < 0 ? STAR[2] : STAR[3], s < 0 ? STAR[3] : STAR[4]);
const starTail = (p, x, y, k, s) => p.dot(x, y, k > 0.6 ? STAR[3] : STAR[2], k * (s < 0 ? 0.6 : 1));
const inkHead = (p, x, y, s) => {
  for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) p.px(x + a, y + b, INK[s < 0 ? 1 : 0]);
  p.px(x, y, INK[4]);
};
const inkTail = (p, x, y, k, s) => p.dot(x, y, k > 0.6 ? INK[2] : INK[3], k * (s < 0 ? 0.6 : 0.95));

// the burn bar in the left margin (x -20..-17): a quarter fills per stack, at 4 it flares as a warning
export const BAR = { x: -20, top: -29, bottom: -2 };
const SEG = 7;
export function barFrame(p, c) {
  for (let y = BAR.top; y <= BAR.bottom; y++) { p.px(BAR.x, y, c); p.px(BAR.x + 3, y, c); }
  for (const y of [BAR.top - 1, BAR.bottom + 1]) for (let x = BAR.x; x <= BAR.x + 3; x++) p.px(x, y, c);
}
export function barFill(p, y0, y1, t, hot) {
  for (let y = y0; y <= y1; y++) {
    const h = (BAR.bottom - y) / (BAR.bottom - BAR.top), shim = ((y + Math.floor(t * 20)) % 7 === 0);
    const c = hot ? (shim ? WHITE : FIRE[6]) : shim ? FIRE[6] : h > 0.7 ? FIRE[5] : h > 0.4 ? FIRE[4] : FIRE[3];
    p.px(BAR.x + 1, y, c);
    p.px(BAR.x + 2, y, h > 0.4 ? FIRE[4] : FIRE[2]);
  }
}
function burnBar(p, t, L) {
  const warn = L >= 4, pulse = Math.floor(t * 6) % 2 === 0;
  for (let y = BAR.top; y <= BAR.bottom; y++) for (const x of [BAR.x + 1, BAR.x + 2]) p.blend(x, y, FIRE[0], 0.6);
  const filled = BAR.bottom + 1 - L * SEG;
  barFill(p, filled, BAR.bottom, t, warn && pulse);
  for (let n = 1; n < 4; n++) { const y = BAR.bottom + 1 - n * SEG; if (y > filled) { p.px(BAR.x + 1, y, FIRE[1]); p.px(BAR.x + 2, y, FIRE[1]); } }
  barFrame(p, warn ? (pulse ? FIRE[6] : FIRE[4]) : hex("#e9e4ef"));
  if (!warn) return;
  // flames licking off the full bar: the warning
  cycle(t, 2, 14, 77, 0.35, (age, life, r) => {
    const u = age / life, y0 = Math.round(r.range(BAR.top, BAR.bottom)), x = BAR.x + 3 + Math.round(u * r.range(1, 3)), y = Math.round(y0 - u * 6);
    p.px(x, y, u < 0.35 ? FIRE[6] : u < 0.7 ? FIRE[4] : FIRE[2]);
    if (u < 0.5) p.px(x, y + 1, FIRE[3]);
  });
  for (let i = 0; i < 2; i++) {
    const h = 3 + ((Math.floor(t * 12) + i * 2) % 3);
    for (let j = 0; j < h; j++) p.px(BAR.x + 1 + i - (i === 2 && j > 1 ? 1 : 0), BAR.top - 2 - j, j < 1 ? FIRE[4] : j < h - 1 ? FIRE[5] : FIRE[6]);
  }
}

function foot(p, rx, ry, c, k) {
  for (let y = -ry; y <= ry; y++)
    for (let x = -rx; x <= rx; x++) {
      const d = (x / rx) ** 2 + (y / ry) ** 2;
      if (d <= 1) p.blend(x, -3 + y, c, k * (d > 0.6 ? 1 : 0.6));
    }
}

export function drawBack(p, t, o) {
  const k = o.kind;
  if (k === "stun") orbit(p, t, true, 3, starHead, starTail);
  else if (k === "fear") orbit(p, t, true, 5, inkHead, inkTail);
  else if (k === "weak") foot(p, 15, 3, SLATE[0], 0.6);
  else if (k === "boost") {
    const u = (t % 1) / 1, rx = 8 + u * 9;
    for (let i = 0; i < 40; i++) {
      const a = (i / 40) * TAU;
      p.dot(Math.round(Math.cos(a) * rx), Math.round(-3 + Math.sin(a) * rx * 0.25), i % 2 ? ROSE[3] : ROSE[4], 0.9 * (1 - u));
    }
  } else if (k === "burn") {
    const L = clamp(o.level ?? 1, 1, 4), fl = 0.85 + 0.15 * Math.sin(ph(t) * 4);
    foot(p, 14, 3, FIRE[2], (0.12 + 0.1 * L) * fl);
    for (let i = 0; i < 48; i++) {
      const a = (i / 48) * TAU, w = Math.sin(a * 3 + ph(t) * 2) * 0.5 + 0.5;
      p.dot(Math.round(Math.cos(a) * 15), Math.round(-3 + Math.sin(a) * 3), w > 0.5 ? FIRE[4] : FIRE[3], (0.2 + 0.18 * L) * fl);
    }
  } else if (k === "wait") {
    foot(p, 15, 3, ROT[1], 0.6);
    cycle(t, 2, 6, (o.seed ?? 1) + 11, 1.1, (age, life, r) => {
      const u = age / life, sd = r.next() < 0.5 ? -1 : 1, x = sd * (8 + r.range(0, 6) + u * 4), y = -2 - u * r.range(6, 12);
      p.disc(x, y, 2 + u * 2, (d) => (d < 0.5 ? ROT[3] : ROT[2]), (d) => (1 - u) * (d < 0.5 ? 0.8 : 0.45));
    });
  } else if (k === "fear") foot(p, 15, 3, INK[1], 0.7);
}

export function draw(p, t, o) {
  const k = o.kind, s = o.seed ?? 1;
  if (k === "stun") orbit(p, t, false, 3, starHead, starTail);
  else if (k === "weak") {
    // two down chevrons sinking at the right edge, a drop of sweat sliding down the left
    for (let i = 0; i < 2; i++) {
      const u = ((t / 2 + i / 2) % 1), y = Math.round(-30 + u * 18);
      chevron(p, 16, y, -1, SLATE[3], SLATE[0], Math.min(1, 1.6 * Math.sin(u * Math.PI)));
    }
    cycle(t, 2, 2, s + 3, 1.2, (age, life, r) => {
      const u = age / life, x = r.range(-15, -11) | 0, y = Math.round(-30 + u * 14);
      p.dot(x, y, WHITE, 1 - u);
      p.dot(x, y + 1, SLATE[3], 1 - u);
      p.dot(x, y + 2, SLATE[2], 1 - u);
    });
  } else if (k === "fear") {
    orbit(p, t, false, 5, inkHead, inkTail);
    // dark arrows sliding down over the piece's body, sapping it
    for (let i = 0; i < 3; i++) {
      const u = (t / 1 + i / 3) % 1, x = [-5, 1, 6][i], y = Math.round(-30 + u * 20), k = 0.75 * Math.sin(u * Math.PI);
      for (let j = 0; j < 5; j++) p.blend(x, y - j, INK[0], k * (1 - j / 6));
      p.blend(x - 1, y - 1, INK[0], k);
      p.blend(x + 1, y - 1, INK[0], k);
    }
  } else if (k === "boost") {
    for (let i = 0; i < 2; i++) {
      const u = (t / 1.5 + i / 2) % 1, y = Math.round(-6 - u * 24);
      chevron(p, -16, y, 1, i ? ROSE[4] : ROSE[5], ROSE[2], Math.sin(u * Math.PI));
    }
    cycle(t, 2, 3, s + 5, 0.3, (age, life, r) => {
      const x = (r.next() < 0.5 ? -1 : 1) * (r.range(14, 17) | 0), y = r.range(-34, -8) | 0;
      sparkle(p, x, y, age < life * 0.4, ROSE[4], WHITE);
    });
  } else if (k === "burn") {
    const L = clamp(o.level ?? 1, 1, 4);
    burnBar(p, t, L);
    // sparks off the foot, more and higher with more stacks
    cycle(t, 2, 2 + L * 3, s + 9, 0.5 + L * 0.08, (age, life, r) => {
      const u = age / life, sd = r.next() < 0.5 ? -1 : 1, x = Math.round(sd * r.range(6, 15) + Math.sin(u * 6 + r.next() * 6)), y = Math.round(-3 - u * r.range(4, 6 + L * 3));
      p.px(x, y, u < 0.3 ? FIRE[6] : u < 0.65 ? FIRE[4] : FIRE[2]);
    });
  } else if (k === "wait") {
    cycle(t, 2, 5, s + 13, 1, (age, life, r) => {
      const u = age / life;
      const mx = (r.next() < 0.5 ? -1 : 1) * Math.round(r.range(13, 17)), my = Math.round(-4 - u * 26);
      p.px(mx, my, ROT[5]);
      p.dot(mx, my + 1, ROT[3], Math.sin(u * Math.PI));
    });
  }
}
export { burnBar }; // Preview-only adapter: no visual changes to the native status renderer.
