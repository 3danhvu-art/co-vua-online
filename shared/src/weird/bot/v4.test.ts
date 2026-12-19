import { describe, expect, it } from 'vitest';
import type { Color } from '../../rules';
import { type AbilityCode, makePiece, nameOf, parseSquare, type Piece, type PieceType, type WeirdState } from '../board';
import { withHand } from '../cards/test-utils';
import { orderValue } from '../engine';
import { isBlessAction, isMoveAction, isReturnAction, labShieldSacrificeMoves, legalMoves, newWeirdGame, playAction, replayWeird, weirdFromFen, weirdStatus, withSeen, type Loadout, type WeirdAction } from '../game';
import { loadoutErrors, mirrorLoadout } from '../loadout';
import { returnSquares } from '../abilities/rest';
import { weirdHintSnapshot, weirdView } from '../view';
import { evaluateWeirdBot } from './evaluate';
import { chooseBotTurn, planBotTurn, type BotLevel } from './levels';

const mirrorSquare = (s: string) => s[0] + (9 - Number(s[1]));
function mirrorFen(s: string): string {
  const [board, turn, , , half, full] = s.split(' ');
  const flip = (v: string) => (v === v.toLowerCase() ? v.toUpperCase() : v.toLowerCase());
  const reversed = board.split('/').reverse().join('/').replace(/[a-z]/gi, flip);
  return [reversed, turn === 'w' ? 'b' : 'w', '-', '-', half, full].join(' ');
}

/** Đồng hồ giả: không bao giờ hết giờ trong test, ngân sách nút quyết định. */
const clock = () => {
  let t = 0;
  return () => (t += 0.001);
};
const OPTS = { random: () => 0, maxNodes: 300 };

describe.each([false, true])('bot ruleset 4 • đảo màu %s', (flip) => {
  const c = (s: string) => (flip ? mirrorSquare(s) : s);
  const me: Color = flip ? 'b' : 'w';
  type Extra = { resting?: { id: string; type: PieceType; left: number }[] };
  const build = (
    fen: string, abilities: Record<string, AbilityCode[]> = {}, patch: Record<string, Partial<Piece>> = {}, extra: Extra = {},
  ): WeirdState => {
    const { seen: _seen, ...raw } = weirdFromFen(flip ? mirrorFen(fen) : fen);
    const board = raw.board.map((p, i) => {
      if (!p) return p;
      const key = (k: Record<string, unknown>) => Object.keys(k).find((s) => c(s) === nameOf(i));
      const a = key(abilities);
      const q = key(patch);
      return { ...p, ...(a && { abilities: abilities[a], shown: abilities[a] }), ...(q && patch[q]) };
    });
    const resting = extra.resting?.map(({ id, type, left }) => ({
      piece: { ...makePiece(c(id), me, type, ['rest']), spent: ['rest'] as AbilityCode[], shown: ['rest'] as AbilityCode[], moved: true },
      left,
    }));
    return withSeen({ ...raw, board, ruleset: 4 as const, gambleRng: 12345, ...(resting ? { resting } : {}) });
  };
  const turn = (s: WeirdState, level: BotLevel = 'medium') => chooseBotTurn(weirdHintSnapshot(s), level, { ...OPTS, now: clock() });
  /** Áp cả lượt trên ván thật; mọi hành động phải được engine nhận và lượt phải kết thúc. */
  const apply = (s: WeirdState, actions: WeirdAction[]) => {
    let state = s;
    for (const action of actions) {
      const r = playAction(state, action);
      if (!r || r === 'forbidden') throw Error(`bị bác: ${JSON.stringify(action)}`);
      state = r.state;
    }
    return state;
  };

  it('đặt quân Nghỉ Cái Đã về khi tới hạn, vào ô có điểm evaluate cao nhất, rồi vẫn đi nước', () => {
    const s = build('4k3/8/8/8/8/2r5/8/K7 w - - 0 1', {}, {}, { resting: [{ id: 'g1', type: 'n', left: 0 }] });
    const actions = turn(s);
    expect(isReturnAction(actions[0])).toBe(true);
    const ret = actions[0] as { returnId: string; to: string };
    expect(ret.returnId).toBe(c('g1'));
    const scored = returnSquares(s, c('g1')).map((sq) => {
      const r = playAction(s, { returnId: c('g1'), to: nameOf(sq) });
      if (!r || r === 'forbidden') throw Error('bác');
      return { to: nameOf(sq), score: evaluateWeirdBot(r.state, me) };
    });
    const best = Math.max(...scored.map(({ score }) => score));
    expect(scored.find(({ to }) => to === ret.to)!.score).toBe(best);
    expect(isMoveAction(actions[actions.length - 1])).toBe(true);
    const after = apply(s, actions);
    expect(after.turn).not.toBe(me);
    expect(after.resting).toEqual([]);
  });

  it('chưa tới hạn thì không đặt về', () => {
    const s = build('4k3/8/8/8/8/2r5/8/K7 w - - 0 1', {}, {}, { resting: [{ id: 'g1', type: 'n', left: 1 }] });
    const actions = turn(s);
    expect(actions.some(isReturnAction)).toBe(false);
    expect(actions).toHaveLength(1);
  });

  it('hết nước thường, chỉ đặt quân về cứu được: bot đặt về rồi đi, không đứng im', () => {
    const s = build('k7/8/8/8/8/8/5q2/7K w - - 0 1', {}, {}, { resting: [{ id: 'g1', type: 'n', left: 0 }] });
    expect(legalMoves(s)).toHaveLength(0);
    expect(weirdStatus(s).over).toBe(false);
    const actions = turn(s);
    expect(isReturnAction(actions[0])).toBe(true);
    expect(apply(s, actions).turn).not.toBe(me);
  });

  it('dùng Ban Phước khi có 2 quân mình trong vòng 1 ô đang bị choáng', () => {
    const s = build('4k3/8/8/8/8/2N5/3P4/2B1K3 w - - 0 1', { d2: ['bless'] }, { c3: { stun: 2 }, c1: { stun: 2 } });
    const actions = turn(s);
    expect(actions[0]).toEqual({ bless: c('d2') });
    const after = apply(s, actions);
    expect(after.turn).not.toBe(me);
  });

  it('chỉ 1 quân bị choáng thì giữ Ban Phước', () => {
    const s = build('4k3/8/8/8/8/2N5/3P4/2B1K3 w - - 0 1', { d2: ['bless'] }, { c3: { stun: 2 } });
    expect(turn(s).some(isBlessAction)).toBe(false);
  });

  it('hết nước thường, chỉ Ban Phước cứu được: bot ban rồi đi, không đứng im', () => {
    const s = build('k7/8/8/8/8/4N3/6PP/r6K w - - 0 1', { e3: ['bless'] }, { e3: { stun: 2 } });
    expect(legalMoves(s)).toHaveLength(0);
    expect(weirdStatus(s).over).toBe(false);
    const actions = turn(s);
    expect(actions[0]).toEqual({ bless: c('e3') });
    expect(apply(s, actions).turn).not.toBe(me);
  });

  it('hết nước thường, chỉ tự phá Khiên (C12) đi được: bot phá Khiên đi nước chiếu hết, không đứng im', () => {
    // Vua f7 bị nhốt (Xe a8, e1; Mã g8 được Vua h8 giữ), Mã f6 bị Xe f1 ghim; Tốt g6 mang Khiên chỉ có g7,
    // mà g7 chiếu hết (quân mang Khiên không được chiếu hết) nên chỉ còn cách tự phá Khiên.
    const s = build('r5nk/5K2/5NP1/8/8/8/8/4rr2 w - - 0 1', { g6: ['shield'] });
    expect(legalMoves(s)).toHaveLength(0);
    expect(labShieldSacrificeMoves(s)).toHaveLength(1);
    expect(weirdStatus(s).over).toBe(false);
    const actions = turn(s);
    expect(actions).toEqual([{ from: c('g6'), to: c('g7'), via: 'normal', breakOwnShield: true }]);
    const after = apply(s, actions);
    expect(after.turn).not.toBe(me);
    expect(after.board[parseSquare(c('g7'))!]!.spent).toContain('shield');
    expect(weirdStatus(after)).toMatchObject({ over: true, winner: me, reason: 'checkmate' });
  });

  it('Ban Phước gỡ Sợ Hãi để mở nước tự phá Khiên duy nhất: chưa hòa bí', () => {
    const fen = 'r5nk/5K2/5NP1/8/8/8/8/4rr2 w - - 0 1';
    const s = build(fen, { f6: ['bless'], g6: ['shield'] }, { g6: { fear: 2 } });
    expect(legalMoves(s)).toHaveLength(0);
    expect(labShieldSacrificeMoves(s)).toHaveLength(0);
    expect(weirdStatus(s).over).toBe(false);
    // Nếu Ban Phước đã tiêu, thế ban đầu thật sự hòa bí.
    const spent = build(fen, { f6: ['bless'], g6: ['shield'] }, { f6: { spent: ['bless'] }, g6: { fear: 2 } });
    expect(weirdStatus(spent)).toMatchObject({ over: true, reason: 'stalemate' });

    const bless = { bless: c('f6') };
    const move = { from: c('g6'), to: c('g7'), via: 'normal', breakOwnShield: true } as const;
    const afterBless = apply(s, [bless]);
    expect(afterBless.turn).toBe(me);
    expect(legalMoves(afterBless)).toHaveLength(0);
    expect(labShieldSacrificeMoves(afterBless)).toHaveLength(1);
    const actions = turn(s);
    expect(actions).toEqual([bless, move]);
    expect(weirdStatus(apply(s, actions))).toMatchObject({ over: true, reason: 'checkmate', winner: me });
  });

  it('không tính nước tự phá trông như hợp lệ khi Con Bạc ẩn đang ghim Tốt', () => {
    const fen = 'r5nk/5K2/5NP1/7p/8/8/8/4rr2 w - - 0 1';
    const pos = (fear: number) => withHand(build(fen,
      { f6: ['bless'], g6: ['shield'], h5: ['gambler'] },
      { g6: { fear }, h5: { shown: [], gamble: [2] }, ...(fear ? {} : { f6: { spent: ['bless'] } }) },
    ), me, []);
    const locked = pos(2);
    const cleansed = pos(0);
    expect(labShieldSacrificeMoves(cleansed)).toHaveLength(1); // ứng viên nhìn thấy, không tiết lộ quân ghim
    expect(weirdStatus(cleansed)).toMatchObject({ over: true, reason: 'stalemate' });
    expect(weirdStatus(locked)).toMatchObject({ over: true, reason: 'stalemate' });
    expect(playAction(locked, { bless: c('f6') })).toBeNull();
  });

  it('còn nước thường thì không tự phá Khiên', () => {
    const s = build('6nk/5K2/5NP1/8/8/8/8/4rr2 w - - 0 1', { g6: ['shield'] });
    expect(labShieldSacrificeMoves(s).length).toBeGreaterThan(0);
    expect(turn(s).some((a) => isMoveAction(a) && a.breakOwnShield)).toBe(false);
  });

  it('nước swap không được xếp như nước ăn quân mình', () => {
    const s = build('4k3/8/8/8/8/8/3PP3/4K3 w - - 0 1', { d2: ['swap'] });
    const swap = legalMoves(s).find((m) => m.kind === 'swap')!;
    expect(swap).toBeDefined();
    expect(orderValue(s, swap)).toBe(0);
  });

  it('tìm kiếm trên góc nhìn có Con Bạc (gambleRng bị xoá) không ném lỗi', () => {
    const s = build('4k3/8/8/8/8/8/8/1N2K3 w - - 0 1', { b1: ['gambler'] }, { b1: { gambleTurns: 4 } });
    const view = weirdView(s, me);
    expect(view.gambleRng).toBe(0);
    expect(() => apply(s, turn(s))).not.toThrow();
  });
});

const WHITE_A: Loadout = {
  a2: ['rebound'], b2: ['rest'], c2: ['swap'], f2: ['bless'],
  b1: ['scout'], g1: ['gambler'], d1: ['shield'], a1: ['castle'],
};
const WHITE_B: Loadout = {
  d2: ['rest'], e2: ['bless'], f2: ['swap'], g2: ['rebound'],
  c1: ['scout'], d1: ['gambler'], b1: ['shield'], h1: ['castle'],
};

/**
 * Ngân sách nút mỗi lượt của tự đấu: mức Dễ, đồng hồ giả không bao giờ hết giờ, nên ngân sách nút quyết định
 * (khoảng 20 ms mỗi lượt) để 50 ván chạy trong khoảng 1–2 phút.
 */
const SELF_PLAY_NODES = 10;
const MAX_PLIES = 120;
const SEEDS = Array.from({ length: 50 }, (_, i) => i + 1);

/**
 * Một ván tự đấu ruleset 4, như applyBotActions ở web: hành động của kế hoạch (không tốn lượt, lá) phải được nhận;
 * nước đi thử theo thứ tự ứng viên, 'forbidden' (luật ẩn, ví dụ Khiên chưa lộ) thì thử nước kế, còn null (sai luật)
 * là lỗi. Đang dở Force Castle (extra) thì cùng bên được gọi bot lần nữa, như ván thật.
 * Trả số hành động không tốn lượt (Ban Phước, đặt quân về) bot đã dùng.
 */
function selfPlay(seed: number) {
  let free = 0;
  const record: WeirdAction[] = [];
  const white = seed % 2 ? WHITE_A : WHITE_B;
  const black = mirrorLoadout(seed % 3 ? WHITE_B : WHITE_A);
  let state = newWeirdGame({ w: white, b: black }, { ruleset: 4, seed });
  let random = seed;
  const rnd = () => ((random = (Math.imul(random, 1664525) + 1013904223) >>> 0) / 4294967296);
  for (let ply = 0; ply < MAX_PLIES && !weirdStatus(state).over; ply++) {
    const side = state.turn;
    const where = `nước ${ply}`;
    const { actions, candidates } = planBotTurn(weirdHintSnapshot(state), 'easy', { random: rnd, now: clock(), maxNodes: SELF_PLAY_NODES });
    for (const action of actions) {
      const r = playAction(state, action);
      if (!r || r === 'forbidden') throw Error(`${where}: bị bác ${JSON.stringify(action)}`);
      if (isBlessAction(action) || isReturnAction(action)) free++;
      record.push(action);
      state = r.state;
    }
    if (state.turn === side && !weirdStatus(state).over) {
      const before = state;
      for (const { move } of candidates) {
        const r = playAction(state, move);
        if (r === null) throw Error(`${where}: nước sai luật ${JSON.stringify(move)}`);
        if (r === 'forbidden') continue;
        record.push(move);
        state = r.state;
        break;
      }
      expect(state, `${where}: không còn nước để đi`).not.toBe(before);
    }
    expect(state.turn !== side || state.extra !== null || weirdStatus(state).over, `${where}: lượt chưa kết thúc`).toBe(true);
  }
  return { free, record, state, loadouts: { w: white, b: black } };
}

describe('bot ruleset 4: tự đấu', () => {
  it('bộ trang bị hợp lệ ở ruleset 4', () => {
    for (const w of [WHITE_A, WHITE_B]) {
      expect(loadoutErrors('w', w, 4)).toEqual([]);
      expect(loadoutErrors('b', mirrorLoadout(w), 4)).toEqual([]);
    }
  });

  it.each(SEEDS)('seed %i (tối đa 120 nước): engine nhận mọi hành động, không ném lỗi', (seed) => {
    selfPlay(seed);
  }, 60_000);

  // Phát lại phải giữ ruleset: thiếu nó, ván dựng lại là ván luật cũ và hành động v4 (Ban Phước, đặt về) bị bác.
  it('replayWeird với ruleset 4 dựng lại đúng ván tự đấu', () => {
    const { record, state, loadouts, free } = selfPlay(1);
    expect(free).toBeGreaterThan(0);
    expect(replayWeird(loadouts, record, 1, undefined, undefined, 4).state).toEqual(state);
    expect(() => replayWeird(loadouts, record, 1)).toThrow();
  }, 60_000);

  // Bộ trang bị có Nghỉ Cái Đã và Ban Phước: tự đấu phải thật sự đi qua các hành động không tốn lượt.
  it('tự đấu có dùng hành động không tốn lượt', () => {
    // Tự tính lại (không dựa vào các test seed ở trên): seed 1 dùng 2 lần.
    expect(selfPlay(1).free).toBeGreaterThan(0);
  }, 60_000);
});
