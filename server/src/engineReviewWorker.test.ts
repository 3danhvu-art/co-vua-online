import { afterEach, describe, expect, it, vi } from 'vitest';
import { FAILED_ENGINE_REVIEW, NO_ENGINE_REVIEW } from './engineReview';
import { processEngineReview, startEngineReviewWorker, type EngineReviewQueue, type ReviewJob } from './engineReviewWorker';

const job: ReviewJob = { game_id: 'game', moves: ['e4'], lease_id: 'lease', attempts: 1 };
const reviewed = { ...NO_ENGINE_REVIEW, status: 'reviewed' as const, positions: 28 };

function queue(next: ReviewJob | null = job) {
  return {
    claim: vi.fn<EngineReviewQueue['claim']>().mockResolvedValue(next),
    complete: vi.fn<EngineReviewQueue['complete']>().mockResolvedValue(true),
  };
}

afterEach(() => vi.useRealTimers());

describe('worker chấm ván', () => {
  it('không chạy engine khi không có ván đủ điều kiện', async () => {
    const store = queue(null);
    const analyze = vi.fn();
    expect(await processEngineReview(store, analyze)).toBe(false);
    expect(analyze).not.toHaveBeenCalled();
  });

  it('ghi kết quả theo mã nhận việc và tiếp tục nếu quyền đã hết hạn', async () => {
    const store = queue();
    store.complete.mockResolvedValue(false);
    const analyze = vi.fn().mockResolvedValue(reviewed);
    expect(await processEngineReview(store, analyze)).toBe(true);
    expect(analyze).toHaveBeenCalledWith(job.moves, expect.any(AbortSignal));
    expect(store.complete).toHaveBeenCalledExactlyOnceWith(job, reviewed, undefined);
  });

  it.each([[1, 15], [2, 60]])('thử lại lỗi engine ở lần %i sau %i giây', async (attempts, seconds) => {
    const next = { ...job, attempts };
    const store = queue(next);
    await processEngineReview(store, () => Promise.reject(new Error('engine stopped')));
    expect(store.complete).toHaveBeenCalledExactlyOnceWith(next, null, seconds);
  });

  it('ghi failed ở lần cuối, hoặc ngay khi dữ liệu ván sai', async () => {
    const next = { ...job, attempts: 3 };
    const final = queue(next);
    await processEngineReview(final, async () => FAILED_ENGINE_REVIEW);
    expect(final.complete).toHaveBeenCalledExactlyOnceWith(next, FAILED_ENGINE_REVIEW, undefined);

    const invalid = queue();
    const outcome = { ...FAILED_ENGINE_REVIEW, permanentFailure: true } as const;
    await processEngineReview(invalid, async () => outcome);
    expect(invalid.complete).toHaveBeenCalledExactlyOnceWith(job, outcome, undefined);
  });

  it('khép lại ván nếu tiến trình trước dừng ở lần thử cuối', async () => {
    const next = { ...job, attempts: 4 };
    const store = queue(next);
    const analyze = vi.fn();
    await processEngineReview(store, analyze);
    expect(analyze).not.toHaveBeenCalled();
    expect(store.complete).toHaveBeenCalledExactlyOnceWith(next, FAILED_ENGINE_REVIEW, undefined);
  });

  it('quét khi khởi động, không nhận chồng việc và ngừng quét khi đóng worker', async () => {
    vi.useFakeTimers();
    const store = queue();
    store.claim.mockResolvedValueOnce(job).mockResolvedValue(null);
    let finish: (value: typeof reviewed) => void = () => {};
    const analyze = vi.fn(() => new Promise<typeof reviewed>((resolve) => { finish = resolve; }));
    const stop = startEngineReviewWorker(store, analyze);
    await vi.advanceTimersByTimeAsync(4_000);
    expect(store.claim).toHaveBeenCalledTimes(1);
    expect(analyze).toHaveBeenCalledTimes(1);
    finish(reviewed);
    await vi.advanceTimersByTimeAsync(1);
    expect(store.claim).toHaveBeenCalledTimes(2);
    stop();
    await vi.advanceTimersByTimeAsync(4_000);
    expect(store.claim).toHaveBeenCalledTimes(2);
  });
});

it('gia hạn khi chấm ván lâu và dừng gia hạn sau khi ghi kết quả', async () => {
  vi.useFakeTimers();
  const store = { ...queue(), renew: vi.fn().mockResolvedValue(true) };
  const work = processEngineReview(store, () => new Promise((resolve) => setTimeout(() => resolve(reviewed), 80_000)));
  await vi.advanceTimersByTimeAsync(80_000);
  expect(await work).toBe(true);
  expect(store.complete).toHaveBeenCalledExactlyOnceWith(job, reviewed, undefined);
  await vi.advanceTimersByTimeAsync(75_000);
  expect(store.renew).toHaveBeenCalledTimes(3);
});

it('dừng máy và bỏ kết quả khi mất quyền xử lý ván', async () => {
  vi.useFakeTimers();
  const store = { ...queue(), renew: vi.fn().mockResolvedValue(false) };
  const work = processEngineReview(store, (_, signal) => new Promise((resolve) => {
    signal!.addEventListener('abort', () => resolve(reviewed));
  }));
  await vi.advanceTimersByTimeAsync(25_000);
  expect(await work).toBe(true);
  expect(store.complete).not.toHaveBeenCalled();
});

it('does not consume a lease while Stockfish cannot complete startup', async () => {
  vi.useFakeTimers();
  const store=queue(null);
  const analyze=vi.fn();
  const check=vi.fn().mockRejectedValueOnce(new Error('no Stockfish')).mockResolvedValue(undefined);
  const log=vi.spyOn(console,'error').mockImplementation(()=>{});
  const stop=startEngineReviewWorker(store,analyze,check);
  try {
    await vi.advanceTimersByTimeAsync(29_999);
    expect(store.claim).not.toHaveBeenCalled();
    expect(analyze).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(store.claim).toHaveBeenCalledOnce();
    expect(check).toHaveBeenCalledTimes(2);
  } finally { stop(); log.mockRestore(); }
});

it('stops active analysis without committing a synthetic failure', async () => {
  vi.useFakeTimers();
  const store=queue();
  let active: AbortSignal | undefined;
  const analyze=vi.fn((_,signal?: AbortSignal)=>new Promise<typeof reviewed>((resolve)=>{
    active=signal;
    signal?.addEventListener('abort',()=>resolve(reviewed),{once:true});
  }));
  const stop=startEngineReviewWorker(store,analyze);
  await vi.advanceTimersByTimeAsync(10);
  expect(active?.aborted).toBe(false);
  stop();
  await vi.advanceTimersByTimeAsync(4_000);
  expect(active?.aborted).toBe(true);
  expect(store.claim).toHaveBeenCalledOnce();
  expect(store.complete).not.toHaveBeenCalled();
});

it('waits for an in-flight renewal to confirm ownership before storing', async () => {
  vi.useFakeTimers();
  let confirm: (ok:boolean)=>void=()=>{};
  const store={...queue(), renew:vi.fn(()=>new Promise<boolean>(resolve=>{ confirm=resolve; }))};
  const work=processEngineReview(store,()=>new Promise(resolve=>setTimeout(()=>resolve(reviewed),26_000)));
  await vi.advanceTimersByTimeAsync(27_000);
  expect(store.renew).toHaveBeenCalledOnce();
  expect(store.complete).not.toHaveBeenCalled();
  confirm(false);
  expect(await work).toBe(true);
  expect(store.complete).not.toHaveBeenCalled();
});

it('reports an engine lost after readiness, defers that job and pauses claims until recovery', async () => {
  vi.useFakeTimers();
  const unavailable={...FAILED_ENGINE_REVIEW,engineUnavailable:true} as const;
  const store={...queue(),defer:vi.fn().mockResolvedValue(true)};
  store.claim.mockResolvedValueOnce(job).mockResolvedValueOnce({...job,lease_id:'replacement'}).mockResolvedValue(null);
  const check=vi.fn().mockResolvedValue(undefined);
  const analyze=vi.fn().mockResolvedValueOnce(unavailable).mockResolvedValue(reviewed);
  const log=vi.spyOn(console,'error').mockImplementation(()=>{});
  const stop=startEngineReviewWorker(store,analyze,check);
  try {
    await vi.advanceTimersByTimeAsync(1);
    expect(stop.readiness()).toBe('unavailable');
    expect(store.complete).not.toHaveBeenCalled();
    expect(store.defer).toHaveBeenCalledExactlyOnceWith(job);
    await vi.advanceTimersByTimeAsync(28_000);
    expect(store.claim).toHaveBeenCalledOnce();
    await vi.advanceTimersByTimeAsync(2_000);
    expect(stop.readiness()).toBe('ready');
    expect(check).toHaveBeenCalledTimes(2);
    expect(store.complete).toHaveBeenCalledExactlyOnceWith({...job,lease_id:'replacement'},reviewed,undefined);
  } finally { stop(); log.mockRestore(); }
});

it('rechecks an idle engine before renewing the readiness promise', async () => {
  vi.useFakeTimers();
  const store=queue(null);
  const check=vi.fn().mockResolvedValueOnce(undefined).mockRejectedValue(new Error('binary unavailable'));
  const log=vi.spyOn(console,'error').mockImplementation(()=>{});
  const stop=startEngineReviewWorker(store,vi.fn(),check);
  try {
    await vi.advanceTimersByTimeAsync(1);
    expect(stop.readiness()).toBe('ready');
    await vi.advanceTimersByTimeAsync(30_000);
    expect(check).toHaveBeenCalledTimes(2);
    expect(stop.readiness()).toBe('unavailable');
  } finally { stop(); log.mockRestore(); }
  expect(stop.readiness()).toBe('stopping');
});
