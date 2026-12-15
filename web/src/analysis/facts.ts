import { Chess, type Color, type PieceSymbol, type Square } from 'chess.js';
import type { Score } from '../bot/engine';
import { type EvalModeAdapter, STANDARD_CHESS_ADAPTER } from './adapter';
import { type Eval, toWhite, winChance } from './judge';
import { VALUE, balance, playLine, seeLoss, uciToSan } from './material';
import { reconcileMoveDrop } from './reconcileEval';

export type CheckKind = 'direct' | 'discovered' | 'double' | 'mate';

export type Facts = {
  mover: Color;
  lan: string;
  san: string;
  isBest: boolean;
  drop: number;
  beforeWin: number;
  afterWin: number;
  /** Mover-relative score used for the verdict when the played move was in MultiPV. */
  comparisonScore?: Score;
  secondGap: number | null;
  legalMoves: number;
  trivialRecapture: boolean;
  book: boolean;
  sacrifice: PieceSymbol | null;
  mate: boolean;
  check: CheckKind | null;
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

const TYPES: PieceSymbol[] = ['q', 'r', 'b', 'n', 'p'];
const board = (fen: string) => fen.split(' ')[0];

type Captured = { color: Color; type: PieceSymbol };

/**
 * Quân giá trị nhất mà `side` mất ròng trong danh sách quân bị ăn: đổi ngang cùng loại
 * (vd. đổi Hậu) bị triệt tiêu. Chỉ đếm quân bị ăn thật, nên phong cấp không bị coi là
 * ăn Hậu. null nếu không mất ròng quân nào.
 */
const netLoss = (captured: readonly Captured[], side: Color): PieceSymbol | null => {
  const lost = (color: Color, t: PieceSymbol) => captured.filter((c) => c.color === color && c.type === t).length;
  const other: Color = side === 'w' ? 'b' : 'w';
  return TYPES.find((t) => lost(side, t) - lost(other, t) > 0) ?? null;
};

/**
 * `fenPrev`: thế trước nước vừa rồi của đối thủ. Nếu nước đó là ăn quân thì vật chất
 * được tính từ trước nó, để nước ăn lại là đổi quân ngang giá.
 */
export function moveFacts(
  fenBefore: string, lan: string, before: Eval, after: Eval, book: boolean, fenPrev?: string,
  adapter: EvalModeAdapter = STANDARD_CHESS_ADAPTER,
): Facts {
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

  const beforeMover = toWhite(before.score, mover);
  const afterMover = toWhite(after.score, mover);
  const beforeWin = winChance(beforeMover);
  const afterWin = winChance(afterMover);
  const { isBest, drop, reference } = reconcileMoveDrop(
    lan, before.best, before.lines, beforeMover, afterMover, after.terminal,
  );
  const secondGap =
    before.lines.length >= 2
      ? winChance(before.lines[0].score) - winChance(before.lines[1].score)
      : null;

  const legalMoves = adapter.countLegalMoves(beforeBoard);
  const sacrifice = adapter.detectSacrifice(beforeBoard, chessAfter, move);

  // Chiếu hết
  const mate = chessAfter.isCheckmate();
  let check: CheckKind | null = null;
  if (mate) check = 'mate';
  else if (chessAfter.inCheck()) {
    const king = chessAfter.findPiece({ type: 'k', color: opp })[0];
    const checkers = chessAfter.attackers(king, mover);
    const rookAfterCastle = move.isKingsideCastle() ? `f${move.to[1]}` : move.isQueensideCastle() ? `d${move.to[1]}` : null;
    if (checkers.length > 1) check = 'double';
    else check = checkers[0] === move.to || checkers[0] === rookAfterCastle ? 'direct' : 'discovered';
  }
  const mateFound = !mate && 'mate' in afterMover && afterMover.mate > 0 ? afterMover.mate : null;
  const mateMissed =
    'mate' in beforeMover && beforeMover.mate > 0 && !('mate' in afterMover && afterMover.mate > 0)
      ? beforeMover.mate
      : null;
  const mateAllowed = 'mate' in afterMover && afterMover.mate < 0 ? -afterMover.mate : null;

  // Vật chất
  // Nước vừa rồi của đối thủ, nếu là ăn quân.
  const prevCapture = fenPrev
    ? new Chess(fenPrev).moves({ verbose: true }).find((m) => m.captured && board(m.after) === board(fenBefore)) ?? null
    : null;
  const trivialRecapture = Boolean(
    prevCapture?.captured && move.captured && !move.promotion && move.to === prevCapture.to &&
    VALUE[move.captured] - seeLoss(chessAfter, move.to) >= VALUE[prevCapture.captured],
  );
  const baseBoard = prevCapture ? new Chess(fenPrev) : beforeBoard;
  const b0 = balance(baseBoard, mover);
  // A one-move PV has no reply. Use the child PV to see a possible recapture.
  const afterLine = reference && reference.moves.length > 1 ? reference.moves.slice(1) : after.lines[0]?.moves ?? [];
  const afterPlay = playLine(fenAfter, afterLine);
  const b1 = balance(afterPlay.chess, mover);

  // Đường tốt nhất
  const bestLine = before.lines[0] ?? null;
  const bestPlay = bestLine ? playLine(fenBefore, bestLine.moves) : null;
  const bBest = bestPlay ? balance(bestPlay.chess, mover) : b0;
  // Quân bị ăn kể từ thế gốc: nước ăn quân trước đó của đối thủ (nếu có), rồi từng đường.
  const prevLost: Captured[] = prevCapture?.captured ? [{ color: mover, type: prevCapture.captured }] : [];
  const moveLost: Captured[] = move.captured ? [{ color: opp, type: move.captured }] : [];
  const bestWins = bestPlay ? netLoss([...prevLost, ...bestPlay.captured], opp) : null;

  let lost: Facts['lost'] = null;
  const lostPiece = b0 - b1 >= 2 && b1 <= bBest - 2 ? netLoss([...prevLost, ...moveLost, ...afterPlay.captured], mover) : null;
  if (lostPiece) {
    // Chạy lại đường để biết ô quân bị ăn.
    const replay = new Chess(fenAfter);
    let square: Square | null = null;
    for (const san of afterPlay.san) {
      const m = replay.move(san);
      if (m.color === opp && m.captured === lostPiece) {
        square = m.to;
        break;
      }
    }
    if (!square && prevCapture?.captured === lostPiece) square = prevCapture.to;
    if (square) {
      const now = chessAfter.get(square);
      const undefended =
        !!now && now.color === mover && now.type === lostPiece &&
        seeLoss(chessAfter, square) > 0 &&
        chessAfter.attackers(square, mover).length === 0;
      lost = { piece: lostPiece, square, undefended };
    }
  }
  const gained = move.captured && b1 - b0 >= 2 ? move.captured : null;
  const evenTrade = !!move.captured && b1 === b0;
  const missedGain = !isBest && bBest - b0 >= 3 && b1 < bBest - 2 ? bestWins : null;

  let better: Facts['better'] = null;
  const firstSan = bestLine?.moves.length ? uciToSan(fenBefore, bestLine.moves[0]) : null;
  if (!isBest && bestLine && firstSan) {
    const first = bestLine.moves[0];
    const reason: NonNullable<Facts['better']>['reason'] =
      'mate' in bestLine.score && bestLine.score.mate > 0
        ? { mate: bestLine.score.mate }
        : bBest - b0 >= 2 && bestWins
          ? { gain: bestWins }
          : null;
    better = {
      san: firstSan,
      lan: first,
      score: toWhite(bestLine.score, mover),
      line: playLine(fenBefore, bestLine.moves, 5).san.slice(0, 5),
      reason,
    };
  }

  return {
    mover, lan, san: move.san, isBest, drop, beforeWin, afterWin, comparisonScore: reference?.score,
    secondGap, legalMoves, trivialRecapture, book, sacrifice, mate, check, mateFound, mateMissed, mateAllowed,
    lost, gained, missedGain, evenTrade, better,
  };
}
