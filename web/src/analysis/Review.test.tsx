// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Engine } from '../bot/engine';
import Review from './Review';

vi.mock('react-chessboard', () => ({ Chessboard: () => null }));
afterEach(cleanup);

const engine = (analyse: Engine['analyse']): Engine => ({
  analyse,
  bestMove: async () => ({ from: 'a2', to: 'a3' }),
  stop() {},
  close() {},
});
const MATE = 'f3 e5 g4 Qh4#'.split(' ');

describe('Review', () => {
  it('chấm nước đi, không hỏi máy cho thế chiếu hết', async () => {
    // Sau 3 nước, đen (đang đến lượt) chiếu hết được trong 1 nước.
    const analyse = vi.fn<Engine['analyse']>(async (played) => ({
      score: played.length === 3 ? { mate: 1 } : { cp: 0 },
      best: 'e2e4',
      lines: [],
    }));
    render(<Review moves={MATE} orientation="white" createEngine={() => engine(analyse)} />);
    await waitFor(() => expect(analyse).toHaveBeenCalledTimes(4));
    expect(screen.getByRole('meter').getAttribute('aria-valuetext')).toBe('-M1');
    // g4 làm trắng mất từ cân bằng xuống bị chiếu hết.
    fireEvent.click(screen.getByRole('button', { name: 'Nước trước' }));
    await waitFor(() => expect(screen.getByText('g4??')).toBeTruthy());
    expect(screen.getByText('Sai lầm nghiêm trọng', { exact: false })).toBeTruthy();
  });
  it('ván không có nước nào', async () => {
    render(<Review moves={[]} orientation="white" createEngine={() => engine(async () => ({ score: { cp: 20 }, best: null, lines: [] }))} />);
    await waitFor(() => expect(screen.getByRole('meter').getAttribute('aria-valuetext')).toBe('+0.2'));
    expect(screen.getByText('Đầu ván')).toBeTruthy();
  });
  it('máy lỗi thì cho thử lại', async () => {
    const analyse = vi.fn<Engine['analyse']>().mockRejectedValueOnce(new Error('x')).mockResolvedValue({ score: { cp: 0 }, best: null, lines: [] });
    render(<Review moves={['e4']} orientation="white" createEngine={() => engine(analyse)} />);
    fireEvent.click(await screen.findByRole('button', { name: 'Thử lại' }));
    await waitFor(() => expect(screen.getByRole('meter').getAttribute('aria-valuetext')).toBe('0.0'));
  });
});
