import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Chess } from 'chess.js';
import { createEngine } from '../src/bot/engine';
import { stockfishWorker } from './stockfish-worker';

const archive = 'https://database.lichess.org/standard/lichess_db_standard_rated_2025-01.pgn.zst';
const input = process.argv[2];
if (!input) throw new Error('Pass the local path to the decoded Lichess January 2025 PGN sample');

const groups = [500, 750, 1000, 1250];
const perGroup = 12;
const counts = groups.map(() => 0);
const usedPlayers = new Set<string>();
const engine = createEngine(stockfishWorker());
const nodes = 60_000;

try {
  for (const pgn of readFileSync(input, 'utf8').split(/(?=^\[Event )/m).slice(0, -1)) {
    const headers = Object.fromEntries([...pgn.matchAll(/^\[(\w+) "([^"]*)"\]/gm)].map((match) => [match[1], match[2]]));
    const { Site, White, Black, WhiteElo, BlackElo, Result, UTCDate, TimeControl } = headers;
    const elo = [Number(WhiteElo), Number(BlackElo)] as const;
    const group = groups.findIndex((floor) => elo.every((rating) => rating >= floor && rating < floor + 250));
    if (group < 0 || counts[group] === perGroup || !White || !Black || !TimeControl ||
        Number(TimeControl.split('+')[0]) < 180 || !/^(1-0|0-1|1\/2-1\/2)$/.test(Result) ||
        !/^https:\/\/lichess\.org\/[a-zA-Z0-9]{8}$/.test(Site ?? '') || !/^Rated .* game$/.test(headers.Event ?? '')) continue;
    const players = [White, Black].map((name) => name.toLowerCase());
    if (players.some((name) => usedPlayers.has(name))) continue;
    const game = new Chess();
    game.loadPgn(pgn);
    const moves = game.history({ verbose: true });
    if (moves.length < 34) continue;
    players.forEach((name) => usedPlayers.add(name));
    const index = counts[group]++;
    const split = index < 8 ? 'train' : index < 10 ? 'validation' : 'test';
    for (const ply of [12, Math.floor(moves.length / 2), moves.length - 5]) {
      const { before: fen, lan: played, color: turn } = moves[ply];
      await engine.newGame?.();
      const label = await engine.analyse([], 18, 3, fen, { nodes });
      assert.ok(label.best);
      const board = new Chess(fen);
      for (const { moves: [fromTo] } of label.lines) {
        assert.ok(board.moves({ verbose: true }).some((move) => move.lan === fromTo));
      }
      const scoredMove = label.lines.find((line) => line.moves[0] === played);
      let playedScore = scoredMove?.score;
      if (!playedScore) {
        board.move(played);
        if (board.isCheckmate()) playedScore = { mate: 1 };
        else if (board.isDraw()) playedScore = { cp: 0 };
        else {
          const { score } = await engine.analyse([played], 18, 1, fen, { nodes });
          playedScore = 'cp' in score ? { cp: -score.cp } : { mate: score.mate > 0 ? -score.mate : 1 - score.mate };
        }
      }
      console.log(JSON.stringify({
        rules: 'standard', source: archive, license: 'CC0-1.0', game: Site, date: UTCDate, timeControl: TimeControl,
        ratings: { pool: 'lichess-rated', white: elo[0], black: elo[1] }, band: [groups[group], groups[group] + 250],
        split, ply, turn, fen, played, gameResult: Result,
        teacher: { engine: 'Stockfish 19 Lite', nodes, depth: label.depth, candidates: label.lines, playedScore },
      }));
    }
    if (counts.every((count) => count === perGroup)) break;
  }
  assert.deepEqual(counts, groups.map(() => perGroup), 'PGN sample lacks enough player-disjoint games for one or more bands');
} finally {
  engine.close();
}
