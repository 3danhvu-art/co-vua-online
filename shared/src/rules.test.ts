import { describe, expect, it } from 'vitest';
import { Chess } from 'chess.js';
import { getStatus, needsPromotion, playMove, replay, statusOf, targetsFrom } from './rules';

const sans = (text: string) => text.split(' ');
// Tốt trắng ở b7, chờ phong cấp
const BEFORE_PROMOTION = sans('a4 b5 axb5 a6 bxa6 Bb7 axb7 Nc6');

describe('playMove', () => {
  it('thêm nước hợp lệ', () => {
    expect(playMove([], 'e2', 'e4')).toEqual(['e4']);
  });
  it('từ chối nước sai luật', () => {
    expect(playMove([], 'e2', 'e5')).toBeNull();
  });
  it('từ chối đi sau khi ván kết thúc', () => {
    expect(playMove(sans('f3 e5 g4 Qh4#'), 'a2', 'a3')).toBeNull();
    // Hoà do lặp 3 lần: vẫn còn nước hợp lệ nhưng ván đã xong
    expect(playMove(sans('Nf3 Nf6 Ng1 Ng8 Nf3 Nf6 Ng1 Ng8'), 'e2', 'e4')).toBeNull();
  });
  it('nhập thành', () => {
    const moves = playMove(sans('e4 e5 Nf3 Nc6 Bc4 Bc5'), 'e1', 'g1');
    expect(moves?.at(-1)).toBe('O-O');
  });
  it('bắt tốt qua đường', () => {
    const moves = playMove(sans('e4 a6 e5 d5'), 'e5', 'd6');
    expect(moves?.at(-1)).toBe('exd6');
    expect(replay(moves!).get('d5')).toBeUndefined();
  });
  it('phong cấp theo quân được chọn', () => {
    expect(needsPromotion(BEFORE_PROMOTION, 'b7', 'a8')).toBe(true);
    expect(playMove(BEFORE_PROMOTION, 'b7', 'a8')).toBeNull();
    expect(playMove(BEFORE_PROMOTION, 'b7', 'a8', 'n')?.at(-1)).toBe('bxa8=N');
  });
  it('nước thường không cần phong cấp', () => {
    expect(needsPromotion([], 'e2', 'e4')).toBe(false);
  });
});

describe('targetsFrom', () => {
  it('liệt kê ô đi được', () => {
    expect(targetsFrom([], 'g1').sort()).toEqual(['f3', 'h3']);
  });
  it('rỗng khi bấm quân không đến lượt', () => {
    expect(targetsFrom([], 'e7')).toEqual([]);
  });
});

describe('getStatus', () => {
  it('đầu ván', () => {
    expect(getStatus([])).toEqual({ over: false, turn: 'w', check: false });
  });
  it('chiếu hết', () => {
    const status = getStatus(sans('f3 e5 g4 Qh4#'));
    expect(status).toEqual({ over: true, winner: 'b', reason: 'checkmate' });
  });
  it('tính thế xuất phát và nhận diện lặp 3 lần qua hai chuỗi nước khác nhau', () => {
    const moves = sans('Nf3 Nf6 Ng1 Ng8 Nc3 Nc6 Nb1 Nb8');
    expect(getStatus(moves.slice(0, -1)).over).toBe(false);
    expect(getStatus(moves)).toEqual({ over: true, winner: null, reason: 'threefold' });
  });
  it('phân biệt hai thế có cùng vị trí quân nhưng khác quyền nhập thành', () => {
    const moves = sans('Rg1+ Kh7 Rh1+ Kg8 Rg1+ Kh7 Rh1+ Kg8');
    expect(getStatus(moves, 'r5k1/8/8/8/8/8/8/4K2R w K - 0 1').over).toBe(false);
  });
  it('hết nước đi', () => {
    // Ván hoà hết nước ngắn nhất (Sam Loyd)
    const moves = sans('e3 a5 Qh5 Ra6 Qxa5 h5 h4 Rah6 Qxc7 f6 Qxd7+ Kf7 Qxb7 Qd3 Qxb8 Qh7 Qxc8 Kg6 Qe6');
    expect(getStatus(moves)).toEqual({ over: true, winner: null, reason: 'stalemate' });
  });
});

describe('statusOf', () => {
  it('không đủ quân chiếu hết', () => {
    expect(statusOf(new Chess('8/8/8/4k3/8/8/8/4K3 w - - 0 1'))).toMatchObject({ reason: 'insufficient' });
  });
  it('luật 50 nước', () => {
    expect(statusOf(new Chess('8/8/8/4k3/8/8/8/R3K3 w - - 100 80'))).toMatchObject({ reason: 'fifty' });
  });
});

describe('khởi tạo từ FEN', () => {
  const MATE_IN_1 = '6k1/5ppp/8/8/8/8/5PPP/4R1K1 w - - 0 1';

  it('tìm nước hợp lệ và chiếu hết từ thế FEN', () => {
    expect(targetsFrom([], 'e1', MATE_IN_1)).toContain('e8');
    const moves = playMove([], 'e1', 'e8', undefined, MATE_IN_1);
    expect(moves).toEqual(['Re8#']);
    expect(getStatus(moves!, MATE_IN_1)).toEqual({ over: true, winner: 'w', reason: 'checkmate' });
  });
});
