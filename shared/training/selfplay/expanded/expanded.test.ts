import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { analyseWeird, WEIRD_ANALYSIS_LIMITS, type WeirdAnalysis } from '../../../src/weird/engine';
import { playWeird } from '../../../src/weird/game';
import { weirdPublicSnapshot } from '../../../src/weird/view';
import { initWeather } from '../../../src/weird/weather';
import { warnings } from '../../../src/weird/weather/env';
import { digest, replay, type Game } from '../games';
import { auditGame, type measure } from '../metrics';
import type { Group } from './schedule';

type Stored = Game & {
  group: Group;
  attempts: ReturnType<typeof auditGame>['diagnostics'];
  probe: ReturnType<typeof measure> | null;
  repetition: { visits: number[]; forecasts: unknown[] } | null;
};

const raw = gunzipSync(readFileSync(new URL('./phase4-2000.jsonl.gz', import.meta.url)));
const games: Stored[] = raw.toString().trim().split('\n').map(line => JSON.parse(line));
const pilot: (Game & { probes: { hash: string }[] })[] = gunzipSync(readFileSync(new URL('../phase4.jsonl.gz', import.meta.url)))
  .toString().trim().split('\n').map(line => JSON.parse(line));
const stats = JSON.parse(readFileSync(new URL('./summary.json', import.meta.url), 'utf8'));

describe('2.000 ván kiểm chứng WeirdChess đợt 4', () => {
  it('khớp mã băm, giữ đúng đối chứng và không dùng lại khai cuộc của 432 ván trước', () => {
    expect(createHash('sha256').update(raw).digest('hex')).toBe(stats.sha256_uncompressed);
    expect(games).toHaveLength(2000);
    const opening = (g: Game) => g.moves.slice(0, 4).map(m => m.from + m.to).join(' ');
    const histories = new Set(pilot.map(opening));
    const seeds = new Set(pilot.map(g => g.seed));
    for (let i = 0; i < games.length; i += 2) {
      const a = games[i], b = games[i + 1];
      expect([a.id, b.id, a.seed, a.white, a.black, a.group, a.split, opening(a)])
        .toEqual([i, i + 1, b.seed, b.black, b.white, b.group, b.split, opening(b)]);
      expect(histories.has(opening(a)) || seeds.has(a.seed)).toBe(false);
      histories.add(opening(a));
      seeds.add(a.seed);
      if (a.group === 'early') expect(initWeather(a.seed).next).toBeLessThanOrEqual(15);
      if (a.group === 'boom') expect(opening(a).startsWith('e2e4 e7e5 ')).toBe(true);
    }
    for (const [name, n] of [['control',800], ['early',400], ['boom',400], ['mobility',400]] as const) {
      expect(games.filter(g => g.group === name)).toHaveLength(n);
    }
  });

  it('tách trạng thái chưa hoàn tất khỏi nhãn tham chiếu và không đếm đôi', () => {
    const previous = new Set(pilot.flatMap(g => g.probes.map(p => p.hash)));
    const hashes = new Set<string>();
    let completed = 0;
    for (const game of games) {
      const p = game.probe;
      expect(game.attempts.map(d => d.ply)).toEqual([...game.rejected, ...game.fallback].sort((a,b) => a-b));
      expect(!!p).toBe(game.moves.length > 8);
      if (!p || previous.has(p.hash) || hashes.has(p.hash)) continue;
      hashes.add(p.hash);
      if (p.deep.depth === 3) completed++;
    }
    expect(stats.scores.all.positions).toBe(hashes.size);
    expect(stats.scores.all.reference_complete).toBe(completed);
  });

  it.each(['control', 'early', 'boom', 'mobility'])('phát lại thế khó từ nhóm %s theo đúng góc nhìn công khai', group => {
    const { id, ply } = stats.hard_examples[group][0];
    const game = games[id];
    expect(game.split).toBe('train');
    expect(game.group).toBe(group);
    const state = replay(game).played[ply-1].state;
    expect(digest(weirdPublicSnapshot(state))).toBe(game.probe?.hash);
    expect(game.probe?.deep.depth).toBe(3);
  });

  it.each([0, 9])('trả đúng điểm công khai 4.1 trước khi tìm tiếp ở ván %i', id => {
    const g = games[id];
    const s = replay(g).played[g.probe!.ply - 1].state;
    const previous = analyseWeird(s, { mode: 'public', explain: true, maxDepth: 2, maxNodes: 768 });
    const previews: WeirdAnalysis[] = [];
    const result = analyseWeird(s, { mode: 'public', explain: true, ...WEIRD_ANALYSIS_LIMITS.public,
      onPublicPreview: r => previews.push(r) });
    expect(previews).toEqual([{ ...previous, nodes: 768 }]);
    expect(result.depth).toBeGreaterThan(previous.depth);
    expect(result.nodes).toBeLessThanOrEqual(WEIRD_ANALYSIS_LIMITS.public.maxNodes);
  });

  it('xác định Pawn Boom ở ô của Tốt bị bắt qua đường thay vì ô đích trống', () => {
    const game = games[1298];
    const row = auditGame(game).diagnostics.find(d => d.ply === 48);
    expect(row?.small.best).toEqual({ from: 'e5', to: 'f6', via: 'enpassant' });
    expect(row?.small.reason).toBe('effect');
    expect(row?.hidden).toEqual(['boom']);
    expect(game.attempts[0]).toMatchObject(row!);
    const state = replay(game).played[47].state;
    const hint = analyseWeird(state, { mode: 'hint', maxDepth: 1, maxNodes: 384 });
    expect(hint.best).not.toEqual(row?.small.best);
    expect(playWeird(state, hint.best!)).toHaveProperty('state');
  });

  it('đối chiếu tổng lượt quyết định và số lần dự phòng ở từng nhóm thời tiết', () => {
    const pressure: Record<string, Record<string, number>> =
      JSON.parse(readFileSync(new URL('./pressure.json', import.meta.url), 'utf8'));
    const sum = (key: string) => Object.values(pressure).reduce((s, row) => s + row[key], 0);
    for (const key of ['decisions', 'budget', 'rejected']) expect(sum(key)).toBe(stats.all_games[key]);
    expect(sum('valid768')).toBe(stats.all_games.budget_retry_768.ok);
    expect(sum('valid2048')).toBe(stats.all_games.budget_retry_2048.ok);
    expect(sum('reserveLegal')).toBe(stats.all_games.reserve_legal);
  });

  it('đối chiếu các thế khó với kết quả tìm kiếm đã lưu của bot', () => {
    const rows = readFileSync(new URL('./new-cross.jsonl', import.meta.url), 'utf8').trim().split('\n');
    expect(rows.length).toBe(Object.values(stats.hard_examples).flat().length);
    for (const line of rows) {
      const r = JSON.parse(line);
      const point = games[r.id].probe!;
      expect([point.ply, point.base, point.deep]).toEqual([r.ply, r.public384, r.public4096]);
      expect(r.initial.nodes).toBeLessThanOrEqual(16384);
      if (r.retry) {
        expect(r.initial.depth).toBeLessThan(3);
        expect(r.retry.nodes).toBeLessThanOrEqual(65536);
      }
    }
  });

  it('xác minh cảnh báo khác nhau tại các lần thế cờ lặp lại', () => {
    const game = games.find(g => g.repetition && new Set(g.repetition.forecasts.map(f => JSON.stringify(f))).size > 1)!;
    const { start, played } = replay(game);
    const visits = game.repetition!.visits.map(i => i === 0 ? start : played[i - 1].state);
    expect(new Set(visits.map(s => s.seen.at(-1))).size).toBe(1);
    expect(visits.map(s => warnings(s.weather!).map(w => ({
      skill: w.skill, after: w.at - s.weather!.ply, squares: w.squares,
    })))).toEqual(game.repetition!.forecasts);
  });
});
