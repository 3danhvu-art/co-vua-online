import { readFileSync } from 'node:fs';
import { isDeepStrictEqual } from 'node:util';
import { gunzipSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { analyseWeird, MATE, toMoveInput, WEIRD_ANALYSIS_LIMITS, type WeirdAnalysis } from '../../../src/weird/engine';
import { advanceWeird, legalMoves, weirdStatus, withSeen } from '../../../src/weird/game';
import { stateFromHintSnapshot, type WeirdHintSnapshot } from '../../../src/weird/view';
import { digest } from '../games';

const lines = (path: string) => gunzipSync(readFileSync(new URL(path, import.meta.url))).toString().trim().split('\n');
const positions = new Map<number, WeirdHintSnapshot>(lines('./positions.jsonl.gz').map(line => {
  const { id, snapshot } = JSON.parse(line);
  return [id, snapshot];
}));
const probes = lines('../phase42/probes.jsonl.gz');
const options = { ...WEIRD_ANALYSIS_LIMITS.public, mode: 'public' as const };
function position(id: number) {
  const snapshot = positions.get(id)!;
  expect(snapshot.cards).toBeNull();
  expect(snapshot.weather).not.toHaveProperty('rng');
  expect(digest(snapshot)).toBe(JSON.parse(probes[id]).point.hash);
  return withSeen(stateFromHintSnapshot(snapshot));
}

describe('Engine Point 4.2.2', () => {
  it.each([
    { id: 4336, start: 'b4', target: 'b7', actions: 4, reason: 'fell' },
    { id: 4579, start: 'h3', target: 'g4', actions: 5, reason: 'checkmate' },
  ])('ván $id, thắng bằng $reason từ thông tin công khai', ({ id, start, target, actions, reason }) => {
    const state = position(id);
    const previews: WeirdAnalysis[] = [];
    const result = analyseWeird(state, { ...options, explain: true, onPublicPreview: r => previews.push(r) });
    expect(previews).toHaveLength(1);
    expect(previews[0].nodes).toBe(768);
    expect(result.score).toBe(MATE - actions);
    expect(result.best).toMatchObject({ from: start, to: target });
    expect(result.line).toHaveLength(actions);
    expect(result.nodes).toBeLessThanOrEqual(4096);
    expect(result.breakdown?.forecast).toBeNull();
    let view = state;
    for (const step of result.line) {
      const move = legalMoves(view).find(m => isDeepStrictEqual(toMoveInput(m), step));
      expect(move).toBeDefined();
      view = advanceWeird(view, move!, true).state;
    }
    expect(weirdStatus(view)).toMatchObject({ over: true, winner: state.turn, reason });
    // Không dùng một nhánh thắng làm điểm cuối nếu hết ngân sách trước khi xong vòng.
    const capped = analyseWeird(state, { ...options, maxNodes: 3072 });
    expect(capped).toEqual({ ...analyseWeird(state, { ...options, maxDepth: 2 }), nodes: 3072 });
  }, 20000);

  it('tìm nước không chiếu nhưng thu hẹp đối thủ xuống hai cách đáp', () => {
    const state = position(3237);
    const result = analyseWeird(state, options);
    expect(result).toMatchObject({ score: MATE - 3, best: { from: 'f5', to: 'c8' } });
    const move = legalMoves(state).find(m => isDeepStrictEqual(toMoveInput(m), result.best))!;
    const after = advanceWeird(state, move, true).state;
    expect(weirdStatus(after)).toMatchObject({ over: false, check: false });
    expect(legalMoves(after)).toHaveLength(2);
    for (const reply of legalMoves(after)) {
      const next = advanceWeird(after, reply, true).state;
      expect(legalMoves(next).some(m => {
        const status = weirdStatus(advanceWeird(next, m, true).state);
        return status.over && status.winner === state.turn;
      })).toBe(true);
    }
  }, 20000);

  it('không đảo thứ tự khi tàn cuộc còn đủ ngân sách để giữ nước tốt vòng trước', () => {
    const result = analyseWeird(position(4373), options);
    expect(result).toMatchObject({ depth: 3, score: 1964, best: { from: 'e5', to: 'e4' } });
  }, 20000);

  it('giữ đủ ba lượt cho thế trung cuộc có nhiều nước chiếu', () => {
    const result = analyseWeird(position(4059), options);
    expect(result).toMatchObject({ depth: 3, score: 2016, best: { from: 'b7', to: 'c8' } });
    expect(result.nodes).toBeLessThanOrEqual(3072);
  }, 20000);
});
