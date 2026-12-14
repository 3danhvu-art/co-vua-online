// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Chess } from 'chess.js';
import { type Book, bookKey } from '../analysis/openings';
import type { ChessboardOptions } from 'react-chessboard';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { clearAnalysisCache } from '../analysis/useAnalysis';
import BotGame from './BotGame';
import type { Engine, EngineMove } from './engine';

let board: ChessboardOptions;
vi.mock('react-chessboard', () => ({
  Chessboard: ({ options }: { options: ChessboardOptions }) => {
    board = options;
    return null;
  },
}));

/** Máy giả: test quyết định lúc nào trả lời. */
function fakeEngine() {
  const asks: ((move: EngineMove) => void)[] = [];
  const engine: Engine = {
    bestMove: () => new Promise((done) => asks.push(done)),
    analyse: async () => ({ depth: 16, score: { cp: 0 }, best: null, lines: [] }),
    stop: vi.fn(),
    close: vi.fn(),
  };
  return { engine, asks, create: () => engine };
}

const drop = (sourceSquare: string, targetSquare: string) =>
  act(() => void board.onPieceDrop!({ sourceSquare, targetSquare, piece: {} as never }));
const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const status = () => screen.getByRole('status').textContent;
const open = (create: () => Engine) => render(<BotGame createEngine={create} random={() => 0.9} thinkMs={0} />);

beforeEach(() => {
  localStorage.clear();
  clearAnalysisCache();
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe('BotGame', () => {
  it.each([
    ['elo800', '7k/8/8/8/8/8/4p3/K7 w - - 0 1', 'go depth 15 movetime 7500'],
    ['elo800', '8/7P/k7/8/8/8/8/4K3 w - - 0 1', 'go depth 15 movetime 5000'],
    ['elo800', '4r1k1/8/8/8/8/8/8/4K3 w - - 0 1', 'go depth 15 movetime 7500'],
    ['elo2200', '4r1k1/8/8/8/8/8/8/4K3 w - - 0 1', 'go depth 15 movetime 7500'],
    ['elo3600', '4r1k1/8/8/8/8/8/8/4K3 w - - 0 1', 'go depth 16 movetime 7500'],
  ])('%s giữ trần độ sâu cho thế khó %s', async (level, fen, command) => {
    localStorage.setItem('co-vua:van-voi-may', JSON.stringify({ level, you: 'b', moves: [], fen }));
    const { engine, create } = fakeEngine();
    const search = vi.spyOn(engine, 'bestMove');
    open(create);
    await waitFor(() => expect(search).toHaveBeenCalledOnce());
    expect(search.mock.calls[0][4]).toBe(command);
  });

  it('máy đáp lại nước của người chơi', async () => {
    const { create, asks } = fakeEngine();
    open(create);
    click('Bắt đầu');
    drop('e2', 'e4');
    expect(status()).toBe('Máy đang nghĩ…');
    await waitFor(() => expect(asks).toHaveLength(1));
    await act(async () => asks[0]({ from: 'e7', to: 'e5' }));
    await waitFor(() => expect(status()).toBe('Đến lượt bạn'));
    expect(screen.getByText('e5')).toBeTruthy();
  });
  it('khởi động sớm, khoá bàn cho tới khi cấu hình Bot xong rồi mới tính thời gian đi', async () => {
    vi.useFakeTimers();
    const { engine, asks } = fakeEngine();
    let ready!: () => void;
    engine.warmup = vi.fn(async () => {});
    engine.prepareBot = vi.fn(() => new Promise<void>((resolve) => { ready = resolve; }));
    const create = vi.fn(() => engine);
    render(<BotGame createEngine={create} warmStart />);
    expect(engine.warmup).toHaveBeenCalledOnce();
    click('Chớp · 3+2');
    click('Bắt đầu');
    expect(status()).toContain('Stockfish');
    drop('e2', 'e4');
    expect(asks).toHaveLength(0);
    await tick(10_000);
    expect(screen.getAllByRole('timer').map((timer) => timer.textContent)).toEqual(['3:00', '3:00']);
    expect(create).toHaveBeenCalledOnce();

    await act(async () => ready());
    expect(status()).toBe('Đến lượt bạn');
    drop('e2', 'e4');
    await act(async () => {});
    expect(asks).toHaveLength(1);
    await act(async () => asks[0]({ from: 'e7', to: 'e5' }));
    await tick(1_499);
    expect(status()).toBe('Máy đang nghĩ…');
    await tick(1);
    expect(status()).toBe('Đến lượt bạn');
    expect(create).toHaveBeenCalledOnce();
  });
  it('đi lại khi máy đang nghĩ thì bỏ câu trả lời cũ', async () => {
    const { create, asks, engine } = fakeEngine();
    open(create);
    click('Bắt đầu');
    drop('e2', 'e4');
    await waitFor(() => expect(asks).toHaveLength(1));
    click('Đi lại');
    await act(async () => asks[0]({ from: 'e7', to: 'e5' }));
    expect(engine.stop).toHaveBeenCalled();
    expect(screen.queryByText('e5')).toBeNull();
    expect(status()).toBe('Đến lượt bạn');
  });
  it('cầm đen thì máy đi trước và không "đi lại" được nước đó', async () => {
    const { create, asks } = fakeEngine();
    open(create);
    click('Đen');
    click('Bắt đầu');
    await waitFor(() => expect(asks).toHaveLength(1));
    await act(async () => asks[0]({ from: 'e2', to: 'e4' }));
    await waitFor(() => expect(status()).toBe('Đến lượt bạn'));
    expect((screen.getByRole('button', { name: 'Đi lại' }) as HTMLButtonElement).disabled).toBe(true);
  });
  it('không tải được máy thì cho thử lại', async () => {
    let calls = 0;
    const engine: Engine = {
      bestMove: async () => {
        if (++calls === 1) throw new Error('404');
        return { from: 'e7', to: 'e5' };
      },
      analyse: async () => ({ depth: 16, score: { cp: 0 }, best: null, lines: [] }),
      stop() {},
      close() {},
    };
    open(() => engine);
    click('Bắt đầu');
    drop('e2', 'e4');
    fireEvent.click(await screen.findByRole('button', { name: 'Thử lại' }));
    await waitFor(() => expect(screen.getByText('e5')).toBeTruthy());
  });
  it('ván kết thúc thì không hỏi máy nữa; dữ liệu hỏng thì về màn hình chọn', async () => {
    localStorage.setItem('co-vua:van-voi-may', JSON.stringify({ level: 'hard', you: 'b', moves: 'f3 e5 g4 Qh4#'.split(' ') }));
    const { create, asks } = fakeEngine();
    open(create);
    await act(async () => {});
    expect(status()).toBe('Chiếu hết. Đen thắng!');
    expect(asks).toHaveLength(0);
    cleanup();
    localStorage.setItem('co-vua:van-voi-may', '{"level":"x"}');
    open(create);
    expect(screen.getByRole('button', { name: 'Bắt đầu' })).toBeTruthy();
  });

  it('màn Setup hiển thị các lựa chọn đồng hồ và khởi tạo 2 đồng hồ role="timer" khi bắt đầu', async () => {
    const { create } = fakeEngine();
    open(create);
    expect(screen.getByRole('button', { name: 'Không giới hạn' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Chớp · 3+2' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Cờ nhanh · 10+0' })).toBeTruthy();

    click('Siêu chớp · 1+0');
    click('Bắt đầu');

    const timers = screen.getAllByRole('timer');
    expect(timers).toHaveLength(2);
    expect(timers[0].textContent).toBe('1:00');
    expect(timers[1].textContent).toBe('1:00');
  });

  it('màn Setup hiển thị đủ 4 mức siêu cấp (2500–3600) và bắt đầu được ván Tối thượng · 3600', () => {
    const { create } = fakeEngine();
    open(create);
    expect(screen.getByRole('button', { name: 'Kiện tướng · 2500' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Đại kiện tướng · 2800' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Siêu máy tính · 3200' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Tối thượng · 3600' })).toBeTruthy();

    click('Tối thượng · 3600');
    expect(screen.getByText(/Chế độ Engine toàn lực/i)).toBeTruthy();
    click('Bắt đầu');

    expect(screen.getByText(/Tối thượng \(3600 Elo\)/)).toBeTruthy();
  });
});

describe('đánh giá khi chơi với máy', () => {
  it('mặc định tắt, bật lên mới có thanh đánh giá', async () => {
    const { create } = fakeEngine();
    open(create);
    click('Bắt đầu');
    expect(screen.queryByRole('meter')).toBeNull();
    fireEvent.click(screen.getByRole('checkbox'));
    await waitFor(() => expect(screen.getByRole('meter').getAttribute('aria-valuetext')).toBe('Chưa có đánh giá'));
  });
  it('công tắc được nhớ qua lần mở sau', async () => {
    const { create } = fakeEngine();
    const first = open(create);
    click('Bắt đầu');
    fireEvent.click(screen.getByRole('checkbox'));
    first.unmount();
    open(create);
    expect((screen.getByRole('checkbox') as HTMLInputElement).checked).toBe(true);
  });
});

it('thanh đánh giá dùng trọng tài riêng, bỏ điểm nông từ lượt máy', async () => {
  localStorage.setItem('co-vua:hien-danh-gia', '1');
  const { engine } = fakeEngine();
  const analyse = vi.spyOn(engine, 'analyse');
  engine.bestMove = vi.fn(async (_played, _level, _fen, _random, _go, options) => {
    options?.onProgress?.({ score: { cp: 70 }, depth: 8, best: 'c7c5', lines: [] });
    return { from: 'e7', to: 'e5', score: { cp: -40 }, depth: 11 };
  });
  const { container } = render(<BotGame createEngine={() => engine} loadBook={async () => new Map()} thinkMs={0} moveEffects />);
  click('Bắt đầu');
  drop('e2', 'e4');
  await waitFor(() => expect(status()).toBe('Đến lượt bạn'));
  expect(engine.bestMove).toHaveBeenCalledOnce();
  await waitFor(() => expect(screen.getByRole('meter').getAttribute('aria-valuetext')).toBe('0.0'));
  expect(analyse.mock.calls.map(([moves, depth]) => [moves, depth])).toEqual([[['e2e4', 'e7e5'], 16]]);
  expect(container.querySelector('.wcr-verdict')).toBeNull();
  expect(container.querySelector('.review-dialogue')).toBeNull();
  expect(screen.queryByText(/phương án tốt hơn/)).toBeNull();
  click('Đi lại');
  expect(screen.getByRole('meter').getAttribute('aria-valuenow')).toBeNull();
});

it('trọng tài HLV tìm sâu, tạm dừng trong lượt máy và chạy tiếp sau đó', async () => {
  const { engine, asks } = fakeEngine();
  const analyse = vi.spyOn(engine, 'analyse');
  render(<BotGame createEngine={() => engine} loadBook={async () => new Map()} initialCoach="full" thinkMs={0} />);
  click('Bắt đầu');
  await waitFor(() => expect(analyse).toHaveBeenCalledOnce());
  expect(analyse.mock.calls[0][1]).toBe(16);
  const previous = analyse.mock.calls[0][4]?.signal;
  drop('e2', 'e4');
  await act(async () => {});
  expect(asks).toHaveLength(1);
  expect(previous?.aborted).toBe(true);
  expect(analyse).toHaveBeenCalledOnce();
  await act(async () => asks[0]({ from: 'e7', to: 'e5' }));
  await waitFor(() => expect(analyse).toHaveBeenCalledTimes(3));
  expect(analyse.mock.calls[1][0]).toEqual(['e2e4', 'e7e5']);
  expect(analyse.mock.calls.every((call) => call[1] === 16)).toBe(true);
});

const tick = async (ms: number) => act(async () => { await vi.advanceTimersByTimeAsync(ms); });

it('đi theo ECO trong 0,5 giây, không khởi động máy và không tự tạo điểm', async () => {
  vi.useFakeTimers();
  localStorage.setItem('co-vua:hien-danh-gia', '1');
  localStorage.setItem('co-vua:van-voi-may', JSON.stringify({ level: 'hard', you: 'w', moves: ['e4'] }));
  const book: Book = new Map();
  const chess = new Chess();
  for (const san of ['e4', 'e5']) {
    chess.move(san);
    book.set(bookKey(chess.fen()), { eco: 'C20', name: 'Open Game' });
  }
  const create = vi.fn(fakeEngine().create);
  const { container } = render(<BotGame createEngine={create} loadBook={async () => book} />);
  await tick(499);
  expect(status()).toBe('Máy đang nghĩ…');
  expect(container.querySelector('.wcr-verdict')?.textContent).toContain('Theo sách');
  await tick(1);
  expect(status()).toBe('Đến lượt bạn');
  expect(create).not.toHaveBeenCalled();
  expect(screen.getByRole('meter').getAttribute('aria-valuenow')).toBeNull();
});

it('một nước thường trả sớm vẫn đợi 1,5 giây, không cộng thêm thời gian máy nghĩ', async () => {
  vi.useFakeTimers();
  const { asks, create } = fakeEngine();
  render(<BotGame createEngine={create} />);
  click('Bắt đầu');
  drop('e2', 'e4');
  await tick(800);
  await act(async () => asks[0]({ from: 'e7', to: 'e5' }));
  await tick(699);
  expect(status()).toBe('Máy đang nghĩ…');
  await tick(1);
  expect(status()).toBe('Đến lượt bạn');
});

it('sau 8 giây dùng PV hợp lệ gần nhất dù worker treo, không nhận câu trả lời muộn', async () => {
  vi.useFakeTimers();
  localStorage.setItem('co-vua:hien-danh-gia', '1');
  const { engine, asks, create } = fakeEngine();
  const bestMove = vi.spyOn(engine, 'bestMove');
  render(<BotGame createEngine={create} loadBook={async () => new Map()} />);
  click('Bắt đầu');
  drop('e2', 'e4');
  const progress = bestMove.mock.calls[0][5]?.onProgress;
  act(() => progress?.({ best: 'c7c5', score: { cp: 30 }, depth: 7, lines: [] }));
  act(() => progress?.({ best: 'a1a8', score: { cp: 90 }, depth: 8, lines: [] }));
  await tick(7999);
  expect(status()).toBe('Máy đang nghĩ…');
  expect(screen.getByRole('meter').getAttribute('aria-valuenow')).toBeNull();
  await tick(1);
  expect(engine.close).toHaveBeenCalledOnce();
  expect(status()).toBe('Đến lượt bạn');
  expect(screen.getByText('c5')).toBeTruthy();
  await act(async () => asks[0]({ from: 'e7', to: 'e5' }));
  expect(screen.queryByText('e5')).toBeNull();
});

it('đồng hồ gần hết: dự phòng bằng nước hợp lệ kể cả khi chưa có PV', async () => {
  vi.useFakeTimers();
  localStorage.setItem('co-vua:van-voi-may', JSON.stringify({
    level: 'elo800', you: 'w', moves: ['e4'], timeControl: 'bullet-1', clock: { whiteMs: 30000, blackMs: 400 },
  }));
  const { create } = fakeEngine();
  render(<BotGame createEngine={create} />);
  await tick(325);
  expect(status()).toBe('Đến lượt bạn');
  const { moves } = JSON.parse(localStorage.getItem('co-vua:van-voi-may')!);
  expect(moves).toHaveLength(2);
  const chess = new Chess();
  chess.move('e4');
  expect(chess.moves()).toContain(moves[1]);
});
