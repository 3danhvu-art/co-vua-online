import { describe, expect, it } from 'vitest';
import { Chess } from 'chess.js';
import {
  capBotGoCommand,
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

  it('rút ngắn lệnh go của Stockfish khi bot sắp cạn giờ', () => {
    expect(capBotGoCommand('go movetime 1000', null)).toBe('go movetime 1000');
    expect(capBotGoCommand('go movetime 1000', 5_000)).toBe('go movetime 120');
    expect(capBotGoCommand('go movetime 1000', 18_000)).toBe('go movetime 250');
  });
});
