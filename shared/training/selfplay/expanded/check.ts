import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { replay, type Game } from '../games';
import { auditGame, measure } from '../metrics';
import type { Pair } from './schedule';
import { searchWeirdBot } from '../../../src/weird/bot/search';
import { legalMoves, playWeird, weirdHintPosition, weirdStatus } from '../../../src/weird/game';
import { toMoveInput } from '../../../src/weird/engine';
import { weatherEmergency } from '../../../src/weird/forcing';
import { nextInt } from '../../../src/weird/weather/rng';
import { warnings } from '../../../src/weird/weather/env';

type Trial = Game & { group: Pair['group'] };

// Luật so sánh ô thời tiết đang hoạt động. Đo riêng sự khác nhau của cảnh báo đã công bố.
function inspectDraw(history: ReturnType<typeof replay>) {
  const states = [history.start, ...history.played.map(p => p.state)];
  const key = states.at(-1)!.seen.at(-1);
  const visits = states.flatMap((state, index) => state.seen.at(-1) === key ? [index] : []);
  assert(visits.length >= 3);
  const forecasts = visits.map(i => {
    const weather = states[i].weather!;
    return warnings(weather).map(p => ({ skill: p.skill, after: p.at - weather.ply, squares: p.squares }));
  });
  const before = states.at(-2)!;
  const otherMove = legalMoves(before).some(move => {
    const played = playWeird(before, toMoveInput(move));
    if (!played || played === 'forbidden') return false;
    const status = weirdStatus(played.state);
    return !status.over || status.winner === before.turn;
  });
  return { visits, forecasts, otherMove };
}

function check(game: Trial, pair: Pair, verify: boolean) {
  const { id } = game;
  assert.equal(Math.floor(id / 2), pair.pair);
  assert.deepEqual([game.group, game.split, game.seed, game.climate], [pair.group, pair.split, pair.seed, pair.climate]);
  assert.deepEqual([game.white, game.black], id % 2 ? [pair.b, pair.a] : [pair.a, pair.b]);
  assert.deepEqual(game.moves.slice(0, 4), pair.opening);
  const history = replay(game);
  const at = (ply: number) => history.played[ply - 1].state;
  const { events, diagnostics } = auditGame(game, history);
  assert.equal(diagnostics.length, game.rejected.length + game.fallback.length);
  const attempts = diagnostics.map(d => {
    const state = at(d.ply);
    const view = weirdHintPosition(state);
    const wx = view.weather!;
    // Tạo duy nhất một đề xuất từ góc nhìn người chơi. Không lọc danh sách theo dữ liệu ẩn.
    const reserve = d.hint.best ? null : searchWeirdBot(view, { maxNodes: 0 }).candidates[0]?.move;
    const played = reserve && playWeird(state, reserve);
    return {
      ...d, emergency: weatherEmergency(view), imminent: warnings(wx).filter(p => p.at === wx.ply + 1).map(p => p.skill),
      reserve, accepted: reserve ? !!played && played !== 'forbidden' : null,
    };
  });
  // Mỗi ván góp một mẫu sau khai cuộc. Chọn trước khi xem điểm.
  const [ply] = nextInt(game.seed ^ 0x4f67d891, 8, Math.max(8, game.moves.length - 1));
  const probe = verify || game.moves.length <= 8 ? null :
    measure(at(ply), ply, Math.floor((ply - 8) * 4 / (game.moves.length - 8)));
  const repetition = game.reason === 'threefold' ? inspectDraw(history) : null;
  return { id, events, attempts, probe, repetition };
}

const [planFile, input, mode] = process.argv.slice(2);
const plan: Pair[] = JSON.parse(readFileSync(planFile, 'utf8'));
const raw = input.endsWith('.gz') ? gunzipSync(readFileSync(input)).toString() : readFileSync(input, 'utf8');
const partial = mode === 'verify';
for (const line of raw.trim().split('\n')) {
  const game = JSON.parse(line);
  const result = check(game, plan[Math.floor(game.id / 2)], partial);
  if (partial) {
    assert.deepEqual(result.events, game.events);
    assert.deepEqual(result.repetition, game.repetition);
    assert.deepEqual(result.attempts, game.attempts);
  } else console.log(JSON.stringify(result));
}
