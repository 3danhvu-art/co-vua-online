import { describe, expect, it } from 'vitest';
import { nameOf, parseSquare, type WeirdState } from '../../board';
import { legalMoves, playAction, type Played, viewMoves, type WeirdAction, weirdInCheck, weirdTargets, withSeen } from '../../game';
import { at, setup, withWeather } from '../../test-utils';
import { weirdView } from '../../view';
import { cardTargets } from '../play';
import { withCards, withHand as fixtureHand } from '../test-utils';

// Pin the historical behaviors to v2; v3 has its own regression suite.
const withHand = (state: WeirdState, ...args: Parameters<typeof fixtureHand> extends [WeirdState, ...infer T] ? T : never) =>
  fixtureHand(withCards(state, (cards) => ({ ...cards, rules: 2 })), ...args);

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

const place = (state: WeirdState, targets: string[], piece: 'p' | 'n' | 'b' | 'r' | 'q', fake?: { from: string; to: string }): Played =>
  ok(ok(state, { card: 'reinforce', hand: 0, targets, piece }).state, { ghost: fake ?? null });

describe('Trợ Quân', () => {
  it('đặt Hậu ở d3: chờ 8 lượt, vào ngay lượt 1 đi giả; đối thủ thấy Tốt không có số chờ, chủ thấy Hậu', () => {
    const s = withHand(setup(FEN), 'w', ['reinforce']);
    const cast = ok(s, { card: 'reinforce', hand: 0, targets: ['d3'], piece: 'q' });
    expect(cast.state.turn).toBe('w');
    expect(cast.state.cards!.ghost).toEqual({ color: 'w', turns: 8, at: {}, pieceId: 'Rw1' });
    expect(at(cast.state, 'd3')).toMatchObject({ id: 'Rw1', color: 'w', type: 'q', masked: true, wait: 8, abilities: [], moved: true });

    const r = ok(cast.state, { ghost: null });
    expect(r.state.turn).toBe('b');
    expect(r.state.cards!.ghost).toEqual({ color: 'w', turns: 7, at: {}, pieceId: 'Rw1' });
    expect(at(r.state, 'd3')).toMatchObject({ id: 'Rw1', color: 'w', type: 'q', masked: true, wait: 7 });
    // Đối thủ thấy Tốt đang chờ, số chờ cố định 1 (thật là 7).
    expect(at(weirdView(r.state, 'b'), 'd3')).toMatchObject({ id: 'Rw1', type: 'p', wait: 1, masked: true });
    expect(at(weirdView(r.state, 'w'), 'd3')).toMatchObject({ type: 'q', wait: 7, masked: true });
  });

  it('Hậu đang chờ không chiếu Vua dù đứng trên đường chéo', () => {
    const s = withHand(setup('8/p6k/8/8/8/8/7P/4K3 w - - 0 1'), 'w', ['reinforce']);
    expect(targetsOf(s)).toContain('d3');
    const r = place(s, ['d3'], 'q');
    expect(weirdInCheck(r.state)).toBe(false);
  });

  it('góc nhìn đối thủ: quân giả dạng không chiếu, Vua đi được vào ô chéo trước nó', () => {
    // Đen đặt Hậu ở e6; Vua Trắng d4 lên d5 (ô chéo trước "Tốt" e6) theo góc nhìn của Trắng.
    const s = withHand(setup('k7/p7/8/8/3K4/8/7P/8 b - - 0 1'), 'b', ['reinforce']);
    const placed = place(s, ['e6'], 'q').state;
    expect(placed.turn).toBe('w');
    expect(at(weirdView(placed, 'w'), 'e6')).toMatchObject({ type: 'p', wait: 1, masked: true });
    expect(viewMoves(placed).some((m) => nameOf(m.from) === 'd4' && nameOf(m.to) === 'd5')).toBe(true);
    const moved = ok(placed, { from: 'd4', to: 'd5' }).state;
    const whiteTurn = { ...moved, turn: 'w' as const };
    expect(weirdInCheck(weirdView(whiteTurn, 'w'))).toBe(false);
  });

  it('thời gian chờ theo loại quân: Tốt 1, Mã 3, Tượng 5, Xe 5, Hậu 8; hết chờ hiện loại thật và đi được', () => {
    // Mã: chờ 3 lượt (lượt 1 đặt + giả, lượt 2 giả, lượt 3 giả → hiện Mã).
    const s = withHand(setup(FEN), 'w', ['reinforce']);
    let cur = place(s, ['d3'], 'n').state; // xong lượt 1, wait 2
    expect(at(cur, 'd3')).toMatchObject({ masked: true, wait: 2 });
    cur = ok(cur, { from: 'a8', to: 'b8' }).state;
    expect(legalMoves(cur).filter((m) => m.from === sq('d3'))).toEqual([]); // quân chờ đứng yên
    expect(weirdTargets(cur, 'e1')).toEqual([]); // đang trong pha đi giả: không đi nước thật được
    expect(playAction(cur, { from: 'e1', to: 'f1' })).toBeNull();
    cur = ok(cur, { ghost: null }).state; // xong lượt 2, wait 1
    expect(at(cur, 'd3')).toMatchObject({ masked: true, wait: 1 });
    cur = ok(cur, { from: 'b8', to: 'a8' }).state;
    const third = ok(cur, { ghost: null }); // xong lượt 3: wait 0 → reveal
    expect(third.events).toContainEqual({ type: 'reveal', piece: 'Rw1', square: 'd3', as: 'n' });
    const piece = at(third.state, 'd3')!;
    expect(piece).toMatchObject({ type: 'n', wait: 0 });
    expect(piece.masked).toBeUndefined();
    expect(at(weirdView(third.state, 'b'), 'd3')).toMatchObject({ type: 'n' });
    // Sau lượt của Đen, sang lượt Trắng thì ghostEnd và Mã d3 đi thật được.
    const next = ok(third.state, { from: 'a8', to: 'b8' }).state;
    expect(next.cards!.ghost).toBeNull();
    expect(ok(next, { from: 'd3', to: 'e5' }).events).toContainEqual(expect.objectContaining({ type: 'move', piece: 'Rw1' }));

    // Kiểm tra số lượt chờ của các loại quân còn lại: Tốt 1, Tượng 5, Xe 5, Hậu 8.
    const checkWait = (kind: 'p' | 'n' | 'b' | 'r' | 'q', sqName: string, expected: number) => {
      const cast = ok(withHand(setup(FEN), 'w', ['reinforce']), { card: 'reinforce', hand: 0, targets: [sqName], piece: kind }).state;
      expect(at(cast, sqName)!.wait).toBe(expected);
    };
    checkWait('p', 'c2', 1);
    checkWait('n', 'c2', 3);
    checkWait('b', 'c2', 5);
    checkWait('r', 'c2', 5);
    checkWait('q', 'c2', 8);
  });

  it('bị ăn khi đang giả dạng: sự kiện capture có revealed q, bên ăn được 1 điểm, pha đi giả kết thúc ngay', () => {
    const s = withHand(setup('k2r4/p7/8/8/8/8/7P/4K3 w - - 0 1'), 'w', ['reinforce']);
    const placed = place(s, ['d3'], 'q').state;
    const energy = placed.cards!.b.energy;
    const r = ok(placed, { from: 'd8', to: 'd3' });
    expect(r.events).toContainEqual({ type: 'capture', piece: 'd8', target: 'Rw1', square: 'd3', revealed: 'q' });
    expect(r.events).toContainEqual({ type: 'ghostEnd', color: 'w', pieces: [] });
    expect(r.state.cards!.b.energy).toBe(energy + 2);
    expect(r.state.cards!.ghost).toBeNull();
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
    expect(place(plain, ['a1'], 'n').state.turn).toBe('b');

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
    expect(at(place(black, ['b8'], 'r').state, 'b8')).toMatchObject({ id: 'Rb1', wait: 4 });
  });

  it('Tốt đặt ở hàng 2 chờ 1 lượt (ngay lượt đặt), hết lượt đó hiện Tốt và còn quyền đi 2 ô', () => {
    const s = withHand(setup(FEN), 'w', ['reinforce']);
    const cast = ok(s, { card: 'reinforce', hand: 0, targets: ['c2'], piece: 'p' }).state;
    expect(at(cast, 'c2')).toMatchObject({ type: 'p', moved: false, wait: 1, masked: true });
    const revealed = ok(cast, { ghost: null });
    expect(revealed.events).toContainEqual({ type: 'reveal', piece: 'Rw1', square: 'c2', as: 'p' });
    const after = ok(revealed.state, { from: 'a8', to: 'b8' }).state;
    expect(after.cards!.ghost).toBeNull();
    expect(legalMoves(after)).toContainEqual({ from: sq('c2'), to: sq('c4'), kind: 'double' });
  });

  it('Lộ Diện trúng quân giả dạng: cả hai bên thấy loại thật và số chờ; vẫn chờ', () => {
    const s = withHand(setup(FEN), 'w', ['reinforce']);
    const placed = place(s, ['d3'], 'q').state;
    const r = ok(withHand(placed, 'b', ['expose']), { card: 'expose', hand: 0, targets: ['e1', 'd3'] });
    expect(at(r.state, 'd3')).toMatchObject({ type: 'q', masked: true, known: true, wait: 7 });
    expect(at(weirdView(r.state, 'b'), 'd3')).toMatchObject({ type: 'q', wait: 7, masked: true });
    // known nằm trong khoá thế cờ.
    const { seen: _seen, ...rest } = r.state;
    const unknown = withSeen({ ...rest, board: rest.board.map((p) => (p?.known ? { ...p, known: undefined } : p)) });
    expect(unknown.seen.at(-1)).not.toBe(r.state.seen.at(-1));
    // Vẫn đứng yên: không đi, không chiếu.
    expect(legalMoves({ ...r.state, turn: 'w' }).some((m) => nameOf(m.from) === 'd3')).toBe(false);
  });

  it('Choáng trúng quân giả dạng: choáng thật 2 lượt', () => {
    const s = withHand(setup(FEN), 'w', ['reinforce']);
    const placed = place(s, ['d3'], 'q').state;
    const r = ok(withHand(placed, 'b', ['stun']), { card: 'stun', hand: 0, targets: ['d3'] });
    expect(r.events).toContainEqual({ type: 'stunned', piece: 'Rw1', turns: 2 });
    expect(at(r.state, 'd3')).toMatchObject({ id: 'Rw1', stun: 2 });
  });
});
