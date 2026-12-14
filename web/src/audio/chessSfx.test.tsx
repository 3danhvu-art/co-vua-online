// @vitest-environment jsdom
import { SkinProvider } from '../ui/SkinProvider';
import { cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { classifyChessMoveSfx, useClockLowSfx, useMoveSfx, useOutcomeSfx } from './chessSfx';
import { installUiClickSfx } from './soundManager';
import * as soundModule from './soundManager';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('classifyChessMoveSfx', () => {
  it('phân loại đúng move, capture, castle, check, promote, checkmate và hòa', () => {
    expect(classifyChessMoveSfx([])).toBeNull();
    expect(classifyChessMoveSfx(['e4'])).toBe('move');
    expect(classifyChessMoveSfx(['e4', 'd5', 'exd5'])).toBe('capture');
    // En passant
    expect(classifyChessMoveSfx(['e4', 'a6', 'e5', 'd5', 'exd6'])).toBe('capture');
    // Castling
    expect(classifyChessMoveSfx(['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5', 'O-O'])).toBe('castle');
    // Promotion
    expect(classifyChessMoveSfx(['e8=Q'], { fen: '8/4P3/8/8/8/8/6k1/4K3 w - - 0 1' })).toBe('promote');
    // Check (ưu tiên cao hơn capture/move)
    expect(classifyChessMoveSfx(['e4', 'f5', 'Qh5+'])).toBe('check');
    // Checkmate theo góc nhìn thắng / thua / trung lập
    const foolMate = ['f3', 'e5', 'g4', 'Qh4#'];
    expect(classifyChessMoveSfx(foolMate, { perspectiveColor: 'b' })).toBe('game-win');
    expect(classifyChessMoveSfx(foolMate, { perspectiveColor: 'w' })).toBe('game-lose');
    expect(classifyChessMoveSfx(foolMate)).toBe('game-win');
    expect(classifyChessMoveSfx(foolMate, { pieceOnly: true })).toBe('check');
    // Stalemate -> hòa
    expect(classifyChessMoveSfx(['Qg6'], { fen: '7k/5K2/8/8/8/8/8/6Q1 w - - 0 1' })).toBe('game-draw');
  });
});

describe('SFX hooks & UI click listener', () => {
  it('useMoveSfx chỉ phát khi tăng đúng 1 nước sau lần render đầu, bỏ qua lùi nước và nhảy nhiều nước', () => {
    const spy = vi.spyOn(soundModule, 'playSfx').mockReturnValue(true);

    function Harness({ moves }: { moves: string[] }) {
      useMoveSfx(moves, { perspectiveColor: 'w' });
      return null;
    }

    // Khởi tạo với nước có sẵn từ localStorage -> không phát.
    const { rerender } = render(<Harness moves={['e4']} />);
    expect(spy).not.toHaveBeenCalled();

    // Đi thêm 1 nước -> phát.
    rerender(<Harness moves={['e4', 'd5']} />);
    expect(spy).toHaveBeenCalledWith('move');

    // Ăn quân -> capture.
    rerender(<Harness moves={['e4', 'd5', 'exd5']} />);
    expect(spy).toHaveBeenLastCalledWith('capture');

    // Lùi 1 nước -> không phát.
    spy.mockClear();
    rerender(<Harness moves={['e4', 'd5']} />);
    expect(spy).not.toHaveBeenCalled();

    // Nhảy cóc nhiều nước (PGN import) -> không phát.
    rerender(<Harness moves={['e4', 'd5', 'exd5', 'Qxd5', 'Nc3']} />);
    expect(spy).not.toHaveBeenCalled();
  });

  it('useOutcomeSfx phát thắng/thua/hòa đúng 1 lần khi ván kết thúc', () => {
    const spy = vi.spyOn(soundModule, 'playSfx').mockReturnValue(true);

    function Harness({ winner }: { winner: 'w' | 'b' | null | undefined }) {
      useOutcomeSfx(winner === undefined ? null : { winner }, 'w');
      return null;
    }

    const { rerender } = render(<Harness winner={undefined} />);
    expect(spy).not.toHaveBeenCalled();

    rerender(<Harness winner="b" />);
    expect(spy).toHaveBeenCalledTimes(1);
    expect(spy).toHaveBeenCalledWith('game-lose');

    rerender(<Harness winner="b" />);
    expect(spy).toHaveBeenCalledTimes(1);
  });

  it('useClockLowSfx phát đúng 1 lần khi vượt ngưỡng <= 15s và tái kích hoạt nếu được cộng giờ vượt > 15s', () => {
    const spy = vi.spyOn(soundModule, 'playSfx').mockReturnValue(true);

    function Harness({ ms, active }: { ms: number; active: boolean }) {
      useClockLowSfx(ms, active, 15_000);
      return null;
    }

    const { rerender } = render(<Harness ms={16_000} active={true} />);
    expect(spy).not.toHaveBeenCalled();

    rerender(<Harness ms={14_900} active={true} />);
    expect(spy).toHaveBeenCalledTimes(1);
    expect(spy).toHaveBeenCalledWith('clock-low');

    rerender(<Harness ms={12_000} active={true} />);
    expect(spy).toHaveBeenCalledTimes(1);

    // Cộng giờ vượt lên lại > 15s rồi tụt xuống lại.
    rerender(<Harness ms={15_500} active={true} />);
    rerender(<Harness ms={14_500} active={true} />);
    expect(spy).toHaveBeenCalledTimes(2);
  });

  it('installUiClickSfx phát ui-click cho nút UI và bỏ qua ô bàn cờ, nút disabled hoặc data-sfx', () => {
    const mockMgr = { playSfx: vi.fn(() => true) };
    const cleanupListener = installUiClickSfx(document, mockMgr);

    const { getByTestId } = render(
      <div>
        <button data-testid="btn-normal">Chơi</button>
        <button data-testid="btn-disabled" disabled>Khoá</button>
        <button data-testid="btn-start" data-sfx="game-start">Bắt đầu</button>
        <div className="wcb">
          <button data-testid="sq-e2" data-sq="e2">e2</button>
        </div>
        <div className="board">
          <div data-testid="rc-e4" data-square="e4" role="button">e4</div>
        </div>
      </div>,
    );

    fireEvent.click(getByTestId('btn-normal'));
    expect(mockMgr.playSfx).toHaveBeenCalledTimes(1);
    expect(mockMgr.playSfx).toHaveBeenCalledWith('ui-click');

    fireEvent.click(getByTestId('btn-disabled'));
    fireEvent.click(getByTestId('btn-start'));
    fireEvent.click(getByTestId('sq-e2'));
    fireEvent.click(getByTestId('rc-e4'));
    expect(mockMgr.playSfx).toHaveBeenCalledTimes(1);

    cleanupListener();
  });

  it('phát một tiếng cho đường dẫn, mục mở rộng và mỗi lần đổi giá trị điều khiển', () => {
    const manager = { playSfx: vi.fn(() => true) };
    const { getByTestId } = render(
      <div>
        <a href="#menu" data-testid="link">Menu</a>
        <details><summary data-testid="summary">Tùy chọn</summary></details>
        <input type="radio" data-testid="radio" />
        <input type="checkbox" role="switch" data-testid="switch" />
        <select data-testid="select" defaultValue="vi">
          <option value="vi">Tiếng Việt</option>
          <option value="en">English</option>
        </select>
        <input type="text" data-testid="text" />
      </div>,
    );
    const stop = installUiClickSfx(document, manager);
    fireEvent.click(getByTestId('link'));
    fireEvent.click(getByTestId('summary'));
    fireEvent.click(getByTestId('radio'));
    fireEvent.click(getByTestId('switch'));
    fireEvent.click(getByTestId('select'));
    fireEvent.change(getByTestId('select'), { target: { value: 'en' } });
    fireEvent.change(getByTestId('text'), { target: { value: 'hello' } });
    expect(manager.playSfx.mock.calls).toEqual(Array.from({ length: 5 }, () => ['ui-click']));
    stop();
    fireEvent.change(getByTestId('select'), { target: { value: 'vi' } });
    expect(manager.playSfx).toHaveBeenCalledTimes(5);
  });
});

it('Royal Crimson plays the crown once on mate only and keeps cancellation separate', () => {
  const spy = vi.spyOn(soundModule, 'playSfx').mockReturnValue(true);
  function Result({ reason }: { reason?: string }) {
    useOutcomeSfx(reason ? { winner: 'b', reason } : null, 'w', reason === 'aborted' ? 'online-game-canceled' : undefined);
    return null;
  }
  const view = (reason?: string) => <SkinProvider><Result reason={reason} /></SkinProvider>;
  localStorage.setItem('wc-skin', 'royal-crimson');
  try {
    const { rerender } = render(view());
    for (const reason of ['aborted', 'timeout', 'resign', 'checkmate']) {
      rerender(view(reason));
      rerender(view(reason));
      rerender(view());
    }
    expect(spy.mock.calls.map(call => call[0])).toEqual([
      'online-game-canceled', 'skin-crimson-lose', 'skin-crimson-lose', 'skin-crimson-mate', 'skin-crimson-lose',
    ]);
  } finally {
    localStorage.removeItem('wc-skin');
    delete document.documentElement.dataset.skin;
  }
});
