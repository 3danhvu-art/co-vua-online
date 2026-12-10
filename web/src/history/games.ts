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
  white: { display_name: string } | null;
  black: { display_name: string } | null;
};

export type PastGame = {
  id: string;
  you: Color;
  opponent: string;
  opponentRating: number;
  moves: string[];
  result: Result;
  rating: number;
  delta: number;
  finishedAt: string;
};

export function toPastGame(row: GameRow, userId: string): PastGame {
  const you: Color = row.white_id === userId ? 'w' : 'b';
  const [before, after] = you === 'w' ? [row.white_before, row.white_after] : [row.black_before, row.black_after];
  return {
    id: row.id,
    you,
    opponent: (you === 'w' ? row.black : row.white)?.display_name ?? 'Người chơi đã xoá',
    opponentRating: you === 'w' ? row.black_before : row.white_before,
    moves: row.moves,
    result: { winner: row.winner, reason: row.reason },
    rating: after,
    delta: after - before,
    finishedAt: row.finished_at,
  };
}

/** 50 ván gần nhất. Database chỉ trả ván mà người đăng nhập có tham gia. */
export async function loadHistory(client: SupabaseClient, userId: string): Promise<PastGame[]> {
  const { data, error } = await client
    .from('games')
    .select('*, white:profiles!games_white_id_fkey(display_name), black:profiles!games_black_id_fkey(display_name)')
    .order('finished_at', { ascending: false })
    .limit(50);
  if (error) throw new Error(error.message);
  return (data as GameRow[]).map((row) => toPastGame(row, userId));
}

export const signed = (delta: number) => (delta > 0 ? `+${delta}` : String(delta));
