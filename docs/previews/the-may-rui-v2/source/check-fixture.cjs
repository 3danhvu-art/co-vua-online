const assert = require('node:assert/strict');
const { Chess } = require('chess.js');
const f = require('./fixture.json');
const game = new Chess();
game.clear();
for (const [square, [color, type]] of Object.entries(f.board)) assert.equal(game.put({color, type}, square), true);
const start = new Chess(game.fen());
assert.equal(start.turn(), f.caster);
assert.equal(start.isCheck(), false);
assert.equal(start.isGameOver(), false);
for (const b of f.branches) {
  assert.equal(b.dice.length, 2);
  assert(b.dice.every(x => Number.isInteger(x) && x >= 1 && x <= 6));
  assert.equal(b.dice.reduce((a,x) => a+x,0), b.total);
}
const fear = f.branches[1];
for (const square of fear.affected) {
  assert(fear.shownRanks.includes(Number(square[1])));
  assert.equal(start.get(square).color, f.caster);
}
const summon = f.branches[4];
assert(!start.get(summon.destination));
assert(summon.options.includes(summon.selected));
assert(summon.homeRanks.includes(Number(summon.destination[1])));
assert.equal(game.put({ type: summon.selected, color: f.caster }, summon.destination), true);
assert.equal(new Chess(game.fen()).isCheck(), false);
const fenBlack = game.fen().split(' ');
fenBlack[1] = 'b';
assert.equal(new Chess(fenBlack.join(' ')).isCheck(), false);
console.log('Five fixed rolls, caster side, Fear example, empty home-rank d2 and both Kings safe verified. No new game rules tested.');
