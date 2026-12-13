/** Dựng lại thế trước hành động có chỉ số ply, rồi thử lại thanh điểm từ góc nhìn công khai. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { analyseWeird } from '../../src/weird/engine';
import { weirdPublicSnapshot } from '../../src/weird/view';
import { digest, replay, type Game } from './games';

const [file, idText, plyText] = process.argv.slice(2);
const id = Number(idText), ply = Number(plyText);
const lines = gunzipSync(readFileSync(file)).toString().trim().split('\n');
assert(Number.isInteger(id) && id >= 0 && id < lines.length, 'Invalid game index');
const game: Game = JSON.parse(lines[id]);
assert(game.id === id && Number.isInteger(ply) && ply >= 0 && ply < game.moves.length, 'Invalid action index');
const { start, played } = replay(game);
const state = ply === 0 ? start : played[ply - 1].state;
const snapshot = weirdPublicSnapshot(state);
const scores = [384, 768, 4096].map(maxNodes => {
  const maxDepth = maxNodes === 4096 ? 3 : 2;
  return { maxNodes, ...analyseWeird(state, { mode: 'public', maxDepth, maxNodes }) };
});
console.log(JSON.stringify({ id, ply, hash: digest(snapshot), snapshot, scores }, null, 2));
