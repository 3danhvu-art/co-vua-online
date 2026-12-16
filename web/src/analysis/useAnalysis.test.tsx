// @vitest-environment jsdom
import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import { Chess } from 'chess.js';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as facts from './facts';
import { suggestedMoves } from './guide';
import { gameAccuracy } from './judge';
import viDialogue from '../i18n/dialogue/vi';
import type { AnalyseOptions, Analysis, Engine } from '../bot/engine';
import { type Book, bookKey } from './openings';
vi.mock('./facts', async (original) => {
  const actual = await original<typeof import('./facts')>();
  return { ...actual, moveFacts: vi.fn(actual.moveFacts) };
});
import { clearAnalysisCache, useAnalysis } from './useAnalysis';

beforeEach(() => clearAnalysisCache());
afterEach(cleanup);

const fake = (analyse: Engine['analyse']): Engine => ({
  analyse,
  bestMove: async () => ({ from: 'a2', to: 'a3' }),
  stop() {},
  close() {},
});
const flat = vi.fn<Engine['analyse']>(async () => ({
  depth: 18, score: { cp: 0 }, best: 'a2a3', lines: [{ score: { cp: 0 }, moves: ['a2a3'] }],
}));
const bookOf = (...sans: string[]): Book => {
  const chess = new Chess();
  const book: Book = new Map();
  for (const san of sans) {
    chess.move(san);
    book.set(bookKey(chess.fen()), { eco: 'C20', name: `Sau ${san}` });
  }
  return book;
};

describe('useAnalysis', () => {
  it('dùng đúng PV đã chốt khi đi f5, lùi và xem lại dù điểm thế tiếp theo giảm', async () => {
    const fen = 'r1bqkb1r/pp2n1p1/n1p2p2/3pp2p/4PPP1/2NP3B/PPP1N2P/R1BQK2R w KQkq - 0 1';
    const root: Analysis = {
      best: 'f4f5', depth: 18, score: { cp: -110 },
      lines: [
        { score: { cp: -110 }, moves: ['f4f5', 'd5d4', 'c3b1'] },
        { score: { cp: -120 }, moves: ['e4d5', 'e7d5'] },
        { score: { cp: -180 }, moves: ['e1g1', 'h5g4'] },
      ],
    };
    const analyse = vi.fn<Engine['analyse']>(async (played) => played.length
      ? { best: 'd5d4', depth: 18, score: { cp: 190 }, lines: [{ score: { cp: 190 }, moves: ['d5d4'] }] }
      : root);
    const newGame = vi.fn(async () => {});
    const createEngine = () => ({ ...fake(analyse), newGame });
    const options = { analyzeCurrent: true, fen, createEngine, loadBook: async () => new Map() };
    const { result, rerender, unmount } = renderHook(({ moves }: { moves: string[] }) =>
      useAnalysis(moves, true, { ...options, range: 'lastMove' }), { initialProps: { moves: [] as string[] } });
    await waitFor(() => expect(result.current.currentFinal?.depth).toBe(18));
    const before = result.current.currentFinal!;
    const suggestions = suggestedMoves(fen, before, null);
    expect(suggestions.map(({ kind }) => kind)).toEqual(['best', 'excellent', 'inaccuracy']);
    rerender({ moves: ['f5'] });
    await waitFor(() => expect(result.current.reviewed[0]).toMatchObject({ kind: 'best', drop: 0, betterLan: null }));
    expect(result.current.currentFinal?.score).toEqual({ cp: -190 });
    expect(newGame).toHaveBeenCalledTimes(1);
    expect(analyse.mock.calls.map(([played]) => played)).toEqual([[], ['f4f5']]);
    rerender({ moves: [] });
    expect(result.current.currentFinal).toBe(before);
    unmount();
    const review = renderHook(() => useAnalysis(['f5'], true, { ...options, order: 'fromStart' }));
    await waitFor(() => expect(review.result.current.reviewed[0]?.kind).toBe('best'));
    expect(analyse).toHaveBeenCalledTimes(2);
    const { evals, reviewed } = review.result.current;
    expect(gameAccuracy(evals, 'w', reviewed).w).toBe(100);
  });

  it('bật chấm nước sau thanh điểm chỉ tính thêm thế còn thiếu, HLV dùng lại cả hai', async () => {
    const analyse = vi.fn<Engine['analyse']>(flat);
    const { result, rerender } = renderHook(({ range }: { range: 'position' | 'lastMove' | 'game' }) =>
      useAnalysis(['e4', 'e5'], true, { range, createEngine: () => fake(analyse), loadBook: async () => new Map() }),
    { initialProps: { range: 'position' as 'position' | 'lastMove' | 'game' } });
    await waitFor(() => expect(result.current.currentFinal?.depth).toBe(18));
    expect(analyse.mock.calls.map(([played]) => played.length)).toEqual([2]);
    expect(result.current.reviewed[1]).toBeUndefined();
    rerender({ range: 'lastMove' });
    await waitFor(() => expect(result.current.reviewed[1]).toBeDefined());
    expect(analyse.mock.calls.map(([played]) => played.length)).toEqual([2, 1]);
    rerender({ range: 'game' });
    await waitFor(() => expect(result.current.reviewed[0]).toBeDefined());
    expect(analyse.mock.calls.map(([played]) => played.length)).toEqual([2, 1, 0]);
    expect(analyse.mock.calls.every((call) => !call[4]?.onProgress)).toBe(true);
  });

  it('fromStart hỏi máy từ thế 0, mỗi lần depth 18 và 3 đường', async () => {
    const analyse = vi.fn<Engine['analyse']>(flat);
    const moves = ['e4', 'e5', 'Nf3'];
    const { result } = renderHook(() =>
      useAnalysis(moves, true, { createEngine: () => fake(analyse), order: 'fromStart', loadBook: async () => new Map() }));
    await waitFor(() => expect(result.current.progress).toEqual({ done: 4, total: 4 }));
    expect(analyse.mock.calls.map(([played]) => played.length)).toEqual([0, 1, 2, 3]);
    expect(analyse.mock.calls.every(([, depth, pv]) => depth === 18 && pv === 3)).toBe(true);
  });

  it('nước đầu có trong sách thì là book', async () => {
    const moves = ['e4', 'e5'];
    const analyse = vi.fn<Engine['analyse']>(flat);
    const { result } = renderHook(() =>
      useAnalysis(moves, true, { createEngine: () => fake(analyse), order: 'fromStart', loadBook: async () => bookOf('e4') }));
    await waitFor(() => expect(result.current.reviewed[1]).toBeDefined());
    expect(analyse.mock.calls.map(([played]) => played.length)).toEqual([1, 2]);
    expect(result.current.progress).toEqual({ done: 3, total: 3 });
    expect(result.current.evals[0]).toBeUndefined();
    await waitFor(() => expect(result.current.reviewed[0]?.kind).toBe('book'));
    expect(result.current.opening?.name).toBe('Sau e4');
    expect(result.current.reviewed[0]?.main).toContain('Sau e4');
    expect(result.current.reviewed[1]?.kind).not.toBe('book');
  });

  it('đợi sách, gắn nhãn ngay và không tạo worker khi toàn bộ ván theo sách', async () => {
    const moves = ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4'];
    const createEngine = vi.fn(() => fake(flat));
    let resolveBook!: (book: Book) => void;
    const pending = new Promise<Book>((resolve) => { resolveBook = resolve; });
    const { result } = renderHook(() => useAnalysis(moves, true, { createEngine, loadBook: () => pending }));
    expect(createEngine).not.toHaveBeenCalled();
    await act(async () => resolveBook(bookOf(...moves)));
    expect(result.current.reviewed.map((r) => r?.kind)).toEqual(moves.map(() => 'book'));
    expect(result.current.progress).toEqual({ done: 6, total: 6 });
    expect(result.current.evals.every((entry) => !entry)).toBe(true);
    expect(createEngine).not.toHaveBeenCalled();
  });

  it('chiếu hết có trong sách vẫn là chiếu hết mà không cần máy', async () => {
    const moves = 'f3 e5 g4 Qh4#'.split(' ');
    const createEngine = vi.fn(() => fake(flat));
    const { result } = renderHook(() => useAnalysis(moves, true, { createEngine, loadBook: async () => bookOf(...moves) }));
    await waitFor(() => expect(result.current.reviewed[3]?.main).toBe('Chiếu hết!'));
    expect(result.current.reviewed[3]?.kind).toBe('best');
    await waitFor(() => expect(result.current.evals[4]?.score).toEqual({ mate: -1 }));
    expect(createEngine).not.toHaveBeenCalled();
  });

  it('HLV chờ hết lượt bot để lấy gợi ý chỉ cho thế sách hiện tại', async () => {
    const moves = ['e4', 'e5'];
    const analyse = vi.fn<Engine['analyse']>(flat);
    const { result, rerender } = renderHook(({ paused }) => useAnalysis(moves, true, {
      createEngine: () => fake(analyse), loadBook: async () => bookOf(...moves), paused, analyzeCurrent: true,
    }), { initialProps: { paused: true } });
    await waitFor(() => expect(result.current.reviewed[1]?.kind).toBe('book'));
    expect(analyse).not.toHaveBeenCalled();
    rerender({ paused: false });
    await waitFor(() => expect(result.current.evals[2]).toBeDefined());
    expect(analyse.mock.calls.map(([played, depth]) => [played.length, depth])).toEqual([[2, 18]]);
  });

  it('không chấm hoặc lưu kết quả bị ngắt ở độ sâu của bot; thử lại cùng độ sâu đã chọn', async () => {
    const analyse = vi.fn<Engine['analyse']>()
      .mockResolvedValueOnce({ score: { cp: 800 }, best: 'b2b3', lines: [], depth: 15 })
      .mockResolvedValue({ score: { cp: 0 }, best: 'e2e4', lines: [], depth: 18 });
    const { result } = renderHook(() => useAnalysis(['e4'], true, {
      createEngine: () => fake(analyse), loadBook: async () => new Map(), order: 'fromStart',
    }));
    await waitFor(() => expect(result.current.failed).toBe(true));
    expect(result.current.evals[0]).toBeUndefined();
    expect(result.current.reviewed[0]).toBeUndefined();
    act(() => result.current.retry());
    await waitFor(() => expect(result.current.reviewed[0]?.kind).toBe('best'));
    expect(analyse.mock.calls.map(([played, depth]) => [played.length, depth])).toEqual([[0, 18], [0, 18], [1, 18]]);
  });

  it('không tải được sách thì không có book và không báo lỗi máy', async () => {
    const moves = ['e4', 'e5'];
    const { result } = renderHook(() =>
      useAnalysis(moves, true, { createEngine: () => fake(flat), loadBook: async () => { throw new Error('404'); } }));
    await waitFor(() => expect(result.current.reviewed[0]).toBeDefined());
    expect(result.current.reviewed.some((r) => r?.kind === 'book')).toBe(false);
    expect(result.current.failed).toBe(false);
    expect(result.current.opening).toBeNull();
  });

  it('chiếu hết được giải thích', async () => {
    const moves = 'f3 e5 g4 Qh4#'.split(' ');
    const analyse = vi.fn<Engine['analyse']>(async (played) => ({
      depth: 18, score: played.length === 3 ? { mate: 1 } : { cp: 0 }, best: 'd8h4', lines: [],
    }));
    const { result } = renderHook(() =>
      useAnalysis(moves, true, { createEngine: () => fake(analyse), loadBook: async () => new Map() }));
    await waitFor(() => expect(result.current.reviewed[3]).toBeDefined());
    expect(result.current.reviewed[3]?.main).toBe('Chiếu hết!');
  });

  it('đường đi có phong cấp thì betterLine là SAN', async () => {
    const moves = 'h4 g5 hxg5 h6 gxh6 Nc6 h7 Na5 a3'.split(' ');
    const analyse = vi.fn<Engine['analyse']>(async (played) =>
      played.length === 8
        ? { depth: 18, score: { cp: 900 }, best: 'h7g8q', lines: [{ score: { cp: 900 }, moves: ['h7g8q'] }, { score: { cp: 100 }, moves: ['a2a3'] }] }
        : { depth: 18, score: { cp: 0 }, best: null, lines: [] });
    const { result } = renderHook(() =>
      useAnalysis(moves, true, { createEngine: () => fake(analyse), order: 'fromStart', loadBook: async () => new Map() }));
    await waitFor(() => expect(result.current.reviewed[8]).toBeDefined());
    expect(result.current.reviewed[8]?.betterLan).toBe('h7g8q');
    expect(result.current.reviewed[8]?.betterLine[0]).toBe('hxg8=Q');
  });

  it('mỗi nước chỉ tính một lần dù render lại nhiều lần', async () => {
    const spy = vi.mocked(facts.moveFacts);
    spy.mockClear();
    const moves = ['e4', 'e5', 'Nf3'];
    const { result, rerender } = renderHook(() =>
      useAnalysis(moves, true, { createEngine: () => fake(flat), order: 'fromStart', loadBook: async () => new Map() }));
    await waitFor(() => expect(result.current.reviewed.every(Boolean)).toBe(true));
    for (let i = 0; i < 5; i++) rerender();
    expect(spy).toHaveBeenCalledTimes(3);
  });

  it('máy trả nước không hợp lệ thì không văng lỗi', async () => {
    const moves = ['e4', 'e5'];
    const analyse = vi.fn<Engine['analyse']>(async () => ({
      depth: 18, score: { cp: 0 }, best: 'z9z9', lines: [{ score: { cp: 0 }, moves: ['z9z9'] }],
    }));
    const { result } = renderHook(() =>
      useAnalysis(moves, true, { createEngine: () => fake(analyse), order: 'fromStart', loadBook: async () => new Map() }));
    await waitFor(() => expect(result.current.progress.done).toBe(3));
    expect(result.current.failed).toBe(false);
    expect(result.current.reviewed).toHaveLength(2);
  });

  it('tính nhận xét một nước bị lỗi thì nước đó không có nhận xét, nước khác vẫn có', async () => {
    vi.mocked(facts.moveFacts).mockImplementationOnce(() => { throw new Error('boom'); });
    const moves = ['e4', 'e5'];
    const { result } = renderHook(() =>
      useAnalysis(moves, true, { createEngine: () => fake(flat), order: 'fromStart', loadBook: async () => new Map() }));
    await waitFor(() => expect(result.current.progress.done).toBe(3));
    await waitFor(() => expect(result.current.reviewed[1]).toBeDefined());
    expect(result.current.reviewed[0]).toBeUndefined();
  });

  it('hook thứ hai trên cùng ván không hỏi lại máy', async () => {
    const moves = ['e4', 'e5', 'Nf3'];
    const flatImpl: Engine['analyse'] = async () => ({
      depth: 18, score: { cp: 0 }, best: 'a2a3', lines: [{ score: { cp: 0 }, moves: ['a2a3'] }],
    });
    const first = vi.fn(flatImpl);
    const one = renderHook(() =>
      useAnalysis(moves, true, { createEngine: () => fake(first), order: 'fromStart', loadBook: async () => new Map() }));
    await waitFor(() => expect(one.result.current.progress.done).toBe(4));
    one.unmount();
    const second = vi.fn(flatImpl);
    const create = vi.fn(() => fake(second));
    const two = renderHook(() =>
      useAnalysis([...moves, 'Nc6'], true, { createEngine: create, order: 'fromStart', loadBook: async () => new Map() }));
    await waitFor(() => expect(two.result.current.progress.done).toBe(5));
    expect(second.mock.calls.map(([played]) => played.length)).toEqual([4]);
    expect(create).toHaveBeenCalledTimes(1);
  });

  it('tắt enabled thì đóng máy', async () => {
    const close = vi.fn();
    const engine = { ...fake(flat), close };
    const { result, rerender } = renderHook(({ on }) =>
      useAnalysis(['e4'], on, { createEngine: () => engine, loadBook: async () => new Map() }), { initialProps: { on: true } });
    await waitFor(() => expect(result.current.progress.done).toBe(2));
    expect(close).not.toHaveBeenCalled();
    rerender({ on: false });
    expect(close).toHaveBeenCalledTimes(1);
  });

  it('đóng máy khi unmount', async () => {
    const close = vi.fn();
    const engine = { ...fake(flat), close };
    const { result, unmount } = renderHook(() =>
      useAnalysis(['d4'], true, { createEngine: () => engine, loadBook: async () => new Map() }));
    await waitFor(() => expect(result.current.progress.done).toBe(2));
    unmount();
    expect(close).toHaveBeenCalledTimes(1);
  });

  it.each([{ range: 'lastMove' as const }, { analyzeCurrent: true }])('giới hạn cập nhật tạm và luôn chấm ngay khi có kết quả cuối %o', async (mode) => {
    const initial: Analysis = { score: { cp: 0 }, best: 'e2e4', lines: [], depth: 18 };
    let pending: { onProgress: NonNullable<AnalyseOptions['onProgress']>; resolve: (value: Analysis) => void } | undefined;
    const engine = fake(async (played, _depth, _count, _fen, options) => {
      if (!played.length) return initial;
      return new Promise((resolve) => { pending = { onProgress: options!.onProgress!, resolve }; });
    });
    const { result } = renderHook(() => useAnalysis(['a3'], true, {
      createEngine: () => engine, previewLines: true, ...mode, order: 'fromStart', loadBook: async () => new Map(),
    }));
    await waitFor(() => expect(result.current.progress.done).toBe(1));
    const now = vi.spyOn(performance, 'now').mockReturnValue(10);
    try {
      act(() => pending!.onProgress({ score: { cp: 0 }, best: 'e7e5', lines: [], depth: 6, wdl: [20, 970, 10] }));
      expect(result.current.evals[1]).toBeUndefined();
      expect(result.current.meterEvals[1]).toBeUndefined();
      expect(result.current.previewEval).toMatchObject({ depth: 6, wdl: [10, 970, 20] });
      now.mockReturnValue(50);
      act(() => pending!.onProgress({ score: { cp: 70 }, best: 'e7e5', lines: [], depth: 10 }));
      expect(result.current.previewEval?.depth).toBe(6);
      now.mockReturnValue(210);
      act(() => pending!.onProgress({ score: { cp: 50 }, best: 'e7e5', lines: [], depth: 18 }));
      expect(result.current.previewEval?.depth).toBe(18);
    } finally {
      now.mockRestore();
    }
    expect(result.current.meterEvals[1]).toBeUndefined();
    expect(result.current.reviewed[0]).toBeUndefined();
    expect(result.current.progress.done).toBe(1);
    await act(async () => {
      pending!.resolve({ score: { cp: 400 }, best: 'e7e5', lines: [], depth: 18 });
    });
    expect(result.current.evals[1]).toMatchObject({ score: { cp: -400 }, depth: 18 });
    expect(result.current.reviewed[0]?.kind).toBe('blunder');
    expect(result.current.progress.done).toBe(2);
  });

  it('đổi độ sâu hủy phân tích cũ, tách bộ nhớ và dùng lại d19 cho Review', async () => {
    let finish!: (result: Analysis) => void;
    const old = new Promise<Analysis>((resolve) => { finish = resolve; });
    const analyse = vi.fn<Engine['analyse']>(async (_moves, depth) => ({
      score: { cp: depth }, best: 'e1d1', depth, lines: [],
    })).mockImplementationOnce(async () => old);
    const options = {
      fen: '4r1k1/8/8/8/8/8/8/4K3 w - - 0 1',
      selectableDepth: true, analyzeCurrent: true, createEngine: () => fake(analyse), loadBook: async () => new Map(),
    };
    try {
      const { result, unmount } = renderHook(() => useAnalysis([], true, options));
      await waitFor(() => expect(analyse).toHaveBeenCalledTimes(1));
      act(() => result.current.changeDepth(18));
      await waitFor(() => expect(result.current.currentFinal?.depth).toBe(18));
      expect(analyse.mock.calls[0][4]?.signal?.aborted).toBe(true);
      await act(async () => finish({ score: { cp: 20 }, best: 'e1f1', depth: 19, lines: [] }));
      expect(result.current.currentFinal?.best).toBe('e1d1');
      act(() => result.current.changeDepth(19));
      await waitFor(() => expect(result.current.currentFinal?.depth).toBe(19));
      act(() => result.current.changeDepth(18));
      expect(result.current.currentFinal?.depth).toBe(18);
      unmount();
      const review = renderHook(() => useAnalysis([], true, { ...options, selectableDepth: false, order: 'fromStart' }));
      await waitFor(() => expect(review.result.current.currentFinal?.depth).toBe(19));
      expect(analyse.mock.calls.map(([, depth]) => depth)).toEqual([19, 18, 19]);
    } finally {
      localStorage.removeItem('co-vua:basic-analysis-depth');
      localStorage.removeItem('co-vua:analysis-depth-v2');
    }
  });

  it('tự chọn độ sâu từng thế trong ván và chỉ chấm khi đủ độ sâu', async () => {
    const analyse = vi.fn<Engine['analyse']>(async (played, depth) => ({
      depth, score: { cp: 0 }, best: played.length ? 'e8e1' : 'e1d2', lines: [],
    }));
    const { result } = renderHook(() => useAnalysis(['Kd2'], true, {
      fen: '4r1k1/8/8/8/8/8/8/4K3 w - - 0 1', order: 'fromStart',
      createEngine: () => fake(analyse), loadBook: async () => new Map(),
    }));
    await waitFor(() => expect(result.current.reviewed[0]?.kind).toBe('best'));
    expect(result.current.meterEvals.map((item) => item?.depth)).toEqual([19, 18]);
    expect(analyse.mock.calls.map(([, depth]) => depth)).toEqual([19, 18]);
  });

  it('không nhận mức 18 khi thế bí yêu cầu 19', async () => {
    const { result } = renderHook(() => useAnalysis([], true, {
      fen: '4r1k1/8/8/8/8/8/8/4K3 w - - 0 1', analyzeCurrent: true,
      createEngine: () => fake(flat), loadBook: async () => new Map(),
    }));
    await waitFor(() => expect(result.current.failed).toBe(true));
    expect(result.current.currentFinal).toBeUndefined();
    expect(result.current.meterEvals[0]).toBeUndefined();
  });

  it('trần 14 và 16 là mức cố định, kể cả ở thế ít lựa chọn', async () => {
    const analyse = vi.fn<Engine['analyse']>(async (_moves, depth) => ({ score: { cp: 0 }, best: 'e1d1', depth, lines: [] }));
    try {
      const { result } = renderHook(() => useAnalysis([], true, {
        fen: '4r1k1/8/8/8/8/8/8/4K3 w - - 0 1',
        selectableDepth: true, analyzeCurrent: true, createEngine: () => fake(analyse), loadBook: async () => new Map(),
      }));
      act(() => result.current.changeDepth(14));
      await waitFor(() => expect(result.current.currentFinal?.depth).toBe(14));
      act(() => result.current.changeDepth(16));
      await waitFor(() => expect(result.current.currentFinal?.depth).toBe(16));
      expect(result.current.depthLimit).toBe(16);
      expect(localStorage.getItem('co-vua:analysis-depth-v2')).toBe('16');
    } finally {
      localStorage.removeItem('co-vua:analysis-depth-v2');
    }
  });

  it('không tính lại thế thường khi đổi trần từ 19 xuống 18', async () => {
    const analyse = vi.fn<Engine['analyse']>(flat);
    try {
      const { result } = renderHook(() => useAnalysis([], true, {
        selectableDepth: true, analyzeCurrent: true, createEngine: () => fake(analyse), loadBook: async () => new Map(),
      }));
      await waitFor(() => expect(result.current.currentFinal?.depth).toBe(18));
      act(() => result.current.changeDepth(18));
      expect(result.current.currentFinal?.depth).toBe(18);
      expect(analyse).toHaveBeenCalledOnce();
    } finally {
      localStorage.removeItem('co-vua:basic-analysis-depth');
      localStorage.removeItem('co-vua:analysis-depth-v2');
    }
  });

  it('chỉ xem thanh điểm vẫn nhận biết nước chiếu hết thật mà không tìm kiếm ở thế kết thúc', async () => {
    try {
      localStorage.setItem('co-vua:basic-analysis-depth', '14');
      const createEngine = vi.fn(() => fake(flat));
      const { result } = renderHook(() => useAnalysis(['f3', 'e5', 'g4', 'Qh4#'], true, {
        selectableDepth: true, analyzeCurrent: true, range: 'position',
        createEngine, loadBook: async () => new Map(),
      }));
      await waitFor(() => expect(result.current.currentFinal?.terminal).toBe(true));
      expect(result.current.reviewed[3]?.kind).toBe('best');
      expect(createEngine).not.toHaveBeenCalled();
    } finally {
      localStorage.removeItem('co-vua:basic-analysis-depth');
      localStorage.removeItem('co-vua:analysis-depth-v2');
    }
  });

  it.each([15, 17, undefined])('không lưu kết quả thiếu độ sâu (%s/18), cho phép thử lại', async (depth) => {
    const shallow = { score: { cp: 20 }, best: 'e2e4', depth, lines: [{ score: { cp: 20 }, moves: ['e2e4'] }] };
    const final = { score: { cp: 30 }, best: 'd2d4', depth: 18, lines: [{ score: { cp: 30 }, moves: ['d2d4'] }] };
    const analyse = vi.fn<Engine['analyse']>().mockResolvedValueOnce(shallow).mockResolvedValue(final);
    const { result } = renderHook(() => useAnalysis([], true, {
      createEngine: () => fake(analyse), range: 'lastMove', analyzeCurrent: true, loadBook: async () => new Map(),
    }));
    await waitFor(() => expect(result.current.failed).toBe(true));
    expect(result.current.currentFinal).toBeUndefined();
    expect(result.current.progress.done).toBe(0);
    act(() => result.current.retry());
    await waitFor(() => expect(result.current.currentFinal?.best).toBe('d2d4'));
    expect(result.current.failed).toBe(false);
    expect(analyse).toHaveBeenCalledTimes(2);
  });

  it('huỷ tìm kiếm cũ và bỏ qua kết quả về trễ khi chuyển nước đi', async () => {
    const initial: Analysis = { depth: 18, score: { cp: 0 }, best: 'e2e4', lines: [] };
    let obsolete: { options: AnalyseOptions; resolve: (value: Analysis) => void } | undefined;
    const engine = fake(async (played, _depth, _count, _fen, options) => {
      if (played.at(-1) !== 'a2a3') return initial;
      return new Promise((resolve) => { obsolete = { options: options!, resolve }; });
    });
    const { result, rerender } = renderHook(({ moves }) => useAnalysis(moves, true, {
      createEngine: () => engine, previewLines: true, range: 'lastMove', loadBook: async () => new Map(),
    }), { initialProps: { moves: ['a3'] } });
    await waitFor(() => expect(obsolete).toBeDefined());
    rerender({ moves: ['e4'] });
    expect(obsolete!.options.signal?.aborted).toBe(true);
    await act(async () => {
      obsolete!.options.onProgress?.({ ...initial, depth: 6, score: { cp: 130 } });
      obsolete!.resolve({ ...initial, score: { cp: 200 } });
    });
    await waitFor(() => expect(result.current.progress.done).toBe(2));
    expect(result.current.evals[1]?.score).toEqual({ cp: 0 });
    expect(result.current.failed).toBe(false);
  });
});

it('keeps a quiet remark stable and resets the streak when a stronger move interrupts it', async () => {
  const moves = 'e4 e5 Nf3 Nc6 Bc4 Nf6 d3 d6 O-O'.split(' ');
  const { result, rerender } = renderHook(() => useAnalysis(moves, true, {
    createEngine: () => fake(async (played) => ({
      depth: 18, score: { cp: 20 },
      best: played.length === 4 ? 'f1c4' : null,
      lines: [],
    })),
    order: 'fromStart',
    loadBook: async () => new Map(),
  }));
  await waitFor(() => expect(result.current.reviewed.every(Boolean)).toBe(true));
  const notes = result.current.reviewed.map((entry) => entry?.dialogue);
  expect(result.current.reviewed.map((entry) => entry?.kind)).toEqual([
    'good', 'good', 'good', 'good', 'best', 'good', 'good', 'good', 'good',
  ]);
  expect(notes[2]).toBeDefined();
  expect(viDialogue.quiet).toContain(notes[3]);
  expect(viDialogue.good).toContain(notes[5]);
  expect(viDialogue.quiet).toContain(notes[8]);
  rerender();
  expect(result.current.reviewed.map((entry) => entry?.dialogue)).toEqual(notes);
});
