// WeirdChess status markers: small loops on a piece's square that say what is wrong (or right) with it, kept to the
// square's margin, the foot and a little over the head so the piece stays readable. Option kind:
//   stun   pale stars circling the head, the back half behind the piece
//   weak   a dull slate haze at the foot, down chevrons sinking at the right edge, a slow drip of sweat
//   fear   a dark shadow at the foot, a small dark cloud hanging over the head, drizzling, shiver marks flickering at both sides
//   boost  a rose ring pulsing at the foot, chevrons rising at the left edge, a sparkle now and then
//   burn   embers off the foot and a row of flame pips in the bottom left corner, one per stack (level 1..4)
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
const STAR = P(["#2b3a6b", "#6f8fd6", "#bcd6ff", "#ffffff"]);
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

// stars round the head: the half with sin < 0 is behind the piece
function stars(p, t, back) {
  for (let i = 0; i < 3; i++) {
    const a = ph(t) + (i / 3) * TAU, s = Math.sin(a);
    if (back !== s < 0) continue;
    const x = Math.round(Math.cos(a) * 12), y = Math.round(-35 + s * 3);
    sparkle(p, x, y, s > -0.2, s < 0 ? STAR[1] : STAR[2], s < 0 ? STAR[2] : WHITE);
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
  if (k === "stun") stars(p, t, true);
  else if (k === "weak") foot(p, 15, 3, SLATE[0], 0.6);
  else if (k === "boost") {
    const u = (t % 1) / 1, rx = 8 + u * 9;
    for (let i = 0; i < 40; i++) {
      const a = (i / 40) * TAU;
      p.dot(Math.round(Math.cos(a) * rx), Math.round(-3 + Math.sin(a) * rx * 0.25), i % 2 ? ROSE[3] : ROSE[4], 0.9 * (1 - u));
    }
  } else if (k === "burn") {
    const L = clamp(o.level ?? 1, 1, 4);
    foot(p, 13, 2, FIRE[2], 0.2 + 0.1 * L);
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
  if (k === "stun") stars(p, t, false);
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
    const bob = Math.round(Math.sin(ph(t)) * 1), y = -38 + bob;
    for (const [x, r] of [[-5, 3.5], [0, 4.2], [5, 3.5]]) p.disc(x, y, r + 1, INK[4], () => 0.9);
    for (const [x, r] of [[-5, 3.5], [0, 4.2], [5, 3.5]]) p.disc(x, y, r, (d) => (d < 0.5 ? INK[2] : INK[1]), () => 1);
    p.px(-2, y - 2, INK[3]);
    p.px(2, y - 3, INK[3]);
    cycle(t, 2, 5, s + 7, 0.4, (age, life, r) => {
      const x = r.range(-5, 5) | 0, yy = Math.round(y + 4 + (age / life) * 3);
      p.dot(x, yy, INK[4], 1 - age / life);
      p.dot(x, yy + 1, INK[3], 1 - age / life);
    });
    if (Math.floor(t * 12) % 3 !== 0)
      for (const sd of [-1, 1]) for (let j = 0; j < 8; j++) p.px(sd * (17 + ((j >> 1) % 2)), -26 + j, j % 2 ? INK[4] : INK[1]);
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
    // flame pips in the bottom left corner, one per stack, each flickering on its own
    for (let i = 0; i < L; i++) {
      const x = -19 + i * 4 - 0, fl = Math.sin(ph(t) * 3 + i * 1.7) > 0 ? 1 : 0;
      for (let a = 0; a < 3; a++) { p.px(x + a, 0, FIRE[1]); p.px(x + a, -1, FIRE[3]); p.px(x + a, -2, a === 1 ? FIRE[5] : FIRE[4]); }
      p.px(x + 1, -3, FIRE[5]);
      p.px(x + fl * 2, -3, FIRE[4]);
      p.px(x + 1, -4, FIRE[6]);
      if (fl) p.px(x + 1, -5, FIRE[5]);
    }
    // embers off the foot, more with more stacks
    cycle(t, 2, 3 + L * 3, s + 9, 0.7, (age, life, r) => {
      const u = age / life, x = Math.round(r.range(-12, 12) + Math.sin(u * 6 + r.next() * 6) * 1.5), y = Math.round(-3 - u * r.range(10, 22));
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
