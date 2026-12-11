import { describe, expect, it } from 'vitest';
import type { Facts } from './facts';
import { explain } from './explain';

const base: Facts = {
  mover: 'w', lan: 'e2e4', san: 'e4', isBest: false, drop: 0, beforeWin: 50, afterWin: 50,
  secondGap: null, legalMoves: 20, trivialRecapture: false, book: false, sacrifice: null, mate: false, check: null,
  mateFound: null, mateMissed: null,
  mateAllowed: null, lost: null, gained: null, missedGain: null, evenTrade: false, better: null,
};
const facts = (over: Partial<Facts>): Facts => ({ ...base, ...over });
const b = { cp: 100 };
const a = { cp: -150 };
const main = (f: Partial<Facts>, kind: Parameters<typeof explain>[1], opening: string | null = null) =>
  explain(facts(f), kind, opening, b, a).main;

describe('explain main sentence', () => {
  it('1 checkmate', () => expect(main({ mate: true }, 'best')).toBe('Chiếu hết!'));
  it('2 mate found', () => {
    expect(main({ mateFound: 3 }, 'best')).toBe('Tìm ra đòn chiếu hết trong 3 nước.');
    expect(main({ mateFound: 2 }, 'brilliant')).toBe('Tìm ra đòn chiếu hết trong 2 nước.');
  });
  it('3 mate missed (bad moves only)', () => {
    for (const k of ['inaccuracy', 'miss', 'mistake', 'blunder'] as const)
      expect(main({ mateMissed: 2 }, k)).toBe('Bỏ lỡ đòn chiếu hết trong 2 nước.');
    expect(main({ mateMissed: 2 }, 'good')).toBe('Nước này giữ thế cờ gần với trước đó.');
    expect(main({ mateMissed: 2 }, 'excellent')).toBe('Nước này cho kết quả gần bằng phương án tốt nhất của Stockfish.');
  });
  it('4 mate allowed (bad moves only)', () => {
    expect(main({ mateAllowed: 4 }, 'blunder')).toBe('Cho đối thủ cơ hội chiếu hết trong 4 nước.');
    expect(main({ mateAllowed: 4 }, 'good')).toBe('Nước này giữ thế cờ gần với trước đó.');
  });
  it('5 book', () => {
    expect(main({}, 'book', 'Ruy Lopez')).toBe('Nước theo sách khai cuộc: Ruy Lopez.');
    expect(main({}, 'book')).toBe('Nước theo sách khai cuộc.');
  });
  it('6 brilliant', () => expect(main({ sacrifice: 'n' }, 'brilliant')).toBe('Chấp nhận mất vật chất để tạo lợi thế.'));
  it('7 great', () => {
    expect(main({ afterWin: 70 }, 'great')).toBe('Nước này giữ được lợi thế. Các phương án khác kém hơn rõ rệt.');
    expect(main({ afterWin: 60 }, 'great')).toBe('Nước này giữ được lợi thế. Các phương án khác kém hơn rõ rệt.');
    expect(main({ afterWin: 55 }, 'great')).toBe('Nước này giữ được thế cân bằng. Các phương án khác kém hơn rõ rệt.');
    expect(main({ afterWin: 40 }, 'great')).toBe('Nước này giữ được thế cân bằng. Các phương án khác kém hơn rõ rệt.');
    expect(main({ afterWin: 25 }, 'great')).toBe('Nước này chống đỡ tốt hơn rõ rệt so với các phương án còn lại.');
  });
  it('8 lost', () => {
    expect(main({ lost: { piece: 'n', square: 'a6', undefended: true } }, 'mistake')).toBe('Để hở phòng thủ và có nguy cơ mất vật chất.');
    expect(main({ lost: { piece: 'q', square: 'a6', undefended: false } }, 'blunder')).toBe('Nước này dẫn đến mất vật chất.');
  });
  it('best move with a material loss still credits the engine choice', () =>
    expect(main({ lost: { piece: 'q', square: 'a6', undefended: false } }, 'best')).toBe('Đây là nước Stockfish đánh giá cao nhất.'));
  it('9 gained', () => expect(main({ gained: 'b' }, 'best')).toBe('Nước này giúp giành thêm vật chất.'));
  it('10 missed gain', () => expect(main({ missedGain: 'r' }, 'miss')).toBe('Bỏ lỡ cơ hội giành thêm vật chất.'));
  it('11 even trade', () => expect(main({ evenTrade: true }, 'good')).toBe('Đổi quân ngang giá.'));
  it('12 fallback', () => {
    expect(main({}, 'inaccuracy')).toBe('Thế cờ xấu đi. Điểm theo phía Trắng: +1.0 → -1.5.');
    expect(main({}, 'excellent')).toBe('Nước này cho kết quả gần bằng phương án tốt nhất của Stockfish.');
  });
});

describe('explain better sentence', () => {
  const better = (reason: NonNullable<Facts['better']>['reason']) => ({
    san: 'Nxe5', lan: 'c6e5', score: { cp: 150 }, line: [], reason,
  });
  const sub = (f: Partial<Facts>, kind: Parameters<typeof explain>[1]) => explain(facts(f), kind, null, b, a).better;
  it('null for null better or good kinds', () => {
    expect(sub({}, 'blunder')).toBeNull();
    for (const k of ['book', 'best', 'great', 'brilliant', 'excellent'] as const) expect(sub({ better: better(null) }, k)).toBeNull();
  });
  it('variants', () => {
    expect(sub({ better: better({ gain: 'n' }) }, 'mistake')).toBe('Có phương án khác giúp giành thêm vật chất.');
    expect(sub({ better: better({ mate: 3 }) }, 'good')).toBe('Có phương án khác dẫn tới chiếu hết.');
    expect(sub({ better: better(null) }, 'inaccuracy')).toBe('Phân tích cho thấy có phương án tốt hơn.');
  });
});
