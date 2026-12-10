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

export function statusOf(chess: Chess): Status {
  const draw = (reason: DrawReason): Status => ({ over: true, winner: null, reason });
  if (chess.isCheckmate()) {
    return { over: true, winner: chess.turn() === 'w' ? 'b' : 'w', reason: 'checkmate' };
  }
  if (chess.isStalemate()) return draw('stalemate');
  if (chess.isInsufficientMaterial()) return draw('insufficient');
  if (chess.isThreefoldRepetition()) return draw('threefold');
  if (chess.isDrawByFiftyMoves()) return draw('fifty');
  return { over: false, turn: chess.turn(), check: chess.inCheck() };
}

export const getStatus = (moves: readonly string[], fen?: string): Status =>
  statusOf(replay(moves, fen));

const DRAW_TEXT: Record<DrawReason, string> = {
  stalemate: 'hết nước đi',
  threefold: 'lặp lại 3 lần',
  fifty: 'luật 50 nước',
  insufficient: 'không đủ quân chiếu hết',
};

export function statusText(status: Status): string {
  if (!status.over) {
    const side = status.turn === 'w' ? 'Trắng' : 'Đen';
    return status.check ? `${side} đang bị chiếu` : `Lượt ${side}`;
  }
  if (status.reason === 'checkmate') {
    return `Chiếu hết. ${status.winner === 'w' ? 'Trắng' : 'Đen'} thắng!`;
  }
  return `Hoà: ${DRAW_TEXT[status.reason]}`;
}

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
