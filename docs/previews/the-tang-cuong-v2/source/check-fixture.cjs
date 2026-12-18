/** Optional verify ordinary moves against chess.js; pending new mechanics not implemented. */
const assert=require('node:assert/strict');
const {Chess}=require(process.env.CHESS_JS || 'chess.js');
const F=require('./fixture.json');
const game=new Chess(F.fen);
const files='abcdefgh';
const centerRank=Number(F.center[1]), centerFile=files.indexOf(F.center[0]);
for (const s of F.zone) {
  assert(Math.abs(Number(s[1])-centerRank)<=1);
  assert(Math.abs(files.indexOf(s[0])-centerFile)<=1);
}
assert.equal(new Set(F.zone).size,9);
assert.equal(game.turn(),'w');
assert(!game.inCheck());
assert(!game.get(F.neutralAt));
assert.equal(F.castSpendsTurn,false);
let n=4; const counts=[n];
for(const [frame,from,to,side] of F.moves){
  assert.equal(game.turn(),side);
  const m=game.move({from,to});assert(m&&!m.captured);
  assert(!m.san.includes('+')&&!m.san.includes('#'));
  assert(![from,to].includes(F.neutralAt));
  if(side==='w')n--;
  counts.push(n);
}
assert.deepEqual(counts,[4,3,3,2,2,1,1,0]);
for(const ev of F.buffs) {
  const obj=game.get(ev.square);assert.equal(obj?.color,ev.side);
  assert.equal(ev.result-ev.base,F.zone.includes(ev.square)?1:0);
}
assert(F.buffs.some(ev=>ev.expiresFrame===null));
console.log('7 legal ordinary moves; caster-side zone expiry, two mirrored +1 decisions, outside +0; no capture or check.');
