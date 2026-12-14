import { expect, it } from 'vitest';
import { createStockfishGameReviewer } from './stockfishReview';

const game = 'e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5 Bb3 d6 c3 O-O h3 Nb8'.split(' ');

// Exercise the actual stdin/stdout protocol, including the separate search
// restricted to the played move. Never use the low-depth evaluation.
function reviewer(scenario: 'ok' | 'short' | 'bound' | 'wrongPV') {
  const engine = `
    const { createInterface } = require('node:readline');
    const scenario = ${JSON.stringify(scenario)};
    createInterface({ input: process.stdin }).on('line', (line) => {
      if (line === 'uci') console.log('uciok');
      if (line === 'isready') console.log('readyok');
      if (!line.startsWith('go ')) return;
      if (!line.startsWith('go depth 18')) process.exit(1);
      const actual = line.split(' searchmoves ')[1];
      const move = actual || 'a2a3';
      console.log('info depth 17 score cp 900 pv ' + move);
      if (!actual || scenario !== 'short') {
        const bound = actual && scenario === 'bound' ? ' upperbound' : '';
        const pv = actual && scenario === 'wrongPV' ? 'a2a3' : move;
        console.log('info depth 18 score cp ' + (actual ? 20 : 50) + bound + ' pv ' + pv);
      }
      console.log('bestmove ' + move);
    });
  `;
  return createStockfishGameReviewer(process.execPath, ['-e', engine]);
}

it('chấm cả hai nhánh ở depth 18', async () => {
  expect(await reviewer('ok')(game)).toMatchObject({ status: 'reviewed', positions: 12, avgCpLoss: 30 });
});

it.each(['short', 'bound', 'wrongPV'] as const)('không ghi điểm chưa đủ căn cứ (%s)', async (scenario) => {
  expect(await reviewer(scenario)(game)).toMatchObject({ status: 'failed', positions: 0 });
});
