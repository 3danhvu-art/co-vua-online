import { isDeepStrictEqual } from 'node:util';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { analyseWeird, toMoveInput, WEIRD_ANALYSIS_LIMITS } from '../../../src/weird/engine';
import { advanceWeird, legalMoves, weirdStatus, withSeen } from '../../../src/weird/game';
import { stateFromHintSnapshot, weirdPublicSnapshot } from '../../../src/weird/view';
import { replay, type Game } from '../games';

const lines = (file: string) => gunzipSync(readFileSync(new URL(file, import.meta.url))).toString().trim().split('\n');
const games = lines('../expanded/phase4-2000.jsonl.gz');
const misses: { id: number; ply: number; reference: number; best: { score: number } }[] =
  lines('../phase42/verification.jsonl.gz').map(row => JSON.parse(row));
const position = (id: number, ply: number) => replay(JSON.parse(games[id]) as Game).played[ply - 1].state;

describe('Engine Point 4.2.1', () => {
  it.each(misses)('tìm lại đòn quyết định ở ván $id và đi được hết biến công khai', ({ id, ply, reference, best }) => {
    const state = position(id, ply);
    const result = analyseWeird(state, { mode: 'public', ...WEIRD_ANALYSIS_LIMITS.public });
    expect(result.score).toBe(reference);
    expect(result.score).toBe(best.score);
    expect(result.nodes).toBeLessThanOrEqual(3072);
    let view = withSeen(stateFromHintSnapshot(weirdPublicSnapshot(state)));
    for (const step of result.line) {
      const move = legalMoves(view).find(m => isDeepStrictEqual(toMoveInput(m), step));
      expect(move).toBeDefined();
      view = advanceWeird(view, move!, true).state;
    }
    expect(weirdStatus(view)).toMatchObject({ over: true, winner: state.turn });
  });

  it('tôn trọng trần thấp hơn và chỉ trả vòng cuối đã tính xong', () => {
    expect(misses).toHaveLength(16);
    const { id, ply } = misses.find(m => m.id === 317)!;
    const state = position(id, ply);
    const opts = { mode: 'public' as const, ...WEIRD_ANALYSIS_LIMITS.public, maxNodes: 2048 };
    const capped = analyseWeird(state, opts);
    expect(capped.nodes).toBe(2048);
    expect(capped).toEqual({ ...analyseWeird(state, { ...opts, maxDepth: 2 }), nodes: 2048 });
  });
});
