import type { Promotion } from 'shared';

export type Level = 'easy' | 'medium' | 'hard';

export type LevelSettings = {
  label: string;
  skill: number;
  go: string;
  /** Xác suất đi một nước ngẫu nhiên thay vì hỏi máy. */
  randomness: number;
};

export const LEVELS: Record<Level, LevelSettings> = {
  easy: { label: 'Dễ', skill: 0, go: 'go depth 1', randomness: 0.35 },
  medium: { label: 'Vừa', skill: 5, go: 'go depth 5', randomness: 0 },
  hard: { label: 'Khó', skill: 20, go: 'go movetime 1000', randomness: 0 },
};

export type EngineMove = { from: string; to: string; promotion?: Promotion };

export type UciWorker = {
  onmessage: ((event: { data: unknown }) => void) | null;
  onerror: ((event: unknown) => void) | null;
  postMessage(line: string): void;
  terminate(): void;
};

export type Engine = {
  bestMove(uciMoves: readonly string[], level: LevelSettings): Promise<EngineMove>;
  stop(): void;
  close(): void;
};

/** Nói chuyện với Stockfish bằng giao thức UCI. */
export function createEngine(worker: UciWorker): Engine {
  let onLine: (line: string) => void = () => {};
  let fail: (error: Error) => void;
  const broken = new Promise<never>((_, reject) => (fail = reject));
  broken.catch(() => {});
  const waitFor = (prefix: string) =>
    Promise.race([
      broken,
      new Promise<string>((done) => {
        onLine = (line) => line.startsWith(prefix) && done(line);
      }),
    ]);

  worker.onmessage = (event) => onLine(String(event.data));
  worker.onerror = () => fail(new Error('Không tải được máy cờ'));
  let queue: Promise<unknown> = waitFor('uciok');
  worker.postMessage('uci');

  return {
    bestMove(uciMoves, level) {
      // Mỗi lệnh "go" có đúng một "bestmove", nên phải xử lý lần lượt.
      const answer = queue.then(async () => {
        const reply = waitFor('bestmove');
        worker.postMessage(`setoption name Skill Level value ${level.skill}`);
        worker.postMessage(`position startpos${uciMoves.length ? ` moves ${uciMoves.join(' ')}` : ''}`);
        worker.postMessage(level.go);
        const move = (await reply).split(' ')[1];
        return {
          from: move.slice(0, 2),
          to: move.slice(2, 4),
          promotion: (move[4] as Promotion | undefined) || undefined,
        };
      });
      queue = answer;
      return answer;
    },
    stop: () => worker.postMessage('stop'),
    close: () => worker.terminate(),
  };
}

export function loadStockfish(): Engine {
  const url = `${import.meta.env.BASE_URL}stockfish/stockfish.js`;
  return createEngine(new Worker(url) as unknown as UciWorker);
}
