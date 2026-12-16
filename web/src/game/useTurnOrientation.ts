import { useCallback, useEffect, useState } from 'react';

export type Orientation = 'white' | 'black';
type Side = 'w' | 'b';

/** Short pause so the move that was just played lands before the board turns around. */
export const TURN_FLIP_DELAY_MS = 450;

/**
 * Board view for two players on one device: while `follow` is on, the board turns to the side to move.
 * The flip button still works and holds until the next turn changes. With `follow` off
 * (sitting face to face, or the game is over) the view stays where it is.
 */
export function useTurnOrientation(turn: Side, follow: boolean, delayMs = 0) {
  const target: Orientation = turn === 'w' ? 'white' : 'black';
  const [orientation, setOrientation] = useState<Orientation>(() => (follow ? target : 'white'));

  useEffect(() => {
    if (!follow) return;
    if (delayMs <= 0) {
      setOrientation(target);
      return;
    }
    const timer = window.setTimeout(() => setOrientation(target), delayMs);
    return () => window.clearTimeout(timer);
  }, [target, follow, delayMs]);

  const flip = useCallback(() => setOrientation((side) => (side === 'white' ? 'black' : 'white')), []);
  return [orientation, flip] as const;
}
