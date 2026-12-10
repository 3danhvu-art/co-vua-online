import { Chess, type Color, type PieceSymbol, type Square } from 'chess.js';
import { PIECE_NAME, seeLoss, VALUE } from '../analysis/material';

export type ThreatAlert = {
  severity: 'high' | 'medium';
  title: string;
  message: string;
  squares: Square[];
};

/**
 * Quét các mối đe dọa trực tiếp đối với `playerColor` tại thế cờ `fen`.
 * Ưu tiên: 1) Đang bị chiếu -> 2) Quân giá trị bị treo (mất >= 2 điểm qua SEE).
 */
export function detectThreats(fen: string, playerColor: Color): ThreatAlert | null {
  const chess = new Chess(fen);
  if (chess.turn() !== playerColor || chess.isGameOver()) return null;

  if (chess.inCheck()) {
    return {
      severity: 'high',
      title: 'Cảnh báo: Vua đang bị chiếu!',
      message: 'Hãy ưu tiên xử lý nước chiếu (chạy Vua, che chắn hoặc ăn quân đang chiếu).',
      squares: [],
    };
  }

  const opp: Color = playerColor === 'w' ? 'b' : 'w';
  const hanging: { piece: PieceSymbol; square: Square; loss: number; undefended: boolean }[] = [];

  for (const row of chess.board()) {
    for (const cell of row) {
      if (!cell || cell.color !== playerColor || cell.type === 'k') continue;
      if (VALUE[cell.type] < 3) continue; // Tập trung cảnh báo Mã, Tượng, Xe, Hậu

      const attackers = chess.attackers(cell.square, opp);
      if (attackers.length === 0) continue;

      const loss = seeLoss(chess, cell.square);
      if (loss >= 2) {
        const defenders = chess.attackers(cell.square, playerColor);
        hanging.push({
          piece: cell.type,
          square: cell.square,
          loss,
          undefended: defenders.length === 0,
        });
      }
    }
  }

  if (hanging.length === 0) return null;

  hanging.sort((a, b) => b.loss - a.loss);
  const top = hanging[0];
  const name = PIECE_NAME[top.piece];
  const detail = top.undefended
    ? `${name} ở ${top.square} đang bị tấn công mà không có quân bảo vệ.`
    : `${name} ở ${top.square} đang bị đe dọa đổi quân bất lợi (thiệt khoảng ${top.loss} điểm).`;

  return {
    severity: top.loss >= 5 ? 'high' : 'medium',
    title: `Radar đe dọa: ${name} ở ${top.square}`,
    message: `${detail} Hãy rút lui, bảo vệ hoặc phản công nhé!`,
    squares: hanging.map((h) => h.square),
  };
}
