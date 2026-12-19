import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Chess, type Move } from 'chess.js';
import {
  LEGACY_ABILITY_CODES, analyseWeird, loadoutErrors, moveAccuracy, nameOf, newWeirdGame, playWeird, PRESETS, presetFor, replayWeird,
  weirdFromFen, weirdLegalMoves, weirdStatus, weirdView, winChance,
  type MoveInput, type WeirdAnalysis, type WeirdState,
} from 'shared';
import { createEngine, type Engine, type Score } from '../src/bot/engine';
import { stockfishWorker } from './stockfish-worker';

type Game = {
  group: 'elite' | 'famous'; event: string; round: string; date: string; source: string;
  white: string; whiteElo: number | null; black: string; blackElo: number | null; result: string; moves: string;
};
type Position = {
  game?: Game; label: string; fen: string; state: WeirdState;
  actual?: string; expected?: string; ply?: number;
};
const games = JSON.parse(readFileSync(new URL('./fixtures/weird-historical-games.json', import.meta.url), 'utf8')) as Game[];
games.push(
  {
    group: 'famous', event: 'Opera Game', round: '', date: '1858', white: 'Paul Morphy',
    black: 'Duke of Brunswick and Count Isouard', whiteElo: null, blackElo: null, result: '1-0',
    source: 'https://en.wikipedia.org/wiki/Opera_Game_(chess)',
    moves: 'e4 e5 Nf3 d6 d4 Bg4 dxe5 Bxf3 Qxf3 dxe5 Bc4 Nf6 Qb3 Qe7 Nc3 c6 Bg5 b5 Nxb5 cxb5 Bxb5+ Nbd7 O-O-O Rd8 Rxd7 Rxd7 Rd1 Qe6 Bxd7+ Nxd7 Qb8+ Nxb8 Rd8#',
  },
  {
    group: 'famous', event: 'Immortal Game', round: '', date: '1851', white: 'Adolf Anderssen',
    black: 'Lionel Kieseritzky', whiteElo: null, blackElo: null, result: '1-0',
    source: 'https://en.wikipedia.org/wiki/Immortal_Game',
    moves: 'e4 e5 f4 exf4 Bc4 Qh4+ Kf1 b5 Bxb5 Nf6 Nf3 Qh6 d3 Nh5 Nh4 Qg5 Nf5 c6 g4 Nf6 Rg1 cxb5 h4 Qg6 h5 Qg5 Qf3 Ng8 Bxf4 Qf6 Nc3 Bc5 Nd5 Qxb2 Bd6 Bxg1 e5 Qxa1+ Ke2 Na6 Nxg7+ Kd8 Qf6+ Nxf6 Be7#',
  },
);

function asInput(move: Move): MoveInput {
  const promotion = move.promotion;
  assert.ok(promotion !== 'k' && promotion !== 'p');
  return { from: move.from, to: move.to, promotion };
}
const lanOf = (move: MoveInput) => move.from + move.to + (move.promotion ?? '');
const gameId = (game: Game) => [game.event, game.round].filter(Boolean).join(' · ');

function play(state: WeirdState, move: MoveInput) {
  const played = playWeird(state, move);
  assert.ok(played && played !== 'forbidden', `Weird rejected ${JSON.stringify(move)}`);
  return played;
}

function corpus() {
  const positions: Position[] = [];
  for (const game of games) {
    const all = game.moves.split(' ');
    const classic = new Chess();
    let state = newWeirdGame({ w: {}, b: {} });
    const snapshots: Position[] = [];
    for (const [ply, san] of all.entries()) {
      const fen = classic.fen();
      const move = classic.move(san);
      if (weirdStatus(state).over) continue;
      assert.deepEqual(
        weirdLegalMoves(state).map(({ from, to, promotion }) => nameOf(from) + nameOf(to) + (promotion ?? '')).sort(),
        new Chess(fen).moves({ verbose: true }).map(({ lan }) => lan).sort(),
        `${gameId(game)} ply ${ply}`,
      );
      snapshots.push({ game, label: gameId(game), state, fen, actual: move.lan, ply });
      state = play(state, asInput(move)).state;
    }
    const details = { ...game, moves: undefined };
    console.log(JSON.stringify({
      kind: 'replay', ...details, plies: all.length, checked: snapshots.length, final: weirdStatus(state),
    }));
    const first = 14; // no opening book measurement
    const last = snapshots.length - 1;
    for (let i = 0; i < 6; i++) {
      const index = Math.round(first + i * (last - first) / 5);
      if (snapshots[index]) positions.push(snapshots[index]);
    }
    for (const [event, moveIndex, san] of [
      ['Hoogovens', 46, 'Rxd4'], ['Opera Game', 30, 'Qb8+'], ['Immortal Game', 42, 'Qf6+'],
    ] as const) {
      if (game.event !== event) continue;
      assert.equal(all[moveIndex], san);
      const spot = snapshots[moveIndex];
      assert.ok(spot);
      positions.push({ ...spot, label: `${gameId(game)} · ${san}`, expected: spot.actual });
    }
  }
  for (const [label, fen, expected] of [
    ['Réti', '7K/8/k1P5/7p/8/8/8/8 w - - 0 1', 'h8g7'],
    ['Lucena', '1K1k4/1P6/8/8/8/8/r7/2R5 w - - 0 1', 'c1d1'],
    ['Philidor', '4k3/8/8/3KP3/8/8/r7/7R b - - 0 1', 'a2a6'],
  ] as const) positions.push({ label, fen, state: weirdFromFen(fen), expected });
  return positions;
}

function verifyLine(state: WeirdState, analysis: WeirdAnalysis, fen?: string) {
  const orthodox = fen ? new Chess(fen) : null;
  for (const move of analysis.line) {
    orthodox?.move(lanOf(move));
    state = play(state, move).state;
  }
}

async function compare(engine: Engine, pos: Position, deep: boolean, referenceNodes: number) {
  await engine.newGame?.();
  const start = performance.now();
  const maxNodes = deep ? 4096 : 512;
  const weird = analyseWeird(pos.state, { mode: 'review', maxNodes, maxDepth: deep ? 4 : 3 });
  const ms = Math.round(performance.now() - start);
  assert.ok(weird.best && weird.nodes <= maxNodes, `No recommendation for ${pos.label}`);
  verifyLine(pos.state, weird, pos.fen);
  const choice = lanOf(weird.best);
  const top = await engine.analyse([], 20, 3, pos.fen, { nodes: referenceNodes });
  assert.ok(top.best && top.lines.length, `No Stockfish analysis for ${pos.label}`);
  // Compare actual and suggested moves with Stockfish from the same perspective.
  async function moveScore(lan: string): Promise<Score> {
    const existing = top.lines.find((line) => line.moves[0] === lan);
    if (existing) return existing.score;
    const board = new Chess(pos.fen);
    board.move(lan);
    if (board.isCheckmate()) return { mate: 1 };
    if (board.isDraw()) return { cp: 0 };
    const { score } = await engine.analyse([lan], 20, 1, pos.fen, { nodes: referenceNodes });
    if ('cp' in score) return { cp: -score.cp };
    return { mate: score.mate > 0 ? -score.mate : 1 - score.mate };
  }
  const chosen = await moveScore(choice);
  const actual = pos.actual ? (choice === pos.actual ? chosen : await moveScore(pos.actual)) : undefined;
  const loss = (score: Score) => Math.max(0, winChance(top.score) - winChance(score));
  console.log(JSON.stringify({
    kind: 'position', group: pos.expected ? 'landmark' : pos.game?.group, label: pos.label,
    fen: pos.fen, ply: pos.ply, expected: pos.expected, actual: pos.actual, choice, weirdScore: weird.score, depth: weird.depth, ms,
    stockfish: top.best, top3: top.lines.map((line) => line.moves[0]), refScore: top.score, refChoice: chosen, refActual: actual,
    choiceLoss: loss(chosen), choiceAccuracy: moveAccuracy(loss(chosen)),
    actualLoss: actual && loss(actual), actualAccuracy: actual && moveAccuracy(loss(actual)),
  }));
}

function variantGames() {
  const seenEffects = new Set<string>();
  for (let id = 0; id < 18; id++) {
    const w = PRESETS[id % 3];
    const b = PRESETS[Math.floor(id / 3) % 3];
    const loadout = { w: presetFor('w', w), b: presetFor('b', b) };
    let state = newWeirdGame(loadout);
    let seed = 2017 + id * 887;
    const played: MoveInput[] = [];
    const effects = new Set<string>();
    let suggestions = 0;
    let visibleOnly = 0;
    const timings: number[] = [];
    for (let ply = 0; ply < 84 && !weirdStatus(state).over; ply++) {
      let action: MoveInput;
      if (ply % 6 === 0) {
        const start = performance.now();
        const full = analyseWeird(state, { mode: 'review' });
        timings.push(Math.round(performance.now() - start));
        assert.ok(full.best);
        verifyLine(state, full);
        const hint = analyseWeird(state);
        const publicView = { ...weirdView(state, state.turn), seen: [] };
        assert.deepEqual(hint, analyseWeird(publicView));
        if (hint.best) {
          verifyLine({ ...publicView, seen: [] }, hint);
          if (playWeird(state, hint.best) === 'forbidden') visibleOnly++;
        }
        suggestions++;
        action = full.best;
      } else {
        const legal = weirdLegalMoves(state);
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        const move = legal[seed % legal.length];
        action = { from: nameOf(move.from), to: nameOf(move.to), promotion: move.promotion, via: move.kind };
      }
      const result = play(state, action);
      for (const event of result.events) if (event.type === 'ability') {
        effects.add(event.ability);
        seenEffects.add(event.ability);
      }
      state = result.state;
      played.push(action);
    }
    assert.deepEqual(replayWeird(loadout, played).state, state);
    console.log(JSON.stringify({
      kind: 'variant', id, white: w.id, black: b.id, actions: played.length, final: weirdStatus(state),
      suggestions, visibleOnly, effects: LEGACY_ABILITY_CODES.filter((code) => effects.has(code)), timings,
    }));
  }

  const white = { ...presetFor('w', PRESETS[0]), e1: ['confident'] as const, b1: [], c1: ['quick'] as const, d1: [] };
  const movement = { ...white, a1: ['jump'] as const, h1: ['castle'] as const };
  const scenarios = [
    {
      label: 'Jump and Quick Feet from the original position',
      loadout: { w: movement, b: presetFor('b', PRESETS[0]) },
      moves: [
        { from: 'a1', to: 'a3', via: 'jump' },
        { from: 'e7', to: 'e5' },
        { from: 'c2', to: 'c4' },
        { from: 'g8', to: 'f6' },
        { from: 'c1', to: 'c2', via: 'quick' },
      ],
      expected: ['jump', 'quick'],
    },
    {
      label: 'Struggle Round saves Fool’s Mate',
      loadout: { w: presetFor('w', PRESETS[2]), b: presetFor('b', PRESETS[0]) },
      moves: [{ from: 'f2', to: 'f3' }, { from: 'e7', to: 'e5' }, { from: 'g2', to: 'g4' }, { from: 'd8', to: 'h4' }],
      expected: ['struggle'],
    },
  ] satisfies { label: string; loadout: Parameters<typeof newWeirdGame>[0]; moves: MoveInput[]; expected: string[] }[];
  for (const { label, loadout, moves, expected } of scenarios) {
    assert.deepEqual([...loadoutErrors('w', loadout.w), ...loadoutErrors('b', loadout.b)], []);
    const result = replayWeird(loadout, moves);
    const effects = result.played.flatMap(({ events }) => events.flatMap((event) => event.type === 'ability' ? [event.ability] : []));
    assert.deepEqual(effects, expected);
    assert.equal(weirdStatus(result.state).over, false);
    for (const effect of effects) seenEffects.add(effect);
    const analysis = analyseWeird(result.state, { mode: 'review' });
    assert.ok(analysis.best);
    verifyLine(result.state, analysis);
    console.log(JSON.stringify({ kind: 'variant-case', label, effects, actions: moves.length }));
  }
  assert.deepEqual([...seenEffects].sort(), [...LEGACY_ABILITY_CODES].sort());
}

if (process.argv.includes('--variant')) {
  variantGames();
} else {
  const landmarks = process.argv.includes('--landmarks-deep');
  const elite = process.argv.includes('--elite-deep');
  const all = corpus();
  const positions = landmarks ? all.filter((pos) => !!pos.expected)
    : elite ? games.filter((game) => game.group === 'elite').map((game) => all.filter((pos) => pos.game === game)[2])
    : all;
  let cursor = 0;
  const jobs = Math.max(1, Math.min(4, Number(process.env.BENCH_JOBS) || 1));
  await Promise.all(Array.from({ length: jobs }, async () => {
    const reference = createEngine(stockfishWorker(landmarks ? 'full' : 'lite'));
    try {
      while (cursor < positions.length) await compare(reference, positions[cursor++], landmarks || elite, landmarks ? 1_200_000 : 200_000);
    } finally {
      reference.close();
    }
  }));
}
