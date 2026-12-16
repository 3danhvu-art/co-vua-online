import { other, type Piece, type WeirdState } from '../board';
import type { WeirdEvent } from '../moves';
import { nextInt } from './rng';
import { fireSkill, frozen, kill, planSkill, type Tick } from './skills';
import { SKILLS_OF } from './types';

type State = Omit<WeirdState, 'seen'>;

/** Chỉ chạy khi đã kết thúc cả lượt. Thời tiết mới sẽ được phát động sau bước này. */
export function tickPiece(p: Piece, frozen: boolean, legacy = false): Piece {
  const statuses = !frozen && (p.stun || p.weak || p.chill);
  const mark = !legacy && p.revive > 0;
  if (!statuses && !mark && !p.fresh) return p;
  const next = { ...p };
  if (statuses) {
    next.stun = Math.max(0, p.stun - 1);
    next.weak = Math.max(0, p.weak - 1);
    if (p.fresh !== 'chill') next.chill = Math.max(0, p.chill - 1);
  }
  if (mark && p.fresh !== 'revive') next.revive--;
  delete next.fresh;
  return next;
}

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
    if (p?.color === mover) tick.board[i] = tickPiece(p, ice.has(i), state.cards?.legacyTiming);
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
  // 4. Phát động (ô đã chọn sẵn; ô có Vua được bốc lại).
  const w = tick.weather;
  if (w.pending?.at === w.ply) {
    const { skill, squares } = w.pending;
    tick.weather = { ...w, pending: null };
    fireSkill(tick, skill, squares, project);
  } else if (project && w.plan?.at === w.ply) {
    tick.weather = { ...w, next: null, plan: null };
    fireSkill(tick, w.plan.skill, w.plan.squares, true);
  } else if (!project && w.next === w.ply) {
    tick.events.push({ type: 'wave', phase: 'start', kind: w.kind });
    // Thường đã chọn sẵn ở bước 5b; thế cờ dựng tay (không có plan) thì chọn ngay.
    let plan = w.plan;
    if (!plan) {
      const [pick, rng] = nextInt(w.rng, 0, 1);
      tick.weather = { ...tick.weather, rng };
      plan = planSkill(tick, w.ply, SKILLS_OF[w.kind][pick]);
    }
    tick.weather = { ...tick.weather, next: null, plan: null };
    fireSkill(tick, plan.skill, plan.squares);
    if (!tick.weather.lost) {
      const [delay, rng] = nextInt(tick.weather.rng, 1, 4);
      tick.weather = { ...tick.weather, rng };
      const second = SKILLS_OF[w.kind].find((s) => s !== plan.skill)!;
      tick.weather = { ...tick.weather, pending: planSkill(tick, w.ply + delay, second) };
    }
  }
  if (tick.weather.lost) return done();
  // 5. Kết thúc đợt.
  const v = tick.weather;
  if (!project && v.next === null && v.pending === null && v.tiles.length === 0) {
    // Sau 60 nước các đợt dày hơn: 10–16 nước thay cho 14–21.
    const [gap, rng] = v.ply >= 60 ? nextInt(v.rng, 10, 16) : nextInt(v.rng, 14, 21);
    const [warn, rng2] = nextInt(rng, 8, 10);
    tick.weather = { ...v, rng: rng2, next: v.ply + gap, warn };
    tick.events.push({ type: 'wave', phase: 'end', kind: v.kind });
  }
  // 5b. Từ `warn` (8–10) nước trước đợt sau: chọn sẵn kỹ năng đầu và ô của nó (công khai để cảnh báo theo ô).
  const u = tick.weather;
  if (!project && u.next !== null && u.plan === null && u.next - u.ply <= u.warn) {
    const [pick, rng] = nextInt(u.rng, 0, 1);
    tick.weather = { ...u, rng };
    tick.weather = { ...tick.weather, plan: planSkill(tick, u.next, SKILLS_OF[u.kind][pick]) };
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
