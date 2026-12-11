import { Chess } from 'chess.js';
import { describe, expect, it } from 'vitest';
import { getStatus, statusOf } from '../rules';
import { nameOf, type WeirdState } from './board';
import { legalMoves, newWeirdGame, type Played, playWeird, weirdFromFen, weirdStatus } from './game';
import { applyMove } from './moves';

function perft(state: WeirdState, depth: number): number {
  const moves = legalMoves(state);
  if (depth === 1) return moves.length;
  return moves.reduce((sum, move) => sum + perft({ ...applyMove(state, move).state, seen: [] }, depth - 1), 0);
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

  it.each([
    ['Tốt e5 bị ghim', '4r1k1/3p4/8/4P3/8/8/8/4K3 b - - 0 1', []],
    ['Tốt e5 có thể bắt', 'r5k1/3p4/8/4P3/8/8/8/4K3 b - - 0 1', ['e5']],
    ['Tốt e5 bị ghim nhưng Tốt c5 có thể bắt', '4r1k1/3p4/8/2P1P3/8/8/8/4K3 b - - 0 1', ['c5']],
  ] as const)('xét lặp thế với quyền bắt qua đường khi %s', (_, fen, legalCapturers) => {
    const chess = new Chess(fen);
    let state = weirdFromFen(fen);
    const play = (san: string) => {
      const { from, to } = chess.move(san);
      const result = playWeird(state, { from, to });
      if (!result || result === 'forbidden') throw new Error(`Nước đối chứng không hợp lệ: ${san}`);
      state = result.state;
    };
    play('d5');
    expect(chess.moves({ verbose: true }).filter((move) => move.isEnPassant()).map((move) => move.from)).toEqual(legalCapturers);
    expect(legalMoves(state).filter((move) => move.kind === 'enpassant').map((move) => nameOf(move.from))).toEqual(legalCapturers);

    const cycle = ['Kf1', 'Kh7', 'Ke1', 'Kg8'];
    const draw = { over: true, winner: null, reason: 'threefold' };
    for (const san of cycle) play(san);
    expect(statusOf(chess).over).toBe(false);
    expect(weirdStatus(state).over).toBe(false);

    for (const san of cycle) play(san);
    if (legalCapturers.length) {
      expect(statusOf(chess).over).toBe(false);
      expect(weirdStatus(state).over).toBe(false);
      // Kf1 appeared after the en passant right expired during each cycle.
      play('Kf1');
    }
    expect(statusOf(chess)).toEqual(draw);
    expect(getStatus(chess.history(), fen)).toEqual(draw);
    expect(weirdStatus(state)).toEqual(draw);
  });

  it('40 ván ngẫu nhiên khớp chess.js từng nước', () => {
    let seed = 7;
    const random = () => ((seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31);
    for (let game = 0; game < 40; game++) {
      const chess = new Chess();
      let state = newWeirdGame({ w: {}, b: {} });
      for (let ply = 0; ply < 200; ply++) {
        const expected = chess.moves({ verbose: true }).map((m) => m.lan).sort();
        const actual = legalMoves(state).map((m) => nameOf(m.from) + nameOf(m.to) + (m.promotion ?? '')).sort();
        expect(actual).toEqual(expected);
        const status = weirdStatus(state);
        expect(status).toEqual(statusOf(chess));
        if (status.over) break;
        const move = chess.moves({ verbose: true })[Math.floor(random() * expected.length)];
        chess.move(move.san);
        state = (playWeird(state, { from: move.from, to: move.to, promotion: move.promotion as never }) as Played).state;
      }
    }
  }, 120_000);
});
