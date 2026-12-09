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
    // Knight facing left: arched neck, pointed ear, long muzzle, jagged mane.
    const horse = s.part('horse', 'body');
    const mane = s.part('mane', 'trim');
    const ear = s.part('ear', 'trim');
    const eye = s.part('eye', 'cut');
    const nostril = s.part('nostril', 'cut');
    const mouth = s.part('mouth', 'cut');
    s.poly(horse, [
      [29, 32], [31, 26], [31, 20], [29, 14], [27, 9], [26, 5], [24, 1], [21, 5], [17, 7], [13, 10],
      [9, 15], [6, 19], [5, 23], [6, 26], [10, 27], [14, 25], [17, 23], [18, 26], [15, 29], [11, 32],
    ]);
    // mane: jagged strip along the back of the neck
    s.poly(mane, [
      [26, 5], [28, 8], [26, 10], [29, 13], [27, 15], [30, 18], [28, 21], [31, 24], [29, 27], [30, 31],
      [25, 31], [26, 28], [24, 25], [26, 22], [23, 20], [25, 17], [22, 14], [24, 11], [22, 8],
    ]);
    s.poly(ear, [[24, 1], [26, 5], [23, 5], [22, 4]]);
    s.rect(eye, 14, 12, 15, 13);
    s.px(nostril, 6, 22);
    s.px(nostril, 6, 23);
    s.rect(mouth, 8, 25, 11, 25);
  },
};

export function buildPiece(type, side) {
  const s = new Sprite(CELL, CELL);
  builders[type](s);
  base(s, side);
  return s;
}
export const PIECE_TYPES = ['k', 'q', 'r', 'b', 'n', 'p'];
