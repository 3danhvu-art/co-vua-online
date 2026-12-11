import { Chess } from 'chess.js';
import { describe, expect, it } from 'vitest';
import { canPossiblyMate, resolveTimeout } from './timeout';

describe('hết giờ theo Điều 6.9', () => {
  it('xử hoà khi cả hai nước trả chiếu hợp lệ đều ăn xe duy nhất', () => {
    const fen = '8/8/8/8/8/5k2/5B1P/6rK w - - 0 1';
    const position = new Chess(fen);
    expect(position.moves()).toEqual(['Bxg1', 'Kxg1']);
    expect(resolveTimeout(position, 'w')).toEqual({ winner: null, reason: 'insufficient' });
    expect(position.fen()).toBe(fen);
  });

  it('xử hoà khi cả hai vua còn đường đi nhưng không thể phá hàng tốt khoá kín', () => {
    const board = new Chess('7k/8/8/p1p1p1p1/P1P1P1P1/8/8/K7 w - - 0 1');
    expect(board.moves()).toEqual(['Ka2', 'Kb2', 'Kb1']);
    expect(canPossiblyMate(board, 'w')).toBe(false);
    expect(canPossiblyMate(board, 'b')).toBe(false);
    expect(resolveTimeout(board, 'w')).toEqual({ winner: null, reason: 'insufficient' });
  });

  it('giữ khả năng thắng khi hàng tốt còn đường tiến', () => {
    const board = new Chess('7k/8/8/p1p1p1p1/2P1P1P1/8/8/K7 b - - 0 1');
    expect(board.moves()).toContain('a4');
    expect(canPossiblyMate(board, 'b')).toBe(true);
  });

  it('xử hoà khi các Tượng vẫn di chuyển nhưng không thể phá hàng Tốt hoặc chiếu Vua bên kia', () => {
    const board = new Chess('1b5k/8/8/p1p1p1p1/P1P1P1P1/8/8/KB6 w - - 0 1');
    expect(board.moves()).toContain('Ba2');
    expect(resolveTimeout(board, 'w')).toEqual({ winner: null, reason: 'insufficient' });
    expect(canPossiblyMate(board, 'w')).toBe(false);
  });

  it('không coi hàng Tốt là bất động nếu Tượng có thể ăn xuyên qua', () => {
    const board = new Chess('7k/8/8/p1p1p1p1/P1P1P1P1/2B5/8/K7 w - - 0 1');
    expect(canPossiblyMate(board, 'w')).toBe(true);
    const mateLine = [
      'Bxa5', 'Kh7', 'Bc7', 'Kh8', 'a5', 'Kh7', 'a6', 'Kh8', 'a7', 'Kh7', 'a8=Q',
      'Kh6', 'Qb8', 'Kg7', 'Qe8', 'Kf6', 'Bxe5#',
    ];
    for (const move of mateLine) board.move(move);
    expect(board.isCheckmate()).toBe(true);
  });

  it('xét nước bắt Tốt qua đường dù các Tốt đều bị chặn phía trước', () => {
    const board = new Chess('7k/8/8/p1p1p1p1/PpP1P1P1/1P6/8/K7 b - a3 0 1');
    expect(canPossiblyMate(board, 'b')).toBe(true);
    expect(board.move('bxa3').isEnPassant()).toBe(true);
    for (const move of ['Kb1', 'a2+', 'Ka1', 'Kh7', 'Kb2', 'Kg8', 'Ka3', 'a1=Q#']) board.move(move);
    expect(board.isCheckmate()).toBe(true);
  });

  it('phân biệt Tượng cùng màu ô với Tượng khác màu có thể tự chặn đường Vua', () => {
    const sameColor = new Chess('8/8/8/8/8/8/5kB1/5b1K w - - 0 1');
    expect(canPossiblyMate(sameColor, 'b')).toBe(false);
    const oppositeColors = new Chess('8/8/8/8/8/8/5k1B/5b1K b - - 0 1');
    expect(canPossiblyMate(oppositeColors, 'b')).toBe(true);
    oppositeColors.move('Bg2#');
    expect(oppositeColors.isCheckmate()).toBe(true);
  });

  it('xử hòa nếu bên còn giờ chỉ có Mã trước Hậu', () => {
    const board = new Chess('8/8/8/4Q3/8/8/5k2/5n1K w - - 0 1');
    expect(resolveTimeout(board, 'w')).toEqual({ winner: null, reason: 'insufficient' });
    expect(canPossiblyMate(board, 'w')).toBe(true);
  });

  it('chấp nhận đường chiếu hết bằng Mã khi tốt đối phương chặn vua mình', () => {
    const board = new Chess('8/8/8/8/8/7n/P6P/5k1K w - - 0 1');
    const witness = new Chess(board.fen());
    witness.move('a3');
    witness.move('Nf2#');
    expect(witness.isCheckmate()).toBe(true);
    expect(resolveTimeout(board, 'w')).toEqual({ winner: 'b', reason: 'timeout' });
  });

  it('ưu tiên chiếu hết nếu nước thứ 75 đồng thời là nước chiếu hết', () => {
    const board = new Chess('7k/8/5KQ1/8/8/8/8/8 w - - 149 76');
    expect(board.moves()).toContain('Qg7#');
    expect(canPossiblyMate(board, 'w')).toBe(true);
  });

  it('không tìm chiếu hết sau mốc hòa tự động nếu không còn nước đặt lại bộ đếm', () => {
    const board = new Chess('7k/8/8/8/8/8/4K3/1Q6 w - - 149 76');
    expect(board.moves().some((move) => move.endsWith('#'))).toBe(false);
    expect(canPossiblyMate(board, 'w')).toBe(false);
  });

  it('xét cả nước phong cấp dưới Hậu ở sát mốc hòa tự động', () => {
    const board = new Chess('8/P7/8/8/8/8/2K5/k7 w - - 149 76');
    expect(canPossiblyMate(board, 'w')).toBe(true);
    board.move('a8=R#');
    expect(board.isCheckmate()).toBe(true);
  });
});
