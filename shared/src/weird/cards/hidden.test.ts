import { describe, expect, it } from 'vitest';
import type { Color } from '../../rules';
import { parseSquare, type WeirdState } from '../board';
import { cardBlocked, newWeirdGame, playAction, type Played, type WeirdAction } from '../game';
import { PRESETS, presetFor } from '../loadout';
import { at, setup } from '../test-utils';
import { canShowWeirdPublicScore, weirdHintSnapshot, weirdPublicSnapshot, weirdView } from '../view';
import { hiddenFrom, resolveMove } from './hidden';
import { TEST_DECK, withCards, withHand } from './test-utils';

const ok = (state: WeirdState, action: WeirdAction): Played => {
  const r = playAction(state, action);
  if (!r || r === 'forbidden') throw new Error(`không làm được: ${JSON.stringify(action)} → ${r}`);
  return r;
};

/** Thế cờ có sương của color với thời hạn left. */
const fogged = (state: WeirdState, color: Color = 'w', left = 6) => withCards(state, (c) => ({ ...c, fog: { color, left } }));

const move = (from: string, to: string) => ({ from: parseSquare(from)!, to: parseSquare(to)!, kind: 'normal' as const });

describe('Sương Mù: góc nhìn', () => {
  it('Sương Mù: đối thủ không thấy quân Trắng ở hàng 1–4, thấy quân Trắng ở hàng 5; chủ thấy hết', () => {
    const s = fogged(setup('7k/8/8/4P3/3N4/2n5/1P6/4K3 b - - 0 1'));
    const black = weirdView(s, 'b');
    expect(at(black, 'd4')).toBeNull();
    expect(at(black, 'b2')).toBeNull();
    expect(at(black, 'e1')).toBeNull();
    expect(at(black, 'e5')).toMatchObject({ color: 'w', type: 'p' });
    // Quân của chính đối thủ trong vùng sương vẫn hiện với đối thủ.
    expect(at(black, 'c3')).toMatchObject({ color: 'b', type: 'n' });
    const white = weirdView(s, 'w');
    for (const sq of ['d4', 'b2', 'e1', 'e5', 'c3']) expect(at(white, sq)).not.toBeNull();
    expect([...hiddenFrom(s, 'b')].sort()).toEqual(['b2', 'd4', 'e1'].map((n) => parseSquare(n)!).sort());
    expect(hiddenFrom(s, 'w').size).toBe(0);
  });

  it('Sương Mù hết sau 6 nước; đánh lại khi còn sương thì về 6', () => {
    const s = withHand(setup('7k/p7/8/8/8/8/P7/7K w - - 0 1'), 'w', ['fog']);
    let r = ok(s, { card: 'fog', hand: 0 });
    // Lá tính nước là nước thứ nhất trong 6.
    expect(r.state.cards!.fog).toEqual({ color: 'w', left: 5 });
    expect(r.state.turn).toBe('b');
    const plies: [string, string][] = [['h8', 'g8'], ['h1', 'g1'], ['g8', 'h8'], ['g1', 'h1']];
    for (const [from, to] of plies) r = ok(r.state, { from, to });
    expect(r.state.cards!.fog).toEqual({ color: 'w', left: 1 });
    // Nước thứ 6 xoá sương.
    expect(ok(r.state, { from: 'h8', to: 'g8' }).state.cards!.fog).toBeNull();

    // Đánh lại khi còn sương của mình: đặt lại 6 (rồi nước đánh lá trừ 1 như lần đầu).
    const renew = withHand(fogged(setup('7k/p7/8/8/8/8/P7/7K w - - 0 1'), 'w', 2), 'w', ['fog']);
    expect(ok(renew, { card: 'fog', hand: 0 }).state.cards!.fog).toEqual({ color: 'w', left: 5 });
  });

  it('quân trong sương đang chiếu Vua đối thủ thì hiện ra', () => {
    const s = fogged(setup('4k3/8/8/8/8/8/1N2R3/4K3 b - - 0 1'));
    const black = weirdView(s, 'b');
    expect(at(black, 'e2')).toMatchObject({ type: 'r', color: 'w' });
    expect(at(black, 'b2')).toBeNull();
    expect(at(black, 'e1')).toBeNull();
  });

  it('đối thủ không thấy tay bài, hàng chờ, thứ tự bộ: chỉ số lượng; vẫn thấy lists (20 lá gốc)', () => {
    const LOADOUTS = { w: presetFor('w', PRESETS[0]), b: presetFor('b', PRESETS[0]) };
    const g = newWeirdGame(LOADOUTS, { seed: 7, decks: { w: TEST_DECK, b: TEST_DECK } });
    const s = withHand(g, 'w', ['stun', 'fog'], { queue: ['cool'] });
    const v = weirdView(s, 'b');
    const real = s.cards!;
    expect(v.cards!.w.hand).toEqual(['cool', 'cool']);
    expect(v.cards!.w.queue).toEqual(['cool']);
    expect(v.cards!.w.deck).toEqual(real.w.deck.map(() => 'cool'));
    // Bài của chính mình: đủ, trừ thứ tự bộ (xếp theo tên).
    expect(v.cards!.b).toEqual({ ...real.b, deck: [...real.b.deck].sort() });
    expect(v.cards!.lists).toEqual(real.lists);
    expect(v.cards!.rng).toBe(0);
    // Worker gợi ý của Trắng: không thấy bài Đen, thấy bài mình.
    const hint = weirdHintSnapshot(s);
    expect(hint.cards!.b.hand.every((c) => c === 'cool')).toBe(true);
    expect(hint.cards!.b.hand).toHaveLength(real.b.hand.length);
    expect(hint.cards!.w.hand).toEqual(['stun', 'fog']);
    expect(hint.cards!.rng).toBe(0);
  });

  it('bên xem không biết thứ tự bộ của chính mình (không đoán được lá rút kế): bộ xếp theo tên trong góc nhìn và snapshot', () => {
    const LOADOUTS = { w: presetFor('w', PRESETS[0]), b: presetFor('b', PRESETS[0]) };
    const g = newWeirdGame(LOADOUTS, { seed: 7, decks: { w: TEST_DECK, b: TEST_DECK } });
    const deck = g.cards!.w.deck;
    expect([...deck].sort()).not.toEqual(deck);
    const reversed = withCards(g, (c) => ({ ...c, w: { ...c.w, deck: [...deck].reverse() } }));
    expect(weirdView(g, 'w').cards!.w.deck).toEqual([...deck].sort());
    // Hai thứ tự khác nhau của cùng một bộ cho cùng snapshot.
    expect(weirdHintSnapshot(reversed)).toEqual(weirdHintSnapshot(g));
  });
});

describe('luật va chạm với quân ẩn', () => {
  it('Xe đối thủ trượt qua quân ẩn: dừng ô trước, mất lượt, sự kiện bump', () => {
    const s = fogged(setup('r6k/8/8/8/8/P7/8/7K b - - 0 1'));
    expect(resolveMove(s, move('a8', 'a1'))).toEqual({ kind: 'bump', stopAt: parseSquare('a4'), revealed: parseSquare('a3') });
    const r = ok(s, { from: 'a8', to: 'a1' });
    expect(at(r.state, 'a8')).toBeNull();
    expect(at(r.state, 'a4')).toMatchObject({ type: 'r', color: 'b' });
    expect(at(r.state, 'a3')).toMatchObject({ type: 'p', color: 'w' });
    expect(r.state.turn).toBe('w');
    expect(r.state.halfmove).toBe(s.halfmove + 1);
    expect(r.state.cards!.fog).toEqual({ color: 'w', left: 5 });
    expect(r.events).toContainEqual({ type: 'bump', piece: 'a8', at: 'a4', by: 'a3' });
    expect(r.notation).toContain('bị chặn bởi quân ẩn');
  });

  it('Tốt đối thủ đi thẳng vào ô có quân ẩn: đứng yên, mất lượt', () => {
    const s = fogged(setup('7k/8/8/3p4/3N4/8/8/7K b - - 0 1'));
    expect(resolveMove(s, move('d5', 'd4'))).toEqual({ kind: 'bump', stopAt: parseSquare('d5'), revealed: parseSquare('d4') });
    const r = ok(s, { from: 'd5', to: 'd4' });
    expect(at(r.state, 'd5')).toMatchObject({ type: 'p', color: 'b' });
    expect(at(r.state, 'd4')).toMatchObject({ type: 'n', color: 'w' });
    expect(r.state.turn).toBe('w');
    expect(r.events).toEqual([{ type: 'bump', piece: 'd5', at: 'd5', by: 'd4' }]);
  });

  it('Mã đối thủ nhảy vào ô có quân ẩn: ăn thật, Shield của quân ẩn vẫn đỡ', () => {
    const s = fogged(setup('7k/8/8/4n3/8/3P4/8/7K b - - 0 1', { d3: ['shield'] }));
    expect(resolveMove(s, move('e5', 'd3')).kind).toBe('real');
    const r = ok(s, { from: 'e5', to: 'd3' });
    expect(at(r.state, 'e5')).toMatchObject({ type: 'n', color: 'b' });
    expect(at(r.state, 'd3')).toMatchObject({ type: 'p', color: 'w', spent: ['shield'] });
    expect(r.events.some((e) => e.type === 'shield')).toBe(true);
    expect(r.state.turn).toBe('w');
    // Không có Shield: ăn trúng.
    const plain = fogged(setup('7k/8/8/4n3/8/3P4/8/7K b - - 0 1'));
    const eaten = ok(plain, { from: 'e5', to: 'd3' });
    expect(at(eaten.state, 'd3')).toMatchObject({ type: 'n', color: 'b' });
    expect(eaten.events).toContainEqual(expect.objectContaining({ type: 'capture', target: 'd3' }));
  });

  it('Vua đối thủ đi vào ô bị quân ẩn khống chế: forbidden, không mất lượt, không lộ', () => {
    const s = fogged(setup('8/8/4k3/8/3P4/8/8/7K b - - 0 1'));
    expect(resolveMove(s, move('e6', 'e5'))).toEqual({ kind: 'forbidden' });
    expect(playAction(s, { from: 'e6', to: 'e5' })).toBe('forbidden');
  });

  it('quân bị ghim bởi quân ẩn: forbidden', () => {
    const s = fogged(setup('4k3/4r3/8/8/8/8/4R3/7K b - - 0 1'));
    expect(playAction(s, { from: 'e7', to: 'a7' })).toBe('forbidden');
  });

  it('chặn chiếu bị quân ẩn cản giữa đường: forbidden (không được để Vua bị chiếu)', () => {
    // Xe Trắng a8 chiếu Vua h8 (thấy được); Xe Đen c1 định lên c8 chặn nhưng quân ẩn ở c3 cản.
    const s = fogged(setup('R6k/8/8/8/8/2P5/7K/2r5 b - - 0 1'));
    expect(playAction(s, { from: 'c1', to: 'c8' })).toBe('forbidden');
  });
});

describe('chồng hiệu ứng ẩn', () => {
  it('đang có Sương Mù thì Trợ Quân (bất kỳ bên) bị chặn hiddenActive', () => {
    const base = setup('7k/p7/8/8/8/8/P7/7K w - - 0 1');
    const w = withHand(fogged(base, 'w'), 'w', ['reinforce', 'fog']);
    expect(cardBlocked(w, 'reinforce')).toBe('hiddenActive');
    // Gia hạn sương của chính mình thì được.
    expect(cardBlocked(w, 'fog')).toBeNull();
    const b = withHand(fogged(setup('7k/p7/8/8/8/8/P7/7K b - - 0 1'), 'w'), 'b', ['reinforce', 'fog']);
    expect(cardBlocked(b, 'reinforce')).toBe('hiddenActive');
    expect(cardBlocked(b, 'fog')).toBe('hiddenActive');
    // Đang có Trợ Quân đi giả thì không đánh Sương Mù.
    const ghosted = withCards(withHand(base, 'w', ['fog']), (c) => ({ ...c, ghost: { color: 'b', turns: 2, at: {}, pieceId: '' } }));
    expect(cardBlocked(ghosted, 'fog')).toBe('hiddenActive');
  });
});

describe('hiệu ứng ẩn làm góc nhìn hết nước', () => {
  // Xe a8 ghim Tượng a3 trên bàn nhìn thấy. Tốt a2 thật chặn đường ghim.
  // Xe b4 và Mã c3 nằm trong sương, khống chế cả ba ô Vua có thể thử.
  const trapped = () => fogged(setup('R7/8/7K/8/1R6/b1N5/P7/k7 w - - 0 1'));
  it('tan sương khi cả ba nước nhìn thấy đều bị cấm và còn nước thật', () => {
    const { state } = ok(withHand(trapped(), 'b', []), { from: 'h6', to: 'h5' });
    expect(state.cards!.fog).toBeNull();
    expect(ok(state, { from: 'a3', to: 'b4' }).state.turn).toBe('w');
  });

  it('giữ sương khi còn lá cứu lượt, kiểm tra lại sau thao tác không đổi lượt', () => {
    const before = withHand(trapped(), 'b', ['stun', 'cool'], { queue: ['cool'] });
    const { state } = ok(before, { from: 'h6', to: 'h5' });
    expect(state.cards!.fog?.left).toBe(5);
    for (const to of ['b1', 'b2', 'a2']) expect(playAction(state, { from: 'a1', to })).toBe('forbidden');
    for (const action of [{ swap: 0 }, { card: 'cool', hand: 1, targets: ['a1'] }] as const) {
      const after = ok(state, action).state;
      expect(after.cards!.fog).toBeNull();
      expect(after.seen).toHaveLength(state.seen.length);
      expect(ok(after, { from: 'a3', to: 'b4' }).state.turn).toBe('w');
    }
  });

  it('góc nhìn của Đen hết nước (Tượng a3 trông bị ghim) mà luật thật còn nước: sương tan ngay', () => {
    // Tốt Trắng a2 (trong sương) chặn Xe a8 nên Tượng a3 thật không bị ghim; Đen không có lá.
    const s = withHand(fogged(setup('RR6/8/4B2K/8/8/b1N5/P7/k7 w - - 0 1'), 'w', 6), 'b', []);
    const r = ok(s, { from: 'h6', to: 'h5' });
    expect(r.state.turn).toBe('b');
    expect(r.state.cards!.fog).toBeNull();
    expect(at(weirdView(r.state, 'b'), 'a2')).toMatchObject({ type: 'p', color: 'w' });
    expect(ok(r.state, { from: 'a3', to: 'b4' }).state.turn).toBe('w');
    // Còn nước trong góc nhìn thì sương vẫn chạy.
    const free = withHand(fogged(setup('1R6/8/4B2K/8/8/b1N5/P7/k7 w - - 0 1'), 'w', 6), 'b', []);
    expect(ok(free, { from: 'h6', to: 'h5' }).state.cards!.fog).toEqual({ color: 'w', left: 5 });
  });
});

it('Engine Point công khai không gửi bài, quân ẩn, loại Trợ Quân hoặc kỹ năng chưa lộ', () => {
  const state = setup('7k/8/4r3/8/3N4/8/8/7K w - - 0 1', { d4: ['jump'], e6: ['shield'] },
    { e6: { masked: true, wait: 2 } });
  const snapshot = weirdPublicSnapshot(withHand(fogged(state), 'w', ['stun', 'expose']));
  expect(snapshot.cards).toBeNull();
  expect(snapshot.board[parseSquare('d4')!]).toBeNull();
  expect(snapshot.board[parseSquare('e6')!]).toMatchObject({ type: 'p', wait: 1, abilities: [] });
});

it('chỉ gửi thế đủ thông tin công khai cho thanh điểm', () => {
  const fen = '7k/8/8/8/3N4/8/8/K7 w - - 0 1';
  const base = setup(fen);
  expect(canShowWeirdPublicScore(withCards(base))).toBe(true);
  expect(canShowWeirdPublicScore(fogged(base))).toBe(false);
  expect(canShowWeirdPublicScore(withCards(base, c => ({
    ...c, ghost: { color: 'w', turns: 1, at: {}, pieceId: 'd4', paused: true },
  })))).toBe(false);
  expect(canShowWeirdPublicScore(withCards(base, c => ({
    ...c, pendingRevive: { color: 'w', type: 'n', victimId: 'n', origin: 0, squares: [1] },
  })))).toBe(false);
  for (const known of [undefined, true] as const) {
    const state = setup(fen, {}, { d4: { masked: true, known } });
    expect(canShowWeirdPublicScore(withCards(state))).toBe(!!known);
  }
});
