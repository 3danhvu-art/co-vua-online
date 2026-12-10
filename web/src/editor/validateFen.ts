import { Chess, validateFen as chessValidateFen } from 'chess.js';

export type FenValidation =
  | { valid: true; normalizedFen: string }
  | { valid: false; reason: string };

const FILES = 'abcdefgh';

/**
 * Chuẩn hóa chuỗi FEN từ bàn cờ tự xếp:
 * - Tự động gỡ bỏ quyền nhập thành (K, Q, k, q) nếu Vua hoặc Xe không ở ô gốc.
 * - Kiểm tra đầy đủ điều kiện hợp lệ theo luật FIDE.
 */
export function sanitizeAndValidateFen(rawFen: string): FenValidation {
  const parts = rawFen.trim().split(/\s+/);
  if (parts.length < 4) {
    return { valid: false, reason: 'Chuỗi FEN thiếu thông tin lượt đi hoặc quyền nhập thành.' };
  }

  const [placement, turn, rawCastling, ep = '-', halfmove = '0', fullmove = '1'] = parts;
  if (turn !== 'w' && turn !== 'b') {
    return { valid: false, reason: 'Lượt đi phải là Trắng (w) hoặc Đen (b).' };
  }

  const rows = placement.split('/');
  if (rows.length !== 8) {
    return { valid: false, reason: 'Bàn cờ phải có đủ 8 hàng.' };
  }

  // Kiểm tra Tốt ở hàng 1 hoặc hàng 8 và đếm số Vua
  let whiteKings = 0;
  let blackKings = 0;
  const boardMap: Record<string, string> = {};

  for (let r = 0; r < 8; r++) {
    const rankNum = 8 - r;
    let fileIdx = 0;
    for (const ch of rows[r]) {
      if (ch >= '1' && ch <= '8') {
        fileIdx += Number(ch);
      } else if ('pnbrqkPNBRQK'.includes(ch)) {
        if (fileIdx >= 8) return { valid: false, reason: `Hàng ${rankNum} vượt quá 8 cột.` };
        if ((ch === 'P' || ch === 'p') && (rankNum === 1 || rankNum === 8)) {
          return { valid: false, reason: 'Tốt không được đứng ở hàng 1 hoặc hàng 8.' };
        }
        if (ch === 'K') whiteKings++;
        if (ch === 'k') blackKings++;
        boardMap[`${FILES[fileIdx]}${rankNum}`] = ch;
        fileIdx++;
      } else {
        return { valid: false, reason: `Ký tự quân cờ không hợp lệ: "${ch}".` };
      }
    }
    if (fileIdx !== 8) {
      return { valid: false, reason: `Hàng ${rankNum} không đủ 8 ô.` };
    }
  }

  if (whiteKings !== 1) {
    return { valid: false, reason: whiteKings === 0 ? 'Thiếu Vua Trắng trên bàn cờ.' : 'Chỉ được có đúng 1 Vua Trắng.' };
  }
  if (blackKings !== 1) {
    return { valid: false, reason: blackKings === 0 ? 'Thiếu Vua Đen trên bàn cờ.' : 'Chỉ được có đúng 1 Vua Đen.' };
  }

  // Tự động lọc quyền nhập thành khớp với vị trí Vua/Xe thực tế
  let castling = '';
  if (rawCastling.includes('K') && boardMap['e1'] === 'K' && boardMap['h1'] === 'R') castling += 'K';
  if (rawCastling.includes('Q') && boardMap['e1'] === 'K' && boardMap['a1'] === 'R') castling += 'Q';
  if (rawCastling.includes('k') && boardMap['e8'] === 'k' && boardMap['h8'] === 'r') castling += 'k';
  if (rawCastling.includes('q') && boardMap['e8'] === 'k' && boardMap['a8'] === 'r') castling += 'q';
  if (!castling) castling = '-';

  const normalizedFen = `${placement} ${turn} ${castling} ${ep} ${halfmove} ${fullmove}`;
  const libCheck = chessValidateFen(normalizedFen);
  if (!libCheck.ok) {
    return { valid: false, reason: `Thế cờ không hợp lệ: ${libCheck.error}` };
  }

  try {
    const chess = new Chess(normalizedFen);
    // Kiểm tra bên vừa đi xong (không đến lượt) có đang bị chiếu hay không
    const probeParts = normalizedFen.split(' ');
    probeParts[1] = turn === 'w' ? 'b' : 'w';
    probeParts[3] = '-';
    const probeChess = new Chess(probeParts.join(' '));
    if (probeChess.inCheck()) {
      return {
        valid: false,
        reason: `Vua ${turn === 'w' ? 'Đen' : 'Trắng'} đang bị chiếu sẵn dù không phải lượt của bên đối phương.`,
      };
    }
    void chess;
  } catch {
    return { valid: false, reason: 'Không thể khởi tạo thế cờ hợp lệ từ vị trí này.' };
  }

  return { valid: true, normalizedFen };
}

export type PiecePlacement = Record<string, string>; // vd: { e1: 'wK', e8: 'bK' }

export function placementToFen(
  pieces: PiecePlacement,
  turn: 'w' | 'b',
  castling: { K: boolean; Q: boolean; k: boolean; q: boolean },
): string {
  const rows: string[] = [];
  for (let rank = 8; rank >= 1; rank--) {
    let row = '';
    let empty = 0;
    for (let f = 0; f < 8; f++) {
      const sq = `${FILES[f]}${rank}`;
      const p = pieces[sq];
      if (!p) {
        empty++;
      } else {
        if (empty > 0) {
          row += String(empty);
          empty = 0;
        }
        const sym = p[1];
        row += p[0] === 'w' ? sym.toUpperCase() : sym.toLowerCase();
      }
    }
    if (empty > 0) row += String(empty);
    rows.push(row);
  }

  let castleStr = '';
  if (castling.K && pieces['e1'] === 'wK' && pieces['h1'] === 'wR') castleStr += 'K';
  if (castling.Q && pieces['e1'] === 'wK' && pieces['a1'] === 'wR') castleStr += 'Q';
  if (castling.k && pieces['e8'] === 'bK' && pieces['h8'] === 'bR') castleStr += 'k';
  if (castling.q && pieces['e8'] === 'bK' && pieces['a8'] === 'bR') castleStr += 'q';
  if (!castleStr) castleStr = '-';

  return `${rows.join('/')} ${turn} ${castleStr} - 0 1`;
}

export function fenToPlacement(fen: string): {
  pieces: PiecePlacement;
  turn: 'w' | 'b';
  castling: { K: boolean; Q: boolean; k: boolean; q: boolean };
} {
  const parts = fen.trim().split(/\s+/);
  const placement = parts[0] ?? '8/8/8/8/8/8/8/8';
  const turn: 'w' | 'b' = parts[1] === 'b' ? 'b' : 'w';
  const castlePart = parts[2] ?? '-';
  const pieces: PiecePlacement = {};

  const rows = placement.split('/');
  for (let r = 0; r < 8 && r < rows.length; r++) {
    const rank = 8 - r;
    let f = 0;
    for (const ch of rows[r]) {
      if (ch >= '1' && ch <= '8') {
        f += Number(ch);
      } else if ('pnbrqkPNBRQK'.includes(ch) && f < 8) {
        const side = ch === ch.toUpperCase() ? 'w' : 'b';
        pieces[`${FILES[f]}${rank}`] = `${side}${ch.toUpperCase()}`;
        f++;
      }
    }
  }

  return {
    pieces,
    turn,
    castling: {
      K: castlePart.includes('K'),
      Q: castlePart.includes('Q'),
      k: castlePart.includes('k'),
      q: castlePart.includes('q'),
    },
  };
}
