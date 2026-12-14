import assert from 'node:assert/strict';
import { parseSquare, type WeirdState } from '../../../src/weird/board';
import { withHand, withCards } from '../../../src/weird/cards/test-utils';
import { CARD_CODES } from '../../../src/weird/cards/catalog';
import { at, setup, withWeather } from '../../../src/weird/test-utils';
import { cardBlocked, legalMoves, playAction, weirdInCheck, type WeirdAction } from '../../../src/weird/game';
import { explainPosition } from '../../../src/weird/explain';
import { attacks } from '../../../src/weird/moves';
import { envOf } from '../../../src/weird/weather/env';
import { weirdPublicSnapshot } from '../../../src/weird/view';

function act(state: WeirdState, input: WeirdAction) {
  const next = playAction(state, input);
  assert(next && next !== 'forbidden', JSON.stringify(input));
  return next.state;
}
const base = withWeather(setup('4k2r/8/8/8/8/8/8/R3K3 w - - 0 1'), { kind: 'ice' });
assert(!CARD_CODES.some(c => String(c) === 'ghost'));
for (const burn of [0, 1, 2, 4]) {
  const state = withHand(withWeather(setup('4k2r/8/8/8/8/8/8/R3K3 w - - 0 1', {}, { a1: { burn } }), {kind:'ice'}), 'w', ['cool']);
  let next = act(state, { card:'cool', hand:0, targets:['a1'] });
  assert.equal(next.turn, 'w');
  assert.equal(at(next,'a1')!.burn, Math.max(0, burn - 2));
  assert.equal(at(next,'a1')!.cold ?? 0, burn ? 0 : 3);
  if (burn) continue;
  const detail = explainPosition(next, null);
  const impact = detail.impacts.find(i => i.square === 'a1' && 'effect' in i.source && i.source.effect === 'cold');
  assert(impact);
  assert.equal(impact.destinations, -6); // 7 + 3 ô trước khi lạnh, còn 2 + 2.
  assert(impact.factors.restriction < 0);
  assert.equal(impact.factors.mobility, 0);
  assert.equal(impact.score, detail.current - explainPosition(state, null).current);
  const onTile = withWeather(next, { kind: 'ice', tiles: [{skill:'chill', squares:[0], left:3}] });
  const overlapping = explainPosition(onTile, null).impacts.find(i => 'effect' in i.source && i.source.effect === 'cold');
  assert(overlapping && overlapping.score === 0 && overlapping.destinations === 0);
  for (let i = 0; i < 3; i++) {
    const a1 = parseSquare('a1')!;
    assert.equal(at(next,'a1')!.cold, 3-i);
    assert(!attacks(next.board, a1, envOf(next)).includes(parseSquare('a4')!));
    assert(!legalMoves(next).some(m => m.from === a1 && m.to === parseSquare('a4')));
    next = act(next, { from: i%2 ? 'd1' : 'e1', to: i%2 ? 'e1' : 'd1' });
    next = act(next, { from: i%2 ? 'd8' : 'e8', to: i%2 ? 'e8' : 'd8' });
  }
  assert(attacks(next.board,0,envOf(next)).includes(parseSquare('a4')!));
}
for (const [piece, n] of [['p',1],['n',2],['b',3],['r',3],['q',5]] as const) {
  let state = act(withHand(base, 'w',['reinforce']), {card:'reinforce',hand:0,targets:['b2'],piece});
  for (let i = 0; i < n; i++) {
    assert.equal(state.cards!.ghost?.turns, n-i);
    assert.equal(at(state,'b2')!.wait, n-i);
    assert.equal(playAction(state, { from:'a1',to:'a2' }), null);
    state = act(state, {ghost:null});
    state = act(state, {from:i%2?'d8':'e8', to:i%2?'e8':'d8'});
  }
  assert.equal(state.cards!.ghost, null);
  assert(!at(state,'b2')!.masked);
}
let check = act(withHand(base, 'w',['reinforce']), {card:'reinforce',hand:0,targets:['b2'],piece:'q'});
check = act(act(check, {ghost:null}), {from:'h8', to:'h1'});
assert(weirdInCheck(check) && !check.cards!.ghost);
assert.equal(at(check,'b2')!.wait, 4);
assert.equal(act(check, {from:'e1',to:'e2'}).turn, 'b');
const noTime = withHand(base, 'w', ['timePlus']);
assert(cardBlocked(noTime, 'timePlus'));
const timed = withCards(noTime, c => ({ ...c, clock: {
  w: {initial:600, remaining:120}, b:{initial:300, remaining:50},
} }));
const added = act(timed, {card:'timePlus',hand:0});
assert.equal(added.cards!.clock!.w.remaining, 180);
assert.equal(added.cards!.clock!.b.remaining, 50);
assert.equal(added.turn, 'w');
assert.equal(added.weather!.ply, 0);
assert.deepEqual(weirdPublicSnapshot(added), weirdPublicSnapshot(noTime));
const black = withHand({ ...timed, turn: 'b' }, 'b', ['timePlus']);
const blackAdded = act(black, { card: 'timePlus', hand: 0 });
assert.equal(blackAdded.cards!.clock!.b.remaining, 80);
assert.equal(blackAdded.cards!.clock!.w.remaining, 120);
assert.equal(blackAdded.turn, 'b');
assert.equal(blackAdded.weather!.ply, 0);
assert.deepEqual(weirdPublicSnapshot(black), weirdPublicSnapshot(blackAdded));
let stunned = act(withHand(base, 'w',['stun']), {card:'stun',hand:0,targets:['h8']});
for (let i = 0; i < 2; i++) {
  assert.equal(at(stunned,'h8')!.stun, 2-i);
  assert(!legalMoves(stunned).some(m=>m.from === 63));
  stunned = act(stunned, {from:i?'d8':'e8',to:i?'e8':'d8'});
  stunned = act(stunned, {from:i?'d1':'e1',to:i?'e1':'d1'});
}
assert(legalMoves(stunned).some(m=>m.from === 63));
const effects = {stun:2, weak:2, burn:1, cold:3, fear:2, wait:1};
const dirty = setup('4k2r/8/8/8/8/2Pp4/1P6/P3K3 w - - 0 1', {}, {a1:effects,b2:effects,c3:effects,d3:effects,e1:effects});
const clean = act(withHand(withWeather(dirty,{kind:'ice'}),'w',['cleanse']), {card:'cleanse',hand:0,targets:['b2']});
for (const square of ['a1','b2','c3']) {
  const p = at(clean,square)!;
  assert.equal(p.wait,1);
  assert.equal(p.stun + p.weak + p.burn + p.cold! + p.fear,0);
}
assert.equal(at(clean,'e1')!.cold,3);
const around = act(withHand(withWeather(dirty,{kind:'ice'}),'w',['cleanse']), {card:'cleanse',hand:0,targets:['c2']});
assert.equal(at(around,'d3')!.cold,3);
assert.equal(at(around,'b2')!.cold,0);
console.log('Card simulation checks passed.');
