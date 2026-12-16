import { describe, expect, it } from 'vitest';
import {
  MAX_PLAYED, WEIRD_MATE, newWeirdGame, parseSquare, stateFromHintSnapshot, weirdFromFen, type WeirdAnalysis,
} from 'shared';
import { DECKS, LOADOUTS } from './cards.test-utils';
import { commonPosition, forcedSacrifice, possibleOffer, reviewEstimate, reviewKind } from './weirdJudging';

const offer = { from: 'd5', to: 'g8' };
const mate = weirdFromFen('5r1k/6pp/7N/3Q4/8/8/8/K7 w - - 0 1');

describe('Weird: chỉ chấm những gì chứng minh được', () => {
  it('Qg8+ Rxg8 Nf7# là hi sinh bắt buộc; bỏ Mã thì không được huy hiệu', () => {
    expect(forcedSacrifice(stateFromHintSnapshot(commonPosition(mate)!), offer, true)).toBe(true);
    expect(forcedSacrifice(mate, offer, false)).toBe(true);
    expect(forcedSacrifice(weirdFromFen('5r1k/6pp/8/3Q4/8/8/8/K7 w - - 0 1'), offer, true)).toBe(false);
    expect(forcedSacrifice(mate, { from: 'h6', to: 'f7' }, true)).toBe(false);
  });

  it('không đọc bài, hạt giống, lịch sử hay kỹ năng chưa lộ của cả hai bên', () => {
    const start = newWeirdGame(LOADOUTS, { decks: DECKS, seed: 1 });
    const view = commonPosition(start)!;
    expect(view).not.toHaveProperty('seen');
    expect(view.weather).not.toHaveProperty('rng');
    expect(view.board.every((piece) => !piece?.abilities.length)).toBe(true);
    expect(view.cards!.rng).toBe(0);
    for (const side of ['w', 'b'] as const) {
      const cards = view.cards![side];
      expect([...cards.hand, ...cards.queue, ...cards.deck].every((card) => card === 'cool')).toBe(true);
    }
    const index = parseSquare('a8')!;
    const board = start.board.map((piece, i) => !piece || i !== index ? piece : { ...piece, abilities: [] });
    expect(commonPosition({ ...start, board })).toEqual(view);
    const fog = { ...start, cards: { ...start.cards!, fog: { color: 'b' as const, left: 1 } } };
    expect(commonPosition(fog)).toBeNull();
    expect(possibleOffer({ ...mate, cards: view.cards }, offer)).toBe(false);
    expect(possibleOffer({ ...mate, cards: { ...view.cards!, b: { ...view.cards!.b, played: MAX_PLAYED } } }, offer)).toBe(true);
    const fullFog = { ...mate, cards: {
      ...view.cards!, b: { ...view.cards!.b, played: MAX_PLAYED }, fog: { color: 'b' as const, left: 1 },
    } };
    expect(forcedSacrifice(fullFog, offer, true)).toBe(false);
    const fullGhost = { ...mate, cards: {
      ...view.cards!, b: { ...view.cards!.b, played: MAX_PLAYED }, ghost: { color: 'w' as const, turns: 2, at: {}, pieceId: '' },
    } };
    expect(forcedSacrifice(fullGhost, offer, false)).toBe(false);
    const reviving = { ...mate, cards: {
      ...view.cards!, b: { ...view.cards!.b, played: MAX_PLAYED },
      pendingRevive: { color: 'w' as const, type: 'q' as const, victimId: 'd1', origin: parseSquare('d1')!, squares: [parseSquare('e1')!] },
    } };
    expect(commonPosition(reviving)).toBeNull();
    expect(possibleOffer(reviving, offer)).toBe(false);
  });

  it('không chê nước khi hết ngân sách ở độ sâu chưa đủ, không gán nhãn sách', () => {
    const sample: WeirdAnalysis = { depth: 14, nodes: 31, best: offer, line: [offer], score: 50, playedScore: -500 };
    expect(reviewKind(sample, false)).toBeNull();
    expect(reviewKind({ ...sample, depth: 16, limitedBy: 'ghost' }, true)).toBeNull();
    expect(reviewKind({ ...sample, depth: 16, specialActions: true }, true)).toBeNull();
    expect(reviewKind({ ...sample, score: null, limitedBy: 'fog' }, false)).toBeNull();
    expect(reviewKind({ ...sample, playedScore: 50 }, false)).toBeNull();
    expect(reviewKind({ ...sample, depth: 1, score: WEIRD_MATE - 1, playedScore: WEIRD_MATE - 1 }, false)).toBe('best');
    expect(reviewKind({ ...sample, depth: 15 }, false)).toBeNull();
    expect(reviewKind({ ...sample, depth: 16 }, false)).toBe('blunder');
    expect(reviewKind({ ...sample, depth: 16, playedScore: 50 }, false)).toBe('best');
    expect(reviewKind({ ...sample, depth: 16, playedScore: undefined }, false)).toBeNull();
    expect(reviewKind({ ...sample, depth: 16, score: -WEIRD_MATE + 5, playedScore: -WEIRD_MATE + 2 }, false)).toBeNull();
  });

  it('chỉ ước lượng sau hai vòng liên tiếp cùng nhãn và phân biệt bỏ lỡ thắng bắt buộc', () => {
    const sample: WeirdAnalysis = { depth: 3, nodes: 500, best: { from: 'h6', to: 'f7' },
      line: [{ from: 'h6', to: 'f7' }], score: 180, playedScore: 100,
      review: { kind: 'inaccuracy', score: 100, immediate: 130, line: [offer] } };
    const prior = { ...sample, depth: 2 };
    expect(reviewEstimate(sample, prior)).toBe('inaccuracy');
    expect(reviewEstimate(prior, { ...prior, depth: 1 })).toBeUndefined();
    expect(reviewEstimate(sample, { ...prior, depth: 1 })).toBeUndefined();
    expect(reviewEstimate(sample, { ...prior, review: { ...prior.review!, kind: 'good' } })).toBeUndefined();
    expect(reviewEstimate({ ...sample, specialActions: true }, prior)).toBeUndefined();
    expect(reviewKind({ ...sample, depth: 16, score: WEIRD_MATE - 3 }, false)).toBe('miss');
  });
});

it('đồng điểm ở hai vòng là tốt nhất, không dùng lại nhãn cũ hoặc điểm từ biến khác', () => {
  const best = { from: 'e1', to: 'g1', via: 'castle' } as const;
  const force = { ...best, via: 'forceCastle' } as const;
  const round: WeirdAnalysis = { depth: 3, nodes: 451, best, line: [best], score: -250, playedScore: -250,
    review: { kind: 'inaccuracy', immediate: -410, score: -250, line: [force] } };
  const prior = { ...round, depth: 2 };
  expect(reviewEstimate(round, prior)).toBe('best');
  expect(reviewEstimate(round, { ...prior, review: { ...prior.review!, line: [best] } })).toBeUndefined();
  expect(reviewEstimate({ ...round, score: 100 }, prior)).toBeUndefined();
  expect(reviewEstimate({ ...round, playedScore: -500 }, prior)).toBeUndefined();
  expect(reviewKind({ ...round, depth: 16, score: 100 }, false)).toBe('blunder');
  expect(reviewKind({ ...round, depth: 16, best: force, score: 100 }, false)).toBeNull();
  expect(reviewKind({ ...round, depth: 0 }, true)).toBeNull();
  expect(reviewKind({ ...round, depth: 16, score: -251 }, false)).toBeNull();
});
