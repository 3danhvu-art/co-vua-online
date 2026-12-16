import * as abBoom from './pixelfx/fx/weird/ab-boom.js';
import * as abCastle from './pixelfx/fx/weird/ab-castle.js';
import * as abConfident from './pixelfx/fx/weird/ab-confident.js';
import * as abFear from './pixelfx/fx/weird/ab-fear.js';
import * as abStruggle from './pixelfx/fx/weird/ab-struggle.js';
import * as abZombie from './pixelfx/fx/weird/ab-zombie.js';
import * as abBreak from './pixelfx/fx/weird/ab-break.js';
import * as abJump from './pixelfx/fx/weird/ab-jump.js';
import * as abQuick from './pixelfx/fx/weird/ab-quick.js';
import * as abShield from './pixelfx/fx/weird/ab-shield.js';
import * as chillFloor from './pixelfx/fx/weird/chill-floor.js';
import * as fireRock from './pixelfx/fx/weird/fire-rock.js';
import * as iceBlock from './pixelfx/fx/weird/ice-block.js';
import * as lavaFloor from './pixelfx/fx/weird/lava-floor.js';
import * as burnOut from './pixelfx/fx/weird/burn-out.js';
import * as statusFx from './pixelfx/fx/weird/status.js';
import * as warnTile from './pixelfx/fx/weird/warn-tile.js';
import * as pit from './pixelfx/fx/weird/pit.js';
import * as pitFall from './pixelfx/fx/weird/pit-fall.js';
import * as quakeFloor from './pixelfx/fx/weird/quake-floor.js';
import * as cardFx from './pixelfx/fx/weird/card-fx.js';
import * as fogTile from './pixelfx/fx/weird/fog-tile.js';
import { pixelfx } from './bridge';
import { ASH, CRUST, LAVA, STONE, WHITE } from './palette';
import { dashes, diamond, type Effect, rnd, sign, type Sprite } from './pixels';

/* ---------- Weather made with pixelfx (see ./pixelfx and ./bridge.ts) ---------- */
// Ice Wall: the piece sealed in a rounded block of ice, frost crusts and rime on the piece itself.
// Back half of the block under the piece, frost and the front glass over it. Pass the piece sprite.
const wall = pixelfx('weather.wall', iceBlock, { fps: 8, frames: 16, still: 0, seeds: [3, 8], usesSprite: true, clip: true });
// Fire Carpet: the square broken into dark basalt slabs, lava flowing in the cracks, embers (all under the
// piece); small flames licking up round the piece's foot over it.
const carpet = pixelfx('weather.carpet', lavaFloor, { fps: 8, frames: 16, still: 0, seeds: [4, 7, 11], clip: true });
// Fire Rock: a boulder bigger than a square falls on a slant from over four squares up in a comet of flame,
// smashes into burning chunks and leaves a scorched dent (shadow and dent under the pieces).
const rock = pixelfx('weather.rock', fireRock, { fps: 12, frames: 14, still: 5, seeds: [6] });
// Chill: frost glaze and feathered frost over the square, low mist (under the piece); snow sinking and frost
// crusted on the piece's foot over it. Pass the piece sprite.
const chill = pixelfx('weather.chill', chillFloor, { fps: 8, frames: 16, still: 0, seeds: [2, 5], usesSprite: true, clip: true });
// Quake: a jagged rift across the square gapes twice a loop, a ripple and dust (under); pebbles hop at the
// piece's foot and tremor marks shiver at the square's sides (over).
const quake = pixelfx('weather.quake', quakeFloor, { fps: 8, frames: 16, still: 1, seeds: [3, 8], clip: true });
// Collapse: the square fallen in, a hole with a banded far wall and crumbs dropping in. Under only.
const collapse = pixelfx('weather.collapse', pit, { fps: 8, frames: 16, still: 0, seeds: [5], clip: true });
// A piece dropping into a Collapse hole: pass its sprite and remove it at once; the hole loop keeps playing.
/* ---------- Abilities made with pixelfx (one-shots across several squares) ---------- */
const MULTI = { margin: 48 };
// Shield: [defender, attacker]. A lattice dome snaps over the defender, the blow lands on the attacker's side.
const shield = pixelfx('ability.shield', abShield, { fps: 12, frames: 12, still: 3, multi: MULTI });
// Break: [target, capturer]. The target's ward rings up, a strike from the capturer cracks it, it shatters.
const breakWard = pixelfx('ability.break', abBreak, { fps: 12, frames: 12, still: 4, multi: MULTI });
// Jump: [from, to, jumped square (optional)]. Dust, a bright arc over the jumped piece, a landing ring.
const jump = pixelfx('ability.jump', abJump, { fps: 12, frames: 11, still: 3, multi: MULTI });
// Quick Feet: [from, to]. Speed lines along the step, dust behind, a sparkle where it stops.
const quick = pixelfx('ability.quick', abQuick, { fps: 12, frames: 8, still: 2, multi: MULTI });
// Pawn Boom: [pawn's square, each square blasted]. A pop, fireballs along the diagonals, blasts, soot.
const boom = pixelfx('ability.boom', abBoom, { fps: 12, frames: 14, still: 3, multi: MULTI });
// Pushing Confident: [capturer, each ally boosted]. A rose ring bursts round the capturer, chevrons rise on allies.
const confident = pixelfx('ability.confident', abConfident, { fps: 12, frames: 12, still: 4, multi: MULTI });
// Zombie: [square it rises on]. The floor splits with a sickly glow, dirt flies, a green flash, cold mist.
const zombie = pixelfx('ability.zombie', abZombie, { fps: 12, frames: 13, still: 4, multi: MULTI });
// Force Castle: [rook from, rook to, king to]. Stone slabs thrust up along the rook's path, dust where both land.
const castle = pixelfx('ability.castle', abCastle, { fps: 12, frames: 12, still: 5, multi: MULTI });
// Struggle Round: [new king's square]. A shaft of light, a silver crown drops onto the piece, sparkles.
const struggle = pixelfx('ability.struggle', abStruggle, { fps: 12, frames: 14, still: 7, multi: MULTI });
// Fear Sacrifice: [captured piece's square, each enemy affected]. Shadow spreads, eyes open, dark clouds on enemies.
const fear = pixelfx('ability.fear', abFear, { fps: 12, frames: 13, still: 4, multi: MULTI });
const fell = pixelfx('death.fell', pitFall, { fps: 12, frames: 14, still: 4, seeds: [5], usesSprite: true });

/* ---------- Piece burned to ash (one-shot) ---------- */
// Needs the piece sprite: burning cracks spread out from the body, the piece glows, turns to ash,
// then collapses into a heap that blows away. The caller removes the piece when the effect starts.
type Burn = {
  cracks: { x: number; y: number; step: number }[];
  heat: Map<string, number>; // distance from the nearest crack pixel
  pile: { x: number; y: number; delay: number }[];
};
const burnCache = new WeakMap<Sprite, Burn>();
const DIR8 = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]] as const;

function fallbackSprite(): Sprite {
  // A plain pawn-like silhouette for callers that pass no sprite.
  const pixels: Sprite['pixels'][number][] = [];
  for (let y = 6; y < 37; y++) {
    for (let x = 6; x < 34; x++) {
      const head = (x - 20) ** 2 + (y - 12) ** 2 <= 36;
      const body = y >= 18 && Math.abs(x - 20) <= 4 + (y - 18) / 2.5;
      if (head || body) pixels.push({ x, y, color: ASH.h, lum: 0.8 });
    }
  }
  return { pixels };
}

function analyse(sprite: Sprite): Burn {
  const cached = burnCache.get(sprite);
  if (cached) return cached;
  const key = (x: number, y: number) => `${x},${y}`;
  const inside = new Set(sprite.pixels.map((q) => key(q.x, q.y)));
  const cx = Math.round(sprite.pixels.reduce((s, q) => s + q.x, 0) / sprite.pixels.length);
  const cy = Math.round(sprite.pixels.reduce((s, q) => s + q.y, 0) / sprite.pixels.length);
  const cracks: Burn['cracks'] = [];
  for (let b = 0; b < 5; b++) {
    let d = (b * 3 + Math.floor(rnd(b, 7) * 2)) % 8;
    let x = cx;
    let y = cy;
    for (let s = 0; s < 22; s++) {
      if (rnd(b, s, 1) < 0.35) d = (d + (rnd(b, s, 2) < 0.5 ? 1 : 7)) % 8;
      const nx = x + DIR8[d][0];
      const ny = y + DIR8[d][1];
      if (!inside.has(key(nx, ny))) break;
      x = nx;
      y = ny;
      cracks.push({ x, y, step: s });
    }
  }
  const heat = new Map<string, number>();
  for (const q of sprite.pixels) {
    let best = 99;
    for (const k of cracks) best = Math.min(best, Math.max(Math.abs(k.x - q.x), Math.abs(k.y - q.y)));
    heat.set(key(q.x, q.y), best);
  }
  const floor = Math.min(38, Math.max(...sprite.pixels.map((q) => q.y)) + 1);
  const top = Math.min(...sprite.pixels.map((q) => q.y));
  const stack = new Map<number, number>();
  const order = [...sprite.pixels].sort((a, b) => b.y - a.y);
  const pileAt = new Map<typeof order[number], { x: number; y: number; delay: number }>();
  for (const q of order) {
    const px = Math.max(1, Math.min(38, q.x + Math.round((q.x - cx) * 0.6) + Math.floor(rnd(q.x, q.y, 3) * 3) - 1));
    const n = stack.get(px) ?? 0;
    stack.set(px, n + 1);
    const delay = ((floor - q.y) / Math.max(1, floor - top)) * 1.5 + rnd(q.x, q.y, 4);
    pileAt.set(q, { x: px, y: floor - 1 - Math.floor(n / 3), delay });
  }
  const result = { cracks, heat, pile: sprite.pixels.map((q) => pileAt.get(q)!) };
  burnCache.set(sprite, result);
  return result;
}

const ashOf = (lum: number) => (lum > 0.6 ? ASH.h : lum > 0.3 ? ASH.b : ASH.s);
const CRACK_LEN = [2, 5, 9, 14, 22];

const burned: Effect = {
  frames: 14, fps: 12, still: 6,
  draw({ over, cells, frame: f, sprite }) {
    const sp = sprite ?? fallbackSprite();
    const info = analyse(sp);
    cells.forEach((c) => {
      if (f <= 6) {
        const len = CRACK_LEN[Math.min(f, 4)];
        const reach = f <= 2 ? 0 : f === 3 ? 2 : f === 4 ? 4 : 99;
        sp.pixels.forEach((q) => {
          const dist = info.heat.get(`${q.x},${q.y}`) ?? 99;
          let col = q.color;
          if (f === 6) col = ashOf(q.lum);
          else if (f === 5) col = dist <= 2 ? LAVA.s : rnd(q.x, q.y, 9) < 0.06 ? LAVA.h : ashOf(q.lum);
          else if (dist <= reach) col = dist <= 1 ? LAVA.b : LAVA.s;
          over(c.x + q.x, c.y + q.y, 1, 1, col);
        });
        for (const k of info.cracks) {
          if (k.step >= len) continue;
          const col = f === 6 ? CRUST : f === 5 ? LAVA.b : k.step >= len - 2 ? WHITE : LAVA.h;
          over(c.x + k.x, c.y + k.y, 1, 1, col);
        }
        return;
      }
      // Collapse into a heap, then the heap blows away.
      const t = f - 7;
      sp.pixels.forEach((q, j) => {
        const to = info.pile[j];
        if (t >= 4 && rnd(q.x, q.y, 20 + t) < (t - 3) * 0.28) return;
        const pr = Math.max(0, Math.min(1, (t + 1 - to.delay) / 3));
        const e = pr * pr;
        const x = Math.round(q.x + (to.x - q.x) * e);
        const y = Math.round(q.y + (to.y - q.y) * e);
        over(c.x + x, c.y + y, 1, 1, pr >= 1 ? ASH.s : ashOf(q.lum));
      });
      // Ash dust thrown up at the sides.
      if (t >= 1) {
        for (let k = 0; k < 6; k++) {
          const side = k % 2 ? 1 : -1;
          const x = 20 + side * (8 + t * 2 + (k >> 1) * 3);
          const y = 34 - t - (k >> 1) * 2;
          if (t < 6 || k < 2) over(c.x + x, c.y + y, 2, 2, k < 2 ? ASH.h : ASH.b);
        }
      }
    });
  },
};

/* ---------- Bash Push (one-shot) ---------- */
// The attacker slams into the target: a short impact at the contact edge (no explosion),
// then wind streaks run past the pushed piece along the push. No hands or limbs.
const bash: Effect = {
  frames: 9, fps: 12, still: 1,
  draw({ over, cells, frame: f }) {
    const from = cells[0];
    const to = cells[1] ?? from;
    if (!from) return;
    const dx = sign(to.x - from.x);
    const dy = sign(to.y - from.y);
    const dir = dx === 0 && dy === 0 ? { x: 0, y: -1 } : { x: dx, y: dy };
    const perp = { x: -dir.y, y: dir.x };
    // Contact: the edge between the attacker (now on `from`) and the pushed piece (now on `to`).
    const ix = from.x + 20 + dir.x * 20;
    const iy = from.y + 20 + dir.y * 20;

    // Impact: a hard bright bar along the contact edge, no explosion.
    if (f <= 1) {
      const len = f === 0 ? 12 : 15;
      const t = f === 0 ? 2 : 1;
      for (let k = -len; k <= len; k++) {
        const x = ix + perp.x * k - (dir.x ? 1 : 0);
        const y = iy + perp.y * k - (dir.y ? 1 : 0);
        over(x, y, dir.x ? t : 1, dir.y ? t : 1, Math.abs(k) > len - 3 ? STONE.h : WHITE);
      }
      if (f === 0) diamond(over, ix, iy, 3, WHITE);
    }
    // Clash lines: thrown out from the ends of the contact, slanting back towards the attacker.
    if (f >= 1 && f <= 4) {
      const col = f <= 2 ? WHITE : STONE.h;
      const out = 12 + f * 4;
      for (const s of [-1, 1]) {
        dashes(over, ix + perp.x * s * out - 1, iy + perp.y * s * out - 1, perp.x * s, perp.y * s, f <= 2 ? 3 : 2, col);
        const bx = perp.x * s - dir.x;
        const by = perp.y * s - dir.y;
        dashes(over, ix + bx * (out - 4) - 1, iy + by * (out - 4) - 1, sign(bx), sign(by), 2, col);
      }
    }
    // Dust kicked up at the contact edge.
    if (f >= 1 && f <= 6) {
      for (const s of [-1, 1]) {
        const x = ix + perp.x * s * (14 + f * 2) - dir.x * f * 2;
        const y = iy + perp.y * s * (14 + f * 2) - dir.y * f * 2;
        const n = f < 4 ? 4 : 2;
        over(x - 1, y - 1, n, n, f < 4 ? STONE.b : STONE.s);
      }
    }
    // Wind: streaks beside the pushed piece, trailing back to where it came from,
    // moving with the push and shortening as the air settles.
    const cx = to.x + 20;
    const cy = to.y + 20;
    const lanes: [number, number, number, string][] = [[-14, 2, 0, WHITE], [14, 2, 1, WHITE], [-18, 1, 2, STONE.h], [18, 1, 3, STONE.h], [-10, 1, 4, STONE.h], [10, 1, 5, STONE.h]];
    for (const [off, thick, k, col] of lanes) {
      const head = 6 + f * 3 - (k >> 1) * 4;
      const len = Math.round((k < 2 ? 30 : k < 4 ? 22 : 14) * (1 - f / 9));
      for (let s = 0; s < len; s++) {
        if ((s + k * 3) % 9 === 8) continue;
        const along = head - s;
        // The two innermost lanes only run behind the piece, so they never cross it.
        if (k >= 4 && along > -20) continue;
        const x = cx + perp.x * off + dir.x * along;
        const y = cy + perp.y * off + dir.y * along;
        over(x, y, dir.x ? 1 : thick, dir.y ? 1 : thick, col);
      }
    }
  },
};

/* ---------- Piece status markers (loops on the piece's square, kept to the margin, foot and over the head) ---------- */
// status.stun, status.weak, status.fear, status.boost, status.wait (zombie waiting), status.burn.1 .. status.burn.4
// (a bar in the left margin, a quarter per stack, flaring at 4). Start one with startAmbient on the piece's square; stop it when the count reaches 0.
const status = (kind: string, level = 1) =>
  pixelfx(kind === 'burn' ? `status.burn.${level}` : `status.${kind}`, statusFx, { fps: 8, frames: 16, still: 3, seeds: [1, 4], clip: true, options: { kind, level } });
export const STATUS: Record<string, Effect> = {
  'status.stun': status('stun'),
  'status.weak': status('weak'),
  'status.fear': status('fear'),
  'status.boost': status('boost'),
  'status.wait': status('wait'),
  'status.chill': status('chill'),
  'status.revive': status('revive'),
  'status.reviveKiller': status('reviveKiller'),
  ...Object.fromEntries([1, 2, 3, 4].map((n) => [`status.burn.${n}`, status('burn', n)])),
};

// The fifth stack: the burn bar burns away. Play it together with death.burned on the same square.
const burnout = pixelfx('status.burnout', burnOut, { fps: 12, frames: 10, still: 2, seeds: [3] });

/* ---------- WeirdChess card cast & card-event one-shots and two-perspective fog ---------- */
const card = (name: string, kind: string, frames: number, still: number, multi?: { margin: number }) =>
  pixelfx(name, cardFx, { fps: 12, frames, still, seeds: [1, 4], options: { kind, frames }, ...(multi ? { multi } : {}) });

const fogLoop = (mode: 'thin' | 'thick') =>
  pixelfx(`card.fog.${mode}`, fogTile, { fps: 8, frames: 16, still: 0, seeds: [1, 2, 3, 4], clip: true, options: { mode } });

/** One-shot effects by name. */
export const ONE_SHOT: Record<string, Effect> = {
  'weather.rock': rock,
  'death.burned': burned,
  'ability.bash': bash,
  'death.fell': fell,
  'ability.shield': shield,
  'ability.break': breakWard,
  'ability.jump': jump,
  'ability.quick': quick,
  'ability.boom': boom,
  'ability.confident': confident,
  'ability.zombie': zombie,
  'ability.castle': castle,
  'ability.struggle': struggle,
  'ability.fear': fear,
  'status.burnout': burnout,
  'card.stun': card('card.stun', 'stun', 12, 3),
  'card.weaken': card('card.weaken', 'weaken', 13, 5, MULTI),
  'card.expose': card('card.expose', 'expose', 12, 5, MULTI),
  'card.cool.quench': card('card.cool.quench', 'coolQuench', 12, 4),
  'card.cool.chill': card('card.cool.chill', 'coolChill', 12, 5),
  'card.cleanse': card('card.cleanse', 'cleanse', 12, 5),
  'card.shorten': card('card.shorten', 'shorten', 12, 5),
  'card.breakTile': card('card.breakTile', 'breakTile', 12, 5),
  'card.shiftTile': card('card.shiftTile', 'shiftTile', 14, 6, MULTI),
  'card.fog': card('card.fog', 'fogCast', 13, 6, { margin: 24 }),
  'card.reinforce': card('card.reinforce', 'reinforce', 12, 6),
  'card.revive': card('card.revive', 'revive', 12, 6),
  'card.reveal': card('card.reveal', 'reveal', 12, 5),
  'card.ghostHit': card('card.ghostHit', 'ghostHit', 11, 3),
  'card.ghostEnd': card('card.ghostEnd', 'ghostEnd', 12, 5, MULTI),
  'card.bump': card('card.bump', 'bump', 10, 2, MULTI),
  'card.revived': card('card.revived', 'revived', 14, 6),
};
/** Looping effects by name. */
export const AMBIENT: Record<string, Effect> = {
  'weather.carpet': carpet,
  'weather.wall': wall,
  'weather.chill': chill,
  'weather.quake': quake,
  'weather.collapse': collapse,
  'card.fog.thin': fogLoop('thin'),
  'card.fog.thick': fogLoop('thick'),
  ...STATUS,
};

/* ---------- Weather warnings on the squares about to be hit (pixelfx, under the pieces) ---------- */
// A frame round each square a weather skill is about to hit, one look per skill. It grows as the skill nears:
// level 1 corner brackets (8 to 6 moves left), 2 long brackets (5 to 3), 3 a full frame that pulses (2 to 1).
// It sits in the square's margin, which pieces leave free, so the piece never hides it.
export const WARN_SKILLS = ['wall', 'chill', 'carpet', 'rock', 'quake', 'collapse'] as const;
export type WarnSkill = (typeof WARN_SKILLS)[number];
export const warnLevel = (movesLeft: number): 1 | 2 | 3 => (movesLeft >= 6 ? 1 : movesLeft >= 3 ? 2 : 3);
/** Warning tiles by `warn.<skill>.<level>`. */
export const WARN: Record<string, Effect> = Object.fromEntries(
  WARN_SKILLS.flatMap((skill) =>
    ([1, 2, 3] as const).map((level) => [
      `warn.${skill}.${level}`,
      pixelfx(`warn.${skill}.${level}`, warnTile, { fps: 8, frames: 16, still: 2, seeds: [1, 2], clip: true, options: { skill, level } }),
    ]),
  ),
);
