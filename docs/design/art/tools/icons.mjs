// 24x24 ability and board-skill icons. 1px dark outline, light from top-left.
import { Sprite } from './pixel.mjs';
import { illoPal } from './theme.mjs';

const N = 24;
const mk = () => new Sprite(N, N);
const done = (s) => s.render(illoPal());

// range: extra reach, four diagonal arrows away from a centre square
function range() {
  const s = mk();
  const arrow = s.part('arrow', 'trim');
  const core = s.part('core', 'body');
  for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const cx = dx > 0 ? 22 : 2; // outer corner of the head (continuous coords)
    const cy = dy > 0 ? 22 : 2;
    s.line(arrow, 11, 11, dx > 0 ? 18 : 4, dy > 0 ? 18 : 4, 2);
    s.poly(arrow, [[cx, cy], [cx - 7 * dx, cy], [cx, cy - 7 * dy]]);
  }
  s.rect(core, 9, 9, 14, 14);
  return done(s);
}

// block: a brick wall that stops a capture
function block() {
  const s = mk();
  const cap = s.part('cap', 'trim');
  const wall = s.part('wall', 'body');
  const mortar = s.part('mortar', 'cut');
  s.rect(cap, 2, 3, 21, 5);
  s.rect(wall, 3, 6, 20, 20);
  s.rect(mortar, 3, 10, 20, 10);
  s.rect(mortar, 3, 15, 20, 15);
  for (const y of [7, 8, 9, 16, 17, 18, 19]) s.px(mortar, 11, y);
  for (const y of [11, 12, 13, 14]) {
    s.px(mortar, 7, y);
    s.px(mortar, 15, y);
  }
  for (const y of [7, 8, 9, 16, 17, 18, 19]) s.px(mortar, 11, y);
  return done(s);
}

// slow: hourglass with gold sand
function slow() {
  const s = mk();
  const glass = s.part('glass', 'white');
  const sand = s.part('sand', 'trim');
  const cap = s.part('cap', 'body');
  s.poly(glass, [[6, 4], [18, 4], [13, 11], [13, 13], [18, 20], [6, 20], [11, 13], [11, 11]]);
  s.poly(sand, [[8, 5], [16, 5], [12.5, 9.5], [11.5, 9.5]]);
  s.poly(sand, [[12, 14], [16, 19], [8, 19]]);
  s.rect(sand, 12, 10, 12, 14);
  s.rect(cap, 4, 2, 19, 3);
  s.rect(cap, 4, 21, 19, 22);
  return done(s);
}

// drag: a skull; glowing gold eyes (whoever is near, goes too)
function drag() {
  const s = mk();
  const bone = s.part('bone', 'white');
  const eye = s.part('eye', 'gem');
  const hole = s.part('hole', 'cut');
  s.ell(bone, 12, 10, 8.5, 8.5);
  s.rect(bone, 7, 15, 16, 21);
  s.ell(eye, 8.5, 11, 2.5, 3);
  s.ell(eye, 15.5, 11, 2.5, 3);
  s.poly(hole, [[12, 13], [10.5, 16], [13.5, 16]]);
  for (const x of [9, 12, 14]) s.rect(hole, x, 18, x, 21);
  return done(s);
}

// fur: a fur-trimmed coat (cold resistance), gold toggles down the front
function fur() {
  const s = mk();
  const coat = s.part('coat', 'ice');
  const fluff = s.part('fluff', 'white');
  const toggle = s.part('toggle', 'gem');
  s.poly(coat, [[8, 3], [16, 3], [22, 9], [20, 13], [17, 11], [17, 21], [7, 21], [7, 11], [4, 13], [2, 9]]);
  for (const [x, y, rx, ry] of [[8.5, 4.5, 3, 2.6], [12, 4, 3, 2.8], [15.5, 4.5, 3, 2.6], [3, 11, 2.8, 2.8], [21, 11, 2.8, 2.8]])
    s.ell(fluff, x, y, rx, ry);
  s.rect(fluff, 7, 19, 16, 21);
  for (const x of [8, 12, 16]) s.ell(fluff, x, 21, 2.2, 1.8);
  for (const y of [8, 12, 16]) s.rect(toggle, 11, y, 12, y + 1);
  return done(s);
}

// boots: a boot with lava flame licking at the heel (fire resistance)
function boots() {
  const s = mk();
  const flame = s.part('flame', 'lava');
  const boot = s.part('boot', 'body');
  const cuff = s.part('cuff', 'trim');
  const sole = s.part('sole', 'black');
  s.poly(flame, [[1, 22], [2, 15], [4, 18], [5, 11], [7, 17], [9, 22]]);
  s.poly(boot, [[8, 3], [15, 3], [15, 13], [21, 14], [22, 18], [22, 21], [8, 21]]);
  s.rect(cuff, 8, 3, 15, 5);
  s.rect(sole, 8, 20, 22, 22);
  return done(s);
}

// blizzard: storm cloud over falling ice flakes
function blizzard() {
  const s = mk();
  const cloud = s.part('cloud', 'body');
  const flake = s.part('flake', 'ice');
  for (const [x, y, rx, ry] of [[7, 9, 5, 4.5], [13, 6.5, 6, 5.5], [18, 9.5, 4.5, 4]]) s.ell(cloud, x, y, rx, ry);
  s.rect(cloud, 5, 9, 20, 12);
  for (const [x, y] of [[6, 18], [12, 21], [18, 18]]) {
    s.rect(flake, x, y - 1, x + 1, y + 2);
    s.rect(flake, x - 1, y, x + 2, y + 1);
  }
  return done(s);
}

export const ICONS = { range, block, slow, drag, fur, boots, blizzard };
