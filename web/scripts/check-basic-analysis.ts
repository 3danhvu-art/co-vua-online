// Run with npx tsx web/scripts/check-basic-analysis.ts from the repo root.
// Compare Stockfish's completed suggestions with independently searched child positions.
// No opening book here, so a book label cannot mask a disagreement.
import assert from 'node:assert/strict';
import { Chess } from 'chess.js';
import { replay } from 'shared';
import { classify } from '../src/analysis/classify';
import { moveFacts } from '../src/analysis/facts';
import { suggestedMoves } from '../src/analysis/guide';
import { type Eval, finalEval, toWhite } from '../src/analysis/judge';
import { createEngine } from '../src/bot/engine';
import { stockfishWorker } from './stockfish-worker';

const positions = [
  // Reconstructed position after ...h5 and the position one ply earlier.
  'r1bqkb1r/pp2n1p1/n1p2p2/3pp2p/4PPP1/2NP3B/PPP1N2P/R1BQK2R w KQkq - 0 1',
  'r1bqkb1r/pp2n1pp/n1p2p2/3pp3/4PPP1/2NP3B/PPP1N2P/R1BQK2R b KQkq - 0 1',
  '6k1/5ppp/8/8/8/8/5PPP/4R1K1 w - - 0 1',
  '8/8/8/8/8/6k1/8/6rK w - - 0 1',
  '8/7P/k7/8/8/8/8/4K3 w - - 0 1',
  '4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 2',
  '3q2k1/1b6/8/8/4N3/8/P3K3/3Q4 w - - 0 1',
  '4k2r/8/8/8/8/8/8/R3K3 b - - 0 1',
  'r3k2r/8/8/8/8/8/8/R3K2R b KQkq - 0 1',
  '7k/5K2/6Q1/8/8/8/8/8 w - - 0 1',
  ...[
    'e4', 'e4 e5 Nf3 Nc6 Bc4 Bc5', 'd4 Nf6 Bg5 e6 Bxf6', 'f3 e5 g4', 'e4 e5 Qh5 Nc6 Bc4',
    'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6',
    'e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5 Bb3 d6 c3 O-O',
    'd4 d5 c4 e6 Nc3 Nf6 Bg5 Be7 e3 O-O',
  ].map((moves) => replay(moves.split(' ')).fen()),
];

// Offline QA reference only; this depth is not selectable in the browser.
const { depth, lines } = { depth: 20, lines: 3 };
const engine = createEngine(stockfishWorker());
async function search(fen: string, moves: string[]): Promise<Eval> {
  const terminal = finalEval(moves, fen);
  if (terminal) return terminal;
  await engine.newGame?.();
  const result = await engine.analyse(moves, depth, lines, fen);
  assert.equal(result.depth, depth, fen);
  return { ...result, score: toWhite(result.score, replay(moves, fen).turn()) };
}

let checked = 0;
try {
  for (const fen of positions) {
    const before = await search(fen, []);
    const suggestions = suggestedMoves(fen, before, null);
    assert.equal(suggestions.length, Math.min(lines, new Chess(fen).moves().length), fen);
    assert.equal(suggestions[0].lan, before.best, fen);
    for (const [index, suggestion] of suggestions.entries()) {
      const after = await search(fen, [suggestion.lan]);
      const facts = moveFacts(fen, suggestion.lan, before, after, false);
      const verdict = classify(facts);
      const context = `${fen} PV${index + 1} ${facts.san}`;
      console.log(context, suggestion.kind, verdict, facts.drop.toFixed(2));
      assert.equal(verdict, suggestion.kind, context);
      if (index === 0) {
        assert.ok(['best', 'great', 'brilliant'].includes(verdict), context);
        assert.equal(facts.drop, 0, context);
      }
      checked++;
    }
  }
  console.log(`Passed: ${positions.length} positions, ${checked} moves at depth ${depth}, MultiPV ${lines}`);
} finally {
  engine.close();
}
