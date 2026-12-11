import { describe, expect, it } from 'vitest';
import { fenToPlacement, getPositionEndReason, placementToFen, sanitizeAndValidateFen } from './validateFen';

describe('validateFen & board editor helpers', () => {
  it('chấp nhận thế cờ xuất phát hợp lệ', () => {
    const startFen = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
    const res = sanitizeAndValidateFen(startFen);
    expect(res).toEqual({ valid: true, normalizedFen: startFen });
  });

  it('tự động tước quyền nhập thành nếu Xe/Vua không ở vị trí gốc', () => {
    const raw = '4k3/8/8/8/8/8/8/4K3 w KQkq - 0 1';
    const res = sanitizeAndValidateFen(raw);
    expect(res).toEqual({ valid: true, normalizedFen: '4k3/8/8/8/8/8/8/4K3 w - - 0 1' });
  });

  it('báo lỗi rõ ràng khi thiếu Vua hoặc đặt Tốt ở hàng 1/8', () => {
    expect(sanitizeAndValidateFen('8/8/8/8/8/8/8/4K3 w - - 0 1').valid).toBe(false);
    expect(sanitizeAndValidateFen('4k1P1/8/8/8/8/8/8/4K3 w - - 0 1')).toEqual({
      valid: false,
      reason: 'validateFen.pawnOnBackRank',
    });
  });

  it('chuyển đổi hai chiều giữa PiecePlacement và FEN', () => {
    const placement = { e1: 'wK', h1: 'wR', e8: 'bK', a7: 'bP' };
    const fen = placementToFen(placement, 'w', { K: true, Q: true, k: false, q: false });
    expect(fen).toBe('4k3/p7/8/8/8/8/8/4K2R w K - 0 1');
    const back = fenToPlacement(fen);
    expect(back.pieces).toEqual(placement);
    expect(back.turn).toBe('w');
    expect(back.castling.K).toBe(true);
    expect(back.castling.Q).toBe(false);
  });

  it('giữ ô en passant đúng và bộ đếm nước khi nạp FEN', () => {
    const fen = '4k3/8/8/3Pp3/8/8/8/4K3 w - e6 0 10';
    expect(sanitizeAndValidateFen(fen)).toEqual({ valid: true, normalizedFen: fen });
    const { pieces, turn, castling, moveState } = fenToPlacement(fen);
    expect(placementToFen(pieces, turn, castling, moveState)).toBe(fen);
  });

  it('gỡ ô en passant khi ô xuất phát bị chặn hoặc bộ đếm không khớp', () => {
    expect(sanitizeAndValidateFen('4k3/4r3/8/3Pp3/8/8/8/4K3 w - e6 0 10')).toEqual({
      valid: true, normalizedFen: '4k3/4r3/8/3Pp3/8/8/8/4K3 w - - 0 10',
    });
    expect(sanitizeAndValidateFen('4k3/8/8/3Pp3/8/8/8/4K3 w - e6 7 10')).toEqual({
      valid: true, normalizedFen: '4k3/8/8/3Pp3/8/8/8/4K3 w - - 7 10',
    });
  });

  it('phát hiện các thế đã kết thúc theo cùng luật với ván Bot', () => {
    expect(getPositionEndReason('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1')).toBe('stalemate');
    expect(getPositionEndReason('4k3/8/8/8/8/8/8/R3K3 w - - 100 80')).toBe('fiftyMoveRule');
    expect(getPositionEndReason('4k3/8/8/8/8/8/8/R3K3 w - - 98 80')).toBeNull();
  });
});
