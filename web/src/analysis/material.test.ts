import { Chess } from 'chess.js';
import { describe, expect, it } from 'vitest';
import { balance, playLine, seeLoss, uciToSan } from './material';

describe('balance', () => {
  it('thế đầu ván là 0, sau exd5 trắng hơn một Tốt', () => {
    expect(balance(new Chess(), 'w')).toBe(0);
    const c = new Chess();
    for (const m of ['e4', 'd5', 'exd5']) c.move(m);
    expect(balance(c, 'w')).toBe(1);
    expect(balance(c, 'b')).toBe(-1);
  });
});

describe('seeLoss', () => {
  it('Mã bị Tốt tấn công, có Tốt bảo vệ: mất 3 lấy lại 1', () => {
    const c = new Chess('4k3/8/3p4/4N3/3P4/8/8/4K3 b - - 0 1');
    expect(seeLoss(c, 'e5')).toBe(2);
  });
  it('quân không bị tấn công hoặc ô trống là 0', () => {
    const c = new Chess('4k3/8/8/8/8/8/8/R3K3 w - - 0 1');
    expect(seeLoss(c, 'a1')).toBe(0);
    expect(seeLoss(c, 'e4')).toBe(0);
  });
  it('quân bị tấn công mà không được bảo vệ mất cả giá trị', () => {
    const c = new Chess('4k3/8/3p4/4N3/8/8/8/4K3 b - - 0 1');
    expect(seeLoss(c, 'e5')).toBe(3);
  });
});

describe('playLine', () => {
  const fen = (() => {
    const c = new Chess();
    for (const m of ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Nd4']) c.move(m);
    return c.fen();
  })();
  it('chạy đường đi và ghi lại quân bị ăn', () => {
    const r = playLine(fen, ['f3e5', 'd8g5', 'e5f7', 'g5g2']);
    expect(r.san[0]).toBe('Nxe5');
    expect(r.captured[0]).toEqual({ color: 'b', type: 'p' });
  });
  it('dừng êm khi gặp nước không hợp lệ', () => {
    const r = playLine(fen, ['f3e5', 'a1a8']);
    expect(r.san).toEqual(['Nxe5']);
  });
});

describe('uciToSan', () => {
  it('phong cấp có chiếu', () => {
    expect(uciToSan('7k/4P3/8/8/8/8/8/4K3 w - - 0 1', 'e7e8q')).toBe('e8=Q+');
  });
  it('nước sai trả null', () => {
    expect(uciToSan('7k/4P3/8/8/8/8/8/4K3 w - - 0 1', 'a1a2')).toBeNull();
  });
});
