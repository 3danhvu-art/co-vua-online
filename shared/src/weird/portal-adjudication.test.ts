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
  it('keeps dead-material controls: unreachable endpoint colours or fewer than two bishops', () => {
    const sc=study[0];
    expect(weirdStatus(start(sc.fen,gates(7,sc,{pairs:[[sq('a2'),sq('h1')]]})))).toEqual(draw);
    for(const fen of ['k7/2K5/1B6/8/8/8/8/8 w - - 0 1','k7/2K5/1N6/8/8/8/8/8 w - - 0 1','k7/2K5/8/8/8/8/8/8 w - - 0 1'])
      expect(weirdStatus(start(fen,gates(7,sc)))).toEqual(draw);
  });
});
