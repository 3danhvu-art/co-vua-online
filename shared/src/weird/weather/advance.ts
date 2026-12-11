import { other, type WeirdState } from '../board';
import type { WeirdEvent } from '../moves';
import { nextInt } from './rng';
import { fireSkill, frozen, kill, type Tick } from './skills';
import { SKILLS_OF } from './types';

type State = Omit<WeirdState, 'seen'>;

/** Nhịp thời tiết giữa hai nước (gọi khi lượt vừa đổi bên và có thời tiết). */
export function advanceWeather(state: State, project = false): { state: State; events: WeirdEvent[] } {
  const side = state.turn;
  const mover = other(side);
  const tick: Tick = { board: [...state.board], weather: { ...state.weather!, ply: state.weather!.ply + 1 }, events: [], died: false };
  const done = () => ({
    state: { ...state, board: tick.board, weather: tick.weather, halfmove: tick.died ? 0 : state.halfmove },
    events: tick.events,
  });

  // 1. Bộ đếm của bên vừa đi.
  let ice = frozen(tick.weather);
  tick.board.forEach((p, i) => {
    if (p?.color === mover && !ice.has(i) && (p.stun || p.weak)) {
      tick.board[i] = { ...p, stun: Math.max(0, p.stun - 1), weak: Math.max(0, p.weak - 1) };
    }
  });
  // 2. Rơi hố.
  const holes = new Set(tick.weather.tiles.filter((t) => t.skill === 'collapse').flatMap((t) => t.squares));
  for (const s of holes) if (tick.board[s] && !ice.has(s)) kill(tick, s, 'fell');
  if (tick.weather.lost) return done();
  // 3. Tile hết hạn.
  tick.weather = {
    ...tick.weather,
    tiles: tick.weather.tiles.map((t) => ({ ...t, left: t.left - 1 })).filter((t) => t.left > 0),
  };
  // 4. Phát động.
  const w = tick.weather;
  if (!project && w.pending && w.pending.at === w.ply) {
    const skill = w.pending.skill;
    tick.weather = { ...w, pending: null };
    fireSkill(tick, skill);
  } else if (!project && w.next === w.ply) {
    tick.events.push({ type: 'wave', phase: 'start', kind: w.kind });
    const [pick, rng] = nextInt(w.rng, 0, 1);
    const [delay, rng2] = nextInt(rng, 1, 4);
    const pair = SKILLS_OF[w.kind];
    tick.weather = { ...w, rng: rng2, next: null, pending: { skill: pair[1 - pick], at: w.ply + delay } };
    fireSkill(tick, pair[pick]);
  }
  if (tick.weather.lost) return done();
  // 5. Kết thúc đợt.
  const v = tick.weather;
  if (!project && v.next === null && v.pending === null && v.tiles.length === 0) {
    const [gap, rng] = nextInt(v.rng, 14, 21);
    tick.weather = { ...v, rng, next: v.ply + gap };
    tick.events.push({ type: 'wave', phase: 'end', kind: v.kind });
  }
  // 6. Trước lượt của side.
  ice = frozen(tick.weather);
  const on = (skill: string) => new Set(tick.weather.tiles.filter((t) => t.skill === skill).flatMap((t) => t.squares));
  const carpet = on('carpet');
  const quake = on('quake');
  for (let i = 0; i < 64; i++) {
    const p = tick.board[i];
    if (p?.color !== side || ice.has(i)) continue;
    // Quân vừa trúng Đá Lửa trong nhịp này giữ đủ +2 (không giảm).
    const burn = carpet.has(i) ? p.burn + 1 : tick.hit?.has(i) ? p.burn : Math.max(0, p.burn - 1);
    tick.board[i] = { ...p, burn };
    if (burn >= 5) {
      kill(tick, i, 'burned');
      if (tick.weather.lost) return done();
      continue;
    }
    if (quake.has(i)) {
      const q = tick.board[i]!;
      tick.board[i] = { ...q, stun: Math.max(q.stun, 1), weak: Math.max(q.weak, 2) };
      tick.events.push({ type: 'stunned', piece: p.id, turns: tick.board[i]!.stun });
    }
  }
  return done();
}
