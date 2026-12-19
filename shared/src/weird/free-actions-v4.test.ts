import { describe, expect, it } from 'vitest';
import { type AbilityCode, makePiece, parseSquare, type WeirdState } from './board';
import { playAction, weirdFromFen, weirdStatus, withSeen, type WeirdAction } from './game';
import { chooseBotTurn } from './bot/levels';
import { weirdHintSnapshot } from './view';

/**
 * C4 cho hành động không tốn lượt (ruleset 4): chưa hết nước khi một chuỗi hành động miễn phí mở được nước,
 * kể cả khi từng hành động riêng lẻ không mở được gì.
 *
 * Thế: Trắng hết nước (Ka1 bị vây: b1 do Mã d2, b2 do Mã d3 khống chế; Tốt a2 bị a3 chặn).
 * Tốt a2 mang Ban Phước. Một Tốt trắng đang nghỉ tới hạn và vẫn bị Sợ Hãi (quân về giữ trạng thái; Tốt sợ không đi được,
 * và Sợ Hãi không cho bỏ lượt như choáng). Đặt Tốt về b2 rồi ban phước từ a2 gỡ Sợ Hãi thì Tốt đi được.
 */
const build = (): WeirdState => {
  const { seen: _seen, ...raw } = weirdFromFen('7k/8/8/8/8/p2n4/P2n4/K7 w - - 0 1');
  const board = raw.board.map((p, i) => (p && i === parseSquare('a2') ? { ...p, abilities: ['bless'] as AbilityCode[] } : p));
  const pawn = { ...makePiece('g2', 'w', 'p', ['rest']), spent: ['rest'] as AbilityCode[], shown: ['rest'] as AbilityCode[], moved: true, fear: 3 };
  return withSeen({ ...raw, board, ruleset: 4 as const, resting: [{ piece: pawn, left: 0 }] });
};

const play = (state: WeirdState, actions: WeirdAction[]) => actions.reduce((s, a) => {
  const r = playAction(s, a);
  if (!r || r === 'forbidden') throw Error(`bị bác: ${JSON.stringify(a)}`);
  return r.state;
}, state);

describe('hành động không tốn lượt nối tiếp (ruleset 4, C4)', () => {
  it('thế dựng đúng: riêng Ban Phước không mở nước', () => {
    // Không có quân nghỉ: Ban Phước còn đó nhưng không gỡ được gì có ích, nên hết nước.
    const { seen: _seen, ...raw } = build();
    expect(weirdStatus(withSeen({ ...raw, resting: [] }))).toMatchObject({ over: true, reason: 'stalemate' });
  });

  it('đặt về rồi ban phước mở được nước: chưa hết nước', () => {
    const s = build();
    expect(weirdStatus(s).over).toBe(false);
    const after = play(s, [{ returnId: 'g2', to: 'b2' }, { bless: 'a2' }, { from: 'b2', to: 'b3' }]);
    expect(after.turn).toBe('b');
  });

  it('không có chuỗi nào mở được nước thì vẫn là hết nước', () => {
    const { seen: _seen, ...raw } = build();
    const board = raw.board.map((p) => (p?.abilities.includes('bless') ? { ...p, abilities: [] } : p));
    expect(weirdStatus(withSeen({ ...raw, board }))).toMatchObject({ over: true, reason: 'stalemate' });
  });

  it.each(['easy', 'medium', 'hard'] as const)('bot (%s) đặt về đúng ô, ban phước rồi đi, không tự hết nước', (level) => {
    let t = 0;
    const actions = chooseBotTurn(weirdHintSnapshot(build()), level, { random: () => 0, maxNodes: 300, now: () => (t += 0.001) });
    const after = play(build(), actions);
    expect(actions[0]).toEqual({ returnId: 'g2', to: 'b2' });
    expect(after.turn).toBe('b');
  });
});
