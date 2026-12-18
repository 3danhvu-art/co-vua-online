/** Optional occupancy/orthodox chess legality check; this is not an implementation of Mù. */
const {Chess}=require(process.env.CHESS_JS || 'chess.js');
const F=require('./fixture.json');
const assert=require('node:assert/strict');
let count=0;
for(const [name,obj] of Object.entries(F)) {
 let chess=new Chess(obj.fen);
 const moves=obj.moves ?? [obj.move];
 const target=chess.get('d3');
 assert.deepEqual(target,{type:'p',color:'w'});
 for(const m of moves) {
  if(!m.attempt) {
   const q=chess.move({from:m.from,to:m.to});
   assert(q&&!q.captured);assert(!chess.inCheck()); count++;
   continue;
  }
  assert.equal(chess.turn(),'b');
  assert.equal(chess.get(m.from)?.type,'r');assert(!chess.get(m.to));
  assert(chess.moves({square:m.from,verbose:true}).some(q=>q.to===m.attempt&&q.captured==='p'));
  if(name==='main') {
   assert.equal(m.attempt[1],m.to[1]);
   assert.equal(Math.abs(m.attempt.charCodeAt(0)-m.to.charCodeAt(0)),1);
   assert(!chess.moves({square:m.from,verbose:true}).some(q=>q.to===m.to),'forced landing is not a rook move');
   const rook=chess.remove(m.from);
   assert(chess.put(rook,m.to));
   const [pos,_,castle,ep,half,full]=chess.fen().split(' ');
   assert(!chess.inCheck(),'not self-check');
   chess=new Chess([pos,'w',castle,ep,Number(half)+1,Number(full)+1].join(' '));
  } else {
   for(const s of obj.blockedFlanks)assert(chess.get(s));
   assert.equal(Number(m.to[1])-Number(m.attempt[1]),1);assert.equal(m.to[0],m.attempt[0]);
   assert(chess.move({from:m.from,to:m.to}));
  }
  assert(!chess.inCheck(),'the attempted capture did not result in check');
  assert.deepEqual(chess.get(m.attempt),target);
 }
 assert.deepEqual(chess.get('d3'),target);
}
assert.equal(count,7);
console.log('7 nước thường hợp lệ; 2 đích ăn biểu kiến; ví dụ đáp lệch/đứng trước đều không tự chiếu, không chiếu hoặc ăn quân.');
