import { expect, it } from 'vitest';
import type { Color } from '../../rules';
import { nameOf, other, type WeirdState } from '../board';
import { legalMoves, playAction, weirdStatus, type WeirdAction } from '../game';
import { setup } from '../test-utils';
import { withHand } from '../cards/test-utils';

const ok = (s: WeirdState, a: WeirdAction) => {
  const applied = playAction(s, a);
  if (!applied || applied === 'forbidden') throw new Error(JSON.stringify(a));
  return applied;
};
for (const side of ['w','b'] as Color[]) for (const short of [true,false]) {
  const white=side==='w', r=white?'1':'8', far=white?'8':'1';
  const home=short ? '4K2R' : 'R3K3';
  const board=(pawns: string) => white ? '7k/'+pawns.toLowerCase()+'/8/8/8/8/8/'+home : home.toLowerCase()+'/8/8/8/8/8/'+pawns+'/7K';
  const from=(short?'h':'a')+r, castle={from:'e'+r,to:(short?'g':'c')+r,via:'forceCastle' as const};
  const extra=(short?'f':'d')+r, dest=(short?'f':'d')+far, finish={from:extra,to:dest};
  const rights=white?(short?'K':'Q'):(short?'k':'q');
  const start=(ward:boolean,pawns='6PP')=> setup(board(pawns)+' '+side+' '+rights+' - 0 1',{[from]:['castle']},ward?{[from]:{labWard:'shield'}}:{});
  const pending=(s:WeirdState)=>ok(s,castle).state;
  const candidate=(s:WeirdState)=>legalMoves(s).some(m=>nameOf(m.from)===extra&&nameOf(m.to)===dest);
  const label=side+(short?'O-O':'O-O-O');
  it(label+': bonus mat thật, bỏ bước không mat',()=>{
    const s=pending(start(false));
    expect(s.turn).toBe(side);
    expect(candidate(s)).toBe(true);
    expect(weirdStatus(ok(s,finish).state)).toMatchObject({winner:side,reason:'checkmate'});
    expect(weirdStatus(ok(s,{from:extra,to:extra}).state).over).toBe(false);
  });
  it(label+': không cho chiếu thường hay Xe còn Khiên mat',()=>{
    for (const s of [pending(start(false,'6P1')),pending(start(true))]) {
      expect(candidate(s)).toBe(false);
      expect(playAction(s,finish)).toBeFalsy();
    }
  });
  it(label+': Trợ Quân còn chắn được không phải mat',()=>{
    const s=pending(withHand(start(false),other(side),['reinforce']));
    expect(candidate(s)).toBe(false);
    expect([null,'forbidden']).toContain(playAction(s,finish));
  });
}
