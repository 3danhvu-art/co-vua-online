import { spawn, type ChildProcessWithoutNullStreams } from 'node:child_process';
import { createInterface } from 'node:readline';
import {
  EngineUnavailableError, reviewGame, type PositionAnalysis, type ReviewFinishedGame,
} from './engineReview';

// Long games can outlive the queue's initial lease. The worker renews it
// during analysis. A timeout fails the job rather than accepting shallow scores.
const MAX_REVIEW_MS = 10 * 60_000;
const STARTUP_TIMEOUT_MS = 10_000;
const SEARCH_DEPTH = 18;

type UciScore = { cp: number } | { mate: number };

class StockfishSession {
  private readonly process: ChildProcessWithoutNullStreams;
  private readonly reader: ReturnType<typeof createInterface>;
  private readonly lines: AsyncIterator<string>;
  private closed = false;
  private deadlineExceeded = false;

  constructor(executable: string, args: readonly string[]) {
    this.process = spawn(executable, args, { stdio: ['pipe', 'pipe', 'pipe'] });
    this.reader = createInterface({ input: this.process.stdout, crlfDelay: Infinity });
    this.lines = this.reader[Symbol.asyncIterator]();
    this.process.on('error', () => this.reader.close());
    this.process.stdin.on('error', () => this.reader.close());
    this.process.stderr.resume();
  }

  private send(command: string) {
    this.process.stdin.write(`${command}\n`);
  }

  private async read(): Promise<string> {
    try {
      const line = await this.lines.next();
      if (!line.done) return line.value;
    } catch { /* Treat a lost UCI stream as an infrastructure failure. */ }
    if (this.deadlineExceeded) throw new Error('Stockfish exceeded the per-game analysis budget');
    throw new EngineUnavailableError('Stockfish stopped responding');
  }

  expireReview() {
    this.deadlineExceeded = true;
    this.close();
  }

  async initialize() {
    const timer = setTimeout(() => this.close(), STARTUP_TIMEOUT_MS);
    try {
      await this.handshake();
    } finally { clearTimeout(timer); }
  }

  private async handshake() {
    this.send('uci');
    while (await this.read() !== 'uciok') { /* skip engine capabilities */ }
    this.send('setoption name Threads value 1');
    this.send('setoption name Hash value 16');
    this.send('setoption name UCI_LimitStrength value false');
    this.send('setoption name Skill Level value 20');
    this.send('ucinewgame');
    this.send('isready');
    while (await this.read() !== 'readyok') { /* wait until ready */ }
  }

  private async search(actualLan?: string) {
    this.send(`go depth ${SEARCH_DEPTH}${actualLan ? ` searchmoves ${actualLan}` : ''}`);
    let score: UciScore | undefined;
    let pv: string | undefined;
    for (;;) {
      const line = await this.read();
      const best = /^bestmove ([a-h][1-8][a-h][1-8][qrbn]?)(?: |$)/.exec(line);
      if (line.startsWith('bestmove ')) {
        if (!best || !score || pv !== best[1] || (actualLan && best[1] !== actualLan)) {
          throw new Error('Stockfish did not finish the requested depth for the scored move');
        }
        return { lan: best[1], score };
      }
      if (!line.startsWith('info ') || /\b(?:lower|upper)bound\b/.test(line)) continue;
      if (Number(/\bdepth (\d+)/.exec(line)?.[1]) !== SEARCH_DEPTH) continue;
      const match = /\bscore (cp|mate) (-?\d+)\b/.exec(line);
      if (!match) continue;
      pv = /\bpv (\S+)/.exec(line)?.[1];
      score = match[1] === 'cp' ? { cp: Number(match[2]) } : { mate: Number(match[2]) };
    }
  }

  async analyze(movesBefore: readonly string[], actualLan: string): Promise<PositionAnalysis> {
    this.send(`position startpos${movesBefore.length ? ` moves ${movesBefore.join(' ')}` : ''}`);
    const best = await this.search();
    const actual = best.lan !== actualLan ? await this.search(actualLan) : best;
    const actualScore = actual.score;
    const bestCp = 'cp' in best.score ? best.score.cp : null;
    const actualCp = 'cp' in actualScore ? actualScore.cp : null;
    const bestMate = 'mate' in best.score ? best.score.mate : undefined;
    const actualMate = 'mate' in actualScore ? actualScore.mate : undefined;
    return { bestLan: best.lan, actualLan, bestCp, actualCp, bestMate, actualMate };
  }

  close() {
    if (this.closed) return;
    this.closed = true;
    this.reader.close();
    this.process.stdin.destroy();
    this.process.kill('SIGKILL');
  }
}

/** Bound the UCI startup handshake before consuming any database leases. */
export function createStockfishReadinessCheck(executable: string, args: readonly string[] = []) {
  return async (signal: AbortSignal): Promise<void> => {
    signal.throwIfAborted();
    const session = new StockfishSession(executable,args);
    const close = () => session.close();
    signal.addEventListener('abort',close,{once:true});
    try {
      await session.initialize();
      signal.throwIfAborted();
    } finally {
      signal.removeEventListener('abort',close);
      close();
    }
  };
}

/** The worker claims one game at a time before starting Stockfish. */
export function createStockfishGameReviewer(executable: string, args: readonly string[] = []): ReviewFinishedGame {
  return async (moves, signal) => {
    let session: StockfishSession | undefined;
    const close = () => session?.close();
    const timer = setTimeout(() => session?.expireReview(), MAX_REVIEW_MS);
    signal?.addEventListener('abort', close, { once: true });
    try {
      return await reviewGame(moves, async (prefix, lan) => {
        signal?.throwIfAborted();
        if (!session) {
          session = new StockfishSession(executable, args);
          await session.initialize();
        }
        return session.analyze(prefix, lan);
      });
    } finally {
      clearTimeout(timer);
      signal?.removeEventListener('abort', close);
      session?.close();
    }
  };
}
