const ids = ['c6b4','c4c5','f5f4','c5c7','b4d3'];
const {Chess} = require(process.argv[2] || 'chess.js');
const c = new Chess('7k/6p1/2n5/5p2/2R1P3/6N1/P7/1K6 b - - 0 1');
if(c.isCheck() || c.isGameOver())throw Error('Initial fixture invalid');
const moves=ids.map(id=>{
 const m=c.move({from:id.slice(0,2),to:id.slice(2)});
 if(c.isCheck() || c.isGameOver())throw Error('Fixture unexpectedly checks or terminates');
 return {from:m.from,to:m.to,color:m.color,san:m.san};
});
console.log(JSON.stringify({legal:true,moves}));
