import type { Color } from '../../rules';

export type WeatherKind = 'ice' | 'lava' | 'disaster';
export type SkillCode = 'wall' | 'chill' | 'carpet' | 'rock' | 'quake' | 'collapse';
export type Tile = { skill: SkillCode; squares: readonly number[]; left: number }; // left = số nước còn lại
export type Weather = {
  kind: WeatherKind;
  rng: number; // trạng thái uint32 của bộ sinh số
  ply: number; // tổng số nước đã đi
  next: number | null; // ply bắt đầu đợt sau; null khi đang trong đợt
  pending: { skill: SkillCode; at: number } | null; // kỹ năng thứ hai và ply phát động
  tiles: readonly Tile[];
  burned: number; // quân chết vì cháy (cả hai bên)
  fallen: number; // quân rơi hố (cả hai bên)
  lost: { color: Color; reason: 'burned' | 'fell' } | null;
};
export type Env = { walls: ReadonlySet<number>; chill: ReadonlySet<number> };
export const NO_ENV: Env = { walls: new Set<number>(), chill: new Set<number>() };
export const SKILLS_OF: Record<WeatherKind, readonly [SkillCode, SkillCode]> = {
  ice: ['wall', 'chill'],
  lava: ['carpet', 'rock'],
  disaster: ['quake', 'collapse'],
};
