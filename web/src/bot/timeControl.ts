import type { Move } from 'chess.js';
import type { MessageKey } from '../i18n/messages/vi';
export { canPossiblyMate as hasMatingMaterial, resolveTimeout, type TimeoutOutcome } from 'shared';

export type TimeControlId = 'unlimited' | 'bullet-1' | 'blitz-3-2' | 'blitz-5' | 'rapid-10';

export type TimeControlConfig = {
  id: TimeControlId;
  label: MessageKey;
  shortLabel: string;
  tagline: MessageKey;
  initialMs: number;
  incrementMs: number;
};

export const TIME_CONTROLS: Record<TimeControlId, TimeControlConfig> = {
  unlimited: {
    id: 'unlimited',
    label: "clockPreset.unlimited.label",
    shortLabel: '∞',
    tagline: "clockPreset.unlimited.tagline",
    initialMs: 0,
    incrementMs: 0,
  },
  'bullet-1': {
    id: 'bullet-1',
    label: "clockPreset.bullet-1.label",
    shortLabel: '1+0',
    tagline: "clockPreset.bullet-1.tagline",
    initialMs: 60_000,
    incrementMs: 0,
  },
  'blitz-3-2': {
    id: 'blitz-3-2',
    label: "clockPreset.blitz-3-2.label",
    shortLabel: '3+2',
    tagline: "clockPreset.blitz-3-2.tagline",
    initialMs: 180_000,
    incrementMs: 2_000,
  },
  'blitz-5': {
    id: 'blitz-5',
    label: "clockPreset.blitz-5.label",
    shortLabel: '5+0',
    tagline: "clockPreset.blitz-5.tagline",
    initialMs: 300_000,
    incrementMs: 0,
  },
  'rapid-10': {
    id: 'rapid-10',
    label: "clockPreset.rapid-10.label",
    shortLabel: '10+0',
    tagline: "clockPreset.rapid-10.tagline",
    initialMs: 600_000,
    incrementMs: 0,
  },
};

export type ClockState = {
  whiteMs: number;
  blackMs: number;
};

export function createInitialClock(id: TimeControlId): ClockState | null {
  const cfg = TIME_CONTROLS[id];
  if (!cfg || cfg.initialMs <= 0) return null;
  return { whiteMs: cfg.initialMs, blackMs: cfg.initialMs };
}

export function formatClockMs(ms: number): string {
  const clamped = Math.max(0, Math.ceil(ms));
  const totalSec = Math.floor(clamped / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  if (clamped < 10_000 && clamped > 0) {
    const tenths = Math.floor((clamped % 1000) / 100);
    return `${mins}:${String(secs).padStart(2, '0')}.${tenths}`;
  }
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export const MIN_BOT_MS = 500;
export const NORMAL_BOT_MS = 1_500;
export const MAX_BOT_MS = 8_000;

/** Giới hạn tổng lượt sau khi Bot sẵn sàng; giữ lại ít thời gian để gửi nước đi. */
export function botTiming(remainingMs: number | null, quick = false) {
  const deadlineMs = remainingMs === null ? MAX_BOT_MS
    : Math.min(MAX_BOT_MS, Math.max(remainingMs > MIN_BOT_MS ? MIN_BOT_MS : 0, remainingMs - 75));
  const underPressure = remainingMs !== null && remainingMs <= 45_000;
  return { deadlineMs, minMs: Math.min(deadlineMs, quick || underPressure ? MIN_BOT_MS : NORMAL_BOT_MS) };
}

// Forced moves bypass search. Spend more time on narrow escapes, promotion
// races and positions with multiple tactical choices, not routine captures.
export function tacticalDepth(legal: readonly Move[], inCheck: boolean): 18 | 20 | undefined {
  if (legal.length <= 1) return;
  if (legal.length <= 3 || (inCheck && legal.length <= 5)) return 20;
  if (inCheck || legal.length <= 6 || legal.some((m) => m.promotion)) return 18;
  const targets = new Set(legal.filter((m) => m.captured && m.captured !== 'p').map((m) => m.to));
  if (targets.size >= 2 && legal.some((m) => m.san.endsWith('+'))) return 18;
}

/** Normal Elo depth under clock pressure. Always reserve time for submitting the move. */
export function capBotGoCommand(baseGo: string, remainingMs: number | null, extraDepth?: 18 | 20): string {
  const time = remainingMs ?? Infinity;
  if (time > 45_000) {
    if (!extraDepth) return baseGo;
    const budget = extraDepth === 20 ? MAX_BOT_MS - 500 : 5_000;
    return `go depth ${extraDepth} movetime ${budget}`;
  }
  const budget = time <= 8_000 ? Math.min(120, Math.max(1, time - 100)) : time <= 20_000 ? 250 : 450;
  return baseGo.replace(/ movetime \d+/, '') + ' movetime ' + budget;
}
