import { type Translate, vietnamese } from '../i18n/locale';
import { Chess, type Color, type PieceSymbol, type Square } from 'chess.js';
import { VALUE } from '../analysis/material';
import { PIECE_KIND } from '../ui/game-data';

export type ThreatAlert = {
  severity: 'high' | 'medium';
  title: string;
  message: string;
  squares: Square[];
};

/** Material that the side to move can win in a sequence of legal captures on one square. */
function captureGain(chess: Chess, square: Square): number {
  const target = chess.get(square);
  if (!target || target.type === 'k') return 0;

  let best = 0;
  for (const attacker of chess.attackers(square, chess.turn())) {
    for (const move of chess.moves({ square: attacker, verbose: true })) {
      if (move.to !== square || !move.captured) continue;
      chess.move(move);
      const promotion = move.promotion ? VALUE[move.promotion] - VALUE.p : 0;
      best = Math.max(best, VALUE[target.type] + promotion - captureGain(chess, square));
      chess.undo();
    }
  }
  return best;
}

/**
 * Quét các mối đe dọa trực tiếp đối với `playerColor` tại thế cờ `fen`.
 * Ưu tiên: 1) Đang bị chiếu -> 2) Quân giá trị bị treo trong chuỗi ăn quân hợp lệ.
 */
export function detectThreats(fen: string, playerColor: Color, t: Translate = vietnamese): ThreatAlert | null {
  const chess = new Chess(fen);
  if (chess.turn() !== playerColor || chess.isGameOver()) return null;

  if (chess.inCheck()) {
    return {
      severity: 'high',
      title: t('radar.warningYourKingIsIn'),
      message: t('radar.respondToTheCheckBy'),
      squares: [],
    };
  }

  const opp: Color = playerColor === 'w' ? 'b' : 'w';
  const opponentFen = fen.split(/\s+/);
  opponentFen[1] = opp;
  opponentFen[3] = '-';
  const opponentTurn = new Chess(opponentFen.join(' '));
  const hanging: { piece: PieceSymbol; square: Square; loss: number; undefended: boolean }[] = [];

  for (const row of chess.board()) {
    for (const cell of row) {
      if (!cell || cell.color !== playerColor || cell.type === 'k') continue;
      if (VALUE[cell.type] < 3) continue; // Tập trung cảnh báo Mã, Tượng, Xe, Hậu

      const loss = captureGain(opponentTurn, cell.square);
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
  const name = t(PIECE_KIND[top.piece]);
  const detail = top.undefended
    ? t('radar.undefendedPiece', name, top.square)
    : t('radar.unfavorableExchange', name, top.square, top.loss);

  return {
    severity: top.loss >= 5 ? 'high' : 'medium',
    title: t('radar.threatRadar0On1', name, top.square),
    message: t('radar.threatAdvice', detail),
    squares: hanging.map((h) => h.square),
  };
}
