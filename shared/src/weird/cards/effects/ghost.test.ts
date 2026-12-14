import { describe, expect, it } from 'vitest';
import type { Color } from '../../../rules';
import { parseSquare, type WeirdState } from '../../board';
import { cardBlocked, newWeirdGame, playAction, replayWeird, type Played, type WeirdAction } from '../../game';
import { PRESETS, presetFor } from '../../loadout';
import { at, setup } from '../../test-utils';
import { weirdView } from '../../view';
import { cardTargets } from '../play';
import { TEST_DECK, withHand } from '../test-utils';
import type { CardCode } from '../types';
import { ghostMoves } from './ghost';

const sq = (name: string) => parseSquare(name)!;
const ok = (state: WeirdState, action: WeirdAction): Played => {
  const r = playAction(state, action);
  if (!r || r === 'forbidden') throw new Error(`không làm được: ${JSON.stringify(action)} → ${r}`);
  return r;
};
/** Thế cờ với tay bài hai bên. */
const hands = (fen: string, w: readonly CardCode[], b: readonly CardCode[] = []) => withHand(withHand(setup(fen), 'w', w), 'b', b);
/** Trắng đánh Lượt Ma (lá ở vị trí 0) rồi đi nước giả from-to. */
const ghosted = (state: WeirdState, from: string, to: string): Played =>
  ok(ok(state, { card: 'ghost', hand: 0 }).state, { ghost: { from, to } });

describe('Lượt Ma', () => {
  it('đánh Lượt Ma rồi đi giả Mã g1-f3: Đen thấy Mã ở f3 và g1 trống; dữ liệu thật Mã vẫn ở g1; sang lượt Đen', () => {
    const s = hands('k7/7p/8/8/8/8/7P/4K1N1 w - - 0 1', ['ghost']);
    const card = ok(s, { card: 'ghost', hand: 0 });
    // Lá tính nước nhưng chưa hết lượt: chỉ một nước giả kết thúc lượt.
    expect(card.state.turn).toBe('w');
    expect(card.state.cards!.ghost).toEqual({ color: 'w', turns: 3, at: {} });
    expect(card.state.cards!.w.played).toBe(1);

    const r = ok(card.state, { ghost: { from: 'g1', to: 'f3' } });
    expect(r.state.turn).toBe('b');
    expect(r.state.cards!.ghost).toEqual({ color: 'w', turns: 2, at: { g1: sq('f3') } });
    const black = weirdView(r.state, 'b');
    expect(at(black, 'f3')).toMatchObject({ id: 'g1', type: 'n', color: 'w' });
    expect(at(black, 'g1')).toBeNull();
    // Đối thủ không biết quân nào là bóng giả.
    expect(black.cards!.ghost).toEqual({ color: 'w', turns: 2, at: {} });
    expect(at(r.state, 'g1')).toMatchObject({ id: 'g1', type: 'n' });
    expect(at(r.state, 'f3')).toBeNull();
    // Chủ thấy bàn thật.
    expect(at(weirdView(r.state, 'w'), 'g1')).toMatchObject({ id: 'g1' });
    expect(at(weirdView(r.state, 'w'), 'f3')).toBeNull();
  });

  it('trong 3 lượt Lượt Ma, nước thật và lá tính nước bị từ chối; lá không tính nước và đổi bài được', () => {
    const s = hands('k7/p7/8/8/8/8/8/4K1N1 w - - 0 1', []);
    const start = withHand(s, 'w', ['ghost', 'stun', 'expose', 'cool', 'cool'], { queue: ['supply', 'supply'] });
    const card = ok(start, { card: 'ghost', hand: 0 });
    // Lượt thứ nhất: đã đánh 1 lá, nước thật không được.
    expect(playAction(card.state, { from: 'e1', to: 'e2' })).toBeNull();
    const turn2 = ok(ok(card.state, { ghost: { from: 'g1', to: 'f3' } }).state, { from: 'a8', to: 'b8' }).state;
    expect(turn2.turn).toBe('w');
    expect(playAction(turn2, { from: 'e1', to: 'e2' })).toBeNull();
    expect(cardBlocked(turn2, 'stun')).toBe('hiddenActive');
    expect(playAction(turn2, { card: 'stun', hand: turn2.cards!.w.hand.indexOf('stun'), targets: ['a7'] })).toBeNull();
    // Đổi bài và lá không tính nước được, vẫn lượt Trắng.
    const swapped = ok(turn2, { swap: 'drop' }).state;
    expect(swapped.cards!.w.queue).toEqual([]);
    const exposed = ok(swapped, { card: 'expose', hand: swapped.cards!.w.hand.indexOf('expose'), targets: ['a7', 'b8'] }).state;
    expect(exposed.turn).toBe('w');
    expect(cardBlocked(exposed, 'cool')).toBe('turnCardUsed');
    const ended = ok(exposed, { ghost: null });
    expect(ended.state.turn).toBe('b');
    expect(ended.state.cards!.ghost).toEqual({ color: 'w', turns: 1, at: { g1: sq('f3') } });
    // Đối thủ không đi được nước giả.
    expect(playAction(ended.state, { ghost: null })).toBeNull();
  });

  it('hết lượt thứ 3: bóng giả còn suốt lượt đối thủ; đầu lượt kế của chủ ghostEnd liệt kê f3 → g1, ghost = null', () => {
    const s = hands('k7/7p/8/8/8/8/7P/4K1N1 w - - 0 1', ['ghost']);
    let r = ghosted(s, 'g1', 'f3');
    r = ok(r.state, { from: 'a8', to: 'b8' });
    r = ok(r.state, { ghost: null });
    r = ok(r.state, { from: 'b8', to: 'a8' });
    r = ok(r.state, { ghost: null });
    // Nước giả thứ 3 xong: Đen vẫn thấy bóng giả trong lượt của mình.
    expect(r.events.some((e) => e.type === 'ghostEnd')).toBe(false);
    expect(r.state.cards!.ghost).toEqual({ color: 'w', turns: 0, at: { g1: sq('f3') } });
    expect(r.state.turn).toBe('b');
    expect(at(weirdView(r.state, 'b'), 'f3')).toMatchObject({ id: 'g1' });
    expect(playAction(r.state, { ghost: null })).toBeNull();
    // Tới lượt Trắng: bóng giả trượt về.
    r = ok(r.state, { from: 'a8', to: 'b8' });
    expect(r.events).toContainEqual({ type: 'ghostEnd', color: 'w', pieces: [{ id: 'g1', from: 'f3', to: 'g1' }] });
    expect(r.state.cards!.ghost).toBeNull();
    expect(r.state.turn).toBe('w');
    const black = weirdView(r.state, 'b');
    expect(at(black, 'g1')).toMatchObject({ id: 'g1' });
    expect(at(black, 'f3')).toBeNull();
    // Chủ đi thật.
    expect(playAction(r.state, { ghost: null })).toBeNull();
    expect(ok(r.state, { from: 'g1', to: 'f3' }).state.turn).toBe('b');
  });

  it('Tốt đã đi giả không đi 2 ô từ vị trí giả', () => {
    const s = hands('k7/7p/8/8/8/8/4P3/4K3 w - - 0 1', ['ghost']);
    const first = ghosted(s, 'e2', 'e3');
    const turn2 = ok(first.state, { from: 'h7', to: 'h6' }).state;
    const moves = ghostMoves(turn2);
    expect(moves).toContainEqual({ from: 'e3', to: 'e4' });
    expect(moves).not.toContainEqual({ from: 'e3', to: 'e5' });
  });

  it('Xe đối thủ trượt qua vị trí thật g1: bị chặn, bóng giả f3 tan', () => {
    const s = hands('k7/7p/8/8/8/8/4K2P/6Nr w - - 0 1', ['ghost']);
    const r = ok(ghosted(s, 'g1', 'f3').state, { from: 'h1', to: 'c1' });
    expect(r.events).toContainEqual({ type: 'bump', piece: 'h1', at: 'h1', by: 'g1' });
    expect(r.events).toContainEqual({ type: 'ghostHit', piece: 'g1', square: 'f3' });
    expect(r.state.cards!.ghost!.at).toEqual({});
    const black = weirdView(r.state, 'b');
    expect(at(black, 'f3')).toBeNull();
    expect(at(black, 'g1')).toMatchObject({ id: 'g1', type: 'n' });
  });

  it('nước ability vào ô bóng giả (Jump qua bóng giả khác): ăn hụt, không bao giờ forbidden', () => {
    const s = withHand(withHand(setup('k7/7p/8/8/8/r7/7P/1N2K1N1 w - - 0 1', { a3: ['jump'] }), 'w', ['ghost']), 'b', []);
    let r = ghosted(s, 'b1', 'c3');
    r = ok(r.state, { from: 'h7', to: 'h6' });
    r = ok(r.state, { ghost: { from: 'g1', to: 'f3' } });
    const hit = playAction(r.state, { from: 'a3', to: 'f3', via: 'jump' });
    if (!hit || hit === 'forbidden') throw new Error(`jump: ${hit}`);
    expect(at(hit.state, 'f3')).toMatchObject({ id: 'a3', type: 'r', spent: ['jump'] });
    expect(at(hit.state, 'g1')).toMatchObject({ id: 'g1', type: 'n' });
    expect(hit.events).toContainEqual({ type: 'ghostHit', piece: 'g1', square: 'f3' });
    expect(hit.state.cards!.ghost!.at).toEqual({ b1: sq('c3') });
    expect(hit.state.turn).toBe('w');
  });

  it('ô giả có quân thật tới (Bash đẩy vào): bóng giả tan, không che quân thật', () => {
    const s = withHand(withHand(setup('k7/7p/8/5p2/5P2/8/7P/4K1N1 w - - 0 1', { f5: ['bash'] }), 'w', ['ghost']), 'b', []);
    const r = ok(ghosted(s, 'g1', 'f3').state, { from: 'f5', to: 'f4', via: 'bash' });
    expect(at(r.state, 'f3')).toMatchObject({ id: 'f4', type: 'p', color: 'w' });
    expect(r.events).toContainEqual({ type: 'ghostHit', piece: 'g1', square: 'f3' });
    expect(r.state.cards!.ghost!.at).toEqual({});
    const black = weirdView(r.state, 'b');
    expect(at(black, 'f3')).toMatchObject({ id: 'f4' });
    expect(at(black, 'g1')).toMatchObject({ id: 'g1' });
  });

  it('nước giả không được ăn, không được đứng chỗ chiếu Vua đối thủ', () => {
    // Mã g1: e2 được; f3 chiếu Vua e5; h3 là ăn Mã đen.
    const s = hands('8/8/8/4k3/8/7n/8/4K1N1 w - - 0 1', ['ghost']);
    const card = ok(s, { card: 'ghost', hand: 0 }).state;
    const moves = ghostMoves(card);
    expect(moves.filter((m) => m.from === 'g1')).toEqual([{ from: 'g1', to: 'e2' }]);
    // Vua không đi giả.
    expect(moves.some((m) => m.from === 'e1')).toBe(false);
    expect(playAction(card, { ghost: { from: 'g1', to: 'f3' } })).toBeNull();
    expect(playAction(card, { ghost: { from: 'g1', to: 'h3' } })).toBeNull();
    // Không phong cấp; quân đã đi giả đi tiếp từ vị trí giả.
    const promo = hands('k7/4P3/8/8/8/8/8/1R2K3 w - - 0 1', ['ghost']);
    const promoCard = ok(promo, { card: 'ghost', hand: 0 }).state;
    expect(ghostMoves(promoCard).some((m) => m.from === 'e7')).toBe(false);
    expect(ghostMoves(promoCard).some((m) => m.from === 'e1')).toBe(false);
    const again = ok(ok(ghosted(s, 'g1', 'e2').state, { from: 'e5', to: 'd5' }).state, { ghost: { from: 'e2', to: 'g3' } });
    expect(again.state.cards!.ghost!.at).toEqual({ g1: sq('g3') });
    // c3 chiếu Vua d5: không được.
    expect(ghostMoves(ok(ghosted(s, 'g1', 'e2').state, { from: 'e5', to: 'd5' }).state)).not.toContainEqual({ from: 'e2', to: 'c3' });
  });

  it('Đen ăn vào bóng giả ở f3: ăn hụt, Mã thật an toàn ở g1, ghostHit', () => {
    const s = hands('k7/8/8/8/4p3/8/8/4K1N1 w - - 0 1', ['ghost']);
    const r = ok(ghosted(s, 'g1', 'f3').state, { from: 'e4', to: 'f3' });
    expect(at(r.state, 'f3')).toMatchObject({ type: 'p', color: 'b' });
    expect(at(r.state, 'g1')).toMatchObject({ id: 'g1', type: 'n' });
    expect(r.events).toContainEqual({ type: 'ghostHit', piece: 'g1', square: 'f3' });
    expect(r.events.some((e) => e.type === 'capture')).toBe(false);
    expect(r.state.cards!.ghost).toEqual({ color: 'w', turns: 2, at: {} });
    expect(at(weirdView(r.state, 'b'), 'g1')).toMatchObject({ id: 'g1' });
    expect(r.state.turn).toBe('w');
  });

  it('Đen ăn vào g1 (vị trí thật) bằng nước ăn hợp lệ: Mã thật mất', () => {
    const s = hands('k5r1/8/8/8/8/8/4K3/6N1 w - - 0 1', ['ghost']);
    const before = ghosted(s, 'g1', 'f3').state;
    const r = ok(before, { from: 'g8', to: 'g1' });
    expect(at(r.state, 'g1')).toMatchObject({ type: 'r', color: 'b' });
    expect(r.events).toContainEqual(expect.objectContaining({ type: 'capture', target: 'g1', square: 'g1' }));
    expect(r.state.cards!.b.energy).toBe(before.cards!.b.energy + 3);
    // Quân mất thì bóng giả cũng mất; Lượt Ma vẫn chạy.
    expect(r.state.cards!.ghost).toEqual({ color: 'w', turns: 2, at: {} });
    expect(at(weirdView(r.state, 'b'), 'f3')).toBeNull();
  });

  it('Vua chủ bị chiếu giữa Lượt Ma: kết thúc sớm, chủ đi thật để giải chiếu', () => {
    const s = hands('r6k/8/8/8/8/8/8/4K1N1 w - - 0 1', ['ghost']);
    const r = ok(ghosted(s, 'g1', 'f3').state, { from: 'a8', to: 'a1' });
    expect(r.events).toContainEqual({ type: 'ghostEnd', color: 'w', pieces: [{ id: 'g1', from: 'f3', to: 'g1' }] });
    expect(r.state.cards!.ghost).toBeNull();
    expect(r.state.turn).toBe('w');
    expect(ok(r.state, { from: 'e1', to: 'e2' }).state.turn).toBe('b');
  });

  it('đang bị chiếu hoặc đang có hiệu ứng ẩn lớn: không đánh được Lượt Ma', () => {
    expect(cardBlocked(hands('4r2k/8/8/8/8/8/8/4K3 w - - 0 1', ['ghost']), 'ghost')).toBe('inCheck');
    expect(cardBlocked(hands('k7/7p/8/8/8/8/7P/4K1N1 w - - 0 1', ['ghost']), 'ghost')).toBeNull();
    // Lượt Ma của bên kia đang chạy.
    const s = hands('k7/7p/8/8/8/8/7P/4K1N1 w - - 0 1', ['ghost'], ['ghost']);
    const black = ghosted(s, 'g1', 'f3').state;
    expect(cardBlocked(black, 'ghost')).toBe('hiddenActive');
  });

  it('Choáng trúng bóng giả: không ai bị choáng, lá vẫn tính, bóng tan', () => {
    const s = hands('k7/p7/8/8/8/8/8/4K1N1 w - - 0 1', ['ghost'], ['stun']);
    const before = ghosted(s, 'g1', 'f3').state;
    expect(cardTargets(before, 'stun')).toContainEqual(['f3']);
    const r = ok(before, { card: 'stun', hand: 0, targets: ['f3'] });
    expect(r.events).toContainEqual({ type: 'ghostHit', piece: 'g1', square: 'f3' });
    expect(r.events.some((e) => e.type === 'stunned')).toBe(false);
    expect(r.state.board.every((p) => !p || p.stun === 0)).toBe(true);
    expect(r.state.cards!.b.played).toBe(before.cards!.b.played + 1);
    expect(r.state.cards!.ghost!.at).toEqual({});
    expect(r.state.turn).toBe('w');
  });

  it('Lộ Diện trúng bóng giả: bóng tan, không lộ gì của quân thật', () => {
    const s = setup('k7/p7/8/8/8/8/8/4K1N1 w - - 0 1', { g1: ['shield'] });
    const before = ghosted(withHand(withHand(s, 'w', ['ghost']), 'b', ['expose']), 'g1', 'f3').state;
    const r = ok(before, { card: 'expose', hand: 0, targets: ['e1', 'f3'] });
    expect(r.events).toContainEqual({ type: 'ghostHit', piece: 'g1', square: 'f3' });
    expect(r.events.filter((e) => e.type === 'expose')).toEqual([{ type: 'expose', piece: 'e1', square: 'e1', abilities: [] }]);
    expect(at(r.state, 'g1')!.shown).toEqual([]);
    expect(r.state.cards!.ghost!.at).toEqual({});
    expect(r.state.turn).toBe('b');
  });

  it('Trợ Quân vào ô trông trống nhưng là vị trí thật của quân Lượt Ma: không đặt được, lá vẫn tính', () => {
    const s = hands('k7/7p/5N2/8/8/8/7P/4K3 w - - 0 1', ['ghost'], ['reinforce']);
    const before = ghosted(s, 'f6', 'd5').state;
    expect(cardTargets(before, 'reinforce')).toContainEqual(['f6']);
    const r = ok(before, { card: 'reinforce', hand: 0, targets: ['f6'], piece: 'q' });
    expect(at(r.state, 'f6')).toMatchObject({ id: 'f6', type: 'n', color: 'w' });
    expect(r.state.cards!.b.played).toBe(before.cards!.b.played + 1);
  });

  it('góc nhìn của Đen hết nước mà luật thật còn nước: Lượt Ma kết thúc ngay, bóng giả trượt về', () => {
    // Bóng giả Xe ở b1 khống chế b8; Vua a8 trông như hết nước, thật thì Kb8 được.
    const s = hands('k7/p7/P7/8/8/8/7K/7R w - - 0 1', ['ghost']);
    const r = ghosted(s, 'h1', 'b1');
    expect(r.events).toContainEqual({ type: 'ghostEnd', color: 'w', pieces: [{ id: 'h1', from: 'b1', to: 'h1' }] });
    expect(r.state.cards!.ghost).toBeNull();
    expect(r.state.turn).toBe('b');
    expect(at(weirdView(r.state, 'b'), 'h1')).toMatchObject({ type: 'r' });
    expect(ok(r.state, { from: 'a8', to: 'b8' }).state.turn).toBe('w');
  });

  // Mã c6 thật giữ a7 và b8. Bóng a5 giữ b7, là ô an toàn duy nhất của Vua.
  const trapped = 'k7/8/2N5/8/8/8/7P/7K w - - 0 1';
  it('gỡ bóng nếu tất cả nước nhìn thấy đều bị cấm trên bàn thật', () => {
    const r = ghosted(hands(trapped, ['ghost']), 'c6', 'a5');
    expect(r.events.filter(e => e.type === 'ghostEnd')).toHaveLength(1);
    expect(r.state.cards!.ghost).toBeNull();
    expect(ok(r.state, { from: 'a8', to: 'b7' }).state.turn).toBe('w');
  });

  it('còn lá tính nước thì giữ bóng, kiểm tra lại sau khi đánh lá miễn phí', () => {
    const { state } = ghosted(hands(trapped, ['ghost'], ['stun', 'supply']), 'c6', 'a5');
    expect(state.cards!.ghost).not.toBeNull();
    expect(playAction(state, { from: 'a8', to: 'b8' })).toBe('forbidden');
    expect(playAction(state, { from: 'a8', to: 'a7' })).toBe('forbidden');
    const r = ok(state, { card: 'supply', hand: 1 });
    expect(r.state.cards!.ghost).toBeNull();
    expect(r.state.seen).toHaveLength(state.seen.length);
    expect(r.state.turn).toBe('b');
    expect(ok(r.state, { from: 'a8', to: 'b7' }).state.turn).toBe('w');
  });

  it('gỡ bóng sau khi đổi mất lá tính nước cuối cùng', () => {
    const before = withHand(hands(trapped, ['ghost']), 'b', ['stun'], { queue: ['supply'] });
    const { state } = ghosted(before, 'c6', 'a5');
    expect(state.cards!.ghost).not.toBeNull();
    const r = ok(state, { swap: 0 });
    expect(r.state.cards!.ghost).toBeNull();
    expect(r.state.turn).toBe('b');
    expect(r.events.map(e => e.type)).toEqual(['swap', 'ghostEnd']);
  });

  it('dựng lại ván giữa Lượt Ma từ danh sách hành động: cùng ghost.at và turns', () => {
    const LOADOUTS = { w: presetFor('w', PRESETS[0]), b: presetFor('b', PRESETS[0]) };
    const decks: Record<Color, readonly CardCode[]> = { w: TEST_DECK, b: TEST_DECK };
    const seed = Array.from({ length: 200 }, (_, i) => i + 1).find((n) =>
      newWeirdGame(LOADOUTS, { seed: n, decks }).cards!.w.hand.includes('ghost'),
    )!;
    const g = newWeirdGame(LOADOUTS, { seed, decks });
    const actions: WeirdAction[] = [
      { card: 'ghost', hand: g.cards!.w.hand.indexOf('ghost') },
      { ghost: { from: 'g1', to: 'f3' } },
      { from: 'e7', to: 'e5' },
      { ghost: { from: 'b1', to: 'c3' } },
    ];
    let state = g;
    for (const a of actions) state = ok(state, a).state;
    const replayed = replayWeird(LOADOUTS, actions, seed, decks);
    expect(replayed.state.cards!.ghost).toEqual({ color: 'w', turns: 1, at: { g1: sq('f3'), b1: sq('c3') } });
    expect(replayed.state.cards).toEqual(state.cards);
    expect(replayed.state.seen).toEqual(state.seen);
    const black = weirdView(replayed.state, 'b');
    expect(at(black, 'c3')).toMatchObject({ id: 'b1' });
    expect(at(black, 'b1')).toBeNull();
  });
});
