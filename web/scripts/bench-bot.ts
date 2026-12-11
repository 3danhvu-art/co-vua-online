import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { join, dirname } from 'node:path';
import { createInterface } from 'node:readline';
import { Chess } from 'chess.js';
import { winChance, statusOf } from 'shared';
import { createStockfishGameReviewer } from '../../server/src/stockfishReview';
import { classify } from '../src/analysis/classify';
import { moveFacts } from '../src/analysis/facts';
import { finalEval, toWhite, type Eval } from '../src/analysis/judge';
import { createEngine, LEVELS, type Level, type LevelSettings, type UciWorker } from '../src/bot/engine';

const stockfish = join(dirname(createRequire(import.meta.url).resolve('stockfish/package.json')), 'bin', 'stockfish-19-lite-single.js');
const openings = [
  ['Italian', 'e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d3 d6 O-O O-O Re1 a6'],
  ['Queen’s Gambit Declined', 'd4 d5 c4 e6 Nc3 Nf6 Bg5 Be7 e3 O-O Nf3 Nbd7 Rc1 c6'],
] as const;
const holdout = [
  ['Sicilian Najdorf', 'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Be3 e5 Nb3 Be6'],
  ['French Advance', 'e4 e6 d4 d5 e5 c5 c3 Nc6 Nf3 Qb6 a3 Nh6 b4 cxd4'],
] as const;
const duelOpenings = process.argv.includes('--holdout') ? holdout : openings;
const levels = Object.keys(LEVELS) as Level[];
const pairings: [Level, Level][] = levels.slice(1).map((stronger, index) => [levels[index], stronger]);
pairings.push(['elo400', 'elo1400'], ['elo1500', 'elo2200'], ['elo2200', 'elo2800']);

function worker(): UciWorker {
  const child = spawn(process.execPath, [stockfish], { stdio: ['pipe', 'pipe', 'inherit'] });
  const lines = createInterface({ input: child.stdout });
  let closed = false;
  const adapter: UciWorker = {
    onmessage: null,
    onerror: null,
    postMessage: (line) => child.stdin.write(line + '\n'),
    terminate: () => { closed = true; lines.close(); child.kill(); },
  };
  lines.on('line', (data) => adapter.onmessage?.({ data }));
  child.on('error', (error) => adapter.onerror?.(error));
  child.stdin.on('error', (error) => { if (!closed) adapter.onerror?.(error); });
  child.on('exit', (code) => { if (!closed) adapter.onerror?.(code); });
  return adapter;
}

function seed(value: number) {
  return () => {
    value = (Math.imul(value, 1664525) + 1013904223) >>> 0;
    return value / 2 ** 32;
  };
}

function gameFrom(san: string) {
  const game = new Chess();
  for (const move of san.split(' ')) game.move(move);
  return game;
}

function nodeBudget(level: LevelSettings) {
  const time = /^go movetime (\d+)$/.exec(level.go);
  return time ? `go nodes ${Number(time[1]) * 40}` : level.go;
}

async function duel([lower, higher]: [Level, Level]) {
  const bots = { [lower]: createEngine(worker()), [higher]: createEngine(worker()) };
  const reference = createEngine(worker());
  const games = [];
  try {
    for (const [index, [opening, moves]] of duelOpenings.entries()) {
      for (const strongerWhite of [false, true]) {
        await Promise.all([bots[lower].newGame?.(), bots[higher].newGame?.(), reference.newGame?.()]);
        const game = gameFrom(moves);
        const lan = game.history({ verbose: true }).map((move) => move.lan);
        const white = strongerWhite ? higher : lower;
        const black = strongerWhite ? lower : higher;
        const random = { w: seed(107 + index), b: seed(503 + index) };
        for (let ply = 0; ply < 24 && !statusOf(game).over; ply++) {
          const side = game.turn();
          const level = side === 'w' ? white : black;
          const go = process.argv.includes('--wall-clock') ? LEVELS[level].go : nodeBudget(LEVELS[level]);
          const move = await bots[level].bestMove(lan, LEVELS[level], undefined, random[side], go);
          lan.push(game.move(move).lan);
        }
        const status = statusOf(game);
        const result = status.over
          ? { winner: status.winner, reason: status.reason }
          : null;
        const score = result ? null : (await reference.analyse(lan, 12, 1, undefined, { nodes: 80_000 })).score;
        const whiteChance = score ? (game.turn() === 'w' ? winChance(score) : 100 - winChance(score)) : null;
        games.push({ opening, strongerWhite, result, higherWinChance: whiteChance === null ? null : strongerWhite ? whiteChance : 100 - whiteChance, moves: lan });
      }
    }
    console.log(JSON.stringify({ kind: 'duel', lower, higher, games }));
  } finally {
    bots[lower].close();
    bots[higher].close();
    reference.close();
  }
}

async function latency() {
  const engine = createEngine(worker());
  try {
    await engine.newGame?.(); // Measure warm searches, excluding WASM initialization and UI delay.
    for (const level of levels) {
      const ms: number[] = [];
      for (const [, moves] of openings) {
        await engine.newGame?.();
        const game = gameFrom(moves);
        for (let ply = 0; ply < 3; ply++) {
          const lan = game.history({ verbose: true }).map((move) => move.lan);
          const start = performance.now();
          const move = await engine.bestMove(lan, LEVELS[level], undefined, seed(801 + ply));
          ms.push(Math.round(performance.now() - start));
          game.move(move);
        }
      }
      ms.sort((a, b) => a - b);
      console.log(JSON.stringify({ kind: 'latency', level, medianMs: (ms[2] + ms[3]) / 2, maxMs: ms.at(-1), ms }));
    }
  } finally {
    engine.close();
  }
}

async function grading() {
  const cases = [
    { label: 'forced', position: gameFrom('Nf3 Na6 Nd4 h6 Nc3 g5 g3 c6 Ncb5 Nc7 f3 b6 Rg1 f5 h3 Nf6 Nd6+'), move: 'exd6', expected: ['best'] },
    { label: 'recapture', position: gameFrom('d4 Nf6 Bg5 e6 Bxf6'), move: 'Qxf6', expected: ['best', 'excellent', 'good'] },
    { label: 'mate finished', position: gameFrom('f3 e5 g4'), move: 'Qh4#', expected: ['best'] },
    { label: 'missed mate', position: gameFrom('f3 e5 g4'), move: 'a6', expected: ['miss'] },
    { label: 'allowed mate', position: gameFrom('f3 e5'), move: 'g4', expected: ['blunder'] },
    { label: 'missed material with small loss', position: new Chess('3q4/p3k3/8/4n3/8/8/1B6/3Q2K1 w - - 0 1'), move: 'Qc1', expected: ['good', 'excellent'] },
    { label: 'hung queen', position: new Chess('3q4/p3k3/8/4n3/8/8/1B6/3Q2K1 w - - 0 1'), move: 'Kh1', expected: ['blunder'] },
  ];
  const engine = createEngine(worker());
  try {
    for (const { label, position, move, expected } of cases) {
      await engine.newGame?.();
      const fen = position.fen();
      const turn = position.turn();
      const previousFen = position.history({ verbose: true }).at(-1)?.before;
      const raw = await engine.analyse([], 16, 3, fen, { nodes: 100_000 });
      const before = { ...raw, score: toWhite(raw.score, turn) };
      const { lan } = position.move(move);
      const terminal = finalEval([move], fen);
      let after: Eval;
      if (terminal) after = terminal;
      else {
        const reply = await engine.analyse([lan], 16, 3, fen, { nodes: 100_000 });
        after = { ...reply, score: toWhite(reply.score, position.turn()) };
      }
      const facts = moveFacts(fen, lan, before, after, false, previousFen);
      const kind = classify(facts);
      console.log(JSON.stringify({ kind: 'grading', label, fen, move, expected, actual: kind, before: before.score, after: after.score, facts }));
      if (!expected.includes(kind)) process.exitCode = 1;
    }
  } finally {
    engine.close();
  }
}

async function reviewCorpus() {
  const humanGames = [
    ['Paris Opera 1858', 'e4 e5 Nf3 d6 d4 Bg4 dxe5 Bxf3 Qxf3 dxe5 Bc4 Nf6 Qb3 Qe7 Nc3 c6 Bg5 b5 Nxb5 cxb5 Bxb5+ Nbd7 O-O-O Rd8 Rxd7 Rxd7 Rd1 Qe6 Bxd7+ Nxd7 Qb8+ Nxb8 Rd8#'],
    ['Immortal Game 1851', 'e4 e5 f4 exf4 Bc4 Qh4+ Kf1 b5 Bxb5 Nf6 Nf3 Qh6 d3 Nh5 Nh4 Qg5 Nf5 c6 g4 Nf6 Rg1 cxb5 h4 Qg6 h5 Qg5 Qf3 Ng8 Bxf4 Qf6 Nc3 Bc5 Nd5 Qxb2 Bd6 Bxg1 e5 Qxa1+ Ke2 Na6 Nxg7+ Kd8 Qf6+ Nxf6 Be7#'],
  ];
  const review = createStockfishGameReviewer(process.execPath, [stockfish]);
  for (const [label, moves] of humanGames) {
    const position = gameFrom(moves);
    if (!position.isCheckmate()) throw new Error(`Incomplete corpus game: ${label}`);
    const summary = await review(position.history());
    console.log(JSON.stringify({ kind: 'review', label, expected: { suspicious: false }, summary }));
    if (summary.status !== 'reviewed' || summary.suspicious) process.exitCode = 1;
  }

  const engine = createEngine(worker());
  const botGame = gameFrom('e4 e5 Nf3 Nc6 Bb5 a6');
  try {
    await engine.newGame?.();
    while (!statusOf(botGame).over && botGame.moveNumber() < 22) {
      const legal = botGame.moves({ verbose: true });
      const lan = botGame.history({ verbose: true }).map((move) => move.lan);
      const selected = legal.length === 1 ? legal[0].lan : (await engine.analyse(lan, 8)).best;
      if (!selected) throw new Error('No legal choice for the engine-controlled reference game');
      botGame.move(selected);
    }
  } finally {
    engine.close();
  }
  const summary = await review(botGame.history());
  console.log(JSON.stringify({
    kind: 'review', label: 'engine vs engine, depth 8', expected: { suspicious: true }, summary, moves: botGame.history(),
  }));
  if (summary.status !== 'reviewed' || !summary.suspicious) process.exitCode = 1;
}

if (process.argv.includes('--review')) {
  await reviewCorpus();
} else if (process.argv.includes('--grading')) {
  await grading();
} else if (process.argv.includes('--latency')) {
  await latency();
} else {
  const pairIndex = process.argv.indexOf('--pair');
  const selected = pairIndex === -1 ? pairings : [
    [process.argv[pairIndex + 1], process.argv[pairIndex + 2]] as [Level, Level],
  ];
  if (selected.some(([a, b]) => !Object.hasOwn(LEVELS, a) || !Object.hasOwn(LEVELS, b) || a === b)) {
    throw new Error('Pass two different level IDs after --pair, e.g. elo1400 elo1500');
  }
  let next = 0;
  const jobs = Math.max(1, Math.min(4, Number(process.env.BENCH_JOBS) || 1));
  await Promise.all(Array.from({ length: jobs }, async () => {
    while (next < selected.length) await duel(selected[next++]);
  }));
}
