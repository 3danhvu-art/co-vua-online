import { describe, expect, it } from 'vitest';
import type { Reviewed } from '../analysis/useAnalysis';
import { buildCoachAdvice, buildHintText, loadCoachMode, saveCoachMode } from './coach';

const sampleReviewed = (kind: Reviewed['kind'], overrides: Partial<Reviewed> = {}): Reviewed => ({
  kind,
  drop: kind === 'blunder' ? 30 : 0,
  main: 'Nhận xét mẫu.',
  dialogue: '',
  better: kind === 'blunder' ? 'Tốt hơn: Nf3 (+1.2).' : null,
  betterLan: kind === 'blunder' ? 'g1f3' : null,
  betterLine: [],
  ...overrides,
});

describe('buildCoachAdvice', () => {
  it('trả về null khi chế độ là off', () => {
    expect(buildCoachAdvice('Qh4', sampleReviewed('blunder'), true, 'off')).toBeNull();
  });

  it('chế độ mistakes chỉ nhắc khi người chơi mắc miss/mistake/blunder', () => {
    expect(buildCoachAdvice('e4', sampleReviewed('best'), true, 'mistakes')).toBeNull();
    expect(buildCoachAdvice('a3', sampleReviewed('inaccuracy'), true, 'mistakes')).toBeNull();
    const advice = buildCoachAdvice('Qh5', sampleReviewed('blunder'), true, 'mistakes');
    expect(advice?.mood).toBe('blunder');
    expect(advice?.canRetry).toBe(true);
  });

  it('chế độ full khen nước hay và báo cơ hội khi máy đi sai', () => {
    const praise = buildCoachAdvice('Nf3', sampleReviewed('best'), true, 'full');
    expect(praise?.mood).toBe('praise');
    expect(praise?.canRetry).toBe(false);

    const botOops = buildCoachAdvice('f6', sampleReviewed('blunder'), false, 'full');
    expect(botOops?.mood).toBe('info');
    expect(botOops?.title).toContain('Cơ hội');
  });
});

describe('buildHintText', () => {
  const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

  it('tạo gợi ý nấc 1 (tên quân + ô) và nấc 2 (SAN)', () => {
    expect(buildHintText(START_FEN, 'g1f3', 1)).toContain('Mã');
    expect(buildHintText(START_FEN, 'g1f3', 1)).toContain('g1');
    expect(buildHintText(START_FEN, 'g1f3', 2)).toContain('Nf3');
  });
});

describe('coach storage', () => {
  it('lưu và đọc CoachMode an toàn', () => {
    const mem = new Map<string, string>();
    const store = {
      getItem: (k: string) => mem.get(k) ?? null,
      setItem: (k: string, v: string) => void mem.set(k, v),
    };
    expect(loadCoachMode(store)).toBe('off');
    saveCoachMode(store, 'full');
    expect(loadCoachMode(store)).toBe('full');
  });
});
