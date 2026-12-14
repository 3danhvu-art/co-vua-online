import { describe, expect, it } from 'vitest';
import { Chess } from 'chess.js';
import {
  botTiming,
  capBotGoCommand,
  tacticalDepth,
  createInitialClock,
  formatClockMs,
  hasMatingMaterial,
  resolveTimeout,
} from './timeControl';

describe('bot timeControl', () => {
  it('tạo đồng hồ ban đầu đúng theo nhịp độ', () => {
    expect(createInitialClock('unlimited')).toBeNull();
    expect(createInitialClock('bullet-1')).toEqual({ whiteMs: 60_000, blackMs: 60_000 });
    expect(createInitialClock('blitz-3-2')).toEqual({ whiteMs: 180_000, blackMs: 180_000 });
  });

  it('định dạng thời gian có phần mười giây khi dưới 10 giây', () => {
    expect(formatClockMs(185_000)).toBe('3:05');
    expect(formatClockMs(9_400)).toBe('0:09.4');
    expect(formatClockMs(0)).toBe('0:00');
  });

  it('xử lý hết giờ đúng luật FIDE Điều 6.9 (đủ/thiếu quân chiếu hết)', () => {
    // Trắng hết giờ, Đen chỉ còn 1 Mã -> Hòa
    const insufficient = new Chess('4k3/8/8/8/8/8/8/4K1n1 w - - 0 1');
    expect(hasMatingMaterial(insufficient, 'b')).toBe(false);
    expect(resolveTimeout(insufficient, 'w')).toEqual({ winner: null, reason: 'insufficient' });

    // Trắng hết giờ, Đen còn 1 Tốt -> Đen thắng timeout
    const hasPawn = new Chess('4k3/4p3/8/8/8/8/8/4K3 w - - 0 1');
    expect(hasMatingMaterial(hasPawn, 'b')).toBe(true);
    expect(resolveTimeout(hasPawn, 'w')).toEqual({ winner: 'b', reason: 'timeout' });
  });

  it('chỉ tính Tượng cùng màu khi đối phương có thể tạo thế tự nhốt', () => {
    const sameColor = new Chess('7k/8/8/8/8/8/2B1B3/4K3 b - - 0 1');
    const oppositeColor = new Chess('7k/8/8/8/8/8/2BB4/4K3 b - - 0 1');
    const knightMate = new Chess('8/8/8/8/8/7n/7P/5k1K b - - 0 1');
    expect(resolveTimeout(sameColor, 'b')).toEqual({ winner: null, reason: 'insufficient' });
    expect(resolveTimeout(oppositeColor, 'b')).toEqual({ winner: 'w', reason: 'timeout' });
    expect(knightMate.moves()).toContain('Nf2#');
    expect(hasMatingMaterial(knightMate, 'b')).toBe(true);
  });

  it('xử hòa nếu nước hợp lệ duy nhất loại bỏ quân chiếu hết', () => {
    const fen = '8/8/8/8/8/6k1/8/6rK w - - 0 1';
    const forced = new Chess(fen);
    expect(forced.moves()).toEqual(['Kxg1']);
    expect(resolveTimeout(forced, 'w')).toEqual({ winner: null, reason: 'insufficient' });
    expect(forced.fen()).toBe(fen);
  });

  it('giới hạn tổng lượt kể cả lúc đợi engine và nhường đồng hồ cuối ván', () => {
    expect(botTiming(null)).toEqual({ minMs: 1500, deadlineMs: 8000 });
    expect(botTiming(100_000, true)).toEqual({ minMs: 500, deadlineMs: 8000 });
    expect(botTiming(5_000)).toEqual({ minMs: 500, deadlineMs: 4925 });
    expect(botTiming(400)).toEqual({ minMs: 325, deadlineMs: 325 });
  });

  it('chỉ tăng độ sâu cho thế khó còn đủ giờ', () => {
    const depth = (chess: Chess) => tacticalDepth(chess.moves({ verbose: true }), chess.inCheck());
    expect(depth(new Chess())).toBeUndefined();
    expect(depth(new Chess('4r1k1/8/8/8/8/8/8/4K3 w - - 0 1'))).toBe(20);
    expect(depth(new Chess('4r1k1/8/8/8/R7/8/8/2BQKB2 w - - 0 1'))).toBe(18);
    expect(depth(new Chess('8/8/8/8/8/6k1/8/6rK w - - 0 1'))).toBeUndefined();
    expect(depth(new Chess('7k/8/8/8/8/8/4p3/K7 w - - 0 1'))).toBe(20);
    expect(depth(new Chess('8/7P/k7/8/8/8/8/4K3 w - - 0 1'))).toBe(18);
    expect(capBotGoCommand('go depth 16 movetime 3000', null, 20)).toBe('go depth 20 movetime 7500');
    expect(capBotGoCommand('go depth 14 movetime 2000', null, 18)).toBe('go depth 18 movetime 5000');
    expect(capBotGoCommand('go depth 15 movetime 2200', 5_000, 20)).toBe('go depth 15 movetime 120');
    expect(capBotGoCommand('go depth 16', 45_000)).toBe('go depth 16 movetime 450');
  });

  it('rút ngắn lệnh go của Stockfish khi bot sắp cạn giờ', () => {
    expect(capBotGoCommand('go movetime 1000', null)).toBe('go movetime 1000');
    expect(capBotGoCommand('go movetime 1000', 5_000)).toBe('go movetime 120');
    expect(capBotGoCommand('go movetime 1000', 18_000)).toBe('go movetime 250');
  });
});
