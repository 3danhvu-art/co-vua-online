import { live, type Piece, type WeirdState } from '../board';
import { nextInt } from '../weather/rng';
import type { Env } from '../weather/types';

/** Con Bạc roll mỗi 5 lượt phe của chủ. */
export const GAMBLE_EVERY = 5;
/** Hàng kết quả chờ tối đa; đủ thì kết quả mới bị bỏ. */
export const GAMBLE_QUEUE = 4;
/** Trộn vào hạt giống ván để dãy xúc xắc không trùng dãy thời tiết. */
export const GAMBLE_SALT = 0x9e3779b9;

export type GambleEvent = { type: 'gamble'; piece: string; roll: number; kept: boolean };

/** Quân đang đi theo Con Bạc (chỉ ruleset 4, env.v4; kỹ năng không bao giờ bị tiêu). */
export const gambles = (piece: Piece, env: Env): boolean => env.v4 === true && live(piece, 'gambler');

/** Tầm đi/ăn/chiếu hiện tại: kết quả chờ đầu tiên, không có thì 1 ô như Vua. */
export const gambleRange = (piece: Piece): number => piece.gamble?.[0] ?? 1;

/** Đi xong (kể cả nước ăn bị chặn) bỏ kết quả đầu hàng. */
export const useRoll = (piece: Piece): Piece => (piece.gamble?.length ? { ...piece, gamble: piece.gamble.slice(1) } : piece);

/**
 * Đầu lượt chủ (ruleset 4): mỗi quân Con Bạc của bên tới lượt +1 lượt phe; đủ GAMBLE_EVERY thì về 0 và roll 1–6
 * bằng gambleRng (theo thứ tự ô a1→h8). Hàng đủ GAMBLE_QUEUE thì kết quả bị bỏ nhưng vẫn tiêu một lần sinh số.
 * Kỹ năng chưa lộ thì không phát sự kiện (nhật ký chung không được lộ); chủ vẫn thấy hàng chờ trên quân.
 */
export function tickGamble<S extends Omit<WeirdState, 'seen'>>(state: S): { state: S; events: GambleEvent[] } {
  const { board, turn } = state;
  if (!board.some((p) => p?.color === turn && live(p, 'gambler'))) return { state, events: [] };
  let rng = state.gambleRng ?? 0;
  const events: GambleEvent[] = [];
  const next = board.map((p) => {
    if (p?.color !== turn || !live(p, 'gambler')) return p;
    const turns = (p.gambleTurns ?? 0) + 1;
    if (turns < GAMBLE_EVERY) return { ...p, gambleTurns: turns };
    const [roll, after] = nextInt(rng, 1, 6);
    rng = after;
    const queue = p.gamble ?? [];
    const kept = queue.length < GAMBLE_QUEUE;
    if (p.shown.includes('gambler')) events.push({ type: 'gamble', piece: p.id, roll, kept });
    return { ...p, gambleTurns: 0, gamble: kept ? [...queue, roll] : queue };
  });
  return { state: { ...state, board: next, gambleRng: rng }, events };
}
