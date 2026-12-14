// Đối chiếu riêng các thế quyết định còn sót bằng bộ tìm kiếm khác, cùng góc nhìn.
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { searchWeirdBot } from '../../../src/weird/bot/search';
import { stateFromHintSnapshot, weirdPublicSnapshot } from '../../../src/weird/view';
import { replay, type Game } from '../games';
import { type measure } from '../metrics';

const [file, results, offset, stride] = process.argv.slice(2);
const lines = (name: string) => gunzipSync(readFileSync(name)).toString().trim().split('\n');
const games = lines(file);
let index = 0;
for (const line of lines(results)) {
  const { id, more } = JSON.parse(line);
  const game: Game & { probe: ReturnType<typeof measure> } = JSON.parse(games[id]);
  const { deep, ply } = game.probe;
  if (deep.depth !== 3 || Math.abs(deep.score) < 50000 || deep.score * more.score >= 50000 ** 2) continue;
  if (index++ % Number(stride) !== Number(offset)) continue;
  const view = stateFromHintSnapshot(weirdPublicSnapshot(replay(game).played[ply-1].state));
  const { candidates, nodes, depth } = searchWeirdBot(view, { maxNodes: 65536, maxDepth: 4 });
  console.log(JSON.stringify({ id, ply, score: more.score, reference: deep.score, nodes, depth, best: candidates[0] }));
}
