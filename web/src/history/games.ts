import type { SupabaseClient } from '@supabase/supabase-js';
import type { Color, Result } from 'shared';

export type GameRow = {
  id: string;
  white_id: string | null;
  black_id: string | null;
  moves: string[];
  winner: Color | null;
  reason: Result['reason'];
  white_before: number;
  white_after: number;
  black_before: number;
  black_after: number;
  finished_at: string;
  /** Có từ migration game_integrity; thiếu (dữ liệu cũ) thì coi là ván xếp hạng. */
  rated?: boolean | null;
  integrity_reason?: string | null;
  /** Có từ migration game_time_control, ví dụ "10+5". */
  time_control?: string | null;
  white: { display_name: string } | null;
  black: { display_name: string } | null;
};

export type PastGame = {
  id: string;
  you: Color;
  opponent: string | null;
  opponentRating: number;
  moves: string[];
  result: Result;
  rating: number;
  delta: number;
  finishedAt: string;
  /** casual: ván giao lưu; unrated: ván xếp hạng bị luật chống cày điểm bỏ tính Elo. */
  kind: 'ranked' | 'casual' | 'unrated';
  timeControl: string | null;
};

// A fixed projection serves both colors: white_id determines the side, and
// both Elo pairs are needed to display either player's rating and opponent.
type HistoryRow = Omit<GameRow, 'black_id'>;
// A literal keeps the Supabase select parser typed; joining strings widens it.
const HISTORY_PROJECTION = 'id, white_id, moves, winner, reason, white_before, white_after, black_before, black_after, finished_at, rated, integrity_reason, time_control, white:profiles!games_white_id_fkey(display_name), black:profiles!games_black_id_fkey(display_name)';

export function toPastGame(row: HistoryRow, userId: string): PastGame {
  const you: Color = row.white_id === userId ? 'w' : 'b';
  const [before, after] = you === 'w' ? [row.white_before, row.white_after] : [row.black_before, row.black_after];
  return {
    id: row.id,
    you,
    opponent: (you === 'w' ? row.black : row.white)?.display_name ?? null,
    opponentRating: you === 'w' ? row.black_before : row.white_before,
    moves: row.moves,
    result: { winner: row.winner, reason: row.reason },
    rating: after,
    delta: after - before,
    finishedAt: row.finished_at,
    kind: row.rated !== false ? 'ranked' : row.integrity_reason ? 'unrated' : 'casual',
    timeControl: row.time_control ?? null,
  };
}

/** 50 ván gần nhất. Database chỉ trả ván mà người đăng nhập có tham gia. */
export async function loadHistory(client: SupabaseClient, userId: string): Promise<PastGame[]> {
  const { data, error } = await client
    .from('games')
    .select(HISTORY_PROJECTION)
    .order('finished_at', { ascending: false })
    .limit(50)
    // games → profiles are nullable to-one FKs; the generic client lacks that schema metadata.
    .overrideTypes<HistoryRow[], { merge: false }>();
  if (error) throw new Error(error.message);
  return data.map((row) => toPastGame(row, userId));
}

export const signed = (delta: number) => (delta > 0 ? `+${delta}` : String(delta));
