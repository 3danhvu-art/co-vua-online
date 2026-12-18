const assert=require('node:assert/strict');
const {Chess}=require(process.env.CHESS_JS||'chess.js');
const F=require('./fixture.json');
const g=new Chess(F.fen);
const clocks=[];
let own=0;
for (const [i,[f,from,to,side]] of F.moves.entries()){
  assert.equal(g.turn(),side);
  assert(g.move({from,to}));
  assert.equal(g.inCheck(),f===F.declaredCheckFrame);
  if(f===F.declaredCheckFrame){
    assert.equal(g.get(F.declaredCheckKing).type,'k');
    assert.equal(g.get(F.checkingPiece).type,'r');
    assert(!g.isCheckmate());
    own=2;
  } else if (side==='w' && own>0) own--;
  clocks.push([Math.max(0,F.activationWindowShared-i-1),own]);
}
assert.deepEqual(clocks,[[5,0],[4,0],[3,0],[2,0],[1,2],[0,2],[0,1],[0,1],[0,0]]);
console.log('Nine orthodox legal fixture moves incl Rg2+, Kf8; separately modeled clocks validated (not Cấm Chiếu rule engine).');
