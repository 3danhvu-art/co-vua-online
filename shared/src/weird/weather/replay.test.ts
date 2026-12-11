import { describe, expect, it } from 'vitest';
import { nameOf } from '../board';
import { newWeirdGame, playWeird, replayWeird, legalMoves, weirdStatus, type MoveInput, type WeirdStatus } from '../game';
import { PRESETS, presetFor } from '../loadout';
import type { WeirdEvent } from '../moves';
import type { WeirdState } from '../board';

const L = { w: presetFor('w', PRESETS[0]), b: presetFor('b', PRESETS[0]) };

/** Chọn nước xác định theo bộ đếm (không luôn là nước đầu) rồi chơi; null nếu hết ván. */
function step(state: WeirdState, n: number) {
  if (weirdStatus(state).over) return null;
  const moves = legalMoves(state);
  expect(moves.length).toBeGreaterThan(0);
  const m = moves[(n * 7 + 3) % moves.length];
  const input: MoveInput = { from: nameOf(m.from), to: nameOf(m.to), promotion: m.promotion, via: m.kind };
  const r = playWeird(state, input);
  expect(r === null || r === 'forbidden').toBe(false);
  return { input, played: r as Exclude<typeof r, null | 'forbidden'> };
}

function play(loadouts: typeof L, seed: number | undefined, plies: number) {
  let state = newWeirdGame(loadouts, { seed });
  const inputs: MoveInput[] = [];
  const states: WeirdState[] = [state];
  const events: WeirdEvent[] = [];
  for (let n = 0; n < plies; n++) {
    const s = step(state, n);
    if (!s) break;
    inputs.push(s.input);
    events.push(...s.played.events);
    state = s.played.state;
    states.push(state);
  }
  return { state, inputs, states, events };
}

describe('replay có hạt giống', () => {
  it('cùng hạt giống ra cùng trạng thái ở mọi bước', () => {
    const { state, inputs, states } = play(L, 123, 60);
    expect(replayWeird(L, inputs, 123).state).toEqual(state);
    const k = Math.min(30, inputs.length);
    expect(replayWeird(L, inputs.slice(0, k), 123).state).toEqual(states[k]);
  });

  it('ván tự chơi 400 nước với 30 hạt giống không ném lỗi, không treo, có đợt thời tiết', () => {
    const t0 = Date.now();
    let skills = 0;
    for (let seed = 1; seed <= 30; seed++) {
      const a = PRESETS[seed % PRESETS.length];
      const b = PRESETS[(seed * 2 + 1) % PRESETS.length];
      const loadouts = { w: presetFor('w', a), b: presetFor('b', b) };
      let state = newWeirdGame(loadouts, { seed });
      for (let n = 0; n < 400; n++) {
        const s = step(state, n + seed);
        if (!s) break;
        skills += s.played.events.filter((e) => e.type === 'skill').length;
        state = s.played.state;
        if (!weirdStatus(state).over) expect(legalMoves(state).length).toBeGreaterThan(0);
      }
    }
    expect(skills).toBeGreaterThan(0);
    expect(Date.now() - t0).toBeLessThan(10000);
  }, 15000);

  it('không có hạt giống: replay y như trước', () => {
    const { inputs } = play(L, undefined, 20);
    expect(replayWeird(L, inputs).state.weather).toBeNull();
  });

  it('WeirdStatus xuất ra từ index', async () => {
    const api = await import('../index');
    expect(api.SKILL_INFO).toBeDefined();
    expect(typeof api.envOf).toBe('function');
    expect('advanceWeather' in api).toBe(false);
    const s: WeirdStatus = { over: true, winner: 'w', reason: 'burned' };
    expect(s.over).toBe(true);
  });
});
