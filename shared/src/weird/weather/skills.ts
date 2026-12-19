import { live, nameOf, type Piece, spend } from '../board';
import { blessGuard, blessOnDeath } from '../abilities/bless';
import type { WeirdEvent } from '../moves';
import { naturalCold } from './snow';
import { pickSquares } from './rng';
import type { Planned, SkillCode, Weather, WeatherKind } from './types';

const byPly = (ply: number, steps: readonly [number, number][]) => steps.find(([at]) => ply >= at)?.[1] ?? 0;
const half = (n: number) => Math.min(3, Math.floor(n / 2));

export const SKILL_INFO: Record<SkillCode, { weather: WeatherKind; duration: number; count: (w: Weather) => number }> = {
  wall: { weather: 'ice', duration: 8, count: (w) => 3 + byPly(w.ply, [[140, 3], [90, 2], [40, 1]]) },
  chill: { weather: 'ice', duration: 10, count: (w) => 3 + byPly(w.ply, [[140, 3], [90, 2], [40, 1]]) },
  snow: { weather: 'ice', duration: 10, count: () => 3 },
  carpet: { weather: 'lava', duration: 8, count: (w) => 3 + half(w.burned) },
  rock: { weather: 'lava', duration: 0, count: (w) => 2 + half(w.burned) },
  quake: { weather: 'disaster', duration: 5, count: (w) => 2 + byPly(w.ply, [[100, 3], [70, 2], [40, 1]]) },
  collapse: { weather: 'disaster', duration: 6, count: (w) => Math.min(4, 2 + Math.floor(w.fallen / 2)) },
};

/** Bản nháp nhịp thời tiết (sửa tại chỗ). */
export type Tick = { board: (Piece | null)[]; weather: Weather; events: WeirdEvent[]; died: boolean; hit?: Set<number>; ruleset?: 4 };

/** Ô đang đóng băng (có tile Tường Băng). */
export const frozen = (weather: Weather): Set<number> =>
  new Set(weather.tiles.filter((t) => t.skill === 'wall').flatMap((t) => t.squares));

/**
 * Quân chết vì thời tiết: không hiệu ứng ability; Vua chết → bên đó thua.
 * Shield chưa dùng đỡ được cái chết (không đỡ khống chế hay debuff): tiêu Shield, quân đứng yên lượt kế;
 * cháy thì về 0 cháy bỏng, rơi hố thì hố ở ô đó được lấp. Trả về true nếu quân thật sự chết.
 */
export function kill(tick: Tick, square: number, reason: 'burned' | 'fell'): boolean {
  const piece = tick.board[square]!;
  if (live(piece, 'shield')) {
    tick.board[square] = { ...spend(piece, 'shield'), ...(tick.ruleset === 4 ? { labQuiet: true as const } : { wait: Math.max(piece.wait, 1) }), ...(reason === 'burned' ? { burn: 0 } : {}) };
    const name = nameOf(square);
    tick.events.push(
      { type: 'ability', ability: 'shield', piece: piece.id, square: name },
      { type: 'shield', piece: piece.id, by: piece.id, square: name, against: 'weather' },
    );
    if (reason === 'fell') {
      tick.weather = {
        ...tick.weather,
        tiles: tick.weather.tiles
          .map((t) => (t.skill === 'collapse' ? { ...t, squares: t.squares.filter((s) => s !== square) } : t))
          .filter((t) => t.squares.length > 0),
      };
    }
    return false;
  }
  tick.board[square] = null;
  tick.died = true;
  tick.events.push({ type: reason, piece: piece.id, square: nameOf(square) });
  if (tick.ruleset === 4) blessOnDeath(tick.board, square, piece, tick.events);
  const w = tick.weather;
  tick.weather = {
    ...w,
    burned: w.burned + (reason === 'burned' ? 1 : 0),
    fallen: w.fallen + (reason === 'fell' ? 1 : 0),
    lost: piece.type === 'k' && !w.lost ? { color: piece.color, reason } : w.lost,
  };
  return true;
}

const kingSquares = (board: readonly (Piece | null)[]) => {
  const kings = new Set<number>();
  board.forEach((p, i) => p?.type === 'k' && kings.add(i));
  return kings;
};

/** Chọn sẵn ô cho một kỹ năng sẽ phát động ở ply `at` (trừ ô hai Vua lúc chọn); số ô tính lúc chọn. */
export function planSkill(tick: Tick, at: number, skill: SkillCode): Planned {
  const [squares, rng] = pickSquares(tick.weather.rng, SKILL_INFO[skill].count(tick.weather), kingSquares(tick.board));
  tick.weather = { ...tick.weather, rng };
  return { skill, at, squares };
}

/**
 * Phát động một kỹ năng trên các ô đã chọn sẵn, thêm tile, áp hiệu ứng tức thời. Ô đang có Vua (bên nào cũng vậy)
 * được thay bằng ô ngẫu nhiên khác (không phải ô Vua, không trùng ô khác của lần này). Không có ô chọn sẵn thì bốc mới.
 */
export function fireSkill(tick: Tick, skill: SkillCode, preset: readonly number[] = []) {
  const info = SKILL_INFO[skill];
  const kings = kingSquares(tick.board);
  const ice = frozen(tick.weather);
  const kept = preset.filter((s) => !kings.has(s));
  const want = preset.length ? preset.length - kept.length : info.count(tick.weather);
  const [extra, rng] = pickSquares(tick.weather.rng, want, new Set([...kings, ...kept]));
  // Giữ thứ tự: ô thay thế đứng đúng chỗ ô Vua bị bỏ.
  let k = 0;
  const squares = preset.length ? preset.map((s) => (kings.has(s) ? extra[k++] : s)).filter((s) => s !== undefined) : extra;
  tick.weather = { ...tick.weather, rng };
  tick.events.push({ type: 'skill', skill, squares: squares.map(nameOf) });
  if (skill !== 'rock') {
    tick.weather = { ...tick.weather, tiles: [...tick.weather.tiles, ...(skill==='snow'
      ? squares.map(s=>({skill,squares:[s],left:info.duration}))
      : [{skill,squares,left:info.duration}])] };
  }
  for (const s of squares) {
    const piece = tick.board[s];
    if (!piece || ice.has(s) || piece.snowFrozen) continue;
    if(skill==='wall' || skill==='chill' || skill==='snow') naturalCold(tick,s,skill);
    if (skill === 'collapse' && piece.type !== 'k') kill(tick, s, 'fell');
    if (skill === 'rock') {
      const hit = { ...piece, stun: Math.max(piece.stun, 2), burn: piece.burn + 2 };
      // C7: Khiên đỡ cái chết trước, rồi Ban Phước chặn cả cú Đá Lửa.
      const saved = blessGuard(piece, hit, hit.burn >= 5);
      if (saved !== hit) {
        tick.board[s] = saved;
        continue;
      }
      tick.board[s] = hit;
      (tick.hit ??= new Set()).add(s);
      tick.events.push({ type: 'stunned', piece: piece.id, turns: hit.stun });
      tick.events.push({ type: 'burn', piece: piece.id, stacks: hit.burn });
      if (hit.burn >= 5) kill(tick, s, 'burned');
    }
  }
}
