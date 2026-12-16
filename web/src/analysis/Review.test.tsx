// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { Chess } from 'chess.js';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ChessboardOptions } from 'react-chessboard';
import type { Engine } from '../bot/engine';
import { bookKey } from './openings';
import Review from './Review';
import { EvalBar } from './parts';
import { clearAnalysisCache } from './useAnalysis';

beforeEach(() => clearAnalysisCache());

let board: ChessboardOptions;
vi.mock('react-chessboard', () => ({
  Chessboard: ({ options }: { options: ChessboardOptions }) => {
    board = options;
    return null;
  },
}));
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const engine = (analyse: Engine['analyse']): Engine => ({
  analyse,
  bestMove: async () => ({ from: 'a2', to: 'a3' }),
  stop() {},
  close() {},
});
const MATE = 'f3 e5 g4 Qh4#'.split(' ');
const fen = (moves: string[]) => {
  const chess = new Chess();
  for (const san of moves) chess.move(san);
  return chess.fen();
};
const loadBook = async () => new Map();
// Sau f3 e5, trắng có e4 tốt hơn g4; sau g4 đen chiếu hết được.
const mateAnalyse = () =>
  vi.fn<Engine['analyse']>(async (played) => {
    if (played.length === 3) return { depth: 18, score: { mate: 1 }, best: 'd8h4', lines: [] };
    if (played.length === 2)
      return { depth: 18, score: { cp: 0 }, best: 'e2e4', lines: [{ score: { cp: 0 }, moves: ['e2e4', 'd7d5'] }] };
    return { depth: 18, score: { cp: 0 }, best: null, lines: [] };
  });
const renderMate = () =>
  render(<Review moves={MATE} orientation="white" createEngine={() => engine(mateAnalyse())} loadBook={loadBook} />);
const openBlunder = async () => {
  renderMate();
  fireEvent.click(await screen.findByRole('button', { name: 'Sai lầm nghiêm trọng của Trắng: 1' }));
};
const status = () => screen.getByRole('status').textContent;

describe('Review', () => {
  it('retains a custom starting position, Black move numbers and per-side accuracy', async () => {
    const start = 'r3k3/8/8/8/8/8/8/4K2R b - - 0 27';
    const analyse = vi.fn<Engine['analyse']>(async (played) => played.length
      ? { depth: 18, score: { cp: 0 }, best: null, lines: [] }
      : { depth: 18, score: { cp: 0 }, best: 'a8a7', lines: [{ score: { cp: 0 }, moves: ['a8a7'] }] });
    const { container } = render(<Review fen={start} moves={['Ra7']} orientation="white" createEngine={() => engine(analyse)} loadBook={loadBook} />);

    // Wait for the asynchronous book lookup and scoring before querying the completed table.
    await waitFor(() => expect(container.querySelector('[role="progressbar"]')).toBeNull());
    const blackBest = screen.getByRole('button', { name: 'Tốt nhất của Đen: 1' });
    expect(screen.getByRole('button', { name: 'Tốt nhất của Trắng: 0' })).toBeTruthy();
    const sides = [...container.querySelectorAll('.wcr-accuracy-side')].map((side) => side.textContent);
    expect(sides).toEqual(['Trắng—', 'Đen100%']);
    fireEvent.click(blackBest);
    expect(analyse.mock.calls.every((args) => args[3] === start)).toBe(true);
    expect(status()).toBe('27… Ra7');
    const chess = new Chess(start);
    chess.move('Ra7');
    expect(board.position).toBe(chess.fen());
    const list = screen.getByRole('tab', { name: /Các nước đã đi/ });
    fireEvent.click(list);
    expect(container.querySelector('.move-list li')?.children.item(1)?.textContent).toBe('');
    expect(container.querySelector('.move-list li')?.children.item(2)?.textContent).toBe('Ra7');
  });

  it('mở ra là màn tóm tắt; bấm ô đếm thì nhảy tới nước đó', async () => {
    renderMate();
    expect(screen.getByRole('progressbar').textContent).toContain('Đang phân tích');
    await waitFor(() => expect(screen.queryByRole('progressbar')).toBeNull());
    const cell = screen.getByRole('button', { name: 'Sai lầm nghiêm trọng của Trắng: 1' });
    expect((screen.getByRole('button', { name: 'Sai lầm của Đen: 0' }) as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByText('Sách khai cuộc: lichess-org/chess-openings (CC0)')).toBeTruthy();
    fireEvent.click(cell);
    expect(status()).toBe('2. g4');
    const verdict = within(screen.getByRole('heading', { name: 'Đánh giá nước đi' }).parentElement!);
    expect(verdict.getByText('g4')).toBeTruthy();
    expect(verdict.getByText('Sai lầm nghiêm trọng')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '← Tóm tắt' }));
    expect(screen.getByRole('button', { name: 'Xem lại' })).toBeTruthy();
  });
  it('tắt được mũi tên gợi ý và nhớ lựa chọn', async () => {
    try {
      await openBlunder();
      expect(document.querySelector('[data-arrow="e2-e4"]')).toBeTruthy();
      fireEvent.click(screen.getByRole('switch', { name: 'Hiện mũi tên gợi ý' }));
      expect(document.querySelector('[data-arrow="e2-e4"]')).toBeNull();
      expect(localStorage.getItem('co-vua:analysis-arrows')).toBe('0');
    } finally {
      localStorage.removeItem('co-vua:analysis-arrows');
    }
  });
  it('mũi tên xanh chỉ nước tốt hơn, dấu nằm trên ô đích', async () => {
    await openBlunder();
    expect(document.querySelector('[data-arrow="e2-e4"] line')?.getAttribute('stroke')).toBe('#4c9f50');
    const mark = render(<>{board.squareRenderer!({ square: 'g4', children: null, piece: null })}</>);
    const badge = mark.getByRole('img', { name: 'Sai lầm nghiêm trọng' });
    expect(badge.querySelector('[data-kind=blunder] img')?.getAttribute('src')).toBe('/art/analysis/blunder.png');
  });
  it('Xem đường đi chạy từng nước rồi trả về khi dừng hoặc chuyển nước', async () => {
    await openBlunder();
    await waitFor(() => expect(screen.getByRole('button', { name: 'Xem đường đi' })).toBeTruthy());
    vi.useFakeTimers();
    fireEvent.click(screen.getByRole('button', { name: 'Xem đường đi' }));
    expect(board.position).toBe(fen(['f3', 'e5']));
    act(() => void vi.advanceTimersByTime(600));
    expect(board.position).toBe(fen(['f3', 'e5', 'e4']));
    fireEvent.click(screen.getByRole('button', { name: 'Nước sau' }));
    expect(board.position).toBe(fen(MATE));
    act(() => void vi.advanceTimersByTime(2000));
    expect(board.position).toBe(fen(MATE));
    expect(screen.queryByRole('button', { name: 'Dừng' })).toBeNull();
  });
  it('Dừng trả bàn cờ về nước đang xem (sau nước 3)', async () => {
    await openBlunder();
    vi.useFakeTimers();
    fireEvent.click(screen.getByRole('button', { name: 'Xem đường đi' }));
    fireEvent.click(screen.getByRole('button', { name: 'Dừng' }));
    expect(board.position).toBe(fen(MATE.slice(0, 3)));
  });
  it('chưa phân tích xong thì nước đó đang phân tích và chưa có đường đi', () => {
    render(<Review moves={MATE} orientation="white" createEngine={() => engine(() => new Promise(() => {}))} loadBook={loadBook} />);
    fireEvent.click(screen.getByRole('button', { name: 'Xem lại' }));
    expect(screen.getByText('f3: đang phân tích…')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Xem đường đi' })).toBeNull();
  });
  it('phím mũi tên lùi/tiến, bỏ qua khi đang gõ chữ', async () => {
    await openBlunder();
    fireEvent.keyDown(window, { key: 'ArrowLeft' });
    expect(status()).toBe('1… e5');
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    expect(status()).toBe('2. g4');
    const input = document.body.appendChild(document.createElement('input'));
    fireEvent.keyDown(input, { key: 'ArrowLeft' });
    expect(status()).toBe('2. g4');
    input.remove();
  });
  it('danh sách nước: bấm để nhảy tới', async () => {
    await openBlunder();
    fireEvent.click(screen.getByRole('tab', { name: 'Các nước đã đi' }));
    fireEvent.click(screen.getByRole('button', { name: /^f3/ }));
    expect(status()).toBe('1. f3');
  });
  it('máy lỗi thì cho thử lại', async () => {
    const analyse = vi.fn<Engine['analyse']>().mockRejectedValueOnce(new Error('x')).mockResolvedValue({ depth: 18, score: { cp: 0 }, best: null, lines: [] });
    render(<Review moves={['e4']} orientation="white" createEngine={() => engine(analyse)} loadBook={loadBook} />);
    fireEvent.click(await screen.findByRole('button', { name: 'Thử lại' }));
    await waitFor(() => expect(screen.queryByRole('progressbar')).toBeNull());
  });

  it('bảng tóm tắt có tiêu đề cột Trắng và Đen', () => {
    renderMate();
    expect(screen.getByRole('columnheader', { name: 'Trắng' })).toBeTruthy();
    expect(screen.getByRole('columnheader', { name: 'Đen' })).toBeTruthy();
  });
  it('xem lại ván theo sách mà không cần Stockfish hay điểm giả', async () => {
    const book = new Map([[bookKey(fen(['e4'])), { eco: 'B00', name: 'Sau e4' }]]);
    const createEngine = vi.fn(() => engine(mateAnalyse()));
    const { container } = render(<Review moves={['e4']} orientation="white" createEngine={createEngine} loadBook={async () => book} />);
    await waitFor(() => expect(screen.queryByRole('progressbar')).toBeNull());
    expect([...container.querySelectorAll('.wcr-accuracy-side strong')].map((side) => side.textContent)).toEqual(['—', '—']);
    fireEvent.click(screen.getByRole('button', { name: 'Theo sách của Trắng: 1' }));
    expect(screen.getByRole('meter').getAttribute('aria-valuetext')).toBe('Theo sách');
    expect(createEngine).not.toHaveBeenCalled();
  });
  it('nước không có câu "Tốt hơn" thì không có nút Xem đường đi', async () => {
    const book = new Map([[bookKey(fen(['e4'])), { eco: 'B00', name: 'Sau e4' }]]);
    const analyse = vi.fn<Engine['analyse']>(async (played) =>
      played.length === 0
        ? { depth: 18, score: { cp: 0 }, best: 'd2d4', lines: [{ score: { cp: 0 }, moves: ['d2d4', 'd7d5'] }] }
        : { depth: 18, score: { cp: 0 }, best: null, lines: [] });
    render(<Review moves={['e4', 'e5']} orientation="white" createEngine={() => engine(analyse)} loadBook={async () => book} />);
    await waitFor(() => expect(screen.queryByRole('progressbar')).toBeNull());
    fireEvent.click(screen.getByRole('button', { name: 'Xem lại' }));
    await waitFor(() => expect(screen.getByText(/Nước theo sách khai cuộc/)).toBeTruthy());
    expect(screen.queryByRole('button', { name: 'Xem đường đi' })).toBeNull();
    expect(document.querySelector('.wcc-board-arrows')).toBeNull();
  });
  it('phím mũi tên kèm Ctrl/Alt/Meta thì bỏ qua', async () => {
    await openBlunder();
    for (const mod of ['ctrlKey', 'altKey', 'metaKey']) {
      fireEvent.keyDown(window, { key: 'ArrowLeft', [mod]: true });
      expect(status()).toBe('2. g4');
    }
  });
  it('danh sách nước giữ chữ hoa/thường của SAN', async () => {
    // Vitest bỏ nội dung CSS khi import; đọc file trực tiếp (chạy từ thư mục web).
    const { readFileSync } = await import(/* @vite-ignore */ 'node:fs' as string);
    const css: string = readFileSync('src/analysis/analysis.css', 'utf8');
    expect(css).toMatch(/\.move-list button\s*\{[^}]*text-transform:\s*none/);
  });
});


it('giữ tỷ lệ gần nhất khi engine đang tính và đảo hướng theo màu nhìn bàn', () => {
  const before = { score: { cp: 200 }, best: null, lines: [] };
  const after = { score: { cp: -100 }, best: null, lines: [] };
  const { rerender } = render(<EvalBar evals={[before]} step={0} orientation="white" />);
  const meter = screen.getByRole('meter');
  const previousSplit = meter.style.getPropertyValue('--split');
  expect(meter.getAttribute('aria-valuetext')).toBe('+2.0');

  rerender(<EvalBar evals={[before, undefined]} step={1} orientation="white" />);
  expect(meter.style.getPropertyValue('--split')).toBe(previousSplit);
  expect(meter.getAttribute('aria-valuetext')).toBe('Đang tính điểm');

  rerender(<EvalBar evals={[before, after]} step={1} orientation="black" />);
  expect(meter.getAttribute('aria-valuetext')).toBe('-1.0');
  expect(meter.style.getPropertyValue('--split')).toBe(meter.style.getPropertyValue('--white-share'));
});
