import { createClient } from '@supabase/supabase-js';
import type { EngineReview } from 'shared';
import { FAILED_ENGINE_REVIEW, type ReviewFinishedGame } from './engineReview';

const POLL_MS = 2_000;
const DATABASE_TIMEOUT_MS = 8_000;
const LEASE_MS = 75_000; // Same duration as claim_engine_review.
const RENEW_MS = LEASE_MS / 3;
const RETRY_DELAYS_SECONDS = [15, 60];
const MAX_ATTEMPTS = RETRY_DELAYS_SECONDS.length + 1;

export type ReviewJob = { game_id: string; moves: string[]; lease_id: string; attempts: number };

export type EngineReviewQueue = {
  claim: () => Promise<ReviewJob | null>;
  renew?: (job: ReviewJob) => Promise<boolean>;
  complete: (job: ReviewJob, result: EngineReview | null, retrySeconds?: number) => Promise<boolean>;
};

export function createEngineReviewQueue(url: string, secretKey: string, notify?: (id: string) => Promise<void>): EngineReviewQueue {
  const client = createClient(url, secretKey, { auth: { persistSession: false, autoRefreshToken: false } });
  return {
    async claim() {
      const { data, error } = await client.rpc('claim_engine_review')
        .abortSignal(AbortSignal.timeout(DATABASE_TIMEOUT_MS)).maybeSingle<ReviewJob>();
      if (error) throw new Error(error.message);
      return data;
    },
    async renew(job) {
      const now = Date.now();
      const { count, error } = await client.from('games')
        .update({ engine_review_ready_at: new Date(now + LEASE_MS).toISOString() }, { count: 'exact' })
        .eq('id', job.game_id).eq('engine_status', 'pending').eq('engine_review_lease_id', job.lease_id)
        .gt('engine_review_ready_at', new Date(now).toISOString())
        .abortSignal(AbortSignal.timeout(DATABASE_TIMEOUT_MS));
      if (error) throw new Error(error.message);
      return count === 1;
    },
    async complete(job, result, retrySeconds) {
      const { data, error } = await client.rpc('complete_engine_review', {
        p_game_id: job.game_id,
        p_lease_id: job.lease_id,
        p_result: result,
        p_retry_seconds: retrySeconds ?? null,
      }).abortSignal(AbortSignal.timeout(DATABASE_TIMEOUT_MS));
      if (error) throw new Error(error.message);
      if (data === true && result && notify) {
        try { await notify(job.game_id); } catch { console.error('Không thể đồng bộ Elo', job.game_id); }
      }
      return data === true;
    },
  };
}

export async function processEngineReview(queue: EngineReviewQueue, analyze: ReviewFinishedGame): Promise<boolean> {
  const job = await queue.claim();
  if (!job) return false;

  // Keep the existing job token. A stale worker must neither finish nor renew
  // a job that has been claimed by another worker.
  const controller = new AbortController();
  const renew = queue.renew;
  const timer = renew && setInterval(() => {
    void renew(job).then((owned) => {
      if (!owned) controller.abort();
    }, () => controller.abort());
  }, RENEW_MS);
  let review;
  try {
    review = job.attempts > MAX_ATTEMPTS
      ? FAILED_ENGINE_REVIEW
      : await analyze(job.moves, controller.signal);
  } catch {
    review = FAILED_ENGINE_REVIEW;
  } finally {
    clearInterval(timer);
  }
  if (controller.signal.aborted) return true;
  const retrySeconds = review.status === 'failed' && !review.permanentFailure
    ? RETRY_DELAYS_SECONDS[job.attempts - 1]
    : undefined;

  // A false result means this lease expired or was replaced. The current worker owns the write.
  await queue.complete(job, retrySeconds === undefined ? review : null, retrySeconds);
  return true;
}

export function startEngineReviewWorker(queue: EngineReviewQueue, analyze: ReviewFinishedGame) {
  let stopped = false;
  let timer: ReturnType<typeof setTimeout> | undefined;

  async function poll() {
    let processed = false;
    try {
      processed = await processEngineReview(queue, analyze);
    } catch (error) {
      console.error('Không thể xử lý hàng đợi chấm ván', error);
    }
    if (!stopped) timer = setTimeout(poll, processed ? 0 : POLL_MS);
  }

  void poll();
  return () => {
    stopped = true;
    clearTimeout(timer);
  };
}
