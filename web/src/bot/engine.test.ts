import { describe, expect, it, vi } from 'vitest';
import { createEngine, LEVELS, type UciWorker } from './engine';

function fakeWorker(autoReady = true) {
  const sent: string[] = [];
  const worker: UciWorker & { say: (line: string) => void; closed: boolean } = {
    onmessage: null,
    onerror: null,
    closed: false,
    postMessage(line: string) {
      sent.push(line);
      if (line === 'isready' && autoReady) queueMicrotask(() => this.say('readyok'));
    },
    terminate() { this.closed = true; },
    say(line: string) { this.onmessage?.({ data: line }); },
  };
  return { worker, sent };
}
const tick = () => new Promise((done) => setTimeout(done, 0));

describe('createEngine', () => {
  it('đợi Stockfish sẵn sàng ở cả hai bước trước khi tìm nước ở mức 2200', async () => {
    const { worker, sent } = fakeWorker(false);
    const answer = createEngine(worker).bestMove(['e2e4'], LEVELS.elo2200);
    await tick();
    worker.say('option name UCI_ShowWDL type check default false\nuciok');
    await tick();
    expect(sent).toEqual(['uci', 'setoption name UCI_ShowWDL value true', 'ucinewgame', 'isready']);
    worker.say('readyok');
    await tick();
    expect(sent.at(-1)).toBe('isready');
    expect(sent.some((line) => line.startsWith('position '))).toBe(false);
    worker.say('readyok');
    await tick();
    expect(sent).toEqual([
      'uci',
      'setoption name UCI_ShowWDL value true',
      'ucinewgame',
      'isready',
      'setoption name UCI_LimitStrength value true',
      'setoption name UCI_Elo value 2200',
      'setoption name Skill Level value 20',
      'setoption name MultiPV value 1',
      'isready',
      'position startpos moves e2e4',
      'go depth 14 movetime 2200',
    ]);
    worker.say('info depth 1');
    worker.say('bestmove e7e5 ponder g1f3');
    expect(await answer).toEqual({ from: 'e7', to: 'e5', promotion: undefined });
  });

  it('cấu hình sẵn mà không tìm nước; lượt đầu không cần chờ thêm isready', async () => {
    const { worker, sent } = fakeWorker();
    const engine = createEngine(worker);
    const prepared = engine.prepareBot!(LEVELS.elo1500);
    worker.say('uciok');
    await prepared;
    expect(sent).toContain('setoption name UCI_Elo value 1500');
    expect(sent.some((line) => line.startsWith('go '))).toBe(false);
    const previous = sent.length;
    const answer = engine.bestMove(['e2e4'], LEVELS.elo1500);
    await tick();
    expect(sent.slice(previous)).toEqual(['position startpos moves e2e4', 'go depth 14 movetime 2000']);
    worker.say('bestmove e7e5');
    expect(await answer).toMatchObject({ from: 'e7', to: 'e5' });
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
    expect(sent).toContain('go depth 16 movetime 3000');
    worker.say('bestmove e2e4');
    expect(await answer3600).toEqual({ from: 'e2', to: 'e4', promotion: undefined });
  });

  it('từ chối lệnh Bot d20 và vẫn cho phép trọng tài CLI d20', async () => {
    const { worker, sent } = fakeWorker();
    const engine = createEngine(worker);
    const move = engine.bestMove([], LEVELS.elo3600, undefined, undefined, 'go depth 20 movetime 7500');
    worker.say('uciok');
    await tick();
    expect(sent.at(-1)).toBe('go depth 16 movetime 7500');
    worker.say('bestmove e2e4');
    await move;
    const bench = engine.bestMove([], LEVELS.elo2200, undefined, undefined, 'go nodes 8000');
    await tick();
    expect(sent.at(-1)).toBe('go depth 14 nodes 8000');
    worker.say('bestmove e2e4');
    await bench;
    const judge = engine.analyse([], 20);
    await tick();
    expect(sent.at(-1)).toBe('go depth 20');
    worker.say('info depth 20 score cp 25 pv e2e4');
    worker.say('bestmove e2e4');
    expect((await judge).depth).toBe(20);
  });

  it('cho Bot d15 ở thế khó và giữ trần d16 cho mọi lệnh phân tích web', async () => {
    const { worker, sent } = fakeWorker();
    const engine = createEngine(worker, { maxAnalysisDepth: 16 });
    worker.say('uciok');
    for (const [override, command] of [
      ['go depth 15 movetime 7500', 'go depth 15 movetime 7500'],
      ['go depth 18 movetime 7500', 'go depth 14 movetime 7500'],
      ['go movetime 1000', 'go depth 14 movetime 1000'],
      ['go infinite', 'go depth 14 movetime 2200'],
    ]) {
      const bot = engine.bestMove([], LEVELS.elo2200, undefined, undefined, override);
      await tick();
      expect(sent.at(-1)).toBe(command);
      worker.say('bestmove e2e4');
      await bot;
    }

    for (const [depth, limits, command] of [
      [14, {}, 'go depth 14'],
      [17, { nodes: 8_000 }, 'go depth 16 nodes 8000'],
      [20, { movetime: 200 }, 'go depth 16 movetime 200'],
      [24, {}, 'go depth 16'],
      [NaN, {}, 'go depth 16'],
    ] as const) {
      const review = engine.analyse([], depth, 1, undefined, limits);
      await tick();
      expect(sent.at(-1)).toBe(command);
      const target = command.includes('depth 14') ? 14 : 16;
      worker.say(`info depth ${target} score cp 25 pv e2e4`);
      worker.say('bestmove e2e4');
      expect((await review).depth).toBe(target);
    }
  });

  it('mức Elo thấp chọn nước phụ hợp lý theo MultiPV và trọng số', async () => {
    const { worker, sent } = fakeWorker();
    const answer = createEngine(worker).bestMove([], LEVELS.elo400, undefined, () => 0.8);
    worker.say('uciok');
    await tick();
    expect(sent).toContain(`setoption name MultiPV value ${LEVELS.elo400.multipv}`);
    worker.say('info depth 1 multipv 1 score cp 40 pv e2e4');
    worker.say('info depth 1 multipv 2 score cp -10 pv d2d4');
    worker.say(`info depth 1 multipv 3 score cp ${39 - LEVELS.elo400.maxCpLoss} pv f2f3`);
    worker.say('bestmove e2e4');
    expect(await answer).toEqual({ from: 'd2', to: 'd4', promotion: undefined, score: { cp: -10 }, depth: 1 });
  });

  it('phát điểm hợp lệ nhưng không gán PV tốt nhất cho nước khác do giới hạn Elo', async () => {
    const { worker, sent } = fakeWorker();
    const onProgress = vi.fn();
    const answer = createEngine(worker).bestMove([], LEVELS.elo1200, undefined, undefined, undefined, { onProgress });
    worker.say('option name UCI_Elo type spin default 1400 min 1400 max 2850');
    worker.say('uciok');
    await tick();
    expect(sent).toContain('setoption name UCI_Elo value 1400');
    worker.say('info depth 8 score cp 42 pv e2e4');
    worker.say('info depth 9 score cp 300 upperbound pv d2d4');
    worker.say('bestmove d2d4');
    expect(onProgress).toHaveBeenCalledTimes(1);
    expect(onProgress).toHaveBeenCalledWith(expect.objectContaining({ best: 'e2e4', depth: 8, score: { cp: 42 } }));
    expect((await answer).score).toBeUndefined();
  });

  it('huỷ lượt trong khi chờ WASM không được tìm kiếm muộn', async () => {
    const { worker, sent } = fakeWorker();
    const controller = new AbortController();
    const answer = createEngine(worker).bestMove([], LEVELS.elo800, undefined, undefined, undefined, { signal: controller.signal });
    controller.abort();
    worker.say('uciok');
    await expect(answer).rejects.toMatchObject({ name: 'AbortError' });
    expect(sent.some((line) => line.startsWith('go '))).toBe(false);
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

  it('giới hạn UCI_Elo theo giá trị Stockfish 19 hỗ trợ và chờ reset trước ván mới', async () => {
    const { worker, sent } = fakeWorker();
    const engine = createEngine(worker);
    worker.say('uciok');
    await engine.newGame?.();
    const answer = engine.bestMove([], { ...LEVELS.elo2200, uciElo: 3500 });
    await tick();
    expect(sent.filter((command) => command === 'ucinewgame')).toHaveLength(2);
    expect(sent).toContain('setoption name UCI_Elo value 3190');
    worker.say('bestmove e2e4');
    await answer;
  });
});

describe('analyse', () => {
  it('không tạo điểm hoà giả nếu thiếu kết quả có độ sâu', async () => {
    const { worker } = fakeWorker();
    const answer = createEngine(worker).analyse([], 18);
    worker.say('uciok');
    await tick();
    worker.say('bestmove e2e4');
    await expect(answer).rejects.toThrow('scored depth');
  });

  it('luôn tắt UCI_LimitStrength và lấy điểm ở dòng cuối cùng', async () => {
    const { worker, sent } = fakeWorker();
    const answer = createEngine(worker).analyse(['e2e4'], 12);
    worker.say('uciok');
    await tick();
    expect(sent.slice(-6)).toEqual([
      'setoption name UCI_LimitStrength value false',
      'setoption name Skill Level value 20',
      'setoption name MultiPV value 1',
      'isready',
      'position startpos moves e2e4',
      'go depth 12',
    ]);
    worker.say('info depth 1 score cp 5 nodes 1');
    worker.say('info depth 12 score cp -31 nodes 9');
    worker.say('info depth 12 score cp -99 lowerbound nodes 9');
    worker.say('bestmove e7e5');
    expect(await answer).toEqual({ score: { cp: -31 }, best: 'e7e5', lines: [], depth: 12 });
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
      depth: 12,
      lines: [
        { score: { mate: 1 }, moves: ['e1e8'] },
        { score: { cp: 300 }, moves: ['g1f1'] },
      ],
    });
  });

  it('giữ trọn lớp MultiPV gần nhất khi dừng giữa một lớp sâu hơn', async () => {
    const { worker, sent } = fakeWorker();
    const onProgress = vi.fn();
    const answer = createEngine(worker).analyse([], 12, 2, undefined, { nodes: 8000, onProgress });
    worker.say('uciok');
    await tick();
    expect(sent.at(-1)).toBe('go nodes 8000');
    worker.say('info depth 6 multipv 1 score cp 12 wdl 30 950 20 pv e2e4');
    expect(onProgress).not.toHaveBeenCalled();
    worker.say('info depth 6 multipv 2 score cp 10 pv d2d4');
    worker.say('info depth 7 multipv 1 score cp 31 pv d2d4');
    worker.say('bestmove d2d4');
    const complete = await answer;
    expect(onProgress).toHaveBeenCalledTimes(1);
    expect(onProgress).toHaveBeenCalledWith(complete);
    expect(complete).toMatchObject({ depth: 6, best: 'e2e4', score: { cp: 12 }, wdl: [30, 950, 20] });
    expect(complete.lines.map(({ moves }) => moves[0])).toEqual(['e2e4', 'd2d4']);
  });

  it('vẫn phát tiến độ khi số nước hợp lệ ít hơn MultiPV được yêu cầu', async () => {
    const { worker, sent } = fakeWorker();
    const onProgress = vi.fn();
    const fen = '8/8/8/8/8/6k1/8/6rK w - - 0 1';
    const answer = createEngine(worker).analyse([], 12, 3, fen, { movetime: 100, onProgress });
    worker.say('uciok');
    await tick();
    expect(sent.at(-1)).toBe('go movetime 100');
    worker.say('info depth 6 multipv 1 score cp 0 pv h1g1');
    expect(onProgress).toHaveBeenCalledWith(expect.objectContaining({ depth: 6, best: 'h1g1' }));
    worker.say('bestmove h1g1');
    expect((await answer).lines).toHaveLength(1);
  });

  it('chờ bestmove cũ sau khi hủy và chỉ gửi stop cho yêu cầu đang chạy', async () => {
    const { worker, sent } = fakeWorker();
    const engine = createEngine(worker);
    const active = new AbortController();
    const queued = new AbortController();
    const first = engine.analyse([], 12, 1, undefined, { signal: active.signal });
    const skipped = engine.analyse(['e2e4'], 12, 1, undefined, { signal: queued.signal });
    const next = engine.analyse(['d2d4'], 6);
    const stopped = expect(first).rejects.toMatchObject({ name: 'AbortError' });
    const cancelled = expect(skipped).rejects.toMatchObject({ name: 'AbortError' });
    worker.say('uciok');
    await tick();
    active.abort();
    queued.abort();
    await tick();
    expect(sent.filter((line) => line === 'stop')).toHaveLength(1);
    expect(sent.filter((line) => line.startsWith('go '))).toEqual(['go depth 12']);
    worker.say('bestmove e2e4');
    await stopped;
    await cancelled;
    await tick();
    expect(sent.filter((line) => line.startsWith('position '))).toEqual(['position startpos', 'position startpos moves d2d4']);
    worker.say('info depth 6 score cp 18 pv d7d5');
    worker.say('bestmove d7d5');
    expect((await next).best).toBe('d7d5');
  });
});
