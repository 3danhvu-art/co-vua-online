import { describe, expect, it } from 'vitest';
import { CARD_CODES, CARD_INFO, DECK_PRESETS, deckErrors, ENERGY_HALF } from './index';
import type { CardCode } from './index';

describe('bộ bài', () => {
  it('bộ đúng 20 lá, mỗi loại tối đa 3 là hợp lệ', () => {
    expect(DECK_PRESETS.length).toBeGreaterThanOrEqual(2);
    for (const p of DECK_PRESETS) expect(deckErrors(p.deck)).toEqual([]);
  });
  it('thiếu hoặc thừa lá', () => {
    expect(deckErrors(DECK_PRESETS[0].deck.slice(0, 19))).toContain('Bộ bài phải có đúng 20 lá (đang có 19).');
    expect(deckErrors([...DECK_PRESETS[0].deck, 'supply'])).toContain('Bộ bài phải có đúng 20 lá (đang có 21).');
  });
  it('quá 3 bản một loại', () => {
    const deck = [...Array(4).fill('stun'), ...DECK_PRESETS[0].deck.filter((c) => c !== 'stun')].slice(0, 20) as CardCode[];
    expect(deckErrors(deck).some((e) => e.includes('tối đa 3'))).toBe(true);
  });
  it('mã lá lạ bị từ chối', () => {
    expect(deckErrors([...DECK_PRESETS[0].deck.slice(0, 19), 'teleport' as CardCode]).length).toBeGreaterThan(0);
  });
  it('nhóm và tính nước khớp spec', () => {
    expect(CARD_CODES.filter((c) => CARD_INFO[c].costsMove)).toEqual(['weaken', 'breakTile', 'shiftTile', 'stun', 'reinforce', 'ghost', 'fog']);
  });
  it('nhóm của từng lá khớp spec', () => {
    expect(CARD_CODES.map((c) => CARD_INFO[c].group)).toEqual(['reduce', 'reduce', 'reduce', 'remove', 'remove', 'convert', 'control', 'control', 'draw', 'boost', 'control', 'control']);
  });
  it('năng lượng nửa điểm', () => {
    expect(ENERGY_HALF).toEqual({ p: 2, n: 3, b: 3, r: 12, q: 18, k: 0, z: 0 });
  });
});
