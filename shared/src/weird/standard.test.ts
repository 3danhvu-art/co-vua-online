import { Chess } from 'chess.js';
import { describe, expect, it } from 'vitest';
import { statusOf } from '../rules';
import { nameOf, type WeirdState } from './board';
import { legalMoves, newWeirdGame, playWeird, weirdFromFen, weirdStatus } from './game';
import { applyMove, inCheck } from './moves';

function perft(state: WeirdState, depth: number): number {
  const moves = legalMoves(state);
  if (depth === 1) return moves.length;
  const checked = inCheck(state.board, state.turn);
  return moves.reduce((sum, move) => sum + perft({ ...applyMove(state, move, checked).state, seen: [] }, depth - 1), 0);
}

describe('không có ability thì giống cờ vua chuẩn', () => {
  it.each([
    ['rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', 3, 8902],
    ['r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1', 2, 2039],
    ['8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1', 3, 2812],
    ['r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq - 0 1', 3, 9467],
    ['rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ - 1 8', 2, 1486],
  ])('perft %s', (fen, depth, expected) => {
    expect(perft(weirdFromFen(fen), depth)).toBe(expected);
  });

  it('40 ván ngẫu nhiên khớp chess.js từng nước', () => {
    let seed = 7;
    const random = () => ((seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31);
    for (let game = 0; game < 40; game++) {
      const chess = new Chess();
      let state = newWeirdGame();
      for (let ply = 0; ply < 200; ply++) {
        const expected = chess.moves({ verbose: true }).map((m) => m.lan).sort();
        const actual = legalMoves(state).map((m) => nameOf(m.from) + nameOf(m.to) + (m.promotion ?? '')).sort();
        expect(actual).toEqual(expected);
        const status = weirdStatus(state);
        expect(status).toEqual(statusOf(chess));
        if (status.over) break;
        const move = chess.moves({ verbose: true })[Math.floor(random() * expected.length)];
        chess.move(move.san);
        state = playWeird(state, { from: move.from, to: move.to, promotion: move.promotion as never })!.state;
      }
    }
  }, 120_000);
});
