import { spawn, type ChildProcessWithoutNullStreams } from 'node:child_process';
import { createInterface } from 'node:readline';
import {
  reviewGame, type PositionAnalysis, type ReviewFinishedGame,
} from './engineReview';

const MAX_REVIEW_MS = 25_000;
const SEARCH_DEPTH = 8;

type UciScore = { cp: number } | { mate: number };

class StockfishSession {
  private readonly process: ChildProcessWithoutNullStreams;
  private readonly reader: ReturnType<typeof createInterface>;
  private readonly lines: AsyncIterator<string>;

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
    const line = await this.lines.next();
    if (line.done) throw new Error('Stockfish exited before completing its response');
    return line.value;
  }

  async initialize() {
    this.send('uci');
    while (await this.read() !== 'uciok') { /* skip engine capabilities */ }
    this.send('setoption name Threads value 1');
    this.send('setoption name Hash value 16');
    this.send('ucinewgame');
    this.send('isready');
    while (await this.read() !== 'readyok') { /* wait until ready */ }
  }

  private async search(actualLan?: string) {
    this.send(`go depth ${SEARCH_DEPTH}${actualLan ? ` searchmoves ${actualLan}` : ''}`);
    let score: UciScore | undefined;
    for (;;) {
      const line = await this.read();
      const best = /^bestmove ([a-h][1-8][a-h][1-8][qrbn]?)(?: |$)/.exec(line);
      if (best) return { lan: best[1], score };
      if (line.startsWith('bestmove ')) return { lan: null, score };
      const match = /^info depth \d+ .*\bscore (cp|mate) (-?\d+) (?!lowerbound|upperbound)/.exec(line);
      if (match) score = match[1] === 'cp' ? { cp: Number(match[2]) } : { mate: Number(match[2]) };
    }
  }

  async analyze(movesBefore: readonly string[], actualLan: string): Promise<PositionAnalysis> {
    this.send(`position startpos${movesBefore.length ? ` moves ${movesBefore.join(' ')}` : ''}`);
    const best = await this.search();
    const actual = best.lan && best.lan !== actualLan ? await this.search(actualLan) : best;
    const actualScore = actual.lan === actualLan ? actual.score : undefined;
    const bestCp = best.score && 'cp' in best.score ? best.score.cp : null;
    const actualCp = actualScore && 'cp' in actualScore ? actualScore.cp : null;
    const bestMate = best.score && 'mate' in best.score ? best.score.mate : undefined;
    const actualMate = actualScore && 'mate' in actualScore ? actualScore.mate : undefined;
    return { bestLan: best.lan, actualLan, bestCp, actualCp, bestMate, actualMate };
  }

  close() {
    this.reader.close();
    this.process.stdin.destroy();
    this.process.kill('SIGKILL');
  }
}

/** The worker claims one game at a time before starting Stockfish. */
export function createStockfishGameReviewer(executable: string, args: readonly string[] = []): ReviewFinishedGame {
  return async (moves) => {
    let session: StockfishSession | undefined;
    const timer = setTimeout(() => session?.close(), MAX_REVIEW_MS);
    try {
      return await reviewGame(moves, async (prefix, lan) => {
        if (!session) {
          session = new StockfishSession(executable, args);
          await session.initialize();
        }
        return session.analyze(prefix, lan);
      });
    } finally {
      clearTimeout(timer);
      session?.close();
    }
  };
}
