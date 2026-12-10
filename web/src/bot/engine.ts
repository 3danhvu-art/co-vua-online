import type { MessageKey } from '../i18n/messages/vi';
import type { Promotion } from 'shared';

export type Level = 'easy' | 'medium' | 'hard';

export type LevelSettings = {
  label: MessageKey;
  skill: number;
  go: string;
  /** Xác suất đi một nước ngẫu nhiên thay vì hỏi máy. */
  randomness: number;
};

export const LEVELS: Record<Level, LevelSettings> = {
  easy: { label: 'easy', skill: 0, go: 'go depth 1', randomness: 0.35 },
  medium: { label: 'medium', skill: 5, go: 'go depth 5', randomness: 0 },
  hard: { label: 'hard', skill: 20, go: 'go movetime 1000', randomness: 0 },
};

export type EngineMove = { from: string; to: string; promotion?: Promotion };

/** Điểm theo phía đang đến lượt: cp = 1/100 tốt, mate = số nước đến chiếu hết. */
export type Score = { cp: number } | { mate: number };
/** Một đường đi máy tính ra: điểm theo phía đến lượt và các nước UCI. */
export type Line = { score: Score; moves: string[] };
/** `score`/`best` lấy từ đường 1; `lines` có 0-2 phần tử theo thứ tự multipv. */
export type Analysis = { score: Score; best: string | null; lines: Line[] };

export type UciWorker = {
  onmessage: ((event: { data: unknown }) => void) | null;
  onerror: ((event: unknown) => void) | null;
  postMessage(line: string): void;
  terminate(): void;
};

export type Engine = {
  bestMove(uciMoves: readonly string[], level: LevelSettings): Promise<EngineMove>;
  analyse(uciMoves: readonly string[], depth: number, multipv?: number): Promise<Analysis>;
  stop(): void;
  close(): void;
};

/** Nói chuyện với Stockfish bằng giao thức UCI. */
export function createEngine(worker: UciWorker): Engine {
  let onLine: (line: string) => void = () => {};
  let fail: (error: Error) => void;
  const broken = new Promise<never>((_, reject) => (fail = reject));
  broken.catch(() => {});
  const waitFor = (prefix: string, each?: (line: string) => void) =>
    Promise.race([
      broken,
      new Promise<string>((done) => {
        onLine = (line) => {
          each?.(line);
          if (line.startsWith(prefix)) done(line);
        };
      }),
    ]);
  const position = (uciMoves: readonly string[]) =>
    `position startpos${uciMoves.length ? ` moves ${uciMoves.join(' ')}` : ''}`;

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
        worker.postMessage('setoption name MultiPV value 1');
        worker.postMessage(position(uciMoves));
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
    analyse(uciMoves, depth, multipv = 1) {
      const answer = queue.then(async (): Promise<Analysis> => {
        const found: Line[] = [];
        let top: Score = { cp: 0 };
        const reply = waitFor('bestmove', (line) => {
          // Bỏ dòng chưa chắc (lowerbound/upperbound).
          if (/ (lower|upper)bound/.test(line)) return;
          const parsed = /score (cp|mate) (-?\d+)/.exec(line);
          if (!parsed) return;
          const index = Number(/ multipv (\d+)/.exec(line)?.[1] ?? 1) - 1;
          const score: Score = parsed[1] === 'cp' ? { cp: Number(parsed[2]) } : { mate: Number(parsed[2]) };
          if (index === 0) top = score;
          const pv = / pv (.+)$/.exec(line);
          if (pv) found[index] = { score, moves: pv[1].trim().split(/\s+/) };
        });
        worker.postMessage('setoption name Skill Level value 20');
        worker.postMessage(`setoption name MultiPV value ${multipv}`);
        worker.postMessage(position(uciMoves));
        worker.postMessage(`go depth ${depth}`);
        const best = (await reply).split(' ')[1];
        return { score: top, best: best === '(none)' ? null : best, lines: found.filter(Boolean) };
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
