import { describe, expect, it } from 'vitest';
import { boardFromFen, nameOf, parseSquare, type WeirdState } from './board';
import { legalMoves, playAction, weirdStatus, weirdViewStatus, weirdReviewLeaf, withSeen } from './game';
import type { PortalLab } from './weather/portalLab';

const draw = { over: true, winner: null, reason: 'insufficient' } as const;
const sq = (s: string) => parseSquare(s)!;
const study = [
  { color: 'w', fen: 'k7/2K5/1B6/2B5/8/8/8/8 w - - 0 1', from:'b6', into:'a7', out:'c8', mate:'b7'},
  { color: 'b', fen: '8/8/8/8/2b5/1b6/2k5/K7 b - - 0 1', from:'b3', into:'a2', out:'c1', mate:'b2'},
] as const;
function start(fen: string, wx?: PortalLab): WeirdState { return withSeen({...boardFromFen(fen), labPortal: wx}); }
function gates(seed: number, sc: typeof study[number], extra: Partial<PortalLab> = {}): PortalLab {
  return {seed, rng: seed, ply:5, left:9, pairs:[[sq(sc.into),sq(sc.out)]], ...(sc.color==='b'?{mirrored:true as const}:{}), ...extra};
}
describe('insufficient material must not preempt a bishop colour change through a live portal', () => {
  for (const sc of study) {
    it(sc.color + ': native move from the unmodified two bishops position mates on seed 7', () => {
      const s=start(sc.fen,gates(7,sc));
      expect(weirdStatus(s).over).toBe(false);
      expect(weirdViewStatus(s,sc.color).over).toBe(false);
      expect(weirdReviewLeaf(s).status.over).toBe(false);
      const a=playAction(s,{from:sc.from,to:sc.into});
      if(!a || a==='forbidden') throw Error('portal entry blocked by premature adjudication');
      expect(a.events).toContainEqual(expect.objectContaining({type:'labPortal',effect:'arrived',to:sc.mate}));
      expect(a.state.board[sq(sc.mate)]?.type).toBe('b');
      expect(weirdStatus(a.state)).toEqual({over:true,winner:sc.color,reason:'checkmate'});
    });
    it(sc.color + ': all 128 configured seeds permit the actual API action, including 35 mate-in-one outcomes', () => {
      let wins=0;
      for(let seed=1; seed<=128; ++seed) {
        const s=start(sc.fen,gates(seed,sc)), a=playAction(s,{from:sc.from,to:sc.into});
        if(!a || a==='forbidden') throw Error('unplayable seed ' + seed);
        const final=weirdStatus(a.state);
        if(final.over && final.reason==='checkmate') {wins++;expect(final.winner).toBe(sc.color);}
      }
      expect(wins).toBe(35);
    });
    it(sc.color + ': a scheduled opening and its last tick are live, expiry restores the old material test', () => {
      for(const wx of [gates(7,sc,{pending:true,left:0}), gates(7,sc,{left:1})]) {
        const s=start(sc.fen,wx);
        expect(weirdStatus(s).over).toBe(false);
        const a=playAction(s,{from:sc.from,to:sc.into});
        if(!a || a==='forbidden') throw Error('lost final portal tick');
        expect(weirdStatus(a.state)).toEqual({over:true,winner:sc.color,reason:'checkmate'});
      }
      for(const wx of [undefined,gates(7,sc,{left:0}),gates(7,sc,{pairs:[]})])
        expect(weirdStatus(start(sc.fen,wx))).toEqual(draw);
      const last=start(sc.fen,gates(7,sc,{left:1}));
      const k=legalMoves(last).find(x=>last.board[x.from]?.type==='k')!;
      const noGate=playAction(last,{from:sc.color==='w'?'c7':'c2',to:nameOf(k.to)});
      if(!noGate || noGate==='forbidden') throw Error('king control missing');
      expect(noGate.state.labPortal?.left).toBe(0);
      expect(weirdStatus(noGate.state)).toEqual(draw);
    });
  }
  // Same boards and moves with and without actual open endpoints. No mobility/skill precondition.
  for(const turn of ['w','b'] as const) for(const [label, board] of [
    ['bare kings','k7/2K5/8/8/8/8/8/8'],
    ['single bishop','k7/2K5/1B6/8/8/8/8/8'],
    ['single knight','k7/2K5/1N6/8/8/8/8/8'],
    ['same-colour bishops, unreachable gates','k7/2K5/1B6/2B5/8/8/8/8'],
  ] as const){
    it('C13 '+turn+' '+label+': live in the native game, both views and review; no-gate control still draws',()=>{
      // Choose legal positions for either side (no already-mated/stalemated king).
      const fen=board.replace('k7/2K5','3k4/7K')+' '+turn+' - - 0 1';
      const sc=study[0], pair=[[sq('a2'),sq('h1')]] as const;
      const wx=gates(7,sc,{pairs:pair,left:1});
      const s=start(fen,wx);
      for (const st of [weirdStatus(s),weirdReviewLeaf(s).status,weirdViewStatus(s,'w'),weirdViewStatus(s,'b')])
        expect(st.over).toBe(false);
      const k=legalMoves(s).find(x=>s.board[x.from]?.type==='k')!;
      const a=playAction(s,{from:nameOf(k.from),to:nameOf(k.to)});
      if(!a||a==='forbidden')throw Error('live portal suppressed a legal king move');
      expect(a.state.labPortal?.left).toBe(0);
      expect(weirdStatus(a.state)).toEqual(draw);
      for(const gone of [undefined,{...wx,pairs:[]},{...wx,left:0},{...wx,left:0,pending:true as const}])
        expect(weirdStatus(start(fen,gone))).toEqual(draw);
    });
  }
  it('C13 defers only insufficient material, not a fifty-move or threefold draw',()=>{
    const s=start('4k3/8/8/8/8/8/8/4K3 w - - 0 1',gates(7,study[0]));
    expect(weirdStatus({...s,halfmove:100})).toEqual({...draw,reason:'fifty'});
    const key=s.seen[s.seen.length-1];
    expect(weirdStatus({...s,seen:[key,key,key]})).toEqual({...draw,reason:'threefold'});
  });
  it('C13 preserves actual checkmate and stalemate even with open endpoints',()=>{
    for (const [fen,reason] of [['7k/6Q1/5K2/8/8/8/8/8 b - - 0 1','checkmate'],['7k/5Q2/5K2/8/8/8/8/8 b - - 0 1','stalemate']] as const)
      expect(weirdStatus(start(fen,gates(7,study[0])))).toEqual({over:true,winner:reason==='checkmate'?'w':null,reason});
  });
});
