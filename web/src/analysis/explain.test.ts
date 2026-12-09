import { describe, expect, it } from 'vitest';
import type { Facts } from './facts';
import { explain } from './explain';

const base: Facts = {
  mover: 'w', lan: 'e2e4', san: 'e4', isBest: false, drop: 0, beforeWin: 50, afterWin: 50,
  secondGap: null, book: false, sacrifice: null, mate: false, mateFound: null, mateMissed: null,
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
    expect(main({ mateMissed: 2 }, 'good')).toBe('Giữ thế cờ tốt.');
    expect(main({ mateMissed: 2 }, 'excellent')).toBe('Giữ thế cờ tốt.');
  });
  it('4 mate allowed (bad moves only)', () => {
    expect(main({ mateAllowed: 4 }, 'blunder')).toBe('Cho đối thủ cơ hội chiếu hết trong 4 nước.');
    expect(main({ mateAllowed: 4 }, 'good')).toBe('Giữ thế cờ tốt.');
  });
  it('5 book', () => {
    expect(main({}, 'book', 'Ruy Lopez')).toBe('Nước theo sách khai cuộc: Ruy Lopez.');
    expect(main({}, 'book')).toBe('Nước theo sách khai cuộc.');
  });
  it('6 brilliant', () => expect(main({ sacrifice: 'n' }, 'brilliant')).toBe('Hy sinh Mã để giành thế mạnh.'));
  it('7 great', () => {
    expect(main({ afterWin: 70 }, 'great')).toBe('Nước duy nhất giữ được thế ưu thế.');
    expect(main({ afterWin: 60 }, 'great')).toBe('Nước duy nhất giữ được thế ưu thế.');
    expect(main({ afterWin: 55 }, 'great')).toBe('Nước duy nhất giữ được thế cân bằng.');
    expect(main({ afterWin: 40 }, 'great')).toBe('Nước duy nhất giữ được thế cân bằng.');
    expect(main({ afterWin: 25 }, 'great')).toBe('Nước duy nhất giữ được thế cờ.');
  });
  it('8 lost', () => {
    expect(main({ lost: { piece: 'n', square: 'a6', undefended: true } }, 'mistake')).toBe('Mã ở a6 không được bảo vệ.');
    expect(main({ lost: { piece: 'q', square: 'a6', undefended: false } }, 'blunder')).toBe('Để mất Hậu.');
  });
  it('best move with lost still falls back to good', () =>
    expect(main({ lost: { piece: 'q', square: 'a6', undefended: false } }, 'best')).toBe('Giữ thế cờ tốt.'));
  it('9 gained', () => expect(main({ gained: 'b' }, 'best')).toBe('Ăn được Tượng, không mất gì.'));
  it('10 missed gain', () => expect(main({ missedGain: 'r' }, 'miss')).toBe('Bỏ lỡ cơ hội ăn Xe.'));
  it('11 even trade', () => expect(main({ evenTrade: true }, 'good')).toBe('Đổi quân ngang giá.'));
  it('12 fallback', () => {
    expect(main({}, 'inaccuracy')).toBe('Thế cờ xấu đi: +1.0 → -1.5.');
    expect(main({}, 'excellent')).toBe('Giữ thế cờ tốt.');
  });
});

describe('explain better sentence', () => {
  const better = (reason: NonNullable<Facts['better']>['reason']) => ({
    san: 'Nxe5', lan: 'c6e5', score: { cp: 150 }, line: [], reason,
  });
  const sub = (f: Partial<Facts>, kind: Parameters<typeof explain>[1]) => explain(facts(f), kind, null, b, a).better;
  it('null for null better or good kinds', () => {
    expect(sub({}, 'blunder')).toBeNull();
    for (const k of ['book', 'best', 'great', 'brilliant'] as const) expect(sub({ better: better(null) }, k)).toBeNull();
  });
  it('variants', () => {
    expect(sub({ better: better({ gain: 'n' }) }, 'mistake')).toBe('Tốt hơn: Nxe5 (+1.5), ăn được Mã.');
    expect(sub({ better: better({ mate: 3 }) }, 'good')).toBe('Tốt hơn: Nxe5 (+1.5), chiếu hết trong 3 nước.');
    expect(sub({ better: better(null) }, 'inaccuracy')).toBe('Tốt hơn: Nxe5 (+1.5).');
  });
});
