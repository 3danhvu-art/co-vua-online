const assert = require('node:assert/strict');
const {Chess} = require(process.env.CHESS_JS || 'chess.js');
const c = new Chess('7k/6p1/2n5/4Np2/2R5/3P4/P7/1K6 b - - 0 1');
assert.equal(c.get('e5').color, 'w');
const m=c.move({from:'c6',to:'e5'});
assert.equal(m.captured,'n');
assert.equal(c.get('e5').color,'b');
console.log('Fixture verified: legal Black Knight c6×e5 captures White Knight.');
