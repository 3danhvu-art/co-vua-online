import type { Color } from 'shared';
import { replay } from 'shared';
import { LEGACY_LEVELS, LEVELS, type Level } from './engine';
import { type ClockState, TIME_CONTROLS, type TimeControlId } from './timeControl';

export type BotMatch = {
  level: Level;
  you: Color;
  moves: string[];
  fen?: string;
  timeControl?: TimeControlId;
  clock?: ClockState | null;
};

type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
const KEY = 'co-vua:van-voi-may';

export function saveBotMatch(store: Store, match: BotMatch | null): void {
  try {
    if (match) store.setItem(KEY, JSON.stringify(match));
    else store.removeItem(KEY);
  } catch {
    // Trình duyệt chặn lưu: vẫn chơi được.
  }
}

export function loadBotMatch(store: Store): BotMatch | null {
  try {
    const raw = JSON.parse(store.getItem(KEY) ?? 'null') as (Omit<BotMatch, 'level'> & { level: string }) | null;
    if (!raw || (raw.you !== 'w' && raw.you !== 'b')) return null;
    const mapped = Object.hasOwn(LEVELS, raw.level)
      ? (raw.level as Level)
      : Object.hasOwn(LEGACY_LEVELS, raw.level)
        ? LEGACY_LEVELS[raw.level]
        : undefined;
    if (!mapped) return null;
    const fen = typeof raw.fen === 'string' && raw.fen ? raw.fen : undefined;
    const timeControl = typeof raw.timeControl === 'string' && Object.hasOwn(TIME_CONTROLS, raw.timeControl)
      ? (raw.timeControl as TimeControlId)
      : undefined;
    const clock =
      raw.clock &&
      typeof raw.clock.whiteMs === 'number' &&
      typeof raw.clock.blackMs === 'number' &&
      Number.isFinite(raw.clock.whiteMs) &&
      Number.isFinite(raw.clock.blackMs) &&
      raw.clock.whiteMs >= 0 &&
      raw.clock.blackMs >= 0
        ? { whiteMs: raw.clock.whiteMs, blackMs: raw.clock.blackMs }
        : undefined;
    replay(raw.moves, fen); // ném lỗi nếu danh sách nước bị hỏng
    return { level: mapped, you: raw.you, moves: raw.moves, fen, timeControl, clock };
  } catch {
    return null;
  }
}
