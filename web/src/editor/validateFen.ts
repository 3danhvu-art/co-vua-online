import type { LocalizedText } from '../i18n/locale';
import { Chess, validateFen as chessValidateFen } from 'chess.js';
import { statusOf } from 'shared';

export type FenValidation =
  | { valid: true; normalizedFen: string }
  | { valid: false; reason: LocalizedText };

const FILES = 'abcdefgh';

/**
 * Chuẩn hóa chuỗi FEN từ bàn cờ tự xếp:
 * - Tự động gỡ bỏ quyền nhập thành (K, Q, k, q) nếu Vua hoặc Xe không ở ô gốc.
 * - Kiểm tra đầy đủ điều kiện hợp lệ theo luật FIDE.
 */
export function sanitizeAndValidateFen(rawFen: string): FenValidation {
  const parts = rawFen.trim().split(/\s+/);
  if (parts.length < 4) {
    return { valid: false, reason: "validateFen.missingFields" };
  }

  const [placement, turn, rawCastling, rawEp, halfmove = '0', fullmove = '1'] = parts;
  if (turn !== 'w' && turn !== 'b') {
    return { valid: false, reason: "validateFen.theSideToMoveMust" };
  }

  const rows = placement.split('/');
  if (rows.length !== 8) {
    return { valid: false, reason: "validateFen.rankCount" };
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
        if (fileIdx >= 8) return { valid: false, reason: ["validateFen.rankTooLong", rankNum] };
        if ((ch === 'P' || ch === 'p') && (rankNum === 1 || rankNum === 8)) {
          return { valid: false, reason: "validateFen.pawnOnBackRank" };
        }
        if (ch === 'K') whiteKings++;
        if (ch === 'k') blackKings++;
        boardMap[`${FILES[fileIdx]}${rankNum}`] = ch;
        fileIdx++;
      } else {
        return { valid: false, reason: ["validateFen.invalidPiece", ch] };
      }
    }
    if (fileIdx !== 8) {
      return { valid: false, reason: ["validateFen.rankWrongLength", rankNum] };
    }
  }

  if (whiteKings !== 1) {
    return { valid: false, reason: whiteKings === 0 ? "validateFen.theWhiteKingIsMissing" : "validateFen.thereMustBeExactlyOne" };
  }
  if (blackKings !== 1) {
    return { valid: false, reason: blackKings === 0 ? "validateFen.theBlackKingIsMissing" : "validateFen.thereMustBeExactlyOne2" };
  }

  // Tự động lọc quyền nhập thành khớp với vị trí Vua/Xe thực tế
  let castling = '';
  if (rawCastling.includes('K') && boardMap['e1'] === 'K' && boardMap['h1'] === 'R') castling += 'K';
  if (rawCastling.includes('Q') && boardMap['e1'] === 'K' && boardMap['a1'] === 'R') castling += 'Q';
  if (rawCastling.includes('k') && boardMap['e8'] === 'k' && boardMap['h8'] === 'r') castling += 'k';
  if (rawCastling.includes('q') && boardMap['e8'] === 'k' && boardMap['a8'] === 'r') castling += 'q';
  if (!castling) castling = '-';

  const epRank = turn === 'w' ? '6' : '3';
  const [epFile, rank] = rawEp;
  const pawnRank = turn === 'w' ? '5' : '4';
  const originRank = turn === 'w' ? '7' : '2';
  const opponentPawn = turn === 'w' ? 'p' : 'P';
  const ep = rawEp.length === 2 && FILES.includes(epFile) && rank === epRank
    && !boardMap[rawEp] && boardMap[`${epFile}${pawnRank}`] === opponentPawn
    && !boardMap[`${epFile}${originRank}`] && Number(halfmove) === 0
    ? rawEp : '-';

  const normalizedFen = `${placement} ${turn} ${castling} ${ep} ${halfmove} ${fullmove}`;
  const libCheck = chessValidateFen(normalizedFen);
  if (!libCheck.ok) {
    return { valid: false, reason: "validateFen.invalidPosition" };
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
        reason: ["validateFen.inactiveKingInCheck", [turn === 'w' ? "black" : "white"]],
      };
    }
    void chess;
  } catch {
    return { valid: false, reason: "validateFen.couldNotLoadPosition" };
  }

  return { valid: true, normalizedFen };
}

export type PiecePlacement = Record<string, string>; // vd: { e1: 'wK', e8: 'bK' }
type FenMoveState = { enPassant: string; halfmove: string; fullmove: string };

const freshMoveState: FenMoveState = { enPassant: '-', halfmove: '0', fullmove: '1' };

const END_REASON = {
  checkmate: 'state.checkmate',
  stalemate: 'stalemate',
  threefold: 'threefoldRepetition',
  fifty: 'fiftyMoveRule',
  insufficient: 'insufficientMaterial',
} as const;

/** Return the same terminal condition as the game launched from this position. */
export function getPositionEndReason(normalizedFen: string): LocalizedText | null {
  try {
    const status = statusOf(new Chess(normalizedFen));
    return status.over ? END_REASON[status.reason] : null;
  } catch {
    return null;
  }
}

export function placementToFen(
  pieces: PiecePlacement,
  turn: 'w' | 'b',
  castling: { K: boolean; Q: boolean; k: boolean; q: boolean },
  moveState: FenMoveState = freshMoveState,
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

  return `${rows.join('/')} ${turn} ${castleStr} ${moveState.enPassant} ${moveState.halfmove} ${moveState.fullmove}`;
}

export function fenToPlacement(fen: string): {
  pieces: PiecePlacement;
  turn: 'w' | 'b';
  castling: { K: boolean; Q: boolean; k: boolean; q: boolean };
  moveState: FenMoveState;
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
    moveState: {
      enPassant: parts[3] ?? freshMoveState.enPassant,
      halfmove: parts[4] ?? freshMoveState.halfmove,
      fullmove: parts[5] ?? freshMoveState.fullmove,
    },
  };
}
