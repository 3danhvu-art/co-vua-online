import { describe, expect, it } from 'vitest';
import { makePiece, parseSquare, type AbilityCode, type PieceType, type WeirdState } from '../board';
import { withCards } from '../cards/test-utils';
import { newWeirdGame, playAction, weirdInCheck, legalMoves, weirdRestTargets, weirdStatus, withSeen, type Played, type RestInput, type WeirdAction } from '../game';
import { attacks } from '../moves';
import { at, setup, withWeather } from '../test-utils';
import { weirdView } from '../view';
import { reserveOnCapture } from './rest';

const fixture = '7k/8/1n6/8/2P5/8/8/K7 b - - 0 1';
const take = {from:'b6',to:'c4'} as const;

const make = (fen: string, where: string, abilities: AbilityCode[] = ['rest']) =>
  withSeen({...setup(fen,{[where]:abilities}),restRules:1});

function play(state: WeirdState, action: WeirdAction | RestInput): Played {
  const result = playAction(state, action);
  if (!result || result === 'forbidden') throw new Error('Không đi được ' + JSON.stringify(action));
  return result;
}

describe('Nghỉ Cái Đã: opt-in prototype', () => {
  it('stays off for older suites and ordinary lobbies', () => {
    expect(newWeirdGame({w:{},b:{}}).restRules).toBeUndefined();
    expect(newWeirdGame({w:{},b:{}},{restRules:1}).restReserves).toEqual([]);
    const old = play(setup(fixture,{c4:['rest']}),take);
    expect(old.state.restReserves).toBeUndefined();
    expect(old.events.some((event) => event.type === 'restStart')).toBe(false);
    expect(weirdStatus(old.state)).toMatchObject({over:true,reason:'insufficient'});
  });

  it('preserves an off-board Pawn, counts three own turns and returns the original ID to an attacked legal b2', () => {
    const raw = make(fixture,'c4',['rest','quick']);
    const s = withWeather(raw,{kind:'ice',ply:9,next:99});
    const captured = play(s,take);
    expect(captured.events).toContainEqual({type:'capture',piece:'b6',target:'c4',square:'c4'});
    expect(captured.events).toContainEqual({type:'restStart',piece:'c4',square:'c4',turns:3});
    expect(captured.state.restReserves).toMatchObject([{piece:{id:'c4',type:'p',color:'w',spent:['rest'],shown:['rest']},left:3}]);
    expect(weirdView(captured.state,'b').restReserves?.[0]?.piece.abilities).toEqual(['rest']);
    expect(weirdView(captured.state,'w').restReserves?.[0]?.piece.abilities).toEqual(['rest','quick']);
    expect(captured.state.weather?.ply).toBe(10);
    expect(weirdStatus(captured.state).over).toBe(false);
    expect(captured.state.board.find((p) => p?.id === 'c4')).toBeUndefined();
    expect(weirdRestTargets(captured.state,'c4')).toEqual([]);
    expect(playAction(captured.state,{rest:'c4',to:'b2'})).toBeNull();
    let state = captured.state;
    for (let i = 0; i < 3; i++) {
      const white = play(state, i % 2 ? {from:'b1',to:'a1'} : {from:'a1',to:'b1'});
      expect(white.state.restReserves?.[0]?.left).toBe(2-i);
      expect(white.events.some(({type}) => type === 'restReady')).toBe(i===2);
      expect(weirdRestTargets(white.state,'c4')).toEqual([]); // wrong owner
      const black = play(white.state, i % 2 ? {from:'g8',to:'h8'} : {from:'h8',to:'g8'});
      expect(black.state.restReserves?.[0]?.left).toBe(2-i); // opponent does not age
      expect(black.events.some(({type}) => type === 'restReady')).toBe(false);
      state = black.state;
    }
    expect(weirdRestTargets(state,'c4')).toContain('b2');
    expect(weirdRestTargets(state,'c4')).not.toContain('b1');
    expect(weirdRestTargets(state,'c4')).not.toContain('b3');
    expect(attacks(state.board,parseSquare('c4')!)).toContain(parseSquare('b2'));
    expect(playAction(state,{rest:'c4',to:'b3'})).toBeNull();
    const returned = play(state,{rest:'c4',to:'b2'});
    expect(returned.events).toEqual([{type:'restReturn',piece:'c4',square:'b2'}]);
    expect(returned.state.restReserves).toEqual([]);
    expect(returned.state.weather?.ply).toBe(17); // capture + six completed turns + deploy
    expect(returned.state.turn).toBe('b');
    expect(at(returned.state,'b2')).toMatchObject({id:'c4',moved:true,type:'p',abilities:['rest','quick'],spent:['rest']});
    expect(returned.state.board.filter((p) => p?.id === 'c4')).toHaveLength(1);
    const recaptured = play(returned.state,{from:'c4',to:'b2'});
    expect(recaptured.events.some((event) => event.type === 'restStart')).toBe(false);
    expect(recaptured.state.restReserves).toEqual([]);
    expect(weirdStatus(recaptured.state)).toMatchObject({over:true,reason:'insufficient'});
  });

  it('replays the native lab Pawn sequence without counting enemy turns', () => {
    let state = play(make('4k3/p7/1n6/8/2P5/8/4P3/4KB2 b - - 0 1','c4'),take).state;
    const steps = [['e2','e3'],['a7','a6'],['f1','g2'],['a6','a5'],['e3','e4'],['a5','a4']] as const;
    for (const [i,[from,to]] of steps.entries()) {
      state = play(state,{from,to}).state;
      expect(state.restReserves?.[0]?.left).toBe(3-Math.floor(i/2)-1);
    }
    const result = play(state,{rest:'c4',to:'b2'});
    expect(at(result.state,'b2')?.id).toBe('c4');
    expect(result.events).toEqual([{type:'restReturn',piece:'c4',square:'b2'}]);
  });

  it.each([{kind:'P',wait:3},{kind:'N',wait:5},{kind:'R',wait:10},{kind:'Q',wait:20}])('holds $kind for $wait completed own turns only', ({kind,wait}) => {
    let state = play(make(`7k/8/8/3r4/3${kind}4/8/8/K7 b - - 0 1`,'d4'),{from:'d5',to:'d4'}).state;
    expect(state.restReserves?.[0]?.left).toBe(wait);
    let readyEvents = 0;
    for (let i = 0; i < wait; i++) {
      const own = play(state, i % 2 ? {from:'b1',to:'a1'} : {from:'a1',to:'b1'});
      expect(own.state.restReserves?.[0]?.left).toBe(wait-i-1);
      readyEvents += own.events.filter((e) => e.type === 'restReady').length;
      state = play(own.state, i % 2 ? {from:'g8',to:'h8'} : {from:'h8',to:'g8'}).state;
    }
    expect(readyEvents).toBe(1);
    expect(state.restReserves?.[0]?.left).toBe(0);
    expect(weirdRestTargets(state,'d4')).toContain('a2');
  });

  it('mirrors Black home ranks and permits a ready return to block genuine check', () => {
    const black = {...make('k7/8/8/2N5/8/8/8/7K b - - 0 1','c5'),restReserves:[{piece:makePiece('b7','b','p',['rest']),left:0}]};
    expect(weirdRestTargets(black,'b7')).toContain('b7');
    expect(weirdRestTargets(black,'b7')).not.toContain('b2');
    expect(play(black,{rest:'b7',to:'b7'}).state.turn).toBe('w');
    const check = withSeen({...make('rr5k/8/8/8/8/8/8/K7 w - - 0 1','c4'),restReserves:[{piece:makePiece('c4','w','p',['rest']),left:0}]});
    expect(weirdInCheck(check)).toBe(true);
    expect(legalMoves(check)).toEqual([]);
    expect(weirdStatus(check).over).toBe(false);
    expect(weirdRestTargets(check,'c4')).toEqual(['a2']);
    expect(playAction(check,{rest:'c4',to:'b2'})).toBeNull();
    expect(at(play(check,{rest:'c4',to:'a2'}).state,'a2')?.id).toBe('c4');
  });

  it('does not enter Zombie, Phục Sinh, Bishop or King into the reserve', () => {
    const none = play(make(fixture,'c4',['rest','zombie']),take);
    expect(none.state.restReserves ?? []).toEqual([]);
    expect(none.events.some(({type}) => type === 'zombie')).toBe(true);
    const marked = withCards(withSeen({...make(fixture,'c4'),board:make(fixture,'c4').board.map((p) => p?.id === 'c4' ? {...p,revive:2} : p)}));
    const captured = play(marked,take);
    expect(captured.state.restReserves ?? []).toEqual([]);
    expect(captured.state.cards?.reviveWatches).toHaveLength(1);
    for (const kind of ['b','k','z'] as PieceType[]) expect(reserveOnCapture(makePiece('d4','w',kind,['rest']))).toBeNull();
    expect(reserveOnCapture(makePiece('Vwp1','w','p',['rest']))).toBeNull();
  });
});
