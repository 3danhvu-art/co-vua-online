import { Chess, type Color, type PieceSymbol, type Square } from 'chess.js';

/** Giá trị quân theo điểm (Vua không tính). */
export const VALUE: Record<PieceSymbol, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };

export const PIECE_NAME: Record<PieceSymbol, string> = {
  p: 'Tốt',
  n: 'Mã',
  b: 'Tượng',
  r: 'Xe',
  q: 'Hậu',
  k: 'Vua',
};

/** Tổng giá trị quân của `color` trừ quân đối thủ. */
export const balance = (chess: Chess, color: Color): number => {
  let sum = 0;
  for (const row of chess.board()) {
    for (const cell of row) {
      if (cell) sum += (cell.color === color ? 1 : -1) * VALUE[cell.type];
    }
  }
  return sum;
};

/** Khi Vua tham gia đổi quân, coi như rất đắt để không ai "ăn" quân có bảo vệ bằng Vua. */
const KING_RISK = 1000;

/** Giá trị các quân tấn công `square` của phe `color`, từ rẻ đến đắt. */
const attackerValues = (chess: Chess, square: Square, color: Color): number[] =>
  chess
    .attackers(square, color)
    .map((sq) => {
      const type = chess.get(sq)?.type ?? 'p';
      return type === 'k' ? KING_RISK : VALUE[type];
    })
    .sort((a, b) => a - b);

/**
 * Điểm phe chủ quân trên `square` mất nếu đối thủ bắt đầu đổi quân ở đó.
 * Đổi quân tĩnh: bỏ qua tia xuyên, mỗi bên được dừng khi tiếp tục bất lợi.
 */
export const seeLoss = (chess: Chess, square: Square): number => {
  const target = chess.get(square);
  if (!target || target.type === 'k') return 0;
  const opp: Color = target.color === 'w' ? 'b' : 'w';
  const sides: Record<Color, number[]> = {
    w: attackerValues(chess, square, 'w'),
    b: attackerValues(chess, square, 'b'),
  };
  // Lợi nhất cho bên `side` khi ăn quân giá trị `onSquare` đang đứng trên ô.
  const gain = (side: Color, onSquare: number, i: Record<Color, number>): number => {
    const list = sides[side];
    if (i[side] >= list.length) return 0;
    const mover = list[i[side]];
    const next = { ...i, [side]: i[side] + 1 };
    const other: Color = side === 'w' ? 'b' : 'w';
    return Math.max(0, onSquare - gain(other, mover, next));
  };
  return gain(opp, VALUE[target.type], { w: 0, b: 0 });
};

const tryMove = (chess: Chess, uci: string) => {
  try {
    return chess.move({
      from: uci.slice(0, 2),
      to: uci.slice(2, 4),
      promotion: uci.length > 4 ? uci[4] : undefined,
    });
  } catch {
    return null;
  }
};

/**
 * Chạy đường đi của máy tối đa `max` nửa nước; nếu nửa nước cuối là ăn quân thì
 * chạy tiếp (tối đa `max + 2`) khi các nước vẫn là ăn quân. Dừng êm khi gặp nước sai.
 */
export const playLine = (
  fen: string,
  uci: readonly string[],
  max = 6,
): { chess: Chess; san: string[]; captured: { color: Color; type: PieceSymbol }[] } => {
  const chess = new Chess(fen);
  const san: string[] = [];
  const captured: { color: Color; type: PieceSymbol }[] = [];
  let lastCapture = false;
  for (let i = 0; i < uci.length && i < max + 2; i++) {
    if (i >= max && !lastCapture) break;
    const m = tryMove(chess, uci[i]);
    if (!m) break;
    // Quá `max` chỉ giữ nước nếu chính nó cũng là ăn quân.
    if (i >= max && m.captured === undefined) {
      chess.undo();
      break;
    }
    san.push(m.san);
    lastCapture = m.captured !== undefined;
    if (m.captured) captured.push({ color: m.color === 'w' ? 'b' : 'w', type: m.captured });
  }
  return { chess, san, captured };
};

/** Đổi nước dạng e2e4 sang SAN tại thế `fen`; null nếu không hợp lệ. */
export const uciToSan = (fen: string, uci: string): string | null =>
  tryMove(new Chess(fen), uci)?.san ?? null;
