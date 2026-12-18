import { other, type WeirdState } from '../board';
import type { WeirdEvent } from '../moves';
import { snowOwner, naturalCold } from './snow';
import { nextInt } from './rng';
import { fireSkill, frozen, kill, planSkill, type Tick } from './skills';
import { SKILLS_OF, type SkillCode } from './types';

type State = Omit<WeirdState, 'seen'>;

/** Uniform pick without replacement. No RNG draw for a sole remaining skill:
 * Lava/Disaster keep their original warning, second skill, exact seeded squares and next wave. */
function pickWaveSkill(tick: Tick, exclude?: SkillCode): SkillCode {
  const choices = SKILLS_OF[tick.weather.kind].filter((s) => s !== exclude);
  if (choices.length === 1) return choices[0];
  const [idx, rng] = nextInt(tick.weather.rng, 0, choices.length - 1);
  tick.weather = { ...tick.weather, rng };
  return choices[idx];
}

/** Nhịp thời tiết giữa hai nước (gọi khi lượt vừa đổi bên và có thời tiết). */
export function advanceWeather(state: State, project = false, before?: Pick<WeirdState,'board'|'weather'>): { state: State; events: WeirdEvent[] } {
  const side = state.turn;
  const mover = other(side);
  const tick: Tick = { board: [...state.board], weather: { ...state.weather!, ply: state.weather!.ply + 1 }, events: [], died: false };
  const done = () => ({
    state: { ...state, board: tick.board, weather: tick.weather, halfmove: tick.died ? 0 : state.halfmove },
    events: tick.events,
  });

  // 1. Bộ đếm của bên vừa đi.
  const iceOf = () => {
    const result=frozen(tick.weather);
    tick.board.forEach((p,i)=>{if(p?.snowFrozen && p.type!=='k') result.add(i);});
    return result;
  };
  let ice = iceOf();
  tick.board.forEach((p, i) => {
    if (p?.color === mover && !ice.has(i) && (p.stun || p.weak || p.chill)) {
      tick.board[i] = { ...p, stun: Math.max(0, p.stun - 1), weak: Math.max(0, p.weak - 1), chill: Math.max(0, p.chill - 1) };
    }
  });
  // End of exactly the owner's frozen turn; never decrement on the conversion tick.
  tick.board.forEach((p,i)=>{if(p?.color===mover && p.snowFrozen) tick.board[i]={...p,snowFrozen:undefined};});
  ice=iceOf();
  // An actual relocation onto an established cold square is a new exposure, not each shared tick spent there.
  if(before) {
    const tiles=state.weather!.tiles;
    const has=(src:readonly typeof tiles[number][], i:number, skill:'chill'|'wall'|'snow')=>src.some(t=>t.skill===skill && t.squares.includes(i));
    const prev=before.weather?.tiles??[];
    tick.board.forEach((p,i)=>{
      if(!p || (!p.snowRapid && !p.snowDeficit)) return;
      for(const skill of ['wall','chill','snow'] as const) {
        if((skill!=='snow' || p.snowRapid) && has(tiles,i,skill) && (before.board[i]?.id!==p.id || !has(prev,i,skill))) {
          // Dời Ô can bring a fresh external wall to a previously unfrozen piece.
          // A previously frozen occupant is immune to other effects (including a wall moved over it).
          if(skill==='wall' ? !before.board[i]?.snowFrozen : !ice.has(i)) naturalCold(tick,i,skill,before.weather?.ply??state.weather!.ply);
          break;
        }
      }
    });
  }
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
  if (!project && w.pending && w.pending.at === w.ply) {
    const { skill, squares } = w.pending;
    tick.weather = { ...w, pending: null };
    fireSkill(tick, skill, squares);
  } else if (!project && w.next === w.ply) {
    tick.events.push({ type: 'wave', phase: 'start', kind: w.kind });
    // Thường đã chọn sẵn ở bước 5b; thế cờ dựng tay (không có plan) thì chọn ngay.
    let plan = w.plan;
    if (!plan) {
      plan = planSkill(tick, w.ply, pickWaveSkill(tick));
    }
    tick.weather = { ...tick.weather, next: null, plan: null };
    fireSkill(tick, plan.skill, plan.squares);
    if (!tick.weather.lost) {
      const [delay, rng] = nextInt(tick.weather.rng, 1, 4);
      tick.weather = { ...tick.weather, rng };
      const second = pickWaveSkill(tick, plan.skill);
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
    const skill = pickWaveSkill(tick);
    tick.weather = { ...tick.weather, plan: planSkill(tick, u.next, skill) };
  }
  // 6. Trước lượt của side.
  ice = iceOf();
  const on = (skill: string) => new Set(tick.weather.tiles.filter((t) => t.skill === skill).flatMap((t) => t.squares));
  const snow = on('snow');
  const carpet = on('carpet');
  const quake = on('quake');
  for (let i = 0; i < 64; i++) {
    const occupant=tick.board[i];
    if (occupant?.color!==side) continue;
    // User-approved exception for the snow meter: sample the occupied square on every
    // owner turn; a separate wall never grants a second rapid point in the same ply.
    snowOwner(tick,i,snow.has(i));
    const p=tick.board[i];
    if(!p || p.snowFrozen || ice.has(i)) continue;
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
