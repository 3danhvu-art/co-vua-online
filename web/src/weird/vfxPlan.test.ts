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
  it('Ban Phước sends distinct local cleanse and ward cues and excludes undisclosed recipients', () => {
    const state = setup('7k/8/8/8/3NBR2/8/8/K7 w - - 0 1');
    const visible = {...state, board:state.board.map(p=>p?.id==='f4'?null:p)};
    const move={from:'e4',to:'e4'};
    const events=[{type:'bless',piece:'e4',square:'e4',trigger:'manual',cleansed:['d4'],warded:['f4']}] as const;
    expect(shotsOf(state,state,move,events)).toEqual([
      {name:'ability.bless.origin',squares:['e4','d4','f4']},
      {name:'ability.bless.cleanse',squares:['d4']},
      {name:'ability.bless.ward',squares:['f4']},
    ]);
    expect(shotsOf(state,state,move,events,visible)).toEqual([
      {name:'ability.bless.origin',squares:['e4','d4']},
      {name:'ability.bless.cleanse',squares:['d4']},
    ]);
  });
  it('Shield chặn: ô quân được che rồi ô quân tấn công', () => {
    const state = setup('4k3/8/8/3p4/4P3/8/8/4K3 w - - 0 1', { d5: ['shield'] });
    const { shots } = play(state, { from: 'e4', to: 'd5' });
    expect(shots).toContainEqual({ name: 'ability.shield', squares: ['d5', 'e4'] });
  });

  it('Break × Phản Chấn draws only a warm fracture and the landing stun; ordinary Break stays unchanged', () => {
    const fen = '7k/8/8/3r4/3P4/2N5/R7/4K3 w - - 0 1';
    const input = { from: 'c3', to: 'd5' };
    const pierce = play({ ...setup(fen, { c3: ['break'], d5: ['recoil'] }), guardRules: 2 }, input);
    expect(pierce.shots).toContainEqual({ name: 'ability.break.recoil', squares: ['d5', 'c3'] });
    expect(pierce.shots).toContainEqual({ name: 'ability.recoil.pierced', squares: ['d5', 'c3'] });
    expect(pierce.shots.some(({name}) => name === 'ability.break')).toBe(false);
    const ordinary = play({ ...setup(fen, { c3: ['break'], d5: ['shield'] }), guardRules: 2 }, input);
    expect(ordinary.shots).toContainEqual({ name: 'ability.break', squares: ['d5', 'c3'] });
    expect(ordinary.shots.some(({name}) => name === 'ability.break.recoil')).toBe(false);
  });

  it('Ban Phước death circle starts on the captured square, never on the attacking source', () => {
    const before={...setup('7k/8/5n2/8/3NBR2/8/8/K7 b - - 0 1',{e4:['bless']}),blessRules:1 as const};
    const {played,shots}=play(before,{from:'f6',to:'e4'});
    expect(played.state.board[sq('e4')]?.id).toBe('f6');
    expect(played.state.board[sq('f6')]).toBeNull();
    expect(shots).toContainEqual({name:'ability.bless.death',squares:['e4','d4','f4']});
  });
  it('Ban Phước follows the victim square in en passant, not the landing of the surviving capturer', () => {
    const before={...setup('7k/8/8/3pP3/2p5/8/8/K7 w - d6 0 2',{d5:['bless']}),blessRules:1 as const};
    const {played,shots}=play(before,{from:'e5',to:'d6'});
    expect(played.state.board[sq('d6')]?.id).toBe('e5');
    expect(played.state.board[sq('d5')]).toBeNull();
    expect(shots).toContainEqual({name:'ability.bless.death',squares:['d5','c4']});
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

  it('dấu trạng thái của quân theo số đếm', () => {
    const base = setup('4k3/8/8/8/8/8/4P3/4K3 w - - 0 1');
    const board = base.board.map((p, i) => (p && nameOf(i) === 'e2' ? { ...p, burn: 2, stun: 1 } : p));
    expect(loopsOf({ ...base, board })).toEqual([
      { name: 'status.burn.2', squares: ['e2'] },
      { name: 'status.stun', squares: ['e2'] },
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
