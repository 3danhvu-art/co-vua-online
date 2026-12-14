/** Đối chiếu trên cùng các thế công khai của 4.2.1, kể cả thế chưa xong tham chiếu. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { analyseWeird, WEIRD_ANALYSIS_LIMITS } from '../../../src/weird/engine';
import { weirdPublicSnapshot } from '../../../src/weird/view';
import { digest } from '../games';
import { compact } from '../metrics';
import { read, start, step } from './games';

const [file, data, baseline, offset, count] = process.argv.slice(2);
const lines = (file: string) => gunzipSync(readFileSync(file)).toString().trim().split('\n');
const points = lines(data);
const games = read(file);
const validation = baseline === 'validation';
const previous = new Map<number, ReturnType<typeof compact>>();
if (!validation) {
  for (const line of lines(baseline)) {
    const { id, deep } = JSON.parse(line);
    previous.set(id, deep);
  }
}
for (const g of games) {
  const { id } = g;
  if (id % Number(count) !== Number(offset)) continue;
  const { point } = JSON.parse(points[id]);
  // Nhóm xác thực lấy theo điểm 768 nút đã lưu, độc lập với kết quả tìm sâu.
  if (validation) {
    if (g.split !== 'validation' || point?.stage !== 'ending'
      || point.base.score < 900 || point.base.score >= 50000) continue;
  } else if (!previous.has(id)) continue;
  let state = start(id).state;
  for (const a of g.actions.slice(0, point.ply)) {
    const played = step(state, a);
    assert(played);
    state = played.state;
  }
  const snapshot = weirdPublicSnapshot(state);
  assert.equal(digest(snapshot), point.hash);
  let previews = 0;
  const result = analyseWeird(state, { mode: 'public', ...WEIRD_ANALYSIS_LIMITS.public,
    onPublicPreview: p => {
      assert.deepEqual(compact(p), { ...point.base, nodes: 768 });
      previews++;
    } });
  assert.equal(previews, Number(result.nodes > 768));
  const extra = previous.get(id)?.depth === 3 ? undefined :
    compact(analyseWeird(state, { mode: 'public', maxNodes: 65536, maxDepth: 3 }));
  console.log(JSON.stringify({ id, ...compact(result), extra }));
}
