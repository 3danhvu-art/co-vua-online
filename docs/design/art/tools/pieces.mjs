// Piece silhouettes on a 40x40 grid (same size as one board cell).
// side: 'w' | 'b'. Side cue that is NOT colour: white base has a centre bead,
// black base has two horns (so the two sides differ in silhouette too).
import { Sprite } from './pixel.mjs';

export const CELL = 40;

function base(s, side) {
  const foot = s.part('foot', 'body');
  const band = s.part('band', 'trim');
  s.lathe(foot, 33, [11, 12, 12]);
  s.lathe(band, 31, [9, 10]);
  if (side === 'b') {
    const horn = s.part('horn', 'body');
    s.poly(horn, [[8, 33], [8, 28], [12, 33]]);
    s.poly(horn, [[32, 33], [32, 28], [28, 33]]);
  } else {
    const bead = s.part('bead', 'gem');
    s.rect(bead, 19, 34, 20, 34);
  }
}

const builders = {
  p(s) {
    const head = s.part('head', 'body');
    const collar = s.part('collar', 'trim');
    const body = s.part('body', 'body');
    s.ell(head, 20, 12.5, 5, 5.5);
    s.lathe(collar, 18, [6, 7]);
    s.taper(body, 20, 30, 4, 8);
  },
  r(s) {
    const top = s.part('merlons', 'body');
    const rim = s.part('rim', 'trim');
    const shaft = s.part('shaft', 'body');
    const flare = s.part('flare', 'body');
    const slit = s.part('slit', 'cut');
    s.rect(top, 9, 6, 13, 10);
    s.rect(top, 17, 6, 22, 10);
    s.rect(top, 26, 6, 30, 10);
    s.lathe(rim, 11, [11, 11]);
    s.taper(shaft, 13, 28, 8, 9);
    s.lathe(flare, 29, [10, 10]);
    s.rect(slit, 19, 18, 20, 22);
  },
  b(s) {
    const ball = s.part('ball', 'gem');
    const head = s.part('head', 'body');
    const slit = s.part('slit', 'cut');
    const collar = s.part('collar', 'trim');
    const body = s.part('body', 'body');
    s.ell(ball, 20, 4, 2.2, 2.2);
    s.ell(head, 20, 12, 6, 8);
    for (let i = 0; i < 6; i++) s.px(slit, 24 - i, 7 + i);
    s.lathe(collar, 19, [7, 7]);
    s.taper(body, 21, 30, 4, 8);
  },
  q(s) {
    const crown = s.part('crown', 'body');
    const gem = s.part('gem', 'gem');
    const band = s.part('crownband', 'trim');
    const body = s.part('body', 'body');
    const pairs = [9, 14, 19, 24, 29];
    for (let y = 5; y <= 11; y++) {
      const hw = 1 + Math.floor((y - 5) / 3);
      for (const l of pairs) s.rect(crown, l - (hw - 1), y, l + 1 + (hw - 1), y);
    }
    for (const l of pairs) s.rect(gem, l, 3, l + 1, 4);
    s.lathe(band, 12, [11, 11, 11]);
    s.taper(body, 15, 30, 6, 9);
  },
  k(s) {
    const cross = s.part('cross', 'trim');
    const dome = s.part('dome', 'body');
    const band = s.part('crownband', 'trim');
    const body = s.part('body', 'body');
    s.rect(cross, 19, 2, 20, 9);
    s.rect(cross, 16, 4, 23, 5);
    s.lathe(dome, 10, [3, 5, 7, 8, 8, 9, 9]);
    s.lathe(band, 17, [9, 9]);
    s.taper(body, 19, 30, 6, 9);
  },
  n(s) {
    const horse = s.part('horse', 'body');
    const mane = s.part('mane', 'trim');
    const eye = s.part('eye', 'cut');
    const nostril = s.part('nostril', 'cut');
    s.poly(horse, [
      [28, 32], [30, 25], [30, 18], [27, 11], [24, 6], [24, 3], [21, 5], [18, 8], [12, 13], [8, 19],
      [8, 22], [11, 24], [15, 22], [17, 20], [18, 22], [15, 27], [12, 32],
    ]);
    s.poly(mane, [
      [24, 6], [26, 8], [25, 10], [28, 12], [27, 15], [30, 17], [29, 21], [30, 25], [28, 31], [24, 31],
      [26, 26], [24, 23], [26, 20], [23, 17], [25, 14], [22, 11],
    ]);
    s.px(eye, 16, 12);
    s.px(eye, 17, 12);
    s.px(nostril, 9, 20);
  },
};

export function buildPiece(type, side) {
  const s = new Sprite(CELL, CELL);
  builders[type](s);
  base(s, side);
  return s;
}
export const PIECE_TYPES = ['k', 'q', 'r', 'b', 'n', 'p'];
