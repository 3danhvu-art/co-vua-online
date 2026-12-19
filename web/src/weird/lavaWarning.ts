import { useLayoutEffect, useRef, useState } from 'react';
import type { Weather } from 'shared';

/** Only forecasts already public to both sides; no positions, timers or actions are changed. */
export type LavaWarningSignal =
  | { at: number; phase: 'warn' }
  | { at: number; phase: 'cool'; shot: number };

export type LavaSnapshot = {
  game: string;
  actions: number;
  ply: number;
  due: number | null;
  lava: boolean;
  live: boolean;
  rockShot: number | null;
};

/** Both preplanned first and announced second skills use the same public weather schedule. */
export function lavaSnapshot(game: string, actions: number, weather: Weather | null, live: boolean, rockShot: number | null): LavaSnapshot {
  return { game, actions, ply: weather?.ply ?? 0, live, lava: weather?.kind === 'lava', rockShot,
    due: weather?.kind === 'lava'
      ? [weather.plan, weather.pending].find(p => p?.skill === 'rock' && p.at - weather.ply === 1 && p.squares.length > 0)?.at ?? null
      : null,
  };
}

export function nextLavaWarning(before: LavaSnapshot | null, next: LavaSnapshot, signal: LavaWarningSignal | null): LavaWarningSignal | null {
  if (!before?.live || !next.live || !next.lava || before.game !== next.game
    || next.actions < before.actions || next.ply < before.ply) return null;
  // Do not play old shots when loading/replaying. A staged card may publish the
  // visual board later, at the same actions count but after the version we saw.
  const advanced = next.ply > before.ply;
  if (advanced && next.due !== null && before.due !== next.due) return { at: next.due, phase: 'warn' };
  if (signal?.phase === 'warn') {
    if (next.due === signal.at) return signal;
    if (advanced && next.ply === signal.at && next.rockShot !== null && before.rockShot !== next.rockShot) {
      return { at: signal.at, phase: 'cool', shot: next.rockShot };
    }
    return null;
  }
  if (signal?.phase === 'cool') return signal;
  return null;
}

/** Live above the hotseat privacy handoff so the arriving side sees a genuinely new warning. */
export function useLavaWarning(game: string, actions: number, weather: Weather | null, live: boolean, rockShot: number | null) {
  const previous = useRef<LavaSnapshot | null>(null);
  const [signal, setSignal] = useState<LavaWarningSignal | null>(null);
  useLayoutEffect(() => {
    const next = lavaSnapshot(game, actions, weather, live, rockShot);
    const before = previous.current;
    previous.current = next;
    setSignal(value => nextLavaWarning(before, next, value));
  }, [game, actions, weather, live, rockShot]);
  return live && weather?.kind === 'lava' ? signal : null;
}

const smooth = (t: number) => { const x = Math.min(1, Math.max(0, t)); return x*x*(3-2*x); };
export function lavaEnvelope(ms: number, cooling: number | null, from = 1): [frame: number, opacity: number, moving: boolean] {
  if (cooling !== null && cooling >= 0) {
    if (cooling >= 480) return [34, 0, false];
    return [23 + Math.min(11, Math.floor(cooling / 40)), from * (1 - smooth(cooling / 480)), true];
  }
  if (ms < 440) return [Math.max(0, Math.floor(ms / 40)), smooth(ms / 440), true];
  if (ms < 920) return [11 + Math.min(11, Math.floor((ms - 440) / 40)), 1, true];
  // A real player may think longer than the preview. Settle once instead of a
  // strobe or repeating countdown; the shared board warning still owns time.
  if (ms < 1400) return [23 + Math.min(10, Math.floor((ms - 920) / 45)), 1 - .34 * smooth((ms - 920) / 480), true];
  return [33, .66, false];
}
