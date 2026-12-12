import { describe, expect, it } from 'vitest';
import { nameOf, parseSquare, type WeirdState } from '../../board';
import { legalMoves, playAction, type Played, viewMoves, type WeirdAction, weirdInCheck, withSeen } from '../../game';
import { at, setup, withWeather } from '../../test-utils';
import { weirdView } from '../../view';
import { cardTargets } from '../play';
import { withHand } from '../test-utils';

const sq = (name: string) => parseSquare(name)!;
const ok = (state: WeirdState, action: WeirdAction): Played => {
  const r = playAction(state, action);
  if (!r || r === 'forbidden') throw new Error(`không làm được: ${JSON.stringify(action)} → ${r}`);
  return r;
};
/** Đi lần lượt các nước from-to, trả về kết quả nước cuối. */
const walk = (state: WeirdState, moves: string[]): Played => {
  let last: Played | null = null;
  for (const m of moves) {
    last = ok(last?.state ?? state, { from: m.slice(0, 2), to: m.slice(2, 4) });
  }
  return last!;
};
const targetsOf = (state: WeirdState) => cardTargets(state, 'reinforce').map((t) => t[0]);
const FEN = 'k7/p7/8/8/8/8/7P/4K3 w - - 0 1';

describe('Trợ Quân', () => {
  it('đặt Hậu ở d3: chờ 5 lượt, đối thủ thấy Tốt không có số chờ, chủ thấy Hậu', () => {
    const s = withHand(setup(FEN), 'w', ['reinforce']);
    const r = ok(s, { card: 'reinforce', hand: 0, targets: ['d3'], piece: 'q' });
    expect(r.state.turn).toBe('b');
    expect(at(r.state, 'd3')).toMatchObject({ id: 'Rw1', color: 'w', type: 'q', masked: true, wait: 5, abilities: [], moved: true });
    // Đối thủ thấy Tốt đang chờ, số chờ cố định 1 (thật là 5).
    expect(at(weirdView(r.state, 'b'), 'd3')).toMatchObject({ id: 'Rw1', type: 'p', wait: 1, masked: true });
    expect(at(weirdView(r.state, 'w'), 'd3')).toMatchObject({ type: 'q', wait: 5, masked: true });
  });

  it('Hậu đang chờ không chiếu Vua dù đứng trên đường chéo', () => {
    const s = withHand(setup('8/p6k/8/8/8/8/7P/4K3 w - - 0 1'), 'w', ['reinforce']);
    expect(targetsOf(s)).toContain('d3');
    const r = ok(s, { card: 'reinforce', hand: 0, targets: ['d3'], piece: 'q' });
    expect(weirdInCheck(r.state)).toBe(false);
  });

  it('góc nhìn đối thủ: quân giả dạng không chiếu, Vua đi được vào ô chéo trước nó', () => {
    // Đen đặt Hậu ở e6; Vua Trắng d4 lên d5 (ô chéo trước "Tốt" e6) theo góc nhìn của Trắng.
    const s = withHand(setup('k7/p7/8/8/3K4/8/7P/8 b - - 0 1'), 'b', ['reinforce']);
    const placed = ok(s, { card: 'reinforce', hand: 0, targets: ['e6'], piece: 'q' }).state;
    expect(placed.turn).toBe('w');
    expect(at(weirdView(placed, 'w'), 'e6')).toMatchObject({ type: 'p', wait: 1, masked: true });
    expect(viewMoves(placed).some((m) => nameOf(m.from) === 'd4' && nameOf(m.to) === 'd5')).toBe(true);
    const moved = ok(placed, { from: 'd4', to: 'd5' }).state;
    // Vua Trắng ở d5, chéo trước "Tốt" e6: đặt lượt về Trắng để xét chiếu trong góc nhìn của Trắng.
    const whiteTurn = { ...moved, turn: 'w' as const };
    expect(weirdInCheck(weirdView(whiteTurn, 'w'))).toBe(false);
  });

  it('sau 5 lượt của chủ: hiện Hậu cho cả hai bên, có sự kiện reveal, đi được', () => {
    const s = withHand(setup(FEN), 'w', ['reinforce']);
    const placed = ok(s, { card: 'reinforce', hand: 0, targets: ['d3'], piece: 'q' }).state;
    const four = walk(placed, ['a8b8', 'h2h3', 'b8a8', 'h3h4', 'a8b8', 'h4h5', 'b8a8', 'h5h6', 'a8b8']).state;
    expect(at(four, 'd3')).toMatchObject({ masked: true, wait: 1 });
    expect(legalMoves(four).some((m) => nameOf(m.from) === 'd3')).toBe(false);
    const fifth = ok(four, { from: 'e1', to: 'f1' });
    expect(fifth.events).toContainEqual({ type: 'reveal', piece: 'Rw1', square: 'd3', as: 'q' });
    const piece = at(fifth.state, 'd3')!;
    expect(piece).toMatchObject({ type: 'q', wait: 0 });
    expect(piece.masked).toBeUndefined();
    expect(at(weirdView(fifth.state, 'b'), 'd3')).toMatchObject({ type: 'q' });
    const next = ok(fifth.state, { from: 'b8', to: 'a8' });
    expect(ok(next.state, { from: 'd3', to: 'd7' }).events).toContainEqual(expect.objectContaining({ type: 'move', piece: 'Rw1' }));
  });

  it('bị ăn khi đang giả dạng: sự kiện capture có revealed q, bên ăn được 1 điểm', () => {
    const s = withHand(setup('k2r4/p7/8/8/8/8/7P/4K3 w - - 0 1'), 'w', ['reinforce']);
    const placed = ok(s, { card: 'reinforce', hand: 0, targets: ['d3'], piece: 'q' }).state;
    const energy = placed.cards!.b.energy;
    const r = ok(placed, { from: 'd8', to: 'd3' });
    expect(r.events).toContainEqual({ type: 'capture', piece: 'd8', target: 'Rw1', square: 'd3', revealed: 'q' });
    expect(r.state.cards!.b.energy).toBe(energy + 2);
  });

  it('không đặt Tốt ở hàng 1, không đặt vào ô thời tiết hay ô đang báo trước, không đặt ngoài 3 hàng', () => {
    const plain = withHand(setup(FEN), 'w', ['reinforce']);
    const squares = targetsOf(plain);
    expect(squares).toContain('a1');
    expect(squares).not.toContain('e1'); // ô có quân
    expect(squares).not.toContain('d4'); // ngoài 3 hàng
    expect(squares).toHaveLength(24 - 2);
    expect(playAction(plain, { card: 'reinforce', hand: 0, targets: ['a1'], piece: 'p' })).toBeNull();
    expect(playAction(plain, { card: 'reinforce', hand: 0, targets: ['a1'] })).toBeNull();
    expect(playAction(plain, { card: 'reinforce', hand: 0, targets: ['a1'], piece: 'k' as 'q' })).toBeNull();
    expect(playAction(plain, { card: 'reinforce', hand: 0, targets: ['d4'], piece: 'n' })).toBeNull();
    expect(ok(plain, { card: 'reinforce', hand: 0, targets: ['a1'], piece: 'n' }).state.turn).toBe('b');

    const weather = withHand(
      withWeather(setup(FEN), {
        kind: 'ice',
        next: 99,
        tiles: [{ skill: 'wall', squares: [sq('a3')], left: 3 }],
        plan: { skill: 'wall', at: 99, squares: [sq('b3')] },
        pending: { skill: 'chill', at: 99, squares: [sq('c3')] },
      }),
      'w',
      ['reinforce'],
    );
    const left = targetsOf(weather);
    expect(left).not.toContain('a3');
    expect(left).not.toContain('b3');
    expect(left).not.toContain('c3');
    expect(left).toContain('d3');

    const black = withHand(setup('k7/p7/8/8/8/8/7P/4K3 b - - 0 1'), 'b', ['reinforce']);
    expect(targetsOf(black)).toContain('b8');
    expect(targetsOf(black)).not.toContain('b3');
    expect(playAction(black, { card: 'reinforce', hand: 0, targets: ['b8'], piece: 'p' })).toBeNull();
    expect(at(ok(black, { card: 'reinforce', hand: 0, targets: ['b8'], piece: 'r' }).state, 'b8')).toMatchObject({ id: 'Rb1', wait: 3 });
  });

  it('Tốt đặt ở hàng 2 còn quyền đi 2 ô', () => {
    const s = withHand(setup(FEN), 'w', ['reinforce']);
    const placed = ok(s, { card: 'reinforce', hand: 0, targets: ['c2'], piece: 'p' }).state;
    expect(at(placed, 'c2')).toMatchObject({ type: 'p', moved: false, wait: 1, masked: true });
    const revealed = walk(placed, ['a8b8', 'h2h3']);
    expect(revealed.events).toContainEqual({ type: 'reveal', piece: 'Rw1', square: 'c2', as: 'p' });
    const after = ok(revealed.state, { from: 'b8', to: 'a8' }).state;
    expect(legalMoves(after)).toContainEqual({ from: sq('c2'), to: sq('c4'), kind: 'double' });
  });

  it('Lộ Diện trúng quân giả dạng: cả hai bên thấy loại thật và số chờ; vẫn chờ', () => {
    const s = withHand(setup(FEN), 'w', ['reinforce']);
    const placed = ok(s, { card: 'reinforce', hand: 0, targets: ['d3'], piece: 'q' }).state;
    const r = ok(withHand(placed, 'b', ['expose']), { card: 'expose', hand: 0, targets: ['e1', 'd3'] });
    expect(at(r.state, 'd3')).toMatchObject({ type: 'q', masked: true, known: true, wait: 5 });
    expect(at(weirdView(r.state, 'b'), 'd3')).toMatchObject({ type: 'q', wait: 5, masked: true });
    // known nằm trong khoá thế cờ.
    const { seen: _seen, ...rest } = r.state;
    const unknown = withSeen({ ...rest, board: rest.board.map((p) => (p?.known ? { ...p, known: undefined } : p)) });
    expect(unknown.seen.at(-1)).not.toBe(r.state.seen.at(-1));
    // Vẫn đứng yên: không đi, không chiếu.
    expect(legalMoves({ ...r.state, turn: 'w' }).some((m) => nameOf(m.from) === 'd3')).toBe(false);
  });

  it('Choáng trúng quân giả dạng: choáng thật', () => {
    const s = withHand(setup(FEN), 'w', ['reinforce']);
    const placed = ok(s, { card: 'reinforce', hand: 0, targets: ['d3'], piece: 'q' }).state;
    const r = ok(withHand(placed, 'b', ['stun']), { card: 'stun', hand: 0, targets: ['d3'] });
    expect(r.events).toContainEqual({ type: 'stunned', piece: 'Rw1', turns: 1 });
    expect(at(r.state, 'd3')).toMatchObject({ id: 'Rw1', stun: 1 });
  });
});
