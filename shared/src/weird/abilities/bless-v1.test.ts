import { describe, expect, it } from 'vitest';
import type { AbilityCode, Piece, WeirdState } from '../board';
import { withHand } from '../cards/test-utils';
import { newWeirdGame, playAction, weirdOptions, type Played, type WeirdAction, withSeen } from '../game';
import { at, setup, withWeather } from '../test-utils';
import { weirdView } from '../view';

const manual = '7k/8/8/8/3NBR2/8/8/K7 w - - 0 1';
const death = '7k/8/5n2/8/3NBR2/8/8/K7 b - - 0 1';
const use = { from: 'e4', to: 'e4', via: 'bless' } as const;

function made(fen: string, abilities: Record<string, AbilityCode[]> = {e4:['bless']}, patch: Record<string, Partial<Piece>> = {}): WeirdState {
  return withSeen({...setup(fen, abilities, patch), blessRules: 1});
}
function play(state: WeirdState, action: WeirdAction): Played {
  const result = playAction(state, action);
  if (!result || result === 'forbidden') throw new Error('Không đi được ' + JSON.stringify(action));
  return result;
}

describe('Ban Phước isolated opt-in', () => {
  it('does not register new actions in a legacy match', () => {
    expect(newWeirdGame({w:{},b:{}}).blessRules).toBeUndefined();
    expect(newWeirdGame({w:{},b:{}}, {blessRules:1}).blessRules).toBe(1);
    expect(weirdOptions(setup(manual,{e4:['bless']}), 'e4','e4')).not.toContain('bless');
  });

  it('manual burst clears all existing ailments, otherwise attaches one ward; only adjacent allies', () => {
    const s = made('7k/8/8/5p2/2NNBR2/5P2/8/K7 w - - 0 1', {e4:['bless']},
      { d4:{wait:2,boost:3,revive:2,stun:2,weak:1,fear:2,burn:3,chill:2,recoilStun:true}, f4:{boost:2}, c4:{stun:2}, f5:{stun:2} });
    expect(weirdView(s, 'b').board.find((p) => p?.id === 'e4')?.abilities).toEqual([]);
    const action = play(withWeather(s, {kind:'ice',ply:9,next:99}), use);
    expect(action.events).toContainEqual({type:'bless',piece:'e4',square:'e4',trigger:'manual',cleansed:['d4'],warded:['f3','f4']});
    expect(action.events.some((e) => e.type === 'move' || e.type === 'capture' || e.type === 'pass')).toBe(false);
    expect(at(action.state,'d4')).toMatchObject({wait:1,boost:2,revive:2,stun:0,weak:0,fear:0,burn:0,chill:0});
    expect(at(action.state,'d4')?.recoilStun).toBeUndefined();
    expect(at(action.state,'d4')?.blessWard).toBeUndefined();
    expect(at(action.state,'f4')).toMatchObject({blessWard:true,boost:1});
    expect(at(action.state,'f3')?.blessWard).toBe(true);
    expect(at(action.state,'c4')?.stun).toBe(1); // affected only by ordinary owner-turn ageing
    expect(at(action.state,'f5')?.stun).toBe(2); // enemy in the surrounding 8 squares
    expect(at(action.state,'e4')).toMatchObject({spent:['bless'],shown:['bless']});
    expect(action.state).toMatchObject({turn:'b',blessRules:1,weather:{ply:10}});
    expect(action.notation).toBe('Be4 [Ban Phước]');
  });

  it.each([
    {color:'w', fen:death, from:'f6', to:'e4', dirty:'d4', clean:'f4' },
    {color:'b', fen:'k7/8/8/3nbr2/8/5N2/8/7K w - - 0 1', from:'f3', to:'e5', dirty:'d5', clean:'f5'},
  ])('ordinary capture triggers from the fallen bearer and leaves the capture real: $color', (f) => {
    const action = play(made(f.fen, {[f.to]:['bless']}, {[f.dirty]:{stun:2,burn:3}}), {from:f.from,to:f.to});
    expect(action.events).toContainEqual({type:'capture',piece:f.from,target:f.to,square:f.to});
    expect(action.events).toContainEqual({type:'bless',piece:f.to,square:f.to,trigger:'death',cleansed:[f.dirty],warded:[f.clean]});
    expect(at(action.state,f.to)).toMatchObject({id:f.from});
    expect(at(action.state,f.dirty)).toMatchObject({stun:0,burn:0});
    expect(at(action.state,f.clean)).toMatchObject({blessWard:true});
    expect(action.state.turn).toBe(f.color);
  });

  it('death cannot trigger a manual charge twice', () => {
    const otherwise = death.replace(' b ',' w ');
    const manual = play(made(otherwise, {e4:['bless']}, {f4:{stun:2}}), use);
    const later = play(manual.state, {from:'f6',to:'e4'});
    expect(later.events.some((event) => event.type === 'bless')).toBe(false);
  });

  it('a real Choáng card uses exactly one ward; a later Choáng applies normally and is not Thanh Tẩy', () => {
    const start = withHand(made(manual), 'b', ['stun','stun']);
    const first = play(play(start, use).state,{card:'stun',hand:0,targets:['f4']});
    expect(first.events).toContainEqual({type:'blessWard',piece:'f4',square:'f4',effect:'stun'});
    expect(first.events.some((event) => event.type === 'stunned')).toBe(false);
    expect(first.events.some((event) => event.type === 'card' && event.card === 'cleanse')).toBe(false);
    expect(at(first.state,'f4')).toMatchObject({stun:0});
    expect(at(first.state,'f4')?.blessWard).toBeUndefined();
    const afterWhite = play(first.state,{from:'a1',to:'a2'});
    const later = play(afterWhite.state,{card:'stun',hand:0,targets:['f4']});
    expect(at(later.state,'f4')?.stun).toBe(2);
    expect(later.events.some((event) => event.type === 'blessWard')).toBe(false);
  });

  it('Hạ Nhiệt does not spend the ward when actually cooling; a new Chill spends it', () => {
    const start = withHand(made(manual.replace(' w ',' b '), {}, {f4:{burn:3,blessWard:true}}), 'b', ['cool']);
    const cooled = play(start,{card:'cool',hand:0,targets:['f4']});
    expect(at(cooled.state,'f4')).toMatchObject({burn:1,blessWard:true});
    const clear = withSeen({...start,board:start.board.map((p) => p?.id === 'f4' ? {...p,burn:0} : p)});
    const blocked = play(clear,{card:'cool',hand:0,targets:['f4']});
    expect(blocked.events).toContainEqual({type:'blessWard',piece:'f4',square:'f4',effect:'chill'});
    expect(at(blocked.state,'f4')?.chill).toBe(0);
    expect(at(blocked.state,'f4')?.blessWard).toBeUndefined();
  });

  it('ward blocks only the afflicted target of Fear Sacrifice, not all neighbors', () => {
    const s = made('7k/8/8/4p3/3NBR2/8/8/K7 w - - 0 1',{e5:['fear']},{d4:{blessWard:true}});
    const taken = play(s,{from:'d4',to:'e6'}).state;
    // Recreate a local queen capture into the dead pawn's 8-neighbor burst.
    const q = made('7k/8/8/4p3/3NQR2/8/8/K7 w - - 0 1',{e5:['fear']},{d4:{blessWard:true}});
    const t = play(q,{from:'e4',to:'e5'});
    expect(t.events).toContainEqual({type:'blessWard',piece:'d4',square:'d4',effect:'fear'});
    expect(at(t.state,'d4')).toMatchObject({fear:0});
    expect(at(t.state,'f4')).toMatchObject({fear:2});
    expect(at(taken,'e6')?.blessWard).toBe(true); // untriggered movement preserves charge
  });
});
