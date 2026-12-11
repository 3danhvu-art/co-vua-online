import type { Chess, Move, PieceSymbol, Square } from 'chess.js';
import { seeLoss, VALUE } from './material';

/** Tactical queries for an orthodox position. Variant analysis needs a variant rules engine. */
export type EvalModeAdapter = {
  countLegalMoves: (board: Chess) => number;
  detectSacrifice: (before: Chess, after: Chess, move: Move) => PieceSymbol | null;
};

export const STANDARD_CHESS_ADAPTER: EvalModeAdapter = {
  countLegalMoves: (board) => board.moves().length,
  detectSacrifice(before, after, move) {
    if (move.promotion || (move.captured && VALUE[move.captured] > VALUE[move.piece])) return null;
    let sacrifice: PieceSymbol | null = null;
    let captureTargets: Set<Square> | undefined;
    for (const row of after.board()) {
      for (const cell of row) {
        if (!cell || cell.color !== move.color || VALUE[cell.type] < 3) continue;
        let previousSquare = cell.square;
        let loss = seeLoss(after, cell.square);
        if (cell.square === move.to) {
          previousSquare = move.from;
          if (move.captured) loss -= VALUE[move.captured];
        } else if (cell.type === 'r' && (move.isKingsideCastle() || move.isQueensideCastle())) {
          const kingSide = move.isKingsideCastle();
          const rank = move.from[1];
          if (cell.square === `${kingSide ? 'f' : 'd'}${rank}`) {
            previousSquare = `${kingSide ? 'h' : 'a'}${rank}` as Square;
          }
        }
        if (loss < 2 || seeLoss(before, previousSquare) >= 2) continue;
        // SEE chỉ là ước lượng. Nước ăn phải hợp lệ nếu đối thủ bị ghim hoặc bị chiếu.
        captureTargets ??= new Set(after.moves({ verbose: true }).filter((reply) => reply.captured).map((reply) => reply.to));
        if (captureTargets.has(cell.square) && (!sacrifice || VALUE[cell.type] > VALUE[sacrifice])) {
          sacrifice = cell.type;
        }
      }
    }
    return sacrifice;
  },
};
