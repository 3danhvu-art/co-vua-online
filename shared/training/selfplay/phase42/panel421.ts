// Đối chiếu trên toàn bộ tập kiểm tra 4.2, chọn thế đã ghi trước khi sửa engine.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { analyseWeird, WEIRD_ANALYSIS_LIMITS } from '../../../src/weird/engine';
import { searchWeirdBot } from '../../../src/weird/bot/search';
import { stateFromHintSnapshot, weirdPublicSnapshot } from '../../../src/weird/view';
import { digest } from '../games';
import { compact } from '../metrics';
import { read, start, step } from './games';

const [file, data, offset, count, results] = process.argv.slice(2);
type Row = { id: number; more: ReturnType<typeof compact>; deep: ReturnType<typeof compact> };
const lines = (file: string) => gunzipSync(readFileSync(file)).toString().trim().split('\n');
// Chạy riêng bộ tìm kiếm của bot trên các thế có nhãn quyết định khác thanh công khai.
const misses = new Map<number, Row>();
if (results) {
  for (const line of lines(results)) {
    const row: Row = JSON.parse(line);
    if (row.deep.depth === 3 && Math.abs(row.deep.score) >= 50000 && row.deep.score * row.more.score < 50000 ** 2)
      misses.set(row.id, row);
  }
}
const points = lines(data);
for (const g of read(file)) {
  if (g.split !== 'test' || g.id % Number(count) !== Number(offset)) continue;
  const { id, point } = JSON.parse(points[g.id]);
  assert.equal(id, g.id);
  if (!point || (results && !misses.has(id))) continue;
  let state = start(id).state;
  for (const a of g.actions.slice(0, point.ply)) {
    const played = step(state, a);
    assert(played);
    state = played.state;
  }
  assert.equal(digest(weirdPublicSnapshot(state)), point.hash);
  if (results) {
    const view = stateFromHintSnapshot(weirdPublicSnapshot(state));
    const { candidates, nodes, depth } = searchWeirdBot(view, { maxDepth: 4, maxNodes: 65536 });
    console.log(JSON.stringify({ id, ply: point.ply, best: candidates[0], nodes, depth }));
    continue;
  }
  const more = compact(analyseWeird(state, { mode: 'public', ...WEIRD_ANALYSIS_LIMITS.public,
    onPublicPreview: p => assert.deepEqual(compact(p), { ...point.base, nodes: 768 }) }));
  const deep = compact(analyseWeird(state, { mode: 'public', maxDepth: 3, maxNodes: 16384 }));
  if (point.deep) assert.deepEqual(deep, point.deep.n16384);
  console.log(JSON.stringify({ id, more, deep }));
}
