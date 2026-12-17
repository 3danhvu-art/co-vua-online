import { describe, expect, it } from 'vitest';
import { parseSquare, type WeirdState } from './board';
import { withHand } from './cards/test-utils';
import { analyseWeird, MATE, WEIRD_ANALYSIS_LIMITS } from './engine';
import { playAction, weirdStatus, type WeirdAction } from './game';
import { tacticalCards } from './reviewCards';
import { setup, withWeather } from './test-utils';
import { criticalBurn } from './forcing';

const move = { from:'b1', to:'c3' };
const review = { mode:'review', profile:'browser', maxDepth:2, maxNodes:4096, played:move, now:() => 0 } as const;
function apply(state: WeirdState, action: WeirdAction) {
  const step = playAction(state, action);
  if (!step || step === 'forbidden') throw Error(JSON.stringify(action));
  return step.state;
}
function position(card: 'cleanse' | 'shorten', shield = false) {
  const board = setup('r6k/8/8/8/8/8/5PPP/1N4K1 w - - 0 1', shield ? { b1:['shield'] } : {},
    card === 'cleanse' ? {a8:{stun:2}} : {});
  const ice = withWeather(board, {kind:'ice',tiles:card === 'shorten'
    ? [{skill:'wall',squares:[parseSquare('a5')!],left:5}] : []});
  return withHand(withHand(ice, 'w',[],{queue:[]}), 'b',[card],{queue:[]});
}

describe('Đối đáp chiến thuật Weird 5.8', () => {
  it.each(['shorten','cleanse'] as const)('tìm ra %s và đòn Xe dù vẫn có nước bàn', card => {
    const root = position(card);
    const r = analyseWeird(root,review);
    expect(r.playedScore).toBe(-MATE + 4);
    expect(r.score).toBeGreaterThan(r.playedScore!);
    expect(r.playedActionLine).toMatchObject([move,{card},{from:'a8',to:'a1'},{from:'c3',to:'d1'},{from:'a1',to:'d1'}]);
    const end = r.playedActionLine!.reduce(apply,root);
    expect(weirdStatus(end)).toEqual({over:true,reason:'checkmate',winner:'b'});
    expect(end.weather!.ply).toBe(4);
    expect(r.review).toBeUndefined();
    expect(r.specialActions).toBe(true);
    expect(r.nodes).toBeLessThanOrEqual(review.maxNodes);
  });

  it('Shield chặn nước ăn sau khi đối thủ rút ngắn tường băng', () => {
    const root = position('shorten',true);
    const r = analyseWeird(root,review);
    expect(r.playedScore).toBeGreaterThan(-MATE / 2);
    const end = r.playedActionLine!.reduce(apply,root);
    expect(weirdStatus(end).over).toBe(false);
    expect(end.board[parseSquare('d1')!]?.spent).toContain('shield');
  });

  it('giữ riêng tay bài, Shield và nhánh đang chấm dở', () => {
    const root = position('shorten');
    const hidden = withHand(position('shorten',true),'b',['stun']);
    const meter = {mode:'public', ...WEIRD_ANALYSIS_LIMITS.public} as const;
    expect(analyseWeird(root,meter)).toEqual(analyseWeird(hidden,meter));
    const one = analyseWeird(root,{...review,maxDepth:1});
    const interrupted = analyseWeird(root,{...review,now:(() => { let i = 0; return () => i++ > 1 ? 5000 : 0; })()});
    expect(interrupted.depth).toBeLessThan(2);
    expect(interrupted.playedActionLine).toBeUndefined();
    if (interrupted.depth === 1) expect(interrupted.score).toBe(one.score);
  });

  it('ưu tiên cứu quân sắp cháy, bỏ qua tay hết quyền và lượt đã dùng lá', () => {
    const root = withHand(setup('r6k/8/8/8/8/8/5PPP/1N4K1 w - - 0 1',{}, {b1:{burn:4}}),
      'w',['stun','cool'],{queue:[]});
    const choices = tacticalCards(root,false,true);
    expect(choices[0]).toEqual({card:'cool',hand:1,targets:['b1']});
    expect(tacticalCards(withHand(root,'w',['stun']),false,true)).toEqual([{card:'stun',hand:0,targets:['a8']}]);
    expect(tacticalCards(apply(root,choices[0]),false,true)).toEqual([]);
    expect(tacticalCards(withHand(root,'w',['cool'],{played:10}),false,true)).toEqual([]);
  });

  it('thanh điểm thấy đường thí Hậu trong 512 nút và không bỏ qua nước đáp', () => {
    const state = setup('5r1k/6pp/7N/8/2Q5/8/8/6K1 w - - 0 1');
    const r = analyseWeird(state,{mode:'public',...WEIRD_ANALYSIS_LIMITS.public,maxNodes:512});
    expect(r.score).toBe(MATE-3);
    expect(r.nodes).toBeLessThanOrEqual(512);
    expect(weirdStatus(r.line.reduce(apply,state))).toEqual({over:true,winner:'w',reason:'checkmate'});
  });

  it('thấy Xe phải rời thảm lửa trước tầng cháy thứ năm và xét hạn của thảm', () => {
    const root = withWeather(setup('7k/8/8/8/8/8/8/R6K b - - 0 1',{}, {a1:{burn:3}}),
      {kind:'lava',tiles:[{skill:'carpet',squares:[0],left:6}]});
    const r = analyseWeird(root,{mode:'public',maxDepth:1,maxNodes:4096});
    expect(r.line[1]?.from).toBe('a1');
    const next = apply(root,r.line[0]);
    expect(criticalBurn(next)).toBe(true);
    expect(criticalBurn(withWeather(next,{kind:'lava',tiles:[{skill:'carpet',squares:[0],left:2}]}))).toBe(false);
  });

  it('thí Xe đổi Mã rồi ăn Hậu có bù đắp sau khi mất cả Tượng, không tự gán Thiên tài', () => {
    const root = setup('2nkn3/1q1np3/8/1N6/6B1/8/7K/R2R4 w - - 0 1');
    const r = analyseWeird(root,{mode:'review',maxDepth:3,maxNodes:4096,played:{from:'d1',to:'d7'}});
    expect(r.review).toMatchObject({kind:'best',motif:'compensation',line:[
      {from:'d1',to:'d7'},{from:'b7',to:'d7'},{from:'g4',to:'d7'},{from:'d8',to:'d7'},
    ]});
  });
});

it('5.8.1 · thế 12977, khi hết nước bàn phải tính cả Thanh Tẩy và Suy Giảm', () => {
  const board = setup('7k/5Q2/8/8/P7/8/8/R5K1 b - - 0 1', { g1: ['quick'] }, { g1: { chill: 2 } });
  const storm = withWeather(board, { kind: 'disaster', ply: 83,
    pending: { skill: 'collapse', at: 85, squares: [44, 51, 30, 25] },
    tiles: [{ skill: 'quake', squares: [47, 43, 51, 30], left: 3 }] });
  const root = withHand(withHand(storm, 'w', ['cleanse'], { queue: [], played: 8, energy: 1 }),
    'b', ['weaken', 'stun'], { queue: [], played: 5, energy: 5 });
  const played = { card: 'stun', hand: 1, targets: ['f7'] } as const;
  const selective = analyseWeird(root, { ...review, played, maxDepth: 3 });
  expect(selective.depth).toBe(3);
  expect(selective.playedScore).toBe(-MATE + 4);
  expect(weirdStatus(selective.playedActionLine!.reduce(apply, root))).toEqual({ over: true, reason: 'checkmate', winner: 'w' });
  const r = analyseWeird(root, { ...review, played, maxDepth: 4, maxNodes: 32768 });
  expect(r.depth).toBe(4);
  expect(r.keepCard).toBeUndefined();
  expect(r.playedScore).toBe(-MATE + 4);
  expect(r.score).toBeGreaterThan(r.playedScore!);
  expect(r.playedActionLine).toMatchObject([played, { card: 'cleanse' }, { from: 'a1' },
    { card: 'weaken' }, { to: expect.stringMatching(/8$/) }]);
  expect(weirdStatus(r.playedActionLine!.reduce(apply, root))).toEqual({ over: true, reason: 'checkmate', winner: 'w' });
});
