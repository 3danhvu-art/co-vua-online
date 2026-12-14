/** Đối chiếu cảnh báo có sẵn trước khi engine chọn nước với số lần phải dùng dự phòng. */
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { replay, type Game } from '../games';
import { warnings } from '../../../src/weird/weather/env';
import { other } from '../../../src/weird/board';
import type { auditGame } from '../metrics';

type Attempt = ReturnType<typeof auditGame>['diagnostics'][number] & { accepted: boolean | null };
const empty = () => ({ decisions: 0, budget: 0, rejected: 0, valid768: 0, valid2048: 0, reserveLegal: 0 });
const buckets = new Map<string, ReturnType<typeof empty>>();
const data = gunzipSync(readFileSync(process.argv[2])).toString();
for (const line of data.trim().split('\n')) {
  const game: Game & { attempts: Attempt[] } = JSON.parse(line);
  const { played } = replay(game);
  for (let ply = 4; ply < game.moves.length; ply++) {
    const state = played[ply - 1].state;
    const weather = state.weather!;
    // Xét đúng hai nhịp, từ bàn trước nước đi. Nước đi có thể làm thay đổi quân ở ô đích.
    const threat = warnings(weather).find(w => w.at === weather.ply + 2 && (w.skill === 'rock' || w.skill === 'collapse'));
    const onTarget = threat?.squares.some(i => {
      const p = state.board[i];
      return p && p.type !== 'k' && p.color === other(state.turn);
    });
    const key = !threat ? 'other' : threat.skill + (onTarget ? '_target' : '_no_target');
    const row = buckets.get(key) ?? empty();
    row.decisions++;
    const retry = game.attempts.find(a => a.ply === ply);
    if (retry?.small.reason === 'budget') {
      row.budget++;
      if (retry.medium.reason === 'ok') row.valid768++;
      if (retry.hint.reason === 'ok') row.valid2048++;
      if (retry.accepted) row.reserveLegal++;
    } else if (retry) row.rejected++;
    buckets.set(key, row);
  }
}
console.log(JSON.stringify(Object.fromEntries([...buckets].sort()), null, 2));
