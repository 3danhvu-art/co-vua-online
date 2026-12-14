/** Worker giả cho test của máy Weird (không dùng trong ứng dụng). */
import { vi } from 'vitest';
import { act } from '@testing-library/react';
import type { BotRequest, BotResponse } from './bot.worker';
import type { BotWorker } from './useWeirdBot';

export type FakeWorker = BotWorker & { terminated: boolean; sent: BotRequest[] };

/** Mỗi lần createWorker tạo một worker giả mới; reply trả lời như Worker thật. */
export function fakeWorkers() {
  const workers: FakeWorker[] = [];
  const create = (): BotWorker => {
    const worker: FakeWorker = {
      onmessage: null,
      onerror: null,
      terminated: false,
      sent: [],
      postMessage(request) {
        this.sent.push(request);
      },
      terminate() {
        this.terminated = true;
      },
    };
    workers.push(worker);
    return worker;
  };
  const reply = (worker: FakeWorker, response: BotResponse, elapsed = 500) =>
    act(() => {
      vi.advanceTimersByTime(elapsed);
      worker.onmessage?.({ data: response } as MessageEvent<BotResponse>);
    });
  return { create, workers, reply };
}
