import type { Color } from '../../rules';

export type WeatherKind = 'ice' | 'lava' | 'disaster';
export type SkillCode = 'wall' | 'chill' | 'snow' | 'carpet' | 'rock' | 'quake' | 'collapse';
/** Kỹ năng sắp phát động: ô đã chọn sẵn (ô có Vua lúc phát động được bốc lại). */
export type Planned = { skill: SkillCode; at: number; squares: readonly number[] };
export type Tile = { skill: SkillCode; squares: readonly number[]; left: number }; // left = số nước còn lại
export type Weather = {
  kind: WeatherKind;
  rng: number; // trạng thái uint32 của bộ sinh số
  ply: number; // tổng số nước đã đi
  next: number | null; // ply bắt đầu đợt sau; null khi đang trong đợt
  /** Báo trước đợt sau bao nhiêu nước (8–10, bốc lúc đặt lịch): từ đó hiện cảnh báo và chọn sẵn kỹ năng đầu cùng ô. */
  warn: number;
  /** Kỹ năng đầu của đợt sau, chọn sẵn từ 8 nước trước khi đợt bắt đầu (at = next); ô công khai để cảnh báo. */
  plan: Planned | null;
  pending: Planned | null; // kỹ năng thứ hai, ô chọn lúc đợt bắt đầu, phát động ở ply `at`
  tiles: readonly Tile[];
  /** Opt-in: chỉ khi true, Kỷ Băng Hà mới bốc thêm Mưa Tuyết (3 kỹ năng). Không có cờ, bốc đúng 2 kỹ năng như ván cũ để replay giữ nguyên RNG. */
  snowWave?: true;
  thirdTrial?: import('./thirdTypes').ThirdPlan; // explicit fixture, not selected by automatic waves
  thirdCrushed?: number; // actual deaths by slide; native fallen tracks holes separately
  burned: number; // quân chết vì cháy (cả hai bên)
  fallen: number; // quân rơi hố (cả hai bên)
  lost: { color: Color; reason: 'burned' | 'fell' } | null;
};
/** v4: ván chạy luật mới (ruleset 4); các hành vi theo loại quân của luật mới đọc cờ này. */
export type Env = { walls: ReadonlySet<number>; chill: ReadonlySet<number>; v4?: true };
export const NO_ENV: Env = { walls: new Set<number>(), chill: new Set<number>() };
export const NO_ENV_V4: Env = { walls: new Set<number>(), chill: new Set<number>(), v4: true };
/** Không tường, không ô lạnh (NO_ENV hoặc bản v4 của nó). */
export const isPlainEnv = (env: Env): boolean => env === NO_ENV || env === NO_ENV_V4;
export const SKILLS_OF: Record<WeatherKind, readonly [SkillCode, SkillCode, ...SkillCode[]]> = {
  ice: ['wall', 'chill', 'snow'],
  lava: ['carpet', 'rock'],
  disaster: ['quake', 'collapse'],
};
