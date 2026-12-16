import { describe, expect, it } from 'vitest';
import { planBotTurn, chooseBotTurn } from './bot/levels';
import { withHand } from './cards/test-utils';
import { analyseWeird, MATE } from './engine';
import { legalMoves, playAction, weirdStatus, type WeirdAction } from './game';
import { setup, withWeather } from './test-utils';
import { checkTurnLoss } from './turnTactics';
import { weirdHintSnapshot } from './view';
import type { WeirdState } from './board';

const opts = { maxNodes: 96, now: () => 0 };
const review = { mode:'review', profile:'browser', now:() => 0 } as const;
function apply(state: WeirdState, action: WeirdAction) {
  const step = playAction(state, action);
  if (!step || step === 'forbidden') throw new Error(JSON.stringify(action));
  return step.state;
}

describe('Phòng thủ trọn lượt', () => {
  const trapped = withHand(setup('6k1/2Q5/7Q/8/8/7B/8/K7 b - - 0 1'), 'b',
    ['weaken','cleanse','cleanse','revive','stun'], {queue:['revive']});
  const shift = {card:'shiftTile',hand:0,targets:['h5','g7']} as const;
  const ice = withWeather(setup('1n3k1K/n5q1/2p3p1/5p2/1r6/8/8/8 w - - 0 1',{}, {h8:{chill:2}}),
    {kind:'ice',tiles:[{skill:'wall',squares:[48,19,27,4,39],left:6}]});
  const blocked = withHand(withHand(ice,'w',['shiftTile']), 'b', ['shorten']);

  it('12946 · đổi lá cuối cứu hòa trước khi xếp hạng giữ bài', () => {
    expect(legalMoves(trapped)).toHaveLength(0);
    const actions = chooseBotTurn(weirdHintSnapshot(trapped),'hard',opts);
    expect(actions).toEqual([{swap:4}]);
    expect(weirdStatus(actions.reduce(apply,trapped))).toEqual({over:true,winner:null,reason:'stalemate'});
    const result = analyseWeird(trapped,{...review,played:{swap:1}});
    expect(result).toMatchObject({turnProof:{kind:'missedDraw'},score:0, actionLine:actions, specialActions:true});
    expect(result.playedScore).toBeLessThan(-MATE / 2);
    expect(result.review).toBeUndefined();
    expect(analyseWeird(trapped,{...review,played:actions[0]})).toMatchObject({
      turnProof:{kind:'savedDraw'}, score:0, playedScore:0,
    });
  });

  it('không đổi mất lá giải chiếu cuối dù lá mới có điểm giữ bài cao hơn', () => {
    const checked = withHand(blocked,'w',['shiftTile'],{queue:['stun']});
    expect(weirdStatus(checked)).toMatchObject({over:false,check:true});
    expect(weirdStatus(apply(checked,{swap:0}))).toMatchObject({over:true,reason:'checkmate'});
    const actions = chooseBotTurn(weirdHintSnapshot(checked),'hard',opts);
    expect(actions[0]).toMatchObject({card:'shiftTile'});
  });

  it('13176 · Dời Ô là bắt buộc, Rút Ngắn rồi đi quân thắng trong cùng lượt', () => {
    const after = apply(blocked,shift);
    const result = analyseWeird(blocked,{...review,played:shift});
    expect(result.turnProof?.kind).toBe('forcedLoss');
    expect(result.score).toBe(-MATE+2);
    expect(result.playedScore).toBe(result.score);
    expect(result.review).toBeUndefined();
    const actions = chooseBotTurn(weirdHintSnapshot(after),'hard',opts);
    expect(actions[0]).toMatchObject({card:'shorten'});
    expect(weirdStatus(actions.reduce(apply,after))).toMatchObject({over:true,winner:'b'});
    expect(weirdStatus(result.actionLine!.reduce(apply,blocked))).toMatchObject({over:true,winner:'b'});
  });

  it('vẫn tìm được lá Rút Ngắn phải đổi từ hàng chờ để chiếu hết', () => {
    const state = withHand(withHand(ice,'w',['shiftTile'],{played:9, queue:[]}), 'b',
      ['cleanse','revive','cleanse','revive','cleanse'], {queue:['shorten']});
    const proof = checkTurnLoss(state, shift, () => true);
    expect(proof?.kind).toBe('forcedLoss');
    expect(proof?.reply).toMatchObject([{swap:0},{card:'shorten'},{from:'b4',to:'c4'}]);
    expect(weirdStatus(proof!.reply.reduce(apply,apply(state,shift)))).toMatchObject({over:true,winner:'b'});
  });

  it('đổi bài khi đã dùng hết 10 lá vẫn có thể buộc thua', () => {
    const state = withHand(withHand(setup('k7/3Q4/2K5/8/8/8/8/8 b - - 0 1'),
      'b',['cleanse'],{played:10,queue:['revive']}),'w',[],{played:10,queue:[]});
    const proof = checkTurnLoss(state, {swap:0}, () => true);
    expect(proof?.kind).toBe('forcedLoss');
    expect(weirdStatus([...proof!.defense,...proof!.reply].reduce(apply,state))).toMatchObject({over:true,winner:'w'});
  });

  it('ngân sách dở dang không chứng minh thua bắt buộc, không chấm trong Hint hoặc thanh công khai', () => {
    let left = 2;
    expect(checkTurnLoss(trapped,{swap:1},() => left-- > 0)).toBeUndefined();
    expect(analyseWeird(trapped,{...review,played:{swap:1},maxNodes:2}).turnProof).toBeUndefined();
    for (const mode of ['hint','public'] as const) {
      expect(analyseWeird(blocked,{mode,played:shift,maxNodes:2048}).turnProof).toBeUndefined();
    }
  });

  it('không quy kết buộc thua khi có cách thoát qua lượt đáp', () => {
    const root = withHand(withHand(setup('8/8/4Q3/k7/3B4/P7/P7/4K3 b - - 0 1', {}, {d4:{fear:1}}),
      'w', []), 'b', []);
    const bad = {from:'a5',to:'a4'};
    const proof = checkTurnLoss(root,bad,() => true);
    expect(proof?.kind).toBe('escape');
    expect(weirdStatus([...proof!.defense,...proof!.reply].reduce(apply,root))).toMatchObject({over:true,winner:'w'});
    expect(weirdStatus(proof!.alternative!.reduce(apply,root)).over).toBe(false);
  });

  it('không suy đoán lá thật của đối thủ', () => {
    const a = weirdHintSnapshot(withHand(trapped,'w',['stun'],{queue:['fog']}));
    const b = weirdHintSnapshot(withHand(trapped,'w',['cool'],{queue:['weaken']}));
    expect(planBotTurn(a,'hard',opts)).toEqual(planBotTurn(b,'hard',opts));
  });
});
