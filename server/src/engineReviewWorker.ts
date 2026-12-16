import { createClient } from '@supabase/supabase-js';
import type { EngineReview } from 'shared';
import { FAILED_ENGINE_REVIEW, type ReviewFinishedGame } from './engineReview';

const POLL_MS = 2_000;
const DATABASE_TIMEOUT_MS = 8_000;
const READINESS_RETRY_MS = 30_000;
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
      const { data, error } = await client.rpc('renew_engine_review', {
        p_game_id: job.game_id,
        p_lease_id: job.lease_id,
      }).abortSignal(AbortSignal.timeout(DATABASE_TIMEOUT_MS));
      if (error) throw new Error(error.message);
      return data === true;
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

export async function processEngineReview(queue: EngineReviewQueue, analyze: ReviewFinishedGame, stop?: AbortSignal): Promise<boolean> {
  if (stop?.aborted) return false;
  const job = await queue.claim();
  if (!job || stop?.aborted) return false;

  // Keep the existing job token. A stale worker must neither finish nor renew
  // a job that has been claimed by another worker.
  const controller = new AbortController();
  const signal = stop ? AbortSignal.any([stop,controller.signal]) : controller.signal;
  const renew = queue.renew;
  let renewing: Promise<void> | undefined;
  const timer = renew && setInterval(() => {
    if (signal.aborted || renewing) return;
    renewing = renew(job).then((owned) => {
      if (!owned) controller.abort();
    }, () => controller.abort()).finally(() => { renewing = undefined; });
  }, RENEW_MS);
  let review;
  try {
    review = job.attempts > MAX_ATTEMPTS
      ? FAILED_ENGINE_REVIEW
      : await analyze(job.moves, signal);
  } catch {
    review = FAILED_ENGINE_REVIEW;
  } finally {
    clearInterval(timer);
  }
  await renewing;
  if (signal.aborted) return true;
  const retrySeconds = review.status === 'failed' && !review.permanentFailure
    ? RETRY_DELAYS_SECONDS[job.attempts - 1]
    : undefined;

  // A false result means this lease expired or was replaced. The current worker owns the write.
  await queue.complete(job, retrySeconds === undefined ? review : null, retrySeconds);
  return true;
}

type CheckEngine = (signal: AbortSignal) => Promise<void>;

export function startEngineReviewWorker(queue: EngineReviewQueue, analyze: ReviewFinishedGame, checkEngine?: CheckEngine) {
  const lifecycle = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  let ready = !checkEngine;

  async function poll() {
    if (!ready && checkEngine) {
      try {
        await checkEngine(lifecycle.signal);
        ready = true;
      } catch {
        if (!lifecycle.signal.aborted) {
          console.error('Stockfish chưa sẵn sàng; chưa nhận ván chờ chấm');
          timer = setTimeout(poll, READINESS_RETRY_MS);
        }
        return;
      }
    }

    let processed = false;
    try {
      processed = await processEngineReview(queue, analyze, lifecycle.signal);
    } catch (error) {
      console.error('Không thể xử lý hàng đợi chấm ván', error);
    }
    if (!lifecycle.signal.aborted) timer = setTimeout(poll, processed ? 0 : POLL_MS);
  }

  void poll();
  return () => {
    lifecycle.abort();
    clearTimeout(timer);
  };
}
