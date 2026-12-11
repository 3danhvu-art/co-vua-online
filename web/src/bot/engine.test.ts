import { describe, expect, it } from 'vitest';
import { createEngine, LEVELS, type UciWorker } from './engine';

function fakeWorker() {
  const sent: string[] = [];
  const worker: UciWorker & { say: (line: string) => void; closed: boolean } = {
    onmessage: null,
    onerror: null,
    closed: false,
    postMessage: (line: string) => void sent.push(line),
    terminate() { this.closed = true; },
    say(line: string) { this.onmessage?.({ data: line }); },
  };
  return { worker, sent };
}
const tick = () => new Promise((done) => setTimeout(done, 0));

describe('createEngine', () => {
  it('gửi thế cờ, mức cao nhất và trả nước máy chọn', async () => {
    const { worker, sent } = fakeWorker();
    const answer = createEngine(worker).bestMove(['e2e4'], LEVELS.elo2200);
    await tick();
    worker.say('uciok');
    await tick();
    expect(sent).toEqual([
      'uci',
      'setoption name UCI_LimitStrength value false',
      'setoption name Skill Level value 20',
      'setoption name MultiPV value 1',
      'position startpos moves e2e4',
      'go movetime 1000',
    ]);
    worker.say('info depth 1');
    worker.say('bestmove e7e5 ponder g1f3');
    expect(await answer).toEqual({ from: 'e7', to: 'e5', promotion: undefined });
  });

  it('bật UCI_LimitStrength và UCI_Elo cho mức 1500/2800 và tắt ở mức 3600 toàn lực', async () => {
    const { worker, sent } = fakeWorker();
    const engine = createEngine(worker);
    const answer1500 = engine.bestMove([], LEVELS.elo1500);
    worker.say('uciok');
    await tick();
    expect(sent).toContain('setoption name UCI_LimitStrength value true');
    expect(sent).toContain('setoption name UCI_Elo value 1500');
    worker.say('bestmove d2d4');
    expect(await answer1500).toEqual({ from: 'd2', to: 'd4', promotion: undefined });

    sent.length = 0;
    const answer2800 = engine.bestMove([], LEVELS.elo2800);
    await tick();
    expect(sent).toContain('setoption name UCI_LimitStrength value true');
    expect(sent).toContain('setoption name UCI_Elo value 2800');
    worker.say('bestmove c2c4');
    expect(await answer2800).toEqual({ from: 'c2', to: 'c4', promotion: undefined });

    sent.length = 0;
    const answer3600 = engine.bestMove([], LEVELS.elo3600);
    await tick();
    expect(sent).toContain('setoption name UCI_LimitStrength value false');
    expect(sent.some((line) => line.startsWith('setoption name UCI_Elo'))).toBe(false);
    expect(sent).toContain('go movetime 2200');
    worker.say('bestmove e2e4');
    expect(await answer3600).toEqual({ from: 'e2', to: 'e4', promotion: undefined });
  });

  it('mức Elo thấp chọn nước phụ hợp lý theo MultiPV và trọng số', async () => {
    const { worker, sent } = fakeWorker();
    const answer = createEngine(worker).bestMove([], LEVELS.elo400, undefined, () => 0.8);
    worker.say('uciok');
    await tick();
    expect(sent).toContain('setoption name MultiPV value 4');
    worker.say('info depth 1 multipv 1 score cp 40 pv e2e4');
    worker.say('info depth 1 multipv 2 score cp -10 pv d2d4');
    worker.say('info depth 1 multipv 3 score cp -500 pv f2f3');
    worker.say('bestmove e2e4');
    expect(await answer).toEqual({ from: 'd2', to: 'd4', promotion: undefined });
  });

  it('hỗ trợ thế cờ bắt đầu bằng FEN', async () => {
    const { worker, sent } = fakeWorker();
    const fen = '4k3/8/8/8/8/8/4P3/4K3 w - - 0 1';
    const answer = createEngine(worker).bestMove(['e2e4'], LEVELS.elo2200, fen);
    worker.say('uciok');
    await tick();
    expect(sent).toContain(`position fen ${fen} moves e2e4`);
    worker.say('bestmove e8d7');
    expect(await answer).toEqual({ from: 'e8', to: 'd7', promotion: undefined });
  });

  it('đọc được quân phong cấp', async () => {
    const { worker } = fakeWorker();
    const answer = createEngine(worker).bestMove([], LEVELS.elo1000);
    worker.say('uciok');
    await tick();
    worker.say('bestmove b7a8n');
    expect(await answer).toEqual({ from: 'b7', to: 'a8', promotion: 'n' });
  });

  it('yêu cầu sau đợi yêu cầu trước xong nên không lẫn câu trả lời', async () => {
    const { worker, sent } = fakeWorker();
    const engine = createEngine(worker);
    const first = engine.bestMove([], LEVELS.elo600);
    const second = engine.bestMove(['d2d4'], LEVELS.elo600);
    worker.say('uciok');
    await tick();
    engine.stop();
    expect(sent.filter((line) => line.startsWith('go'))).toHaveLength(1);
    worker.say('bestmove e2e4');
    await tick();
    worker.say('bestmove d7d5');
    expect((await first).to).toBe('e4');
    expect((await second).to).toBe('d5');
  });

  it('worker lỗi thì báo lỗi', async () => {
    const { worker } = fakeWorker();
    const answer = createEngine(worker).bestMove([], LEVELS.elo600);
    worker.onerror?.(new Error('404'));
    await expect(answer).rejects.toThrow('Could not load the Stockfish worker');
  });
});

describe('analyse', () => {
  it('luôn tắt UCI_LimitStrength và lấy điểm ở dòng cuối cùng', async () => {
    const { worker, sent } = fakeWorker();
    const answer = createEngine(worker).analyse(['e2e4'], 12);
    worker.say('uciok');
    await tick();
    expect(sent.slice(-5)).toEqual([
      'setoption name UCI_LimitStrength value false',
      'setoption name Skill Level value 20',
      'setoption name MultiPV value 1',
      'position startpos moves e2e4',
      'go depth 12',
    ]);
    worker.say('info depth 1 score cp 5 nodes 1');
    worker.say('info depth 12 score cp -31 nodes 9');
    worker.say('info depth 12 score cp -99 lowerbound nodes 9');
    worker.say('bestmove e7e5');
    expect(await answer).toEqual({ score: { cp: -31 }, best: 'e7e5', lines: [] });
  });

  it('phân tích được thế cờ FEN với multipv 2', async () => {
    const { worker, sent } = fakeWorker();
    const fen = '6k1/5ppp/8/8/8/8/5PPP/4R1K1 w - - 0 1';
    const answer = createEngine(worker).analyse([], 12, 2, fen);
    worker.say('uciok');
    await tick();
    expect(sent).toContain(`position fen ${fen}`);
    worker.say('info depth 12 multipv 1 score mate 1 pv e1e8');
    worker.say('info depth 12 multipv 2 score cp 300 pv g1f1');
    worker.say('bestmove e1e8');
    expect(await answer).toEqual({
      score: { mate: 1 },
      best: 'e1e8',
      lines: [
        { score: { mate: 1 }, moves: ['e1e8'] },
        { score: { cp: 300 }, moves: ['g1f1'] },
      ],
    });
  });
});
