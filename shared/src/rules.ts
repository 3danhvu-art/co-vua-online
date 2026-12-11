import { Chess, type Square } from 'chess.js';

export type Promotion = 'q' | 'r' | 'b' | 'n';
export type Color = 'w' | 'b';
export type DrawReason = 'stalemate' | 'threefold' | 'fifty' | 'insufficient';
export type Status =
  | { over: false; turn: Color; check: boolean }
  | { over: true; winner: Color | null; reason: 'checkmate' | DrawReason };

/** Dựng lại ván từ FEN (mặc định thế xuất phát) và danh sách nước đi SAN. */
export function replay(moves: readonly string[], fen?: string): Chess {
  const chess = fen ? new Chess(fen) : new Chess();
  for (const move of moves) chess.move(move);
  return chess;
}

function isThreefoldRepetition(chess: Chess): boolean {
  if (chess.isThreefoldRepetition()) return true;

  // chess.js can hash an en passant square even when the capturing pawn is pinned.
  // Its default FEN only includes legal en passant rights.
  const fields = chess.fen().split(' ');
  const quietPlies = Number(fields[4]);
  if (quietPlies < 8) return false;

  const key = fields.slice(0, 4).join(' ');
  const quietMoves = chess.history({ verbose: true }).slice(-quietPlies);
  let occurrences = 1;
  // Pawn moves and captures change the position irreversibly. Each "before" FEN
  // counts one earlier position, including the start of this reversible segment.
  for (const move of quietMoves) {
    if (move.before.split(' ').slice(0, 4).join(' ') === key && ++occurrences === 3) return true;
  }
  return false;
}

export function statusOf(chess: Chess): Status {
  const draw = (reason: DrawReason): Status => ({ over: true, winner: null, reason });
  if (chess.isCheckmate()) {
    return { over: true, winner: chess.turn() === 'w' ? 'b' : 'w', reason: 'checkmate' };
  }
  if (chess.isStalemate()) return draw('stalemate');
  if (chess.isInsufficientMaterial()) return draw('insufficient');
  if (isThreefoldRepetition(chess)) return draw('threefold');
  if (chess.isDrawByFiftyMoves()) return draw('fifty');
  return { over: false, turn: chess.turn(), check: chess.inCheck() };
}

export const getStatus = (moves: readonly string[], fen?: string): Status =>
  statusOf(replay(moves, fen));

function legalFrom(chess: Chess, square: string) {
  return statusOf(chess).over ? [] : chess.moves({ square: square as Square, verbose: true });
}

export function targetsFrom(moves: readonly string[], square: string, fen?: string): string[] {
  return [...new Set(legalFrom(replay(moves, fen), square).map((move) => move.to))];
}

export function needsPromotion(moves: readonly string[], from: string, to: string, fen?: string): boolean {
  return legalFrom(replay(moves, fen), from).some((move) => move.to === to && move.promotion);
}

export function playMove(
  moves: readonly string[],
  from: string,
  to: string,
  promotion?: Promotion,
  fen?: string,
): string[] | null {
  const found = legalFrom(replay(moves, fen), from).find(
    (move) => move.to === to && (!move.promotion || move.promotion === promotion),
  );
  return found ? [...moves, found.san] : null;
}
