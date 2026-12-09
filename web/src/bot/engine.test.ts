import { describe, expect, it } from 'vitest';
import { createEngine, LEVELS, type UciWorker } from './engine';

/** Worker giả: ghi lại lệnh, để test tự trả lời. */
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
  it('gửi thế cờ, mức và trả nước máy chọn', async () => {
    const { worker, sent } = fakeWorker();
    const answer = createEngine(worker).bestMove(['e2e4'], LEVELS.hard);
    await tick();
    worker.say('uciok');
    await tick();
    expect(sent).toEqual([
      'uci',
      'setoption name Skill Level value 20',
      'setoption name MultiPV value 1',
      'position startpos moves e2e4',
      'go movetime 1000',
    ]);
    worker.say('info depth 1');
    worker.say('bestmove e7e5 ponder g1f3');
    expect(await answer).toEqual({ from: 'e7', to: 'e5', promotion: undefined });
  });
  it('đọc được quân phong cấp', async () => {
    const { worker } = fakeWorker();
    const answer = createEngine(worker).bestMove([], LEVELS.medium);
    worker.say('uciok');
    await tick();
    worker.say('bestmove b7a8n');
    expect(await answer).toEqual({ from: 'b7', to: 'a8', promotion: 'n' });
  });
  it('yêu cầu sau đợi yêu cầu trước xong nên không lẫn câu trả lời', async () => {
    const { worker, sent } = fakeWorker();
    const engine = createEngine(worker);
    const first = engine.bestMove([], LEVELS.easy);
    const second = engine.bestMove(['d2d4'], LEVELS.easy);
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
    const answer = createEngine(worker).bestMove([], LEVELS.easy);
    worker.onerror?.(new Error('404'));
    await expect(answer).rejects.toThrow('Không tải được máy cờ');
  });
});

describe('analyse', () => {
  it('lấy điểm ở dòng cuối cùng và nước tốt nhất', async () => {
    const { worker, sent } = fakeWorker();
    const answer = createEngine(worker).analyse(['e2e4'], 12);
    worker.say('uciok');
    await tick();
    expect(sent.slice(-4)).toEqual([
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
  it('đọc điểm chiếu hết', async () => {
    const { worker } = fakeWorker();
    const answer = createEngine(worker).analyse([], 12);
    worker.say('uciok');
    await tick();
    worker.say('info depth 9 score mate -2 nodes 9');
    worker.say('bestmove a2a3');
    expect((await answer).score).toEqual({ mate: -2 });
  });
  it('đọc 2 đường đi khi multipv 2', async () => {
    const { worker, sent } = fakeWorker();
    const answer = createEngine(worker).analyse(['e2e4'], 12, 2);
    worker.say('uciok');
    await tick();
    expect(sent).toContain('setoption name MultiPV value 2');
    worker.say('info depth 12 multipv 1 score cp 30 pv e7e5 g1f3 b8c6');
    worker.say('info depth 12 multipv 2 score cp 10 pv c7c5 g1f3');
    worker.say('info depth 12 multipv 1 score cp 25 upperbound pv e7e5');
    worker.say('bestmove e7e5');
    expect(await answer).toEqual({
      score: { cp: 30 },
      best: 'e7e5',
      lines: [
        { score: { cp: 30 }, moves: ['e7e5', 'g1f3', 'b8c6'] },
        { score: { cp: 10 }, moves: ['c7c5', 'g1f3'] },
      ],
    });
  });
  it('mặc định 1 đường và báo MultiPV 1', async () => {
    const { worker, sent } = fakeWorker();
    const answer = createEngine(worker).analyse([], 12);
    worker.say('uciok');
    await tick();
    expect(sent).toContain('setoption name MultiPV value 1');
    worker.say('info depth 12 score cp 20 pv e2e4 e7e5');
    worker.say('bestmove e2e4');
    const result = await answer;
    expect(result.lines).toEqual([{ score: { cp: 20 }, moves: ['e2e4', 'e7e5'] }]);
  });
});
