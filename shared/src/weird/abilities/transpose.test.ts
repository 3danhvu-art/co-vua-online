import { describe, expect, it } from 'vitest';
import { type AbilityCode, parseSquare, type Piece, type WeirdState } from '../board';
import { newWeirdGame, playWeird, type MoveInput, type Played, replayWeird, weirdInCheck, weirdOptions, weirdTargets, withSeen } from '../game';
import { at, setup, withWeather } from '../test-utils';
import { weirdView } from '../view';

const fixtures = [
  {
    fen: '4k3/8/8/4B3/8/2R5/8/K7 w - - 7 10',
    color: 'w', from: 'c3', to: 'e5', next: 'b', nextFull: 10,
  },
  {
    fen: 'k7/8/2r5/8/4b3/8/8/4K3 b - - 7 10',
    color: 'b', from: 'c6', to: 'e4', next: 'w', nextFull: 11,
  },
] as const;

function made(fen: string, abilities: Record<string, AbilityCode[]>, patch?: Record<string, Partial<Piece>>): WeirdState {
  return withSeen({ ...setup(fen, abilities, patch), swapRules: 1 });
}

function play(state: WeirdState, input: MoveInput): Played {
  const result = playWeird(state, input);
  if (!result || result === 'forbidden') throw new Error('Không đi được ' + JSON.stringify(input));
  return result;
}

describe('Dịch Chuyển opt-in local', () => {
  it.each(fixtures)('moves both allies on one action and can give true check: $color', (f) => {
    const raw = made(f.fen, { [f.from]: ['transpose'], [f.to]: ['shield'] });
    const state = withWeather(raw, { kind: 'ice', ply: 17, next: 99 });
    expect(weirdView(state, f.next).board[parseSquare(f.from)!]?.abilities).toEqual([]);
    expect(weirdInCheck(state)).toBe(false);
    expect(weirdTargets(state, f.from)).toContainEqual({to: f.to, ability: true});
    expect(weirdOptions(state, f.from, f.to)).toEqual(['transpose']);
    const moved = play(state, { from: f.from, to: f.to }); // sole variant does not require via
    expect(moved.events).toEqual([
      {type: 'ability', ability: 'transpose', piece: f.from, square: f.from},
      {type: 'move', piece: f.from, from: f.from, to: f.to, kind: 'transpose'},
      {type: 'transpose', piece: f.from, target: f.to, from: f.from, to: f.to},
    ]);
    expect(at(moved.state, f.from)).toMatchObject({id: f.to, moved:true, abilities:['shield'], spent:[], shown:[]});
    expect(at(moved.state, f.to)).toMatchObject({id:f.from, moved:true, spent:['transpose'], shown:['transpose']});
    expect(moved.state).toMatchObject({swapRules:1, extra:null, turn:f.next, halfmove:8, fullmove:f.nextFull, weather:{ply:18}});
    expect(moved.state.seen).toHaveLength(state.seen.length + 1);
    expect(weirdInCheck(moved.state)).toBe(true);
    expect(moved.notation).toBe(`R${f.from}↔${f.to}+ [Dịch Chuyển]`);
    const nextOwn = withSeen({...moved.state, turn:f.color});
    expect(weirdOptions(nextOwn, f.to, f.from)).not.toContain('transpose');
  });

  it('uses a two-square surrounding box; intervening occupation is not an endpoint', () => {
    const s = made('7k/8/5N2/4B3/3pN3/2R1N3/8/K7 w - - 0 1', { c3: ['transpose'] });
    expect(weirdOptions(s, 'c3', 'e5')).toEqual(['transpose']); // diagonal two, across d4 (enemy)
    expect(weirdOptions(s, 'c3', 'e4')).toEqual(['transpose']); // 2,1
    expect(weirdOptions(s, 'c3', 'e3')).toEqual(['transpose']); // straight two
    expect(weirdOptions(s, 'c3', 'f6')).not.toContain('transpose'); // range 3
    expect(weirdOptions(s, 'c3', 'd4')).not.toContain('transpose'); // enemy
    expect(weirdOptions(s, 'c3', 'c3')).not.toContain('transpose');
    expect(weirdOptions(s, 'c3', 'b3')).not.toContain('transpose'); // empty
    expect(at(play(s, {from:'c3',to:'e5',via:'transpose'}).state,'d4')?.color).toBe('b');
  });

  it('rejects a swap that leaves the actor king in check', () => {
    const s = made('4r2k/8/8/3N4/8/2R5/8/4K3 w - - 0 1', { c3: ['transpose'] });
    expect(weirdInCheck(s)).toBe(true);
    expect(weirdOptions(s, 'c3', 'd5')).not.toContain('transpose');
    expect(playWeird(s, {from:'c3',to:'d5',via:'transpose'})).toBeNull();
    expect(at(s, 'c3')?.spent).toEqual([]);
    expect(s.turn).toBe('w');
  });

  it('keeps unselected conservative rules local: no King endpoint, frozen endpoint, or promotion on swap', () => {
    const s = made('7k/P7/8/8/8/4RK2/8/1B6 w - - 0 1', {e3:['transpose'],a7:['transpose'],f3:['transpose']});
    expect(weirdOptions(s, 'e3', 'f3')).not.toContain('transpose');
    expect(weirdOptions(s, 'f3', 'e3')).not.toContain('transpose');
    const wall = withWeather(made(fixtures[0].fen, {c3:['transpose']}), {kind:'ice',next:99,tiles:[{skill:'wall',left:2,squares:[parseSquare('e5')!]}]});
    expect(weirdOptions(wall, 'c3', 'e5')).not.toContain('transpose');
    const stunned = made(fixtures[0].fen, {c3:['transpose']}, {e5:{stun:1}});
    expect(weirdOptions(stunned, 'c3', 'e5')).not.toContain('transpose');
    const last = made('1R5k/P7/8/8/8/8/8/K7 w - - 0 1', {a7:['transpose'],b8:['transpose']});
    expect(weirdOptions(last, 'a7','b8')).not.toContain('transpose');
    expect(weirdOptions(last, 'b8','a7')).not.toContain('transpose');
  });

  it('marks both pieces moved, clears rook castling and does not overwrite a pawn slot', () => {
    const s = made('k7/8/8/8/8/8/6P1/4K2R w K - 5 1', {h1:['transpose']});
    const r = play(s, {from:'h1',to:'g2',via:'transpose'});
    expect(r.state.castling.wk).toBe(false);
    expect(r.state.halfmove).toBe(0);
    expect(at(r.state,'h1')).toMatchObject({type:'p',id:'g2',moved:true});
    expect(at(r.state,'g2')).toMatchObject({type:'r',id:'h1',moved:true});
  });

  it('does not opt in old games; explicit variant replays one deterministic swap', () => {
    const loadout = {w: {b1: ['transpose'] as AbilityCode[]}, b: {}};
    const move = {from:'b1',to:'c2',via:'transpose' as const};
    expect(newWeirdGame(loadout).swapRules).toBeUndefined();
    expect(playWeird(newWeirdGame(loadout), move)).toBeNull();
    expect(replayWeird(loadout,[move],undefined,undefined,undefined,{swapRules:1}).played[0]!.events)
      .toContainEqual({type:'transpose',piece:'b1',target:'c2',from:'b1',to:'c2'});
  });
});
