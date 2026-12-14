// Kiểm tra chéo khi nước đầu đổi nhưng nhãn 4.096 nút của bộ cũ chưa hoàn tất.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { searchWeirdBot } from '../../../src/weird/bot/search';
import { stateFromHintSnapshot, weirdPublicSnapshot } from '../../../src/weird/view';
import { replay, type Game } from '../games';
import type { measure } from '../metrics';

const [file, old, current] = process.argv.slice(2);
const lines = (path: string) => gunzipSync(readFileSync(path)).toString().trim().split('\n');
const games = lines(file);
const before = new Map(lines(old).map(row => {
  const { id, best } = JSON.parse(row);
  return [id, best];
}));
for (const line of lines(current)) {
  const { id, best } = JSON.parse(line);
  if (best === before.get(id)) continue;
  const game: Game & { probe: ReturnType<typeof measure> } = JSON.parse(games[id]);
  const { deep, ply } = game.probe;
  if (deep.depth === 3) continue;
  const view = stateFromHintSnapshot(weirdPublicSnapshot(replay(game).played[ply - 1].state));
  const { candidates, nodes, depth } = searchWeirdBot(view, { maxNodes: 65536, maxDepth: 4 });
  const selected = candidates.find(({ move: m }) => [m.from, m.to, m.promotion ?? '', m.via].join('') === best);
  assert(selected);
  console.log(JSON.stringify({ id, ply, depth, nodes, best: candidates[0], selected }));
}
