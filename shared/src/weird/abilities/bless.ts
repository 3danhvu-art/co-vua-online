import { live, nameOf, step, type Piece } from '../board';
import type { WeirdEvent } from '../moves';

export type Affliction = 'stun' | 'weak' | 'fear' | 'burn' | 'chill' | 'recoilStun';

const afflictions: readonly Affliction[] = ['stun', 'weak', 'fear', 'burn', 'chill', 'recoilStun'];
const afflicted = (p: Piece) => afflictions.some((status) => Boolean(p[status]));
const neighbors = (square: number) => {
  const near: number[] = [];
  for (let dr = -1; dr <= 1; dr++) for (let df = -1; df <= 1; df++) if (dr || df) {
    const at = step(square, df, dr);
    if (at >= 0) near.push(at);
  }
  return near;
};

export function canBless(board: readonly (Piece | null)[], square: number): boolean {
  const bearer = board[square];
  return !!bearer && live(bearer, 'bless') && neighbors(square).some((at) => {
    const ally = board[at];
    return ally?.color === bearer.color && (afflicted(ally) || !ally.blessWard);
  });
}

/** Nhánh độc lập: hoặc xóa các bất lợi đang có, hoặc cho một lần bảo hộ. */
export function giveBless(
  board: (Piece | null)[], events: WeirdEvent[], bearer: Piece, square: number, trigger: 'manual' | 'death',
) {
  const cleansed: string[] = [];
  const warded: string[] = [];
  for (const at of neighbors(square)) {
    const ally = board[at];
    if (!ally || ally.color !== bearer.color) continue;
    if (afflicted(ally)) {
      const clean: Piece = { ...ally, stun: 0, weak: 0, fear: 0, burn: 0, chill: 0 };
      delete clean.recoilStun;
      board[at] = clean;
      cleansed.push(ally.id);
    } else if (!ally.blessWard) {
      board[at] = { ...ally, blessWard: true };
      warded.push(ally.id);
    }
  }
  const origin = nameOf(square);
  events.push(
    { type: 'ability', ability: 'bless', piece: bearer.id, square: origin },
    { type: 'bless', piece: bearer.id, square: origin, trigger, cleansed, warded },
  );
}

/** Tiêu đúng một dấu cho một lần áp một bất lợi. Không gỡ hiệu ứng đang có. */
export function blockAffliction(
  board: (Piece | null)[], at: number, effect: Affliction, events: WeirdEvent[],
): boolean {
  const ally = board[at];
  if (!ally?.blessWard) return false;
  const used = { ...ally };
  delete used.blessWard;
  board[at] = used;
  events.push({ type: 'blessWard', piece: ally.id, square: nameOf(at), effect });
  return true;
}
