import { Chess, type Color, type PieceSymbol, type Square } from 'chess.js';
import type { Score } from '../bot/engine';
import { type Eval, toWhite, winChance } from './judge';
import { VALUE, balance, playLine, seeLoss, uciToSan } from './material';

export type Facts = {
  mover: Color;
  lan: string;
  san: string;
  isBest: boolean;
  drop: number;
  beforeWin: number;
  afterWin: number;
  secondGap: number | null;
  book: boolean;
  sacrifice: PieceSymbol | null;
  mate: boolean;
  mateFound: number | null;
  mateMissed: number | null;
  mateAllowed: number | null;
  lost: { piece: PieceSymbol; square: Square; undefended: boolean } | null;
  gained: PieceSymbol | null;
  missedGain: PieceSymbol | null;
  evenTrade: boolean;
  better: {
    san: string;
    lan: string;
    score: Score;
    line: string[];
    reason: { mate: number } | { gain: PieceSymbol } | null;
  } | null;
};

/** Xác suất thắng (0-100) của phía `mover`, từ điểm theo phía trắng. */
const winFor = (score: Score, mover: Color): number => winChance(toWhite(score, mover));

const biggest = (types: PieceSymbol[]): PieceSymbol | null =>
  types.reduce<PieceSymbol | null>((best, t) => (best === null || VALUE[t] > VALUE[best] ? t : best), null);

export function moveFacts(fenBefore: string, lan: string, before: Eval, after: Eval, book: boolean): Facts {
  const chessBefore = new Chess(fenBefore);
  const mover = chessBefore.turn();
  const opp: Color = mover === 'w' ? 'b' : 'w';
  const move = chessBefore.move({
    from: lan.slice(0, 2),
    to: lan.slice(2, 4),
    promotion: lan.length > 4 ? lan[4] : undefined,
  });
  const chessAfter = chessBefore; // đã đi nước
  const fenAfter = chessAfter.fen();
  const beforeBoard = new Chess(fenBefore);

  const isBest = lan === before.best;
  const beforeWin = winFor(before.score, mover);
  const afterWin = winFor(after.score, mover);
  const drop = isBest ? 0 : Math.max(0, beforeWin - afterWin);
  const secondGap =
    before.lines.length >= 2
      ? winChance(before.lines[0].score) - winChance(before.lines[1].score)
      : null;

  // Hy sinh
  let sacrifice: PieceSymbol | null = null;
  if (!move.promotion && !(move.captured && VALUE[move.captured] > VALUE[move.piece])) {
    for (const row of chessAfter.board()) {
      for (const cell of row) {
        if (!cell || cell.color !== mover || cell.type === 'k' || VALUE[cell.type] < 3) continue;
        let was: Square = cell.square;
        let loss = seeLoss(chessAfter, cell.square);
        if (cell.square === move.to) {
          was = move.from;
          loss -= move.captured ? VALUE[move.captured] : 0;
        } else if (cell.type === 'r' && (move.isKingsideCastle() || move.isQueensideCastle())) {
          const rank = move.from[1];
          if (cell.square === (move.isKingsideCastle() ? `f${rank}` : `d${rank}`)) {
            was = (move.isKingsideCastle() ? `h${rank}` : `a${rank}`) as Square;
          }
        }
        if (loss >= 2 && seeLoss(beforeBoard, was) < 2) {
          if (sacrifice === null || VALUE[cell.type] > VALUE[sacrifice]) sacrifice = cell.type;
        }
      }
    }
  }

  // Chiếu hết
  const mate = chessAfter.isCheckmate();
  const beforeMover = toWhite(before.score, mover);
  const afterMover = toWhite(after.score, mover);
  const mateFound = !mate && 'mate' in afterMover && afterMover.mate > 0 ? afterMover.mate : null;
  const mateMissed =
    'mate' in beforeMover && beforeMover.mate > 0 && !('mate' in afterMover && afterMover.mate > 0)
      ? beforeMover.mate
      : null;
  const mateAllowed = 'mate' in afterMover && afterMover.mate < 0 ? -afterMover.mate : null;

  // Vật chất
  const b0 = balance(beforeBoard, mover);
  const afterLine = after.lines[0]?.moves ?? [];
  const afterPlay = playLine(fenAfter, afterLine);
  const b1 = balance(afterPlay.chess, mover);

  let lost: Facts['lost'] = null;
  if (b0 - b1 >= 2) {
    // Chạy lại đường để biết ô quân bị ăn.
    const replay = new Chess(fenAfter);
    let top: { piece: PieceSymbol; square: Square } | null = null;
    for (const san of afterPlay.san) {
      const m = replay.move(san);
      if (m.captured && m.color === opp && (top === null || VALUE[m.captured] > VALUE[top.piece])) {
        top = { piece: m.captured, square: m.to };
      }
    }
    if (top) {
      const now = chessAfter.get(top.square);
      const undefended =
        !!now && now.color === mover && now.type === top.piece &&
        seeLoss(chessAfter, top.square) > 0 &&
        chessAfter.attackers(top.square, mover).length === 0;
      lost = { ...top, undefended };
    }
  }
  const gained = move.captured && b1 - b0 >= 2 ? move.captured : null;
  const evenTrade = !!move.captured && b1 === b0;

  // Đường tốt nhất
  const bestLine = before.lines[0] ?? null;
  const bestPlay = bestLine ? playLine(fenBefore, bestLine.moves) : null;
  const bBest = bestPlay ? balance(bestPlay.chess, mover) : b0;
  const bestWins = bestPlay ? biggest(bestPlay.captured.filter((c) => c.color === opp).map((c) => c.type)) : null;
  const missedGain = !isBest && bBest - b0 >= 3 && b1 < bBest - 2 ? bestWins : null;

  let better: Facts['better'] = null;
  if (!isBest && bestLine && bestPlay && bestLine.moves.length) {
    const first = bestLine.moves[0];
    const reason: NonNullable<Facts['better']>['reason'] =
      'mate' in bestLine.score && bestLine.score.mate > 0
        ? { mate: bestLine.score.mate }
        : bBest - b0 >= 2 && bestWins
          ? { gain: bestWins }
          : null;
    better = {
      san: uciToSan(fenBefore, first) ?? first,
      lan: first,
      score: toWhite(bestLine.score, mover),
      line: playLine(fenBefore, bestLine.moves, 5).san.slice(0, 5),
      reason,
    };
  }

  return {
    mover, lan, san: move.san, isBest, drop, beforeWin, afterWin,
    secondGap, book, sacrifice, mate, mateFound, mateMissed, mateAllowed,
    lost, gained, missedGain, evenTrade, better,
  };
}
