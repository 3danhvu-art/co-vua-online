import { createClient } from '@supabase/supabase-js';
import type { EngineReview } from 'shared';
import { FAILED_ENGINE_REVIEW, type ReviewFinishedGame } from './engineReview';

const POLL_MS = 2_000;
const DATABASE_TIMEOUT_MS = 8_000;
const READINESS_RETRY_MS = 30_000;
const READINESS_MAX_AGE_MS = 30_000;
const LEASE_MS = 75_000; // Same duration as claim_engine_review.
const RENEW_MS = LEASE_MS / 3;
const RETRY_DELAYS_SECONDS = [15, 60];
const MAX_ATTEMPTS = RETRY_DELAYS_SECONDS.length + 1;

export type ReviewJob = { game_id: string; moves: string[]; lease_id: string; attempts: number };

export type EngineReviewQueue = {
  claim: () => Promise<ReviewJob | null>;
  renew?: (job: ReviewJob) => Promise<boolean>;
  defer?: (job: ReviewJob) => Promise<boolean>;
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
    async defer(job) {
      const { data, error } = await client.rpc('defer_engine_review', {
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

export async function processEngineReview(queue: EngineReviewQueue, analyze: ReviewFinishedGame, stop?: AbortSignal): Promise<boolean | 'unavailable'> {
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
  if (review.engineUnavailable) {
    try { await queue.defer?.(job); }
    catch { console.error('Chưa thể trả lượt chấm; chờ lease hết hạn'); }
    return 'unavailable';
  }
  const retrySeconds = review.status === 'failed' && !review.permanentFailure
    ? RETRY_DELAYS_SECONDS[job.attempts - 1]
    : undefined;

  // A false result means this lease expired or was replaced. The current worker owns the write.
  await queue.complete(job, retrySeconds === undefined ? review : null, retrySeconds);
  return true;
}

type CheckEngine = (signal: AbortSignal) => Promise<void>;
export type EngineWorkerReadiness = 'disabled' | 'checking' | 'ready' | 'unavailable' | 'stopping';

export function startEngineReviewWorker(queue: EngineReviewQueue, analyze: ReviewFinishedGame, checkEngine?: CheckEngine) {
  const lifecycle = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  let readiness: EngineWorkerReadiness = checkEngine ? 'checking' : 'ready';
  let lastCheck = 0;
  const later = (ms: number) => {
    if (!lifecycle.signal.aborted) timer = setTimeout(poll, ms);
  };
  function unavailable() {
    if (lifecycle.signal.aborted) return;
    readiness = 'unavailable';
    console.error('Stockfish chưa sẵn sàng; chưa nhận ván chờ chấm');
    later(READINESS_RETRY_MS);
  }
  async function poll() {
    if (lifecycle.signal.aborted) return;
    if (checkEngine && (readiness !== 'ready' || Date.now()-lastCheck >= READINESS_MAX_AGE_MS)) {
      readiness = 'checking';
      try {
        await checkEngine(lifecycle.signal);
      } catch {
        unavailable();
        return;
      }
      if (lifecycle.signal.aborted) return;
      readiness = 'ready';
      lastCheck = Date.now();
    }
    let processed: Awaited<ReturnType<typeof processEngineReview>> = false;
    try {
      processed = await processEngineReview(queue, analyze, lifecycle.signal);
    } catch {
      console.error('Không thể xử lý hàng đợi chấm ván');
    }
    if (processed === 'unavailable') {
      unavailable();
      return;
    }
    later(processed ? 0 : POLL_MS);
  }

  const stop = () => {
    readiness = 'stopping';
    lifecycle.abort();
    clearTimeout(timer);
  };
  void poll();
  return Object.assign(stop,{readiness:()=>readiness});
}
