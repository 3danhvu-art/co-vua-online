import { Chess } from 'chess.js';
import { BROWSER_ANALYSIS_MAX_DEPTH } from '../analysis/settings';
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
  /** Giới hạn kép: dừng khi đạt độ sâu mục tiêu hoặc hết ngân sách, tuỳ điều kiện nào đến trước. */
  go: `go depth ${14 | 16} movetime ${number}`;
  multipv: number;
  /** Độ mất điểm centipawn tối đa chấp nhận khi chọn nước phụ ở Elo thấp. */
  maxCpLoss: number;
  /** Trọng số xác suất theo thứ hạng MultiPV. */
  pvWeights: readonly number[];
  /** Số nửa nước tối đa sử dụng sách khai cuộc (mặc định 6 cho Elo >= 1000). */
  bookPlies?: number;
};

export const GUEST_ELO_LIMIT = 1400;
export const STOCKFISH_MIN_ELO = 1320;
export const STOCKFISH_MAX_ELO = 3190;

const equalWeights = (choices: number): readonly number[] => Array.from({ length: choices }, () => 1 / choices);

export const LEVELS: Record<Level, LevelSettings> = {
  elo400: {
    label: "botLevel.elo400.label",
    elo: 400,
    tagline: "botLevel.elo400.tagline",
    skill: 0,
    limitStrength: false,
    go: 'go depth 14 movetime 1800',
    multipv: 18,
    maxCpLoss: 650,
    pvWeights: equalWeights(18),
  },
  elo600: {
    label: "botLevel.elo600.label",
    elo: 600,
    tagline: "botLevel.elo600.tagline",
    skill: 1,
    limitStrength: false,
    go: 'go depth 14 movetime 1800',
    multipv: 15,
    maxCpLoss: 500,
    pvWeights: equalWeights(15),
  },
  elo800: {
    label: "botLevel.elo800.label",
    elo: 800,
    tagline: "botLevel.elo800.tagline",
    skill: 3,
    limitStrength: false,
    go: 'go depth 14 movetime 1800',
    multipv: 12,
    maxCpLoss: 420,
    pvWeights: equalWeights(12),
  },
  elo1000: {
    label: "botLevel.elo1000.label",
    elo: 1000,
    tagline: "botLevel.elo1000.tagline",
    skill: 5,
    limitStrength: false,
    go: 'go depth 14 movetime 1800',
    multipv: 9,
    maxCpLoss: 350,
    pvWeights: equalWeights(9),
  },
  elo1200: {
    label: "botLevel.elo1200.label",
    elo: 1200,
    tagline: "botLevel.elo1200.tagline",
    skill: 8,
    limitStrength: true,
    uciElo: STOCKFISH_MIN_ELO,
    go: 'go depth 14 movetime 2000',
    multipv: 1,
    maxCpLoss: 0,
    pvWeights: [1],
  },
  elo1400: {
    label: 'botLevel.elo1400.label',
    elo: GUEST_ELO_LIMIT,
    tagline: 'botLevel.elo1400.tagline',
    skill: 10,
    limitStrength: true,
    uciElo: 1400,
    go: 'go depth 14 movetime 2000',
    multipv: 1,
    maxCpLoss: 0,
    pvWeights: [1],
  },
  elo1500: {
    label: "botLevel.elo1500.label",
    elo: 1500,
    tagline: "botLevel.elo1500.tagline",
    skill: 12,
    limitStrength: true,
    uciElo: 1500,
    go: 'go depth 14 movetime 2000',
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
    go: 'go depth 14 movetime 2200',
    multipv: 1,
    maxCpLoss: 0,
    pvWeights: [1],
  },
  elo2200: {
    label: "botLevel.elo2200.label",
    elo: 2200,
    tagline: "botLevel.elo2200.tagline",
    skill: 20,
    limitStrength: true,
    uciElo: 2200,
    go: 'go depth 14 movetime 2200',
    multipv: 1,
    maxCpLoss: 0,
    pvWeights: [1],
    bookPlies: 8,
  },
  elo2500: {
    label: "botLevel.elo2500.label",
    elo: 2500,
    tagline: "botLevel.elo2500.tagline",
    skill: 20,
    limitStrength: true,
    uciElo: 2500,
    go: 'go depth 14 movetime 2300',
    multipv: 1,
    maxCpLoss: 0,
    pvWeights: [1],
    bookPlies: 8,
  },
  elo2800: {
    label: "botLevel.elo2800.label",
    elo: 2800,
    tagline: "botLevel.elo2800.tagline",
    skill: 20,
    limitStrength: true,
    uciElo: 2800,
    go: 'go depth 14 movetime 2500',
    multipv: 1,
    maxCpLoss: 0,
    pvWeights: [1],
    bookPlies: 10,
  },
  elo3200: {
    label: "botLevel.elo3200.label",
    elo: 3200,
    tagline: "botLevel.elo3200.tagline",
    skill: 20,
    limitStrength: false,
    go: 'go depth 14 movetime 2700',
    multipv: 1,
    maxCpLoss: 0,
    pvWeights: [1],
    bookPlies: 10,
  },
  elo3600: {
    label: "botLevel.elo3600.label",
    elo: 3600,
    tagline: "botLevel.elo3600.tagline",
    skill: 20,
    limitStrength: false,
    go: 'go depth 16 movetime 3000',
    multipv: 1,
    maxCpLoss: 0,
    pvWeights: [1],
    bookPlies: 12,
  },
};

/** Ánh xạ giữ tương thích với dữ liệu localStorage bản cũ (3 mức). */
export const LEGACY_LEVELS: Record<string, Level> = {
  easy: 'elo600',
  medium: 'elo1000',
  hard: 'elo2200',
};

export type EngineMove = {
  from: string;
  to: string;
  promotion?: Promotion;
  /** Điểm theo phía máy của chính nước được chọn, không phải của PV tốt nhất nếu khác nước. */
  score?: Score;
  depth?: number;
};

/** Điểm theo phía đang đến lượt: cp = 1/100 tốt, mate = số nước đến chiếu hết. */
export type Score = { cp: number } | { mate: number };
export type Wdl = readonly [win: number, draw: number, loss: number];
/** Một đường đi máy tính ra: điểm theo phía đến lượt và các nước UCI. */
export type Line = { score: Score; moves: string[]; wdl?: Wdl };
/** `score`/`best` lấy từ đường 1; `lines` theo thứ tự multipv. */
export type Analysis = { score: Score; best: string | null; lines: Line[]; depth?: number; wdl?: Wdl };

export type AnalyseOptions = {
  onProgress?: (partial: Analysis) => void;
  signal?: AbortSignal;
  nodes?: number;
  movetime?: number;
};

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
    options?: Pick<AnalyseOptions, 'signal' | 'onProgress'>,
  ): Promise<EngineMove>;
  analyse(
    uciMoves: readonly string[], depth: number, multipv?: number, fen?: string, options?: AnalyseOptions,
  ): Promise<Analysis>;
  /** Finish the UCI handshake without searching. */
  warmup?(): Promise<void>;
  /** Apply the Bot profile before any turn or game clock starts. */
  prepareBot?(level: LevelSettings): Promise<void>;
  newGame?(): Promise<void>;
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

function parseInfo(message: string) {
  if (!message.startsWith('info ') || / (?:lower|upper)bound\b/.test(message)) return null;
  const scoreFields = / score (cp|mate) (-?\d+)/.exec(message);
  if (!scoreFields) return null;
  const value = Number(scoreFields[2]);
  const score: Score = scoreFields[1] === 'cp' ? { cp: value } : { mate: value };
  const probabilities = / wdl (\d+) (\d+) (\d+)/.exec(message);
  const pv = / pv (.+)$/.exec(message);
  const line: Line = { score, moves: pv?.[1].trim().split(/\s+/) ?? [] };
  if (probabilities) line.wdl = [Number(probabilities[1]), Number(probabilities[2]), Number(probabilities[3])];
  const index = Number(/ multipv (\d+)/.exec(message)?.[1] ?? 1) - 1;
  const depth = Number(/ depth (\d+)/.exec(message)?.[1] ?? 0);
  return { index, depth, line };
}

function lineCount(uciMoves: readonly string[], fen: string | undefined, multipv: number): number {
  if (multipv === 1) return 1;
  const chess = new Chess(fen);
  for (const move of uciMoves) chess.move(move);
  return Math.min(multipv, chess.moves().length);
}

/** Keep complete same-depth snapshots when a node or time limit interrupts the next depth. */
function collectAnalysis(expected: number, onProgress?: (partial: Analysis) => void) {
  const byDepth = new Map<number, Line[]>();
  let complete: Analysis | undefined;
  let partial: Analysis | undefined;
  let top: ReturnType<typeof parseInfo> = null;

  return {
    read(message: string) {
      const parsed = parseInfo(message);
      if (!parsed) return;
      const { index, depth, line } = parsed;
      if (index === 0 && (!top || depth >= top.depth)) top = parsed;
      if (!line.moves.length) return;

      const atDepth = byDepth.get(depth) ?? [];
      byDepth.set(depth, atDepth);
      atDepth[index] = line;
      const first = atDepth[0];
      if (!first) return;
      const lines: Line[] = [];
      for (const pv of atDepth) {
        if (!pv) break;
        lines.push(pv);
      }
      const result: Analysis = { best: first.moves[0], score: first.score, lines, depth };
      if (first.wdl) result.wdl = first.wdl;
      if (depth >= (partial?.depth ?? -1)) partial = result;
      if (lines.length >= expected && depth >= (complete?.depth ?? -1)) {
        const previousDepth = complete?.depth ?? -1;
        complete = result;
        if (depth >= 6 && depth > previousDepth) onProgress?.(result);
      }
    },
    result(best: string | null): Analysis | null {
      const snapshot = complete ?? partial;
      if (snapshot) return snapshot;
      return top
        ? { best, lines: [], score: top.line.score, depth: top.depth, ...(top.line.wdl && { wdl: top.line.wdl }) }
        : null;
    },
  };
}

// A tactical browser move may raise d14 to d15, never above the d16 top profile.
// Other overrides only set time or the benchmark's node budget.
function playingCommand(level: LevelSettings, override?: string): string {
  const depth = level.go.startsWith('go depth 16 ') ? 16 : /^go depth 15\b/.test(override ?? '') ? 15 : 14;
  const budget = override?.match(/\b(?:movetime|nodes)\s+\d+\b/)?.[0]
    ?? level.go.match(/\bmovetime \d+\b/)?.[0]
    ?? 'movetime 1800';
  return `go depth ${depth} ${budget}`;
}

function position(uciMoves: readonly string[], fen?: string): string {
  const base = fen ? `position fen ${fen}` : 'position startpos';
  return uciMoves.length ? `${base} moves ${uciMoves.join(' ')}` : base;
}

const positiveInteger = (value: number | undefined) => value !== undefined && Number.isSafeInteger(value) && value > 0;

/** Serializes searches and drains their bestmove before reusing the UCI worker. */
export function createEngine(worker: UciWorker, { maxAnalysisDepth }: { maxAnalysisDepth?: number } = {}): Engine {
  let pending: { read(line: string): void; reject(error: Error): void } | undefined;
  let failure: Error | undefined;
  let stopSearch: (() => void) | undefined;

  const fail = (error: Error) => {
    failure ??= error;
    pending?.reject(error);
  };
  worker.onmessage = ({ data }) => {
    for (const line of String(data).split(/\r?\n/)) pending?.read(line);
  };
  worker.onerror = () => fail(new Error('Could not load the Stockfish worker'));

  function request(command: string, reply: string, onLine?: (line: string) => void): Promise<string> {
    if (failure) return Promise.reject(failure);
    return new Promise((resolve, reject) => {
      // Search duration is controlled by UCI; only handshake commands have a response deadline.
      const deadline = reply === 'bestmove'
        ? undefined
        : setTimeout(() => fail(new Error(`Stockfish did not reply with ${reply}`)), 30_000);
      const clear = () => {
        clearTimeout(deadline);
        pending = undefined;
      };
      pending = {
        read(line) {
          if (line === reply || line.startsWith(reply + ' ')) {
            clear();
            resolve(line);
          } else {
            onLine?.(line);
          }
        },
        reject(error) {
          clear();
          reject(error);
        },
      };
      try {
        worker.postMessage(command);
      } catch (error) {
        fail(error instanceof Error ? error : new Error(String(error)));
      }
    });
  }

  const ready = () => request('isready', 'readyok');
  async function reset() {
    worker.postMessage('ucinewgame');
    await ready();
  }

  let supportsWdl = false;
  let minElo = STOCKFISH_MIN_ELO;
  let maxElo = STOCKFISH_MAX_ELO;
  const initialized = request('uci', 'uciok', (line) => {
    if (line.startsWith('option name UCI_ShowWDL ')) supportsWdl = true;
    const elo = /^option name UCI_Elo .* min (\d+) max (\d+)/.exec(line);
    if (elo && Number(elo[1]) <= Number(elo[2])) {
      minElo = Number(elo[1]);
      maxElo = Number(elo[2]);
    }
  }).then(async () => {
    if (supportsWdl) worker.postMessage('setoption name UCI_ShowWDL value true');
    await reset();
  });
  let queue: Promise<unknown> = initialized.catch(fail);

  function enqueue<T>(run: () => Promise<T>): Promise<T> {
    const result = queue.then(() => {
      if (failure) throw failure;
      return run();
    });
    queue = result.catch(() => {});
    return result;
  }

  async function search(
    go: string, board: string, onLine: (line: string) => void, signal?: AbortSignal,
  ): Promise<string | null> {
    signal?.throwIfAborted();
    worker.postMessage(board);
    let stopped = false;
    const stop = () => {
      if (!stopped) {
        stopped = true;
        worker.postMessage('stop');
      }
    };
    stopSearch = stop;
    signal?.addEventListener('abort', stop);
    // Stop requests still wait for Stockfish's old bestmove before starting another search.
    try {
      const reply = await request(go, 'bestmove', (line) => {
        if (!signal?.aborted) onLine(line);
      });
      signal?.throwIfAborted();
      const move = reply.trim().split(/\s+/)[1];
      return /^[a-h][1-8][a-h][1-8][qrbn]?$/.test(move) ? move : null;
    } finally {
      signal?.removeEventListener('abort', stop);
      stopSearch = undefined;
    }
  }

  let configuredBot: LevelSettings | undefined;
  async function configureBot(level: LevelSettings) {
    if (configuredBot === level) return;
    worker.postMessage(`setoption name UCI_LimitStrength value ${level.limitStrength}`);
    if (level.limitStrength) {
      const elo = Math.round(level.uciElo ?? level.elo);
      const bounded = Math.max(minElo, Math.min(maxElo, elo));
      worker.postMessage(`setoption name UCI_Elo value ${bounded}`);
    }
    worker.postMessage(`setoption name Skill Level value ${level.skill}`);
    worker.postMessage(`setoption name MultiPV value ${level.multipv}`);
    await ready();
    configuredBot = level;
  }

  return {
    warmup: () => initialized,
    prepareBot: (level) => enqueue(() => configureBot(level)),
    bestMove(uciMoves, level, fen, random = Math.random, goOverride, options) {
      return enqueue(async () => {
        const { signal, onProgress } = options ?? {};
        signal?.throwIfAborted();
        await configureBot(level);
        const report = collectAnalysis(lineCount(uciMoves, fen, level.multipv), onProgress);
        const best = await search(playingCommand(level, goOverride), position(uciMoves, fen), report.read, signal);
        if (!best) throw new Error('Stockfish did not return a legal move');
        const snapshot = report.result(best);
        const lines = snapshot?.lines ?? [];
        const move = pickWeightedMove(lines, best, level, random);
        const chosen = lines.find((line) => line.moves[0] === move);
        return {
          from: move.slice(0, 2), to: move.slice(2, 4), promotion: move[4] as Promotion | undefined,
          ...(chosen && { score: chosen.score, depth: snapshot?.depth }),
        };
      });
    },
    analyse(uciMoves, depth, multipv = 1, fen, options) {
      return enqueue(async () => {
        const { signal, nodes, movetime, onProgress } = options ?? {};
        signal?.throwIfAborted();
        const report = collectAnalysis(lineCount(uciMoves, fen, multipv), onProgress);
        configuredBot = undefined;
        worker.postMessage('setoption name UCI_LimitStrength value false');
        worker.postMessage('setoption name Skill Level value 20');
        worker.postMessage(`setoption name MultiPV value ${multipv}`);
        await ready();
        const budget = positiveInteger(nodes) ? ` nodes ${nodes}`
          : positiveInteger(movetime) ? ` movetime ${movetime}` : '';
        // Only the browser passes a ceiling. Offline reference jobs keep their original limits.
        const go = maxAnalysisDepth === undefined
          ? budget ? `go${budget}` : `go depth ${depth}`
          : `go depth ${positiveInteger(depth) ? Math.min(depth, maxAnalysisDepth) : maxAnalysisDepth}${budget}`;
        const best = await search(go, position(uciMoves, fen), report.read, signal);
        const result = report.result(best);
        if (!result?.depth) throw new Error('Stockfish did not return a scored depth');
        return result;
      });
    },
    newGame: () => enqueue(reset),
    stop: () => stopSearch?.(),
    close() {
      fail(new Error('Stockfish worker closed'));
      worker.terminate();
    },
  };
}

export function loadStockfish(): Engine {
  const url = `${import.meta.env.BASE_URL}stockfish/stockfish.js`;
  return createEngine(new Worker(url) as unknown as UciWorker, { maxAnalysisDepth: BROWSER_ANALYSIS_MAX_DEPTH });
}
