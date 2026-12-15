import { describe, expect, it } from 'vitest';
import { parseSquare, type WeirdState } from './board';
import { withCards, withHand } from './cards/test-utils';
import { analyseWeird } from './engine';
import { evaluateWeirdPosition, positionFactors } from './evaluate';
import { advanceWeird, legalMoves, weirdHintPosition } from './game';
import { setup, withWeather } from './test-utils';
import { stateFromHintSnapshot, weirdPublicSnapshot } from './view';
import type { WeatherThreat } from './weather/forecast';

const base = setup('8/7k/8/8/3Q4/8/8/R6K w - - 0 1');
const ghost = (state: WeirdState, turns: number, paused = false) => withCards(state, c => ({
  ...c, ghost: { color: 'w', at: {}, pieceId: 'a1', turns, ...(paused && { paused: true }) },
}));
const collapse = (s: WeirdState, at: number) => withWeather(s, {
  kind: 'disaster', next: at, plan: { at, skill: 'collapse', squares: [parseSquare('d4')!] },
});
function threats(s: WeirdState) {
  const report: WeatherThreat[] = [];
  positionFactors(s, report);
  return report;
}

describe('Điểm Weird với thẻ v2', () => {
  it('giảm cùng tỷ lệ ở tầm gốc và số ô mất đi, giữ nguyên điểm quân', () => {
    const fen = '7k/8/8/8/3N4/8/8/K7 w - - 0 1';
    const normal = setup(fen);
    const held = withCards(setup(fen, {}, { d4: { stun: 1 } }));
    expect(positionFactors(normal).w.mobility).toBe(32);
    expect(positionFactors(withCards(normal)).w.mobility).toBe(24);
    expect(positionFactors(held).w).toMatchObject({ mobility: 24, restriction: -47, material: 310 });
    const protectedKnight = setup(fen, { d4: ['shield'] });
    expect(positionFactors(protectedKnight).w.reserve).toBe(29);
    expect(positionFactors(withCards(protectedKnight)).w.reserve).toBe(22);
    const marked = withCards(setup(fen, {}, { d4: { revive: 2 } }));
    expect(positionFactors(marked).w).toMatchObject({ reserve: 11, material: 310 });
  });

  it('tính tối đa ba lượt giả về sau, không cộng trùng lượt bỏ hoặc phạt lúc giải chiếu', () => {
    expect(positionFactors(ghost(base, 1)).w.tempo).toBe(-34);
    expect(positionFactors(ghost(base, 3)).w.tempo).toBe(-42);
    expect(positionFactors(ghost(base, 8)).w.tempo).toBe(-46);
    expect(positionFactors(ghost(base, 5, true)).w.tempo).toBe(0);
    const waiting = ghost({ ...base, turn: 'b' }, 3);
    const skip = withCards(waiting, c => ({ ...c, skipTurns: { w: true, b: false } }));
    expect(positionFactors(skip).w.tempo).toBe(-12);
    const masked = weirdHintPosition(waiting);
    expect(masked.cards?.ghost?.turns).toBe(Infinity);
    expect(positionFactors(masked).w.tempo).toBe(0);
    expect(Number.isFinite(evaluateWeirdPosition(masked, 'w'))).toBe(true);
  });

  it('chỉ ghi nhận thoát hố sau lượt đi giả cuối', () => {
    const now = collapse(ghost(base, 1), 1);
    expect(threats(now)[0]).toMatchObject({ square: 'd4', canMove: false });
    expect(positionFactors(now).w.weather).toBe(-900);
    expect(threats(collapse(ghost(base, 1), 3))[0].canMove).toBe(true);
    expect(threats(collapse(ghost(base, 2), 3))[0].canMove).toBe(false);
  });

  it('khôi phục cơ hội thoát khi quân Trợ Quân chết trước cảnh báo', () => {
    const state = collapse(ghost(base, 5), 3);
    const doomed = withWeather(state, {
      ...state.weather!, tiles: [{ skill: 'collapse', left: 1, squares: [parseSquare('a1')!] }],
    });
    const queen = (s: WeirdState) => threats(s).find(t => t.square === 'd4');
    expect(queen(state)?.canMove).toBe(false);
    expect(queen(doomed)?.canMove).toBe(true);
  });

  it('bỏ lượt sau Phục Sinh chặn đường thoát, trừ khi phải giải chiếu', () => {
    const skip = (s: WeirdState) => withCards(collapse(s, 2), c => ({ ...c, skipTurns: { w: true, b: false } }));
    const idle = skip({ ...base, turn: 'b' });
    expect(positionFactors(idle).w.tempo).toBe(-34);
    expect(threats(idle)[0].canMove).toBe(false);
    const check = skip(setup('7r/6k1/8/8/3Q4/8/8/R6K b - - 0 1'));
    expect(positionFactors(check).w.tempo).toBe(0);
    expect(threats(check)[0].canMove).toBe(true);
  });

  it('giữ trọng số trên cả cây công khai, không gửi bài hay suy ra bài từ điểm', () => {
    const a = withHand(base, 'w', ['cool']);
    const b = withHand(base, 'w', ['revive', 'reinforce']);
    const publicState = stateFromHintSnapshot(weirdPublicSnapshot(a));
    expect(publicState.cards).toBeNull();
    expect(publicState.publicCardGame).toBe(true);
    expect(weirdPublicSnapshot(b)).toEqual(weirdPublicSnapshot(a));
    expect(weirdPublicSnapshot(publicState)).toEqual(weirdPublicSnapshot(a));
    const after = advanceWeird(publicState, legalMoves(publicState)[0], true).state;
    expect(positionFactors(after)).toEqual(positionFactors(withCards(after)));
    expect(after.publicCardGame).toBe(true);
    const options = { mode: 'public', maxDepth: 1, explain: true } as const;
    expect(analyseWeird(a, options)).toEqual(analyseWeird(b, options));
    expect(analyseWeird(a, options).breakdown?.current).toBe(evaluateWeirdPosition(a, 'w'));
  });
});
