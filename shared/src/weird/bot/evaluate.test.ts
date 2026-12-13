import { describe, expect, it } from 'vitest';
import { parseSquare } from '../board';
import { setup, withWeather } from '../test-utils';
import { evaluateWeirdBot } from './evaluate';

const FEN = '4k3/8/8/3n4/3N4/8/8/4K3 w - - 0 1';
const score = (patch: Parameters<typeof setup>[2] = {}, abilities: Parameters<typeof setup>[1] = {}) =>
  evaluateWeirdBot(setup(FEN, abilities, patch), 'w');

describe('evaluateWeirdBot', () => {
  it('cho thế đối xứng điểm cân bằng và đổi dấu khi đổi phe', () => {
    expect(score()).toBe(0);
    const state = withWeather(setup(FEN, { d4: ['shield'] }, { d4: { burn: 2, stun: 1, weak: 1 } }), {
      kind: 'lava', tiles: [{ skill: 'carpet', squares: [27], left: 3 }],
    });
    expect(evaluateWeirdBot(state, 'w')).toBe(-evaluateWeirdBot(state, 'b'));
  });

  it('đánh giá mức cháy và giảm thiệt hại khi còn Shield', () => {
    expect(score({ d4: { burn: 4 } })).toBeLessThan(score({ d4: { burn: 1 } }));
    expect(score({ d4: { burn: 1 } })).toBeLessThan(score());
    expect(score({ e1: { burn: 4 } })).toBeLessThan(score({ d4: { burn: 4 } }));
    const unprotectedLoss = score() - score({ d4: { burn: 4 } });
    const shieldedLoss = score({}, { d4: ['shield'] }) - score({ d4: { burn: 4 } }, { d4: ['shield'] });
    expect(shieldedLoss).toBeLessThan(unprotectedLoss);
    expect(score({ d4: { spent: ['shield'] } }, { d4: ['shield'] })).toBe(score());
  });

  it('giảm điểm vì choáng và suy yếu', () => {
    expect(score({ d4: { stun: 2 } })).toBeLessThan(score());
    expect(score({ d4: { weak: 1 } })).toBeLessThan(score());
  });

  it('tính quân đứng trong thảm lửa, băng và hố', () => {
    const base = setup(FEN);
    const at = (skill: 'carpet' | 'wall' | 'collapse', square: string) =>
      evaluateWeirdBot(withWeather(base, {
        kind: 'lava', tiles: [{ skill, squares: [parseSquare(square)!], left: 3 }],
      }), 'w');
    expect(at('carpet', 'd4')).toBeLessThan(score());
    expect(at('wall', 'd4')).toBeLessThan(score());
    expect(at('collapse', 'd4')).toBeLessThan(at('carpet', 'd4'));
    expect(at('collapse', 'e2')).toBeLessThan(at('collapse', 'e3'));
  });
});

describe('Giá trị thế cờ và quân theo tình huống', () => {
  const white = (fen: string) => evaluateWeirdBot(setup(fen), 'w');

  it('ưu tiên phát triển Mã kiểm soát trung tâm so với ra biên', () => {
    const center = 'rnbqkbnr/pppppppp/8/8/8/2N5/PPPPPPPP/R1BQKBNR b KQkq - 1 1';
    const edge = 'rnbqkbnr/pppppppp/8/8/8/N7/PPPPPPPP/R1BQKBNR b KQkq - 1 1';
    expect(white(center)).toBeGreaterThan(white(edge));
  });

  it('ưu tiên Tốt liên kết, hạn chế Tốt chồng và Tốt cô lập', () => {
    const linked = white('6k1/8/8/8/8/8/2PP4/6K1 w - - 0 1');
    const isolated = white('6k1/8/8/8/8/8/2P2P2/6K1 w - - 0 1');
    const doubled = white('6k1/8/8/8/8/2P5/2P5/6K1 w - - 0 1');
    expect(linked).toBeGreaterThan(isolated);
    expect(isolated).toBeGreaterThan(doubled);
  });

  it('Tốt thông gần phong cấp có giá trị cao hơn nếu đường tiến trống', () => {
    const runner = '6k1/3P4/8/8/8/8/8/6K1 w - - 0 1';
    const blocked = '3k4/3P4/8/8/8/8/8/6K1 w - - 0 1';
    expect(white(runner)).toBeGreaterThan(white(blocked));
    expect(white(runner)).toBeGreaterThan(white('6k1/8/3P4/8/8/8/8/6K1 w - - 0 1'));
    const zombie = (fen: string) => evaluateWeirdBot(setup(fen, {}, { d7: { type: 'z' } }), 'w');
    expect(white(runner) - white(blocked)).toBeGreaterThan(zombie(runner) - zombie(blocked));
  });

  it('ưu tiên Xe trên cột mở và cặp Tượng kiểm soát hai màu ô', () => {
    const open = white('6k1/8/8/8/8/8/2P5/3R2K1 w - - 0 1');
    const closed = white('6k1/8/8/8/8/8/3P4/3R2K1 w - - 0 1');
    expect(open).toBeGreaterThan(closed);
    const pair = white('6k1/7p/8/8/8/8/8/2B2BK1 w - - 0 1');
    const sameShade = white('6k1/7p/8/8/8/8/8/2B1B1K1 w - - 0 1');
    expect(pair).toBeGreaterThan(sameShade);
  });

  it('coi trọng lá chắn Tốt khi còn nhiều quân và Vua tích cực khi tàn cuộc', () => {
    const sheltered = white('rnbq1rk1/pppppppp/8/8/8/8/PPPPPPPP/RNBQ1RK1 w - - 0 1');
    const exposed = white('rnbq1rk1/pppppppp/8/8/5PPP/8/PPPPP3/RNBQ1RK1 w - - 0 1');
    expect(sheltered).toBeGreaterThan(exposed);
    const active = white('6k1/7p/8/8/3K4/8/P7/8 w - - 0 1');
    const passive = white('6k1/7p/8/8/8/8/P7/6K1 w - - 0 1');
    expect(active).toBeGreaterThan(passive);
  });

  it('tính nguy cơ mất Hậu theo lượt đi, Shield và Break', () => {
    const fen = '6k1/8/5p2/4p3/3Q4/8/8/6K1 b - - 0 1';
    const loss = (abilities: Parameters<typeof setup>[1]) => {
      const position = setup(fen, abilities);
      return evaluateWeirdBot({ ...position, turn: 'w' }, 'w') - evaluateWeirdBot(position, 'w');
    };
    expect(loss({})).toBeGreaterThan(200);
    expect(loss({ d4: ['shield'] })).toBe(0);
    expect(loss({ d4: ['shield'], e5: ['break'] })).toBe(loss({}));
  });

  it('không tính cơ hội ăn Hậu bằng Tốt bị ghim vào Vua', () => {
    const pinned = '8/8/4k3/4p3/3Q4/8/8/4R1K1 b - - 0 1';
    expect(white(pinned)).toBe(white(pinned.replace(' b ', ' w ')));
  });

  it('quân giá trị cao mất nhiều điểm hơn khi bị khóa nhiều lượt', () => {
    const fen = '6k1/8/8/8/3Q4/8/P7/6K1 w - - 0 1';
    const frozen = (square: string, left: number) => evaluateWeirdBot(withWeather(setup(fen), {
      kind: 'ice', tiles: [{ skill: 'wall', squares: [parseSquare(square)!], left }],
    }), 'w');
    expect(frozen('d4', 8)).toBeLessThan(frozen('d4', 2));
    expect(frozen('d4', 8)).toBeLessThan(frozen('a2', 8));
    expect(frozen('d4', 8)).toBeGreaterThan(white('6k1/8/8/8/8/8/P7/6K1 w - - 0 1'));
  });

  it('đổi màu và lật hàng giữ nguyên điểm theo phe tương ứng', () => {
    const before = setup('6k1/2p2pp1/1r6/4P3/2B5/8/P6P/6K1 b - - 0 1', { e5: ['shield'] });
    const mirrored = setup('6k1/p6p/8/2b5/4p3/1R6/2P2PP1/6K1 w - - 0 1', { e4: ['shield'] });
    expect(evaluateWeirdBot(before, 'w')).toBe(evaluateWeirdBot(mirrored, 'b'));
  });
});
