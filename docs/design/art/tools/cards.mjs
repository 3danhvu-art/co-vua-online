// Card illustrations: each returns a 34x34 Canvas for the art window (x7,y8 of the 48x64 card).
import { Canvas, Sprite, hex } from './pixel.mjs';
import { buildPiece } from './pieces.mjs';
import { illoPal, palFor, RAMPS } from './theme.mjs';
import { cardBase, WIN } from './assets.mjs';

const S = 34;

function shield() {
  const s = new Sprite(S, S);
  const rim = s.part('rim', 'trim');
  const body = s.part('body', 'body');
  const wh = s.part('chev', 'white');
  const boss = s.part('boss', 'gem');
  s.poly(rim, [[4, 3], [30, 3], [30, 18], [17, 32], [4, 18]]);
  s.poly(body, [[7, 6], [27, 6], [27, 17], [17, 28], [7, 17]]);
  s.poly(wh, [[9, 8], [25, 8], [25, 11], [17, 19], [9, 11]]); // top chevron band
  s.ell(boss, 17, 16.5, 3.5, 3.5);
  return s.render(illoPal());
}

function teleport() {
  const c = new Canvas(S, S);
  const s = new Sprite(S, S);
  const a = s.part('tileA', 'white');
  const bBorder = s.part('bBorder', 'trim');
  const bFill = s.part('bFill', 'black');
  const arc = s.part('arc', 'trim');
  const star = s.part('star', 'white');
  s.rect(a, 2, 20, 13, 31); // origin square
  const pawn = s.part('pawn', 'black');
  s.ell(pawn, 8, 23.5, 2.3, 2.3);
  s.poly(pawn, [[6.5, 25.5], [9.5, 25.5], [11.5, 29.5], [4.5, 29.5]]);
  s.rect(bBorder, 21, 2, 32, 13); // target square
  s.rect(bFill, 22, 3, 31, 12);
  // quarter-circle arrow from origin to target
  for (let t = 0; t <= 1.0001; t += 0.02) {
    const ang = Math.PI + (t * Math.PI) / 2;
    const x = Math.round(19 + 11 * Math.cos(ang));
    const y = Math.round(19 + 11 * Math.sin(ang));
    s.rect(arc, x, y, x + 1, y + 1);
  }
  s.poly(arc, [[16, 3], [16, 13], [23, 8]]); // arrow head
  // sparkle in target
  s.rect(star, 26, 5, 27, 10);
  s.rect(star, 24, 7, 29, 8);
  c.blit(s.render(illoPal()), 0, 0);
  return c;
}

function freeze() {
  const s = new Sprite(S, S);
  const arm = s.part('arm', 'ice');
  const core = s.part('core', 'white');
  const cx = 16;
  const cy = 16;
  for (let k = 0; k < 6; k++) {
    const a = (k * Math.PI) / 3 - Math.PI / 2;
    const tip = [Math.round(cx + 14 * Math.cos(a)), Math.round(cy + 14 * Math.sin(a))];
    s.line(arm, cx, cy, tip[0], tip[1], 2);
    for (const r of [8, 12]) {
      const bx = Math.round(cx + r * Math.cos(a));
      const by = Math.round(cy + r * Math.sin(a));
      for (const da of [-Math.PI / 3, Math.PI / 3]) {
        const len = r === 8 ? 5 : 3;
        s.line(arm, bx, by, Math.round(bx + len * Math.cos(a + da)), Math.round(by + len * Math.sin(a + da)), 2);
      }
    }
  }
  s.ell(core, cx + 1, cy + 1, 3.5, 3.5);
  return s.render(illoPal());
}

function revive() {
  const c = new Canvas(S, S);
  // rays behind (no outline)
  const rays = new Sprite(S, S);
  const r = rays.part('ray', 'ray');
  for (let k = 0; k < 16; k++) {
    const a = (k * Math.PI) / 8;
    rays.line(r, 17, 17, Math.round(17 + 24 * Math.cos(a)), Math.round(17 + 24 * Math.sin(a)), k % 2 ? 1 : 2);
  }
  const rayCol = hex('#3b2a0e');
  c.blit(rays.render({ ray: [rayCol, rayCol, rayCol, rayCol, rayCol], outline: null, cut: rayCol }), 0, 0);
  // halo ring
  const halo = new Sprite(S, S);
  const h = halo.part('halo', 'trim');
  halo.ring(h, 17, 17, 14, 2);
  c.blit(halo.render(illoPal()), 0, 0);
  // pawn (white) rising in the middle
  c.blit(buildPiece('p', 'w').render(palFor('w')), -3, -3);
  // sparkles
  for (const [x, y] of [[5, 6], [29, 9], [27, 26], [6, 25]]) {
    c.set(x, y, RAMPS.gold[4]);
    c.set(x - 1, y, RAMPS.gold[3]);
    c.set(x + 1, y, RAMPS.gold[3]);
    c.set(x, y - 1, RAMPS.gold[3]);
    c.set(x, y + 1, RAMPS.gold[3]);
  }
  return c;
}

export const CARD_ART = { shield, teleport, freeze, revive };

export function buildCard(code) {
  const c = cardBase();
  c.blit(CARD_ART[code](), WIN.x, WIN.y);
  return c;
}
