// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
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
    analyse: async () => ({ score: { cp: 0 }, best: null, lines: [] }),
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
afterEach(cleanup);

describe('BotGame', () => {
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
      analyse: async () => ({ score: { cp: 0 }, best: null, lines: [] }),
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
    await waitFor(() => expect(screen.getByRole('meter').getAttribute('aria-valuetext')).toBe('0.0'));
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

it('shows only the move rating during regular bot play even when a stronger line exists', async () => {
  localStorage.setItem('co-vua:hien-danh-gia', '1');
  localStorage.setItem('co-vua:van-voi-may', JSON.stringify({ level: 'hard', you: 'w', moves: ['e4', 'e5'] }));
  const { engine } = fakeEngine();
  engine.analyse = async (played) => ({
    score: { cp: 0 },
    best: played.length ? null : 'd2d4',
    lines: played.length ? [] : [{ score: { cp: 0 }, moves: ['d2d4'] }],
  });
  const { container } = render(<BotGame createEngine={() => engine} loadBook={async () => new Map()} />);
  await waitFor(() => expect(container.querySelector('.wcr-verdict')?.textContent).toContain('Xuất sắc'));
  expect(container.querySelector('.review-dialogue')).toBeNull();
  expect(screen.queryByText(/phương án tốt hơn/)).toBeNull();
  expect(screen.getByRole('meter')).toBeTruthy();
});
