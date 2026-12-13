import {
  type BotLevel,
  DECK_PRESETS,
  isCardAction,
  MAX_PLAYED,
  planBotTurn,
  replayWeird,
  type WeirdAction,
  type Candidate,
  type MoveInput,
  type Played,
  evaluateWeirdBot,
  LEVELS,
  newWeirdGame,
  pickCandidate,
  playWeird,
  PRESETS,
  presetFor,
  searchWeirdBot,
  stateFromHintSnapshot,
  weirdHintSnapshot,
  type WeirdState,
  weirdStatus,
} from 'shared';
import { describe, expect, it } from 'vitest';
import { applyBotActions, applyBotTurn } from './useWeirdBot';

/** Ngân sách nút nhỏ thay cho giờ để test nhanh và lặp lại được. */
const NODES = 60;
const MAX_PLIES = 60;
const LEVEL_LIST: BotLevel[] = ['easy', 'medium', 'hard'];

function lcg(seed: number): () => number {
  let x = seed >>> 0;
  return () => {
    x = (Math.imul(x, 1664525) + 1013904223) >>> 0;
    return x / 4294967296;
  };
}

/** Tiến độ ván: số nước đã đi (weather.ply), cộng nửa bậc khi đang ở giữa Force Castle (nửa nước đầu chưa tính ply). */
const progress = (state: WeirdState) => 2 * state.weather!.ply + (state.extra === null ? 0 : 1);

/**
 * Máy đi cả hai bên tới khi hết ván hoặc MAX_PLIES hành động; first (nếu có) sắp lại ứng viên của lượt đầu.
 * Trả số hành động đã đi và số lần Force Castle.
 */
function selfPlay(start: WeirdState, level: BotLevel, random: () => number, first?: (list: Candidate[]) => Candidate[]) {
  let state = start;
  let steps = 0;
  let castles = 0;
  while (!weirdStatus(state).over && steps < MAX_PLIES) {
    const view = stateFromHintSnapshot(weirdHintSnapshot(state));
    const { candidates } = searchWeirdBot(view, { maxNodes: NODES, maxDepth: LEVELS[level].maxDepth, evaluate: evaluateWeirdBot });
    // Ván chưa xong thì máy luôn có ứng viên.
    expect(candidates.length).toBeGreaterThan(0);
    const picked = pickCandidate(candidates, level, random);
    const ordered = steps === 0 && first ? first(picked) : picked;
    const played = applyBotTurn(state, ordered);
    // Nước đã đi là nước hợp lệ theo luật thật và luôn làm ván tiến lên.
    expect(playWeird(state, played.move)).toMatchObject({ state: played.state });
    expect(progress(played.state)).toBeGreaterThan(progress(state));
    if (played.move.via === 'forceCastle') castles++;
    state = played.state;
    steps++;
  }
  expect(steps).toBeGreaterThan(0);
  expect(weirdStatus(state).over || steps === MAX_PLIES).toBe(true);
  return { steps, castles };
}

describe('Weird bot tự đấu (thời tiết + ability)', () => {
  // Mọi bộ mẫu đều có Force Castle ở Xe a1 nên mọi cặp đều có thể Force Castle.
  it('bộ mẫu có Force Castle', () => {
    expect(PRESETS.some((preset) => preset.white.a1?.includes('castle'))).toBe(true);
  });

  for (let seed = 1; seed <= 4; seed++) {
    for (const [index, level] of LEVEL_LIST.entries()) {
      const white = PRESETS[(seed + index) % PRESETS.length];
      const black = PRESETS[(seed + 2 * index + 1) % PRESETS.length];
      it(`hạt giống ${seed}, ${level}: ${white.id} vs ${black.id} không ném lỗi, không kẹt`, () => {
        const state = newWeirdGame({ w: presetFor('w', white), b: presetFor('b', black) }, { seed });
        expect(state.weather).not.toBeNull();
        selfPlay(state, level, lcg(seed * 31 + index));
      }, 20_000);
    }
  }

  it('Force Castle của máy giữa ván tự đấu (hai nửa nước rồi đi tiếp)', () => {
    // Trắng dọn b1, c1, d1 để Xe a1 (Force Castle trong bộ Cân bằng) nhập thành cánh Hậu được.
    const opening: MoveInput[] = [
      { from: 'b1', to: 'c3' }, { from: 'h7', to: 'h6' }, { from: 'd2', to: 'd3' }, { from: 'h6', to: 'h5' },
      { from: 'c1', to: 'e3' }, { from: 'h5', to: 'h4' }, { from: 'd1', to: 'd2' }, { from: 'g7', to: 'g6' },
    ];
    let state = newWeirdGame({ w: presetFor('w', PRESETS[0]), b: presetFor('b', PRESETS[0]) }, { seed: 1 });
    for (const move of opening) state = (playWeird(state, move) as Played).state;
    const castle = (list: Candidate[]) => {
      const index = list.findIndex(({ move }) => move.via === 'forceCastle');
      expect(index).toBeGreaterThanOrEqual(0);
      return [list[index], ...list.filter((_, i) => i !== index)];
    };
    for (const level of LEVEL_LIST) {
      const { castles } = selfPlay(state, level, lcg(7), castle);
      expect(castles).toBeGreaterThanOrEqual(1);
    }
  }, 30_000);
});

describe('Weird bot tự đấu có bài', () => {
  for (let seed = 1; seed <= 2; seed++) {
    it(`hạt giống ${seed}: 30 lượt, mỗi lượt tối đa 1 lá, cả trận tối đa 10 lá, ván dựng lại được từ hành động đã ghi`, () => {
      const loadouts = { w: presetFor('w', PRESETS[seed % PRESETS.length]), b: presetFor('b', PRESETS[0]) };
      const decks = { w: DECK_PRESETS[seed % 2].deck, b: DECK_PRESETS[(seed + 1) % 2].deck };
      let state = newWeirdGame(loadouts, { seed, decks });
      const random = lcg(seed * 7);
      const record: WeirdAction[] = [];
      for (let turn = 0; turn < 30 && !weirdStatus(state).over; turn++) {
        const side = state.turn;
        const level = LEVEL_LIST[turn % 3];
        const { actions, candidates } = planBotTurn(weirdHintSnapshot(state), level, { random, maxNodes: NODES });
        const played = applyBotActions(state, actions, candidates);
        expect(played.actions.filter(isCardAction).length).toBeLessThanOrEqual(1);
        expect(played.state.cards![side].played).toBeLessThanOrEqual(MAX_PLAYED);
        if (played.state.extra === null) expect(played.state.turn).not.toBe(side);
        record.push(...played.actions);
        state = played.state;
      }
      expect(replayWeird(loadouts, record, seed, decks).state).toEqual(state);
    }, 60_000);
  }
});
