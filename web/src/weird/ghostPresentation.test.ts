import { describe, expect, it } from 'vitest';
import { playAction, parseSquare, type WeirdAction, type WeirdState, weirdView } from 'shared';
import { withHand } from '../../../shared/src/weird/cards/test-utils';
import { setup } from '../../../shared/src/weird/test-utils';
import { apparentGhostMove, apparentNotation } from './ghostPresentation';
import { cardStep } from './cardPresentation';
import { loopsOf } from './vfxPlan';
import { actionNotation, pieceInfo } from './gameView';
import { vietnamese } from '../i18n/locale';

function apply(before: WeirdState, action: WeirdAction) {
  const accepted=playAction(before,action);
  if(!accepted||accepted==='forbidden') throw new Error('Unexpected invalid action: ' + JSON.stringify(action));
  return accepted;
}
const setupGhost = () => {
  const start=withHand(setup('4k3/2p5/8/8/8/8/4P3/R3K3 w - - 0 1'),'w',['reinforce']);
  return apply(start,{card:'reinforce',hand:0,targets:['d2'],piece:'q'}).state;
};
const sq = (s: string) => parseSquare(s)!;

describe('Projected Trợ Quân movement from accepted Weird actions', () => {
  it('looks like a Pawn double move, never a Queen or secret tag', () => {
    const state=setupGhost();
    const action={ghost:{from:'d2',to:'d4'}} as const;
    const result=apply(state,action);
    expect(result.state.board[sq('d2')]?.type).toBe('q');
    expect(result.state.board[sq('d4')]).toBeNull();
    const publicStep=apparentGhostMove(state,result.state,action,'b');
    expect(publicStep).toEqual({from:'d2',to:'d4',side:'w',type:'p',sprite:'wp',sourceSprite:'wp'});
    expect(apparentNotation(publicStep!)).toBe('d2-d4');
    expect(actionNotation(action,result,'w','b',vietnamese,state)).toBe('d2-d4');
    expect(actionNotation(action,result,'w','w',vietnamese,state)).toBe('[Nước giả d2-d4]');
    expect(apparentGhostMove(state,result.state,action,'w')).toBeNull();
    expect(apparentGhostMove(state,result.state,action,null)).toBeNull();
    expect(cardStep(state,result,action,'b').shots).toEqual([]);
    expect(cardStep(state,result,action,'w').shots).toEqual([{name:'card.ghostMove',squares:['d2','d4'],sprite:'wp',pose:true}]);
  });

  it('does not synthesize a move for a skip, unknown endpoints or an unconfirmed ghost', () => {
    const state=setupGhost();
    const action={ghost:null} as const;
    const result=apply(state,action);
    expect(apparentGhostMove(state,result.state,action,'b')).toBeNull();
    expect(apparentGhostMove(state,result.state,{ghost:{from:'d2',to:'d4'}},'b')).toBeNull();
    expect(actionNotation(action,result,'w','b',vietnamese,state)).toBe('(nước ẩn)');
  });

  it('moves a real-looking Rook back to its original square for the observer and dissolves its phantom for owner', () => {
    const state=setupGhost();
    const away=apply(state,{ghost:{from:'a1',to:'a3'}});
    const between=apply(away.state,{from:'c7',to:'c6'});
    const action={ghost:{from:'a3',to:'a1'}} as const;
    const back=apply(between.state,action);
    expect(back.state.cards?.ghost?.at.a1).toBeUndefined();
    expect(apparentGhostMove(between.state,back.state,action,'b')).toEqual(
      {from:'a3',to:'a1',side:'w',type:'r',sprite:'wr',sourceSprite:'wr'},
    );
    expect(cardStep(between.state,back,action,'w').shots).toEqual([{name:'card.ghostEnd',squares:['a3']}]);
    expect(cardStep(between.state,back,action,'b').shots).toEqual([]);
  });

  it('suppresses the masked wait sentinel without hiding real vs exposed wait states', () => {
    const state=setupGhost();
    const visible=weirdView(state,'b');
    const waiting=visible.board[sq('d2')]!;
    expect(waiting.wait).toBe(1);
    expect(pieceInfo(waiting,'d2',vietnamese,'b').status).toEqual([]);
    expect(loopsOf(visible,'b')).not.toContainEqual({name:'status.wait',squares:['d2']});
    expect(pieceInfo({...waiting,known:true},'d2',vietnamese,'b').status).toContain(vietnamese('cards.tag.waiting',1));
    expect(loopsOf(visible,'w')).toContainEqual({name:'status.wait',squares:['d2']});
    expect(pieceInfo({...waiting,masked:undefined},'d2',vietnamese,'b').status).toContain(vietnamese('weirdLocal.restStatus'));
  });
});
