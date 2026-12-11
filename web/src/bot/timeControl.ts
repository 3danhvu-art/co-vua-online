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

/**
 * Rút ngắn thời gian nghĩ tối đa của Stockfish khi quỹ giờ bot ít,
 * tránh bot tự thua vì hết giờ trên máy tính yếu.
 */
export function capBotGoCommand(baseGo: string, botRemainingMs: number | null): string {
  if (botRemainingMs === null) return baseGo;
  if (botRemainingMs <= 8_000) return 'go movetime 120';
  if (botRemainingMs <= 20_000) return 'go movetime 250';
  if (botRemainingMs <= 45_000) return 'go movetime 450';
  return baseGo;
}
