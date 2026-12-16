import { createClient } from '@supabase/supabase-js';
import type { GameSnapshot, RatingChanges } from 'shared';

type Args = {
  p_id: string; p_white: string; p_black: string;
  p_moves: string[]; p_winner: 'w' | 'b' | null; p_reason: string;
  p_rated: boolean; p_integrity_reason: 'repeated_pair' | 'forfeit_streak' | null;
  p_engine_status: 'pending' | 'reviewed' | 'insufficient' | 'failed' | 'not_configured';
  p_engine_positions: number; p_engine_match_rate: number; p_engine_avg_cp_loss: number; p_engine_suspicious: boolean;
  /** "phút+giây", ví dụ "10+5". */
  p_time_control: string | null;
};
type Row = { white_before: number; white_after: number; black_before: number; black_after: number };

export type RecordGame = (args: Args) => Promise<Row>;

const RETRY_DELAYS_MS = [1_000, 2_000, 4_000, 8_000, 16_000];
const sleep = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));

async function withRecordRetry<T>(operation: () => Promise<T>, wait = sleep): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await operation();
    } catch (error) {
      if (attempt >= RETRY_DELAYS_MS.length) throw error;
      await wait(RETRY_DELAYS_MS[attempt]);
    }
  }
}

export function createGameRecorder(record: RecordGame, wait = sleep) {
  return async (game: GameSnapshot): Promise<RatingChanges | null> => {
    const { result } = game;
    if (!result || result.reason === 'aborted') return null;
    const review = game.engineReview;
    const args: Args = {
      p_id: game.id,
      p_white: game.white.userId,
      p_black: game.black.userId,
      p_moves: game.moves,
      p_winner: result.winner,
      p_reason: result.reason,
      p_rated: game.rated !== false,
      p_integrity_reason: game.integrityReason ?? null,
      p_engine_status: review?.status ?? 'not_configured',
      p_engine_positions: review?.positions ?? 0,
      p_engine_match_rate: review?.topMoveMatchRate ?? 0,
      p_engine_avg_cp_loss: review && Number.isFinite(review.avgCpLoss) ? review.avgCpLoss : -1,
      p_engine_suspicious: review?.suspicious ?? false,
      p_time_control: game.timeControl ? `${game.timeControl.baseMinutes}+${game.timeControl.incrementSeconds}` : null,
    };
    const row = await withRecordRetry(() => record(args), wait);
    return {
      w: { before: row.white_before, after: row.white_after },
      b: { before: row.black_before, after: row.black_after },
    };
  };
}

export function supabaseRecordGame(url: string, secretKey: string): RecordGame {
  const client = createClient(url, secretKey, { auth: { persistSession: false, autoRefreshToken: false } });
  return async (args) => {
    let { data, error } = await client.rpc('record_game', args).single();
    // Database chưa chạy migration game_time_control: gọi lại bản 13 tham số, chỉ thiếu thời gian trận.
    if (error?.code === 'PGRST202') {
      const { p_time_control: _skip, ...older } = args;
      ({ data, error } = await client.rpc('record_game', older).single());
    }
    if (error) throw new Error(error.message);
    return data as Row;
  };
}
