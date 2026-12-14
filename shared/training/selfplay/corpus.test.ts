import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { ABILITY_CODES } from '../../src/weird/catalog';
import { analyseWeird } from '../../src/weird/engine';
import { playWeird, weirdForbiddenReason } from '../../src/weird/game';
import { weirdHintSnapshot, weirdPublicSnapshot } from '../../src/weird/view';
import { type Game, pairCount, replay } from './games';

type CorpusGame = Game & {
  events: { [name: string]: number };
  probes: { ply: number; hash: string; deep: { depth: number } }[];
};
const file = readFileSync(new URL('./phase4.jsonl.gz', import.meta.url));
const games = gunzipSync(file).toString().trim().split('\n').map(line => JSON.parse(line) as CorpusGame);

describe('Dữ liệu tự đấu đợt 4', () => {
  it('giữ cặp đổi bên trong cùng tập và không trộn mẫu kiểm tra', () => {
    expect(games).toHaveLength(2 * pairCount);
    const seeds = new Set<number>();
    const positions = new Map<string, string>();
    for (let i = 0; i < games.length; i += 2) {
      const a = games[i], b = games[i + 1];
      expect([a.id, a.seed, a.split, a.white, a.black]).toEqual([i, b.seed, b.split, b.black, b.white]);
      expect(a.moves.slice(0, 4)).toEqual(b.moves.slice(0, 4));
      seeds.add(a.seed);
      for (const game of [a, b]) for (const { hash } of game.probes) {
        if (positions.has(hash)) expect(positions.get(hash)).toBe(game.split);
        positions.set(hash, game.split);
      }
    }
    expect(seeds.size).toBe(pairCount);
  });

  it('đủ kỹ năng và hiệu ứng thời tiết kể cả Jump và Quick', () => {
    const tags = [...ABILITY_CODES.map(a => 'ability.' + a),
      ...['wall', 'chill', 'carpet', 'rock', 'quake', 'collapse'].map(s => 'skill.' + s)];
    for (const tag of tags) expect(games.some(g => g.events[tag] > 0), tag).toBe(true);
    const { played } = replay(games[360]);
    for (const ability of ['jump', 'quick']) {
      expect(played.some(p => p.events.some(e => e.type === 'ability' && e.ability === ability))).toBe(true);
    }
  });

  it('không lộ Pawn Boom qua gợi ý khi luật thật cấm ăn vào ô d4', () => {
    const state = replay(games[83]).played[43].state;
    const move = { from: 'c3', to: 'd4' };
    const without = { ...state, board: state.board.map((p, i) => i === 27 && p ? { ...p, abilities: [] } : p) };
    expect(state.board[27]?.abilities).toContain('boom');
    expect(weirdHintSnapshot(state)).toEqual(weirdHintSnapshot(without));
    expect(weirdPublicSnapshot(state)).toEqual(weirdPublicSnapshot(without));
    expect(playWeird(state, move)).toBe('forbidden');
    expect(weirdForbiddenReason(state, move)).toBe('effect');
    expect(playWeird(without, move)).toHaveProperty('state');
    expect(analyseWeird(state, { mode: 'review', maxDepth: 1, played: move }).review).toBeUndefined();
  });

  it('không trả điểm vô hạn hoặc biến dở dang khi chưa xong độ sâu đầu tiên', () => {
    const state = replay(games[88]).played[18].state;
    for (const maxNodes of [384, 768, 2048]) {
      const analysis = analyseWeird(state, { mode: 'hint', maxDepth: 4, maxNodes });
      expect(analysis.nodes).toBeLessThanOrEqual(maxNodes);
      expect(Number.isFinite(analysis.score)).toBe(true);
      expect(!!analysis.fallback).toBe(analysis.depth === 0);
      expect(analysis.best).toEqual(analysis.line[0]);
      expect(playWeird(state, analysis.best!)).toHaveProperty('state');
    }
  });

  it('giữ kết quả rơi hố và phân biệt ván chạm giới hạn với hòa', () => {
    expect(replay(games[22]).played.at(-1)?.state.weather?.lost?.reason).toBe('fell');
    expect(games[252].reason).toBe('cap');
    expect(replay(games[252]).played).toHaveLength(192);
  });
});
