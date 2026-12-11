import type { MessageKey } from '../i18n/messages/vi';
import type { Promotion } from 'shared';

export type Level =
  | 'elo400'
  | 'elo600'
  | 'elo800'
  | 'elo1000'
  | 'elo1200'
  | 'elo1400'
  | 'elo1500'
  | 'elo1800'
  | 'elo2200'
  | 'elo2500'
  | 'elo2800'
  | 'elo3200'
  | 'elo3600';

export type LevelSettings = {
  label: MessageKey;
  elo: number;
  tagline: MessageKey;
  skill: number;
  limitStrength: boolean;
  uciElo?: number;
  go: string;
  multipv: number;
  /** Độ mất điểm centipawn tối đa chấp nhận khi chọn nước phụ ở Elo thấp. */
  maxCpLoss: number;
  /** Trọng số xác suất chọn PV1, PV2, PV3, PV4. */
  pvWeights: readonly number[];
  /** Số nửa nước tối đa sử dụng sách khai cuộc (mặc định 6 cho Elo >= 1000). */
  bookPlies?: number;
  /** Độ trễ tối thiểu khi hiển thị nước máy đi (ms). */
  thinkMs?: number;
};

export const GUEST_ELO_LIMIT = 1400;

export const LEVELS: Record<Level, LevelSettings> = {
  elo400: {
    label: "botLevel.elo400.label",
    elo: 400,
    tagline: "botLevel.elo400.tagline",
    skill: 0,
    limitStrength: false,
    go: 'go depth 1',
    multipv: 4,
    maxCpLoss: 350,
    pvWeights: [0.30, 0.30, 0.25, 0.15],
  },
  elo600: {
    label: "botLevel.elo600.label",
    elo: 600,
    tagline: "botLevel.elo600.tagline",
    skill: 1,
    limitStrength: false,
    go: 'go depth 2',
    multipv: 4,
    maxCpLoss: 240,
    pvWeights: [0.42, 0.28, 0.20, 0.10],
  },
  elo800: {
    label: "botLevel.elo800.label",
    elo: 800,
    tagline: "botLevel.elo800.tagline",
    skill: 3,
    limitStrength: false,
    go: 'go depth 3',
    multipv: 3,
    maxCpLoss: 170,
    pvWeights: [0.55, 0.30, 0.15],
  },
  elo1000: {
    label: "botLevel.elo1000.label",
    elo: 1000,
    tagline: "botLevel.elo1000.tagline",
    skill: 5,
    limitStrength: false,
    go: 'go depth 4',
    multipv: 3,
    maxCpLoss: 110,
    pvWeights: [0.68, 0.22, 0.10],
  },
  elo1200: {
    label: "botLevel.elo1200.label",
    elo: 1200,
    tagline: "botLevel.elo1200.tagline",
    skill: 8,
    limitStrength: false,
    go: 'go depth 6',
    multipv: 2,
    maxCpLoss: 65,
    pvWeights: [0.82, 0.18],
  },
  elo1400: {
    label: 'botLevel.elo1400.label',
    elo: GUEST_ELO_LIMIT,
    tagline: 'botLevel.elo1400.tagline',
    skill: 10,
    limitStrength: false,
    go: 'go depth 7',
    multipv: 2,
    maxCpLoss: 35,
    pvWeights: [0.9, 0.1],
  },
  elo1500: {
    label: "botLevel.elo1500.label",
    elo: 1500,
    tagline: "botLevel.elo1500.tagline",
    skill: 12,
    limitStrength: true,
    uciElo: 1500,
    go: 'go movetime 350',
    multipv: 1,
    maxCpLoss: 0,
    pvWeights: [1],
  },
  elo1800: {
    label: "botLevel.elo1800.label",
    elo: 1800,
    tagline: "botLevel.elo1800.tagline",
    skill: 16,
    limitStrength: true,
    uciElo: 1800,
    go: 'go movetime 650',
    multipv: 1,
    maxCpLoss: 0,
    pvWeights: [1],
  },
  elo2200: {
    label: "botLevel.elo2200.label",
    elo: 2200,
    tagline: "botLevel.elo2200.tagline",
    skill: 20,
    limitStrength: false,
    go: 'go movetime 1000',
    multipv: 1,
    maxCpLoss: 0,
    pvWeights: [1],
  },
  elo2500: {
    label: "botLevel.elo2500.label",
    elo: 2500,
    tagline: "botLevel.elo2500.tagline",
    skill: 20,
    limitStrength: true,
    uciElo: 2500,
    go: 'go movetime 900',
    multipv: 1,
    maxCpLoss: 0,
    pvWeights: [1],
    thinkMs: 320,
    bookPlies: 8,
  },
  elo2800: {
    label: "botLevel.elo2800.label",
    elo: 2800,
    tagline: "botLevel.elo2800.tagline",
    skill: 20,
    limitStrength: true,
    uciElo: 2800,
    go: 'go movetime 1200',
    multipv: 1,
    maxCpLoss: 0,
    pvWeights: [1],
    thinkMs: 280,
    bookPlies: 10,
  },
  elo3200: {
    label: "botLevel.elo3200.label",
    elo: 3200,
    tagline: "botLevel.elo3200.tagline",
    skill: 20,
    limitStrength: false,
    go: 'go movetime 1500',
    multipv: 1,
    maxCpLoss: 0,
    pvWeights: [1],
    thinkMs: 240,
    bookPlies: 10,
  },
  elo3600: {
    label: "botLevel.elo3600.label",
    elo: 3600,
    tagline: "botLevel.elo3600.tagline",
    skill: 20,
    limitStrength: false,
    go: 'go movetime 2200',
    multipv: 1,
    maxCpLoss: 0,
    pvWeights: [1],
    thinkMs: 200,
    bookPlies: 12,
  },
};

/** Ánh xạ giữ tương thích với dữ liệu localStorage bản cũ (3 mức). */
export const LEGACY_LEVELS: Record<string, Level> = {
  easy: 'elo600',
  medium: 'elo1000',
  hard: 'elo2200',
};

export type EngineMove = { from: string; to: string; promotion?: Promotion };

/** Điểm theo phía đang đến lượt: cp = 1/100 tốt, mate = số nước đến chiếu hết. */
export type Score = { cp: number } | { mate: number };
/** Một đường đi máy tính ra: điểm theo phía đến lượt và các nước UCI. */
export type Line = { score: Score; moves: string[] };
/** `score`/`best` lấy từ đường 1; `lines` theo thứ tự multipv. */
export type Analysis = { score: Score; best: string | null; lines: Line[] };

export type UciWorker = {
  onmessage: ((event: { data: unknown }) => void) | null;
  onerror: ((event: unknown) => void) | null;
  postMessage(line: string): void;
  terminate(): void;
};

export type Engine = {
  bestMove(
    uciMoves: readonly string[],
    level: LevelSettings,
    fen?: string,
    random?: () => number,
    goOverride?: string,
  ): Promise<EngineMove>;
  analyse(uciMoves: readonly string[], depth: number, multipv?: number, fen?: string): Promise<Analysis>;
  stop(): void;
  close(): void;
};

const toCp = (score: Score): number => ('mate' in score ? (score.mate > 0 ? 10000 : -10000) : score.cp);

function pickWeightedMove(
  lines: Line[],
  bestFallback: string,
  level: LevelSettings,
  random: () => number,
): string {
  if (lines.length <= 1 || level.limitStrength || level.multipv <= 1) return bestFallback;
  const topCp = toCp(lines[0].score);
  const valid = lines
    .map((line, i) => ({
      move: line.moves[0],
      cp: toCp(line.score),
      weight: level.pvWeights[i] ?? 0,
    }))
    .filter((item) => item.move && item.weight > 0 && topCp - item.cp <= level.maxCpLoss);
  if (valid.length <= 1) return valid[0]?.move ?? bestFallback;

  const total = valid.reduce((sum, item) => sum + item.weight, 0);
  let roll = random() * total;
  for (const item of valid) {
    roll -= item.weight;
    if (roll <= 0) return item.move;
  }
  return valid[0].move;
}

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

  const position = (uciMoves: readonly string[], fen?: string) => {
    const base = fen ? `position fen ${fen}` : 'position startpos';
    return `${base}${uciMoves.length ? ` moves ${uciMoves.join(' ')}` : ''}`;
  };

  worker.onmessage = (event) => onLine(String(event.data));
  worker.onerror = () => fail(new Error('Could not load the Stockfish worker'));
  let queue: Promise<unknown> = waitFor('uciok');
  worker.postMessage('uci');

  return {
    bestMove(uciMoves, level, fen, random = Math.random, goOverride) {
      const answer = queue.then(async () => {
        const found: Line[] = [];
        const reply = waitFor('bestmove', (line) => {
          if (/ (lower|upper)bound/.test(line)) return;
          const parsed = /score (cp|mate) (-?\d+)/.exec(line);
          const pv = / pv (.+)$/.exec(line);
          if (!parsed || !pv) return;
          const index = Number(/ multipv (\d+)/.exec(line)?.[1] ?? 1) - 1;
          const score: Score = parsed[1] === 'cp' ? { cp: Number(parsed[2]) } : { mate: Number(parsed[2]) };
          found[index] = { score, moves: pv[1].trim().split(/\s+/) };
        });

        worker.postMessage(`setoption name UCI_LimitStrength value ${level.limitStrength}`);
        if (level.limitStrength) {
          worker.postMessage(`setoption name UCI_Elo value ${Math.min(level.uciElo ?? level.elo, 2850)}`);
        }
        worker.postMessage(`setoption name Skill Level value ${level.skill}`);
        worker.postMessage(`setoption name MultiPV value ${level.multipv}`);
        worker.postMessage(position(uciMoves, fen));
        worker.postMessage(goOverride ?? level.go);

        const rawBest = (await reply).split(' ')[1];
        const move = pickWeightedMove(found.filter(Boolean), rawBest, level, random);
        return {
          from: move.slice(0, 2),
          to: move.slice(2, 4),
          promotion: (move[4] as Promotion | undefined) || undefined,
        };
      });
      queue = answer;
      return answer;
    },

    analyse(uciMoves, depth, multipv = 1, fen) {
      const answer = queue.then(async (): Promise<Analysis> => {
        const found: Line[] = [];
        let top: Score = { cp: 0 };
        const reply = waitFor('bestmove', (line) => {
          if (/ (lower|upper)bound/.test(line)) return;
          const parsed = /score (cp|mate) (-?\d+)/.exec(line);
          if (!parsed) return;
          const index = Number(/ multipv (\d+)/.exec(line)?.[1] ?? 1) - 1;
          const score: Score = parsed[1] === 'cp' ? { cp: Number(parsed[2]) } : { mate: Number(parsed[2]) };
          if (index === 0) top = score;
          const pv = / pv (.+)$/.exec(line);
          if (pv) found[index] = { score, moves: pv[1].trim().split(/\s+/) };
        });

        worker.postMessage('setoption name UCI_LimitStrength value false');
        worker.postMessage('setoption name Skill Level value 20');
        worker.postMessage(`setoption name MultiPV value ${multipv}`);
        worker.postMessage(position(uciMoves, fen));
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
