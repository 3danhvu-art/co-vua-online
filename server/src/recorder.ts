import { createClient } from '@supabase/supabase-js';
import type { GameSnapshot, RatingChanges } from 'shared';

type Args = {
  p_id: string; p_white: string; p_black: string;
  p_moves: string[]; p_winner: 'w' | 'b' | null; p_reason: string;
  p_rated: boolean; p_integrity_reason: 'repeated_pair' | 'forfeit_streak' | null;
};
type Row = { white_before: number; white_after: number; black_before: number; black_after: number };

export type RecordGame = (args: Args) => Promise<Row>;

const RETRY_DELAYS_MS = [1_000, 2_000, 4_000, 8_000, 16_000];
const sleep = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));

/** Lưu ván và tính điểm; thử lại khi lỗi (hàm trong database không cộng điểm hai lần). */
export function createGameRecorder(record: RecordGame, wait = sleep) {
  return async (game: GameSnapshot): Promise<RatingChanges | null> => {
    const { result } = game;
    if (!result || result.reason === 'aborted') return null;
    const args: Args = {
      p_id: game.id,
      p_white: game.white.userId,
      p_black: game.black.userId,
      p_moves: game.moves,
      p_winner: result.winner,
      p_reason: result.reason,
      p_rated: game.rated !== false,
      p_integrity_reason: game.integrityReason ?? null,
    };
    for (let attempt = 0; ; attempt++) {
      try {
        const row = await record(args);
        return {
          w: { before: row.white_before, after: row.white_after },
          b: { before: row.black_before, after: row.black_after },
        };
      } catch (error) {
        if (attempt >= RETRY_DELAYS_MS.length) throw error;
        await wait(RETRY_DELAYS_MS[attempt]);
      }
    }
  };
}

export function supabaseRecordGame(url: string, secretKey: string): RecordGame {
  const client = createClient(url, secretKey, { auth: { persistSession: false, autoRefreshSession: false } });
  return async (args) => {
    const { data, error } = await client.rpc('record_game', args).single();
    if (error) throw new Error(error.message);
    return data as Row;
  };
}
