import { describe, expect, it } from 'vitest';
import { nameOf, parseSquare, type WeirdState } from '../board';
import { legalMoves, playWeird, type Played, weirdCanPass, weirdStatus } from '../game';
import { at, setup, withWeather } from '../test-utils';
import { advanceWeather } from './advance';
import type { MoveKind } from '../moves';
import type { Weather } from './types';

const sq = (name: string) => parseSquare(name)!;
const play = (s: WeirdState, from: string, to: string, via?: MoveKind) => {
  const r = playWeird(s, { from, to, via });
  if (!r || r === 'forbidden') throw new Error(`nước sai ${from}-${to}: ${r}`);
  return r;
};
const tick = (s: WeirdState) => advanceWeather(s);

describe('advanceWeather: lịch', () => {
  it('đợt bắt đầu đúng ply next, kỹ năng 2 sau 1–4 nước, hết đợt hẹn 14–21 nước', () => {
    let s = withWeather(setup('k7/8/8/p7/P7/8/8/7K w - - 0 1'), { kind: 'ice', next: 1, rng: 7 });
    const r = play(s, 'h1', 'h2');
    expect(r.events.filter((e) => e.type === 'wave')).toEqual([{ type: 'wave', phase: 'start', kind: 'ice' }]);
    const w1 = r.state.weather!;
    expect(w1.tiles).toHaveLength(1);
    expect(['wall', 'chill']).toContain(w1.tiles[0].skill);
    expect(w1.pending!.at).toBeGreaterThanOrEqual(2);
    expect(w1.pending!.at).toBeLessThanOrEqual(5);
    const second = w1.pending!;
    s = r.state;
    let i = 0;
    let ended: Weather | null = null;
    // Vua đi qua lại tới khi hết đợt (tránh ô tường nhờ thử các ô kề).
    while (!ended && i < 30) {
      const legal = legalMoves(s).filter((m) => m.kind !== 'pass');
      const m = legal[i % legal.length] ?? legalMoves(s)[0];
      const res = playWeird(s, { from: nameOf(m.from), to: nameOf(m.to) }) as Played;
      i++;
      if (res.state.weather!.ply === second.at) {
        expect(res.events).toContainEqual(expect.objectContaining({ type: 'skill', skill: second.skill }));
        expect(res.state.weather!.pending).toBeNull();
      }
      if (res.events.some((e) => e.type === 'wave' && e.phase === 'end')) ended = res.state.weather!;
      s = res.state;
    }
    expect(ended).not.toBeNull();
    expect(ended!.tiles).toEqual([]);
    expect(ended!.next! - ended!.ply).toBeGreaterThanOrEqual(14);
    expect(ended!.next! - ended!.ply).toBeLessThanOrEqual(21);
  });
  it('nước thêm của Force Castle không đổi ply', () => {
    const s = withWeather(setup('k7/8/8/8/8/8/8/4K2R w K - 0 1', { e1: ['castle'], h1: ['castle'] }), { kind: 'ice', next: 50 });
    const r = playWeird(s, { from: 'e1', to: 'g1', via: 'forceCastle' }) as Played;
    expect(r.state.extra).not.toBeNull();
    expect(r.state.weather!.ply).toBe(0);
    const r2 = playWeird(r.state, { from: 'f1', to: 'f1' }) as Played;
    expect(r2.state.weather!.ply).toBe(1);
  });
});

describe('cháy bỏng', () => {
  it('Thảm Lửa: +1 mỗi lượt đứng trên, −1 khi rời, chết ở 5', () => {
    const s = withWeather(setup('k7/8/8/8/8/8/R7/1N5K w - - 7 1', {}, { a2: { burn: 4 }, b1: { burn: 2 } }), {
      kind: 'lava',
      next: 99,
      tiles: [{ skill: 'carpet', squares: [sq('a2')], left: 6 }],
    });
    const r = tick(s);
    expect(at(r.state as WeirdState, 'a2')).toBeNull();
    expect(r.state.weather!.burned).toBe(1);
    expect(r.events).toContainEqual({ type: 'burned', piece: 'a2', square: 'a2' });
    expect(r.state.halfmove).toBe(0);
    expect(at(r.state as WeirdState, 'b1')!.burn).toBe(1);
  });
  it('chuyển cháy khi ăn: max(N−2, 1)', () => {
    const base = (n: number) =>
      withWeather(setup('k7/8/8/3p4/8/8/8/3R3K w - - 0 1', {}, { d5: { burn: n } }), { kind: 'lava', next: 99 });
    expect(at(play(base(1), 'd1', 'd5').state, 'd5')!.burn).toBe(1);
    expect(at(play(base(4), 'd1', 'd5').state, 'd5')!.burn).toBe(2);
    expect(at(play(base(0), 'd1', 'd5').state, 'd5')!.burn).toBe(0);
    const bash = withWeather(setup('k7/8/8/8/3p4/3R4/8/7K w - - 0 1', { d3: ['bash'] }, { d4: { burn: 4 } }), { kind: 'lava', next: 99 });
    const r = play(bash, 'd3', 'd4', 'bash');
    expect(at(r.state, 'd4')!.burn).toBe(0);
  });
  it('Vua ăn quân đang cháy đạt 5 → thua ngay, nước vẫn hợp lệ', () => {
    const s = withWeather(setup('k7/8/8/8/8/8/4p3/4K3 w - - 0 1', {}, { e1: { burn: 4 }, e2: { burn: 1 } }), { kind: 'lava', next: 99 });
    const r = playWeird(s, { from: 'e1', to: 'e2' });
    expect(r).not.toBeNull();
    expect(r).not.toBe('forbidden');
    expect(weirdStatus((r as Played).state)).toEqual({ over: true, winner: 'b', reason: 'burned' });
  });
  it('quân ăn cháy chết làm lộ Vua mình → nước không hợp lệ', () => {
    const pinned = withWeather(setup('4r2k/8/8/8/8/8/4R2p/4K3 w - - 0 1', {}, { e2: { burn: 4 }, h2: { burn: 4 } }), { kind: 'lava', next: 99 });
    expect(legalMoves(pinned).some((m) => m.from === sq('e2') && m.to === sq('h2'))).toBe(false);
  });
});

describe('Sụp Đổ', () => {
  it('Vua đi vào hố → thua', () => {
    const s = withWeather(setup('k7/8/8/p7/P7/8/8/4K3 w - - 0 1'), { kind: 'disaster', next: 99, tiles: [{ skill: 'collapse', squares: [sq('d1')], left: 6 }] });
    expect(weirdStatus(play(s, 'e1', 'd1').state)).toEqual({ over: true, winner: 'b', reason: 'fell' });
  });
  it('quân đứng trên ô lúc sụp rơi, đi vào hố rơi, đường chiếu xuyên hố, hố lấp sau 6 nước', () => {
    // Bốc ô bằng rng: tìm hạt giống làm collapse trúng a2.
    const base = setup('k7/8/8/8/8/8/R7/7K b - - 0 1');
    let seed = 1;
    for (; seed < 5000; seed++) {
      const s = withWeather(base, { kind: 'disaster', rng: seed, pending: { skill: 'collapse', at: 1, squares: [] } });
      if (tick(s).events.some((e) => e.type === 'skill' && e.squares.includes('a2'))) break;
    }
    const s = withWeather(base, { kind: 'disaster', rng: seed, pending: { skill: 'collapse', at: 1, squares: [] } });
    const r = tick(s);
    expect(at(r.state as WeirdState, 'a2')).toBeNull();
    expect(r.events).toContainEqual({ type: 'fell', piece: 'a2', square: 'a2' });
    expect(r.state.weather!.fallen).toBe(1);
    // Đi vào hố → rơi; đường chiếu xuyên hố.
    const h = withWeather(setup('k7/8/8/8/8/8/8/R6K w - - 0 1'), { kind: 'disaster', next: 99, tiles: [{ skill: 'collapse', squares: [sq('a4')], left: 6 }] });
    expect(legalMoves(h).some((m) => m.from === sq('a1') && m.to === sq('a7'))).toBe(true);
    const fell = play(h, 'a1', 'a4');
    expect(at(fell.state, 'a4')).toBeNull();
    expect(fell.events).toContainEqual({ type: 'fell', piece: 'a1', square: 'a4' });
    // Hố lấp sau 6 nước.
    let t = withWeather(setup('k7/8/8/8/8/8/8/7K w - - 0 1'), { kind: 'disaster', next: 99, tiles: [{ skill: 'collapse', squares: [sq('d4')], left: 6 }] });
    for (let i = 0; i < 5; i++) t = { ...(tick(t).state as WeirdState), seen: [], turn: i % 2 ? 'w' : 'b' };
    expect(t.weather!.tiles).toHaveLength(1);
    expect(tick(t).state.weather!.tiles).toHaveLength(0);
  });
});

describe('khống chế', () => {
  it('Đá Lửa: choáng 2 lượt của quân, +2 cháy', () => {
    const base = setup('k7/8/8/8/8/8/r7/7K w - - 0 1');
    let seed = 1;
    const mk = (rng: number) => withWeather(base, { kind: 'lava', rng, next: 1 });
    for (; seed < 5000; seed++) {
      const r = playWeird(mk(seed), { from: 'h1', to: 'g1' }) as Played;
      if (r.events.some((e) => e.type === 'skill' && e.skill === 'rock' && e.squares.includes('a2'))) break;
    }
    const first = play(mk(seed), 'h1', 'g1');
    expect(first.events).toContainEqual({ type: 'burn', piece: 'a2', stacks: 2 });
    let s = first.state;
    const r0 = (x: WeirdState) => at(x, 'a2')!.burn;
    // Quân Đen (bên sắp đi) trúng đá: giữ đủ +2, bước 6 không giảm trong cùng nhịp.
    expect(r0(s)).toBe(2);
    expect(at(s, 'a2')!.stun).toBe(2);
    const blackRook = () => legalMoves(s).some((m) => m.from === sq('a2'));
    expect(blackRook()).toBe(false);
    s = play(s, 'a8', 'b8').state;
    s = play(s, 'g1', 'h1').state;
    expect(blackRook()).toBe(false);
    s = play(s, 'b8', 'a8').state;
    s = play(s, 'h1', 'g1').state;
    expect(blackRook()).toBe(true);
  });
  it('Đá Lửa trúng quân bên vừa đi: +2, không bị giảm trong nhịp', () => {
    const base = setup('k7/8/8/8/8/8/R7/7K b - - 0 1');
    const mk = (rng: number) => withWeather(base, { kind: 'lava', rng, pending: { skill: 'rock', at: 1, squares: [] } });
    let seed = 1;
    while (!tick(mk(seed)).events.some((e) => e.type === 'skill' && e.squares.includes('a2'))) seed++;
    expect(at(tick(mk(seed)).state as WeirdState, 'a2')).toMatchObject({ burn: 2, stun: 2 });
  });
  it('quân đóng băng miễn Đá Lửa, Động Đất và nhịp cháy', () => {
    const wall = { skill: 'wall' as const, squares: [sq('a2')], left: 6 };
    const base = setup('k7/8/8/8/8/8/r7/7K w - - 0 1', {}, { a2: { burn: 3 } });
    // Đá Lửa: tìm hạt giống trúng a2.
    const mk = (rng: number) => withWeather(base, { kind: 'lava', rng, pending: { skill: 'rock', at: 1, squares: [] }, tiles: [wall] });
    let seed = 1;
    while (!tick(mk(seed)).events.some((e) => e.type === 'skill' && e.squares.includes('a2'))) seed++;
    const rocked = tick(mk(seed));
    expect(at(rocked.state as WeirdState, 'a2')).toMatchObject({ burn: 3, stun: 0 });
    expect(rocked.events.some((e) => e.type === 'stunned' || e.type === 'burn')).toBe(false);
    // Động Đất và nhịp cháy trước lượt Đen.
    const blackTurn = setup('k7/8/8/8/8/8/r7/7K b - - 0 1', {}, { a2: { burn: 3 } });
    const quake = withWeather(blackTurn, { kind: 'disaster', next: 99, tiles: [wall, { skill: 'quake', squares: [sq('a2')], left: 4 }] });
    expect(at(tick(quake).state as WeirdState, 'a2')).toMatchObject({ burn: 3, stun: 0, weak: 0 });
    const carpet = withWeather(blackTurn, { kind: 'lava', next: 99, tiles: [wall, { skill: 'carpet', squares: [sq('a2')], left: 6 }] });
    expect(at(tick(carpet).state as WeirdState, 'a2')!.burn).toBe(3);
  });
  it('Động Đất: choáng lượt này, suy yếu lượt sau', () => {
    const s = withWeather(setup('k7/8/8/8/8/8/8/R6K w - - 0 1'), { kind: 'disaster', next: 99, tiles: [{ skill: 'quake', squares: [sq('a1')], left: 4 }] });
    const r = tick(s);
    const rook = at(r.state as WeirdState, 'a1')!;
    expect(rook.stun).toBe(1);
    expect(rook.weak).toBe(2);
    expect(r.events).toContainEqual({ type: 'stunned', piece: 'a1', turns: 1 });
    const w = r.state as WeirdState;
    expect(legalMoves(w).some((m) => m.from === sq('a1'))).toBe(false);
    const decayed = tick({ ...w, turn: 'b', weather: { ...w.weather!, tiles: [] } } as WeirdState);
    expect(at(decayed.state as WeirdState, 'a1')).toMatchObject({ stun: 0, weak: 1 });
  });
  it('bỏ lượt khi bị khống chế hết mà không bị chiếu', () => {
    const s = withWeather(setup('k7/2Q5/1Q6/8/8/8/r7/7K b - - 0 1', {}, { a2: { stun: 1 } }), { kind: 'lava', next: 99 });
    expect(legalMoves(s)).toEqual([{ from: sq('a8'), to: sq('a8'), kind: 'pass' }]);
    expect(weirdStatus(s).over).toBe(false);
    expect(weirdCanPass(s)).toBe(true);
    const r = play(s, 'a8', 'a8');
    expect(r.events[0]).toEqual({ type: 'pass', piece: 'a8' });
    expect(r.state.turn).toBe('w');
  });
  it('Vua bị choáng bị chiếu không đỡ được → chiếu hết, không phải bỏ lượt', () => {
    const s = withWeather(setup('k7/8/1Q6/8/8/8/8/R6K b - - 0 1', {}, { a8: { stun: 1 } }), { kind: 'lava', next: 99 });
    expect(weirdStatus(s)).toEqual({ over: true, winner: 'w', reason: 'checkmate' });
  });
  it('thời tiết làm Vua bên vừa đi bị chiếu: bên kia đi bình thường, không có nước ăn Vua', () => {
    // Xe Đen đóng băng ở a1 hết hạn → chiếu Vua Trắng h1 trong lượt Đen.
    const s = withWeather(setup('k7/8/8/8/8/8/8/r6K b - - 0 1'), { kind: 'ice', next: 99, tiles: [{ skill: 'wall', squares: [sq('a1')], left: 1 }] });
    const r = tick({ ...s, turn: 'b' });
    const after = r.state as WeirdState;
    expect(after.weather!.tiles).toEqual([]);
    const moves = legalMoves({ ...after, seen: [] });
    expect(moves.length).toBeGreaterThan(0);
    expect(moves.some((m) => m.to === sq('h1'))).toBe(false);
  });
  it('Shield đỡ cái chết vì cháy: tiêu Shield, về 0 cháy bỏng, quân đứng yên lượt kế', () => {
    const s = withWeather(
      setup('k7/8/8/8/8/8/8/1N5K w - - 0 1', { b1: ['zombie', 'shield'] }, { b1: { burn: 4 } }),
      { kind: 'lava', next: 99, tiles: [{ skill: 'carpet', squares: [sq('b1')], left: 6 }] },
    );
    const r = tick(s);
    expect(at(r.state as WeirdState, 'b1')).toMatchObject({ burn: 0, wait: 1, spent: ['shield'], shown: ['shield'] });
    expect(r.events).toContainEqual({ type: 'shield', piece: 'b1', by: 'b1', square: 'b1', against: 'weather' });
  });

  it('Shield đỡ rơi hố: hố ở ô đó được lấp', () => {
    const s = withWeather(setup('k7/8/8/8/8/8/8/1N5K b - - 0 1', { b1: ['shield'] }), {
      kind: 'disaster', next: 99, tiles: [{ skill: 'collapse', squares: [sq('b1'), sq('d4')], left: 4 }],
    });
    const r = tick(s);
    expect(at(r.state as WeirdState, 'b1')).toMatchObject({ wait: 1, spent: ['shield'] });
    expect(r.state.weather!.tiles).toEqual([{ skill: 'collapse', squares: [sq('d4')], left: 3 }]);
  });

  it('Shield không đỡ khống chế: Động Đất vẫn làm choáng', () => {
    const s = withWeather(setup('k7/8/8/8/8/8/8/1N5K w - - 0 1', { b1: ['shield'] }), {
      kind: 'disaster', next: 99, tiles: [{ skill: 'quake', squares: [sq('b1')], left: 4 }],
    });
    expect(at(tick(s).state as WeirdState, 'b1')).toMatchObject({ stun: 1, spent: [] });
  });

  it('chết vì thời tiết không kích hoạt Zombie/Boom và không lộ ability', () => {
    const s = withWeather(
      setup('k7/8/8/8/8/8/8/1N5K w - - 0 1', { b1: ['zombie', 'boom'] }, { b1: { burn: 4 } }),
      { kind: 'lava', next: 99, tiles: [{ skill: 'carpet', squares: [sq('b1')], left: 6 }] },
    );
    const r = tick(s);
    expect(at(r.state as WeirdState, 'b1')).toBeNull();
    expect(r.events.map((e) => e.type)).toEqual(['burned']);
    expect((r.state as WeirdState).board.filter(Boolean)).toHaveLength(2);
  });
});

describe('advanceWeather: cảnh báo theo ô (luật 2026-12-12)', () => {
  const base = () => setup('k7/8/8/p7/P7/8/8/7K w - - 0 1');

  it('từ 8 nước trước đợt: chọn sẵn kỹ năng đầu và ô, phát động đúng các ô đó', () => {
    const s = withWeather(base(), { kind: 'disaster', next: 9, rng: 11 });
    const r = play(s, 'h1', 'h2');
    const plan = r.state.weather!.plan!;
    expect(plan.at).toBe(9);
    expect(['quake', 'collapse']).toContain(plan.skill);
    expect(plan.squares.length).toBeGreaterThan(0);
    expect(new Set(plan.squares).size).toBe(plan.squares.length);
    // Tới đúng ply đợt bắt đầu: kỹ năng phát động trên đúng các ô đã báo (không có Vua trên đó).
    let w = r.state.weather!;
    let state: WeirdState = { ...r.state, weather: { ...w, ply: 8 } };
    state = { ...state, board: state.board.map((p, i) => (p?.type === 'k' || !plan.squares.includes(i) ? p : null)) };
    const fired = tick(state);
    expect(fired.events).toContainEqual({ type: 'skill', skill: plan.skill, squares: plan.squares.map(nameOf) });
    w = fired.state.weather!;
    expect(w.plan).toBeNull();
    expect(w.pending!.skill).not.toBe(plan.skill);
    expect(w.pending!.squares.length).toBeGreaterThan(0);
  });

  it('chưa tới 8 nước trước đợt thì chưa chọn', () => {
    const r = play(withWeather(base(), { kind: 'ice', next: 12, rng: 3 }), 'h1', 'h2');
    expect(r.state.weather!.plan).toBeNull();
  });

  it('ô chọn sẵn có Vua lúc phát động: bốc ô khác, vẫn đủ số ô, không trùng, không phải ô Vua', () => {
    const s = setup('k7/8/8/8/8/8/8/7K b - - 0 1');
    const plan = { skill: 'quake' as const, at: 1, squares: [sq('a8'), sq('d4'), sq('h1')] };
    const r = tick(withWeather(s, { kind: 'disaster', next: 1, rng: 5, plan }));
    const skill = r.events.find((e) => e.type === 'skill');
    expect(skill?.type === 'skill' && skill.squares).toHaveLength(3);
    const squares = skill?.type === 'skill' ? skill.squares : [];
    expect(squares).toContain('d4');
    expect(squares).not.toContain('a8');
    expect(squares).not.toContain('h1');
    expect(new Set(squares).size).toBe(3);
  });
});

describe('advanceWeather: cân bằng 2026-12-12', () => {
  it('sau 60 nước, đợt sau cách 10–16 nước; báo trước 8–10 nước', () => {
    const base = setup('k7/8/8/8/8/8/8/7K w - - 0 1');
    for (const [ply, lo, hi] of [[30, 14, 21], [70, 10, 16]] as const) {
      for (let rng = 1; rng < 40; rng++) {
        const r = tick(withWeather(base, { kind: 'ice', rng, ply }));
        const w = r.state.weather!;
        expect(w.next! - w.ply).toBeGreaterThanOrEqual(lo);
        expect(w.next! - w.ply).toBeLessThanOrEqual(hi);
        expect(w.warn).toBeGreaterThanOrEqual(8);
        expect(w.warn).toBeLessThanOrEqual(10);
      }
    }
  });
});
