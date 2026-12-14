/** Đối chiếu các thế lệch điểm bằng tìm kiếm bot cùng góc nhìn công khai. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { replay, type Game } from '../games';
import { searchWeirdBot } from '../../../src/weird/bot/search';
import { stateFromHintSnapshot, weirdPublicSnapshot } from '../../../src/weird/view';
import type { measure } from '../metrics';

type Point = ReturnType<typeof measure>;
type Example = Game & { probe?: Point; probes?: Point[] };
type Key = { id: number; ply: number };
const [data, summary] = process.argv.slice(2);
const games: Example[] = gunzipSync(readFileSync(data)).toString().trim().split('\n').map(x => JSON.parse(x));
const stats: { cases?: Key[]; hard_examples?: Record<string, Key[]> } = JSON.parse(readFileSync(summary, 'utf8'));
for (const { id, ply } of stats.cases ?? Object.values(stats.hard_examples!).flat()) {
  const game = games[id];
  const point = game.probe ?? game.probes!.find(p => p.ply === ply);
  assert(game.split === 'train' && point?.ply === ply && point.deep.depth === 3);
  const state = replay(game).played[ply - 1].state;
  const position = stateFromHintSnapshot(weirdPublicSnapshot(state));
  function search(maxNodes: number, maxDepth: number) {
    const { candidates, depth, nodes } = searchWeirdBot(position, { maxNodes, maxDepth });
    return { depth, nodes, best: candidates[0] };
  }
  const initial = search(16384, 4);
  // Chỉ tìm lại những thế chưa đủ độ sâu để đối chiếu.
  const retry = initial.depth < 3 ? search(65536, 3) : null;
  console.log(JSON.stringify({ id, ply, public384: point.base, public4096: point.deep, initial, retry }));
}
