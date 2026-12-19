import { describe, it, expect } from 'vitest';
import { boardFromFen, parseSquare } from './board';
import { legalMoves, playAction, weirdTargets, withSeen } from './game';

const sq = (name: string) => parseSquare(name)!;
const positions = [
  { fen:'7k/8/8/8/3p4/8/4P3/K7 w - - 0 1', start:'e2', end:'e4', from:'d4', to:'e3' },
  { fen:'k7/4p3/8/3P4/8/8/8/7K b - - 0 1', start:'e7', end:'e5', from:'d5', to:'e6' },
];
describe('en passant requires the opposing double-step pawn to survive all effects', () => {
  for (const c of positions) {
    for (const poison of [92,95,96,99]) it(c.start+' poison '+poison, () => {
      const raw=boardFromFen(c.fen);
      const start=sq(c.start), end=sq(c.end), to=sq(c.to), from=sq(c.from);
      const board=raw.board.map((p,s) => s===start ? {...p!,labPoison:poison} : p);
      const before=withSeen({...raw, board, labDisease:{ply:0,tiles:[{kind:'corrosion',square:end,left:2}]}});
      const dbl=playAction(before,{from:c.start,to:c.end});
      if (!dbl||dbl==='forbidden') throw Error('Expected legal double-step');
      const state=dbl.state, living=poison<96;
      expect(state.ep).toBe(living?to:null);
      expect(state.board[end]?.id??null).toBe(living?c.start:null);
      expect(legalMoves(state).some(m=>m.kind==='enpassant'&&m.from===from&&m.to===to)).toBe(living);
      expect(weirdTargets(state,c.from).some(m=>m.to===c.to)).toBe(living);
      const snapshot=JSON.stringify(state);
      const reply=playAction(state,{from:c.from,to:c.to});
      if (living) {
        if (!reply || reply==='forbidden') throw Error('Expected genuine en passant');
        expect(reply.events).toContainEqual({type:'capture',piece:c.from,target:c.start,square:c.end});
        expect(reply.state.board[end]).toBeNull();
        expect(reply.state.board[to]?.id).toBe(c.from);
      } else {
        expect(reply).toBeNull();
        expect(JSON.stringify(state)).toBe(snapshot);
      }
    });
  }
  it.each([
    '7k/8/8/8/3p4/8/8/K7 b - e3 0 1', // victim absent
    '7k/8/8/8/3pR3/8/8/K7 b - e3 0 1', // non-pawn behind empty target
    '7k/8/8/8/3pp3/8/8/K7 b - e3 0 1', // friendly pawn
    '7k/8/8/8/3pP3/4b3/8/K7 b - e3 0 1', // occupied landing square
  ])('stale en passant marker in rehydrated state: %s',fen=>{
    const raw=boardFromFen(fen);
    expect(legalMoves({...raw,seen:[]}).some(m=>m.kind==='enpassant')).toBe(false);
    expect(withSeen(raw).ep).toBeNull();
  });
  it('rejects en passant if a portal carried the double-step pawn away',()=>{
    const c=positions[0],base=boardFromFen(c.fen);
    const s=withSeen({...base,labPortal:{seed:7,rng:7,ply:5,left:9,pairs:[[sq(c.end),sq('b7')]]}});
    const p=playAction(s,{from:c.start,to:c.end});
    if(!p || p==='forbidden') throw Error('Expected double-step at gate');
    expect(p.events.some(e=>e.type==='labPortal'&&e.effect==='arrived'&&e.piece===c.start)).toBe(true);
    expect(p.state.ep).toBeNull();
    expect(legalMoves(p.state).some(m=>m.kind==='enpassant')).toBe(false);
    expect(playAction(p.state,{from:c.from,to:c.to})).toBeNull();
  });
});
