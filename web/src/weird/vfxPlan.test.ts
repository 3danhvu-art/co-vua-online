import { type AbilityCode, type MoveInput, nameOf, parseSquare, playWeird, type Played, weirdFromFen, type WeirdState } from 'shared';
import { describe, expect, it } from 'vitest';
import { loopsOf, shotsOf, warningsOf } from './vfxPlan';

function setup(fen: string, abilities: Record<string, AbilityCode[]> = {}): WeirdState {
  const state = weirdFromFen(fen);
  return { ...state, board: state.board.map((p, i) => (p ? { ...p, abilities: abilities[nameOf(i)] ?? p.abilities } : null)) };
}
function play(state: WeirdState, move: MoveInput) {
  const played = playWeird(state, move) as Played;
  expect(played).toBeTruthy();
  return { played, shots: shotsOf(state, played.state, move, played.events) };
}
const sq = (s: string) => parseSquare(s)!;

describe('shotsOf', () => {
  it('Shield chặn: ô quân được che rồi ô quân tấn công', () => {
    const state = setup('4k3/8/8/3p4/4P3/8/8/4K3 w - - 0 1', { d5: ['shield'] });
    const { shots } = play(state, { from: 'e4', to: 'd5' });
    expect(shots).toContainEqual({ name: 'ability.shield', squares: ['d5', 'e4'] });
  });

  it('Force Castle: ô Xe đi, ô Xe đến, ô Vua đến', () => {
    const state = setup('4k3/8/8/8/8/8/8/4K2R w K - 0 1', { h1: ['castle'] });
    const { shots } = play(state, { from: 'e1', to: 'g1', via: 'forceCastle' });
    expect(shots).toContainEqual({ name: 'ability.castle', squares: ['h1', 'f1', 'g1'] });
  });

  it('Pawn Boom: ô Tốt trước rồi ô các quân bị nổ, lấy từ thế cờ trước nước', () => {
    const state = setup('4k3/8/8/2n1n3/3p4/4P3/8/4K3 w - - 0 1', { d4: ['boom'] });
    const { played, shots } = play(state, { from: 'e3', to: 'd4' });
    const boom = shots.find((s) => s.name === 'ability.boom');
    expect(boom?.squares[0]).toBe('d4');
    const removed = played.events.find((e) => e.type === 'boom');
    expect(boom?.squares.length).toBe(1 + (removed?.type === 'boom' ? removed.removed.length : 0));
  });

  it('nước thường không có hiệu ứng ability', () => {
    const { shots } = play(setup('4k3/8/8/8/8/8/4P3/4K3 w - - 0 1'), { from: 'e2', to: 'e4' });
    expect(shots).toEqual([]);
  });

  it('quân cháy chết: death.burned kèm hình quân, cùng lúc với status.burnout', () => {
    const before = setup('4k3/8/8/8/8/8/4P3/4K3 w - - 0 1');
    const shots = shotsOf(before, before, { from: 'e2', to: 'e3' }, [{ type: 'burned', piece: 'e2', square: 'e2' }]);
    expect(shots).toEqual([
      { name: 'death.burned', squares: ['e2'], sprite: 'wp' },
      { name: 'status.burnout', squares: ['e2'] },
    ]);
  });

  it('Đá Lửa là hiệu ứng một lần; kỹ năng khác thành hiệu ứng lặp qua tile', () => {
    const s = setup('4k3/8/8/8/8/8/8/4K3 w - - 0 1');
    const move = { from: 'e1', to: 'e2' };
    expect(shotsOf(s, s, move, [{ type: 'skill', skill: 'rock', squares: ['c3', 'f6'] }])).toEqual([{ name: 'weather.rock', squares: ['c3', 'f6'] }]);
    expect(shotsOf(s, s, move, [{ type: 'skill', skill: 'carpet', squares: ['c3'] }])).toEqual([]);
  });
});

describe('loopsOf', () => {
  it('mỗi ô một kiểu thời tiết theo thứ tự ưu tiên, Tường Băng kèm hình quân', () => {
    const base = setup('4k3/8/8/8/8/8/4P3/4K3 w - - 0 1');
    const state: WeirdState = {
      ...base,
      weather: {
        kind: 'ice', rng: 1, ply: 0, next: null, warn: 8, plan: null, pending: null, burned: 0, fallen: 0, lost: null,
        tiles: [{ skill: 'chill', squares: [sq('e2'), sq('a1')], left: 3 }, { skill: 'wall', squares: [sq('e2')], left: 3 }],
      },
    };
    expect(loopsOf(state)).toEqual([
      { name: 'weather.chill', squares: ['a1'] },
      { name: 'weather.wall', squares: ['e2'], sprite: 'wp' },
    ]);
  });

  it('dấu trạng thái của quân theo số đếm kể cả chill, revive và reviveKiller', () => {
    const base = setup('4k3/8/8/8/8/8/4P3/4K3 w - - 0 1');
    const board = base.board.map((p, i) => (p && nameOf(i) === 'e2' ? { ...p, burn: 2, chill: 3, revive: 2, stun: 1 } : p));
    const watches = [{ color: 'w' as const, victimId: 'w_e2', type: 'p' as const, square: sq('e2'), killerId: base.board[sq('e8')]!.id, turns: 3 }];
    expect(loopsOf({ ...base, board, cards: { ...(base.cards ?? {}), reviveWatches: watches } as WeirdState['cards'] })).toEqual([
      { name: 'status.burn.2', squares: ['e2'] },
      { name: 'status.chill', squares: ['e2'] },
      { name: 'status.revive', squares: ['e2'] },
      { name: 'status.stun', squares: ['e2'] },
      { name: 'status.reviveKiller', squares: ['e8'] },
    ]);
  });

  it('sương mù 2 góc nhìn tách card.fog.thin và card.fog.thick', () => {
    const base = setup('4k3/8/8/8/8/8/4P3/4K3 w - - 0 1');
    expect(loopsOf(base, { a1: 'thin', e2: 'thin', d4: 'thick' })).toEqual([
      { name: 'card.fog.thin', squares: ['a1', 'e2'] },
      { name: 'card.fog.thick', squares: ['d4'] },
    ]);
  });
});

describe('shotsOf: thẻ bài & sự kiện đặc biệt', () => {
  it('phát đúng VFX cho tất cả 11 lá bài (kể cả cool dập cháy vs băng lạnh và shiftTile)', () => {
    const base = setup('4k3/8/3n4/8/3R4/8/4P3/4K3 w - - 0 1');
    const burning = {
      ...base,
      board: base.board.map((p, i) => (p && nameOf(i) === 'e2' ? { ...p, burn: 2 } : p)),
    };
    const weakened = {
      ...base,
      board: base.board.map((p, i) => (p && nameOf(i) === 'd6' ? { ...p, weak: 2 } : p)),
    };
    const move = { from: '', to: '' };

    expect(shotsOf(base, base, move, [{ type: 'card', card: 'stun', color: 'w', targets: ['d6'] }])).toEqual([
      { name: 'card.stun', squares: ['d6'] },
    ]);
    expect(shotsOf(base, weakened, move, [{ type: 'card', card: 'weaken', color: 'w', targets: [] }])).toEqual([
      { name: 'card.weaken', squares: ['d4', 'd6'] },
    ]);
    expect(shotsOf(base, base, move, [{ type: 'card', card: 'expose', color: 'w', targets: ['d6', 'e8'] }])).toEqual([
      { name: 'card.expose', squares: ['d6', 'e8'] },
    ]);
    expect(shotsOf(burning, base, move, [{ type: 'card', card: 'cool', color: 'w', targets: ['e2'] }])).toEqual([
      { name: 'card.cool.quench', squares: ['e2'] },
    ]);
    expect(shotsOf(base, base, move, [{ type: 'card', card: 'cool', color: 'w', targets: ['d6'] }])).toEqual([
      { name: 'card.cool.chill', squares: ['d6'] },
    ]);
    expect(shotsOf(base, base, move, [{ type: 'card', card: 'cleanse', color: 'w', targets: ['e2'] }])).toEqual([
      { name: 'card.cleanse', squares: ['e2'] },
    ]);
    expect(shotsOf(base, base, move, [{ type: 'card', card: 'shorten', color: 'w', targets: ['c4'] }])).toEqual([
      { name: 'card.shorten', squares: ['c4'] },
    ]);
    expect(shotsOf(base, base, move, [{ type: 'card', card: 'breakTile', color: 'w', targets: ['c4'] }])).toEqual([
      { name: 'card.breakTile', squares: ['c4'] },
    ]);
    expect(shotsOf(base, base, move, [{ type: 'card', card: 'shiftTile', color: 'w', targets: ['c4', 'f5'] }])).toEqual([
      { name: 'card.shiftTile', squares: ['c4', 'f5'] },
    ]);
    expect(shotsOf(base, base, move, [{ type: 'card', card: 'fog', color: 'w', targets: [] }])).toEqual([
      { name: 'card.fog', squares: ['a1', 'h4'] },
    ]);
    expect(shotsOf(base, base, move, [{ type: 'card', card: 'fog', color: 'b', targets: [] }])).toEqual([
      { name: 'card.fog', squares: ['a8', 'h5'] },
    ]);
    expect(shotsOf(base, base, move, [{ type: 'card', card: 'reinforce', color: 'w', targets: ['e3'] }])).toEqual([
      { name: 'card.reinforce', squares: ['e3'] },
    ]);
    expect(shotsOf(base, base, move, [{ type: 'card', card: 'revive', color: 'w', targets: ['e2'] }])).toEqual([
      { name: 'card.revive', squares: ['e2'] },
    ]);
  });

  it('phát đúng VFX cho 5 sự kiện đặc biệt (reveal, ghostHit, ghostEnd, bump, revive)', () => {
    const base = setup('4k3/8/8/8/8/8/4P3/4K3 w - - 0 1');
    const move = { from: '', to: '' };
    expect(shotsOf(base, base, move, [
      { type: 'reveal', piece: 'Rw0', square: 'e3', as: 'q' },
      { type: 'ghostHit', piece: 'Rw0', square: 'e4' },
      { type: 'ghostEnd', color: 'w', pieces: [{ id: 'Rw0', from: 'e4', to: 'e2' }] },
      { type: 'bump', piece: 'd1', at: 'c5', by: 'd5' },
      { type: 'revive', piece: 'e2', square: 'd3', kind: 'p' },
    ])).toEqual([
      { name: 'card.reveal', squares: ['e3'] },
      { name: 'card.ghostHit', squares: ['e4'] },
      { name: 'card.ghostEnd', squares: ['e4', 'e2'] },
      { name: 'card.bump', squares: ['c5', 'd5'] },
      { name: 'card.revived', squares: ['d3'] },
    ]);
  });
});

describe('warningsOf', () => {
  it('kỹ năng sắp tới trong 8 nước, kèm ô và số nước còn lại', () => {
    const base = setup('4k3/8/8/8/8/8/8/4K3 w - - 0 1');
    const weather = {
      kind: 'disaster' as const, rng: 1, ply: 10, next: 14, warn: 8, burned: 0, fallen: 0, lost: null, tiles: [],
      plan: { skill: 'quake' as const, at: 14, squares: [sq('c3'), sq('f6')] },
      pending: { skill: 'collapse' as const, at: 30, squares: [sq('a1')] },
    };
    expect(warningsOf({ ...base, weather })).toEqual([{ skill: 'quake', squares: ['c3', 'f6'], movesLeft: 4 }]);
  });
});
