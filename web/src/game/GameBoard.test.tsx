// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeAll, expect, it, vi } from 'vitest';
import type { ChessboardOptions } from 'react-chessboard';
import * as sound from '../audio/soundManager';
import GameBoard from './GameBoard';

let board: ChessboardOptions;
vi.mock('react-chessboard', () => ({
  Chessboard: ({ options }: { options: ChessboardOptions }) => {
    board = options;
    return null;
  },
}));
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

beforeAll(() => {
  // jsdom chưa có showModal/close cho <dialog>.
  HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) { this.setAttribute('open', ''); };
  HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) { this.removeAttribute('open'); };
});

it('vẽ dấu đánh giá trên ô, giữ position: relative', () => {
  render(<GameBoard moves={['e4']} orientation="white" enabled={false} onMove={() => {}} lastMoveKind="blunder" />);
  const e4 = render(<>{board.squareRenderer!({ square: 'e4', children: null, piece: null })}</>);
  expect(e4.getByRole('img', { name: 'Sai lầm nghiêm trọng' }).querySelector('[data-kind=blunder]')).toBeTruthy();
  expect((e4.container.firstChild as HTMLElement).style.position).toBe('relative');
  const e5 = render(<>{board.squareRenderer!({ square: 'e5', children: null, piece: null })}</>);
  expect(e5.container.querySelector('.move-mark')).toBeNull();
});

it('cho hủy phong cấp và chọn quân theo màu đang đi khi bàn cờ nhìn từ phía Trắng', () => {
  const moves = ['a4', 'h5', 'a5', 'h4', 'a6', 'h3', 'axb7', 'hxg2', 'bxa8=N'];
  const onMove = vi.fn();
  render(<GameBoard moves={moves} orientation="white" enabled onMove={onMove} />);

  const promote = () => act(() => {
    board.onPieceDrop!({ sourceSquare: 'g2', targetSquare: 'h1', piece: { position: 'g2', pieceType: 'bP', isSparePiece: false } });
  });
  promote();
  expect(screen.getByText(/tốt đen tới ô/)).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Hậu' }).querySelector('img')?.getAttribute('src')).toBe('/art/pieces/bq.png');
  expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Hậu' }));
  fireEvent.click(screen.getByRole('button', { name: 'Hủy' }));
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(onMove).not.toHaveBeenCalled();

  promote();
  fireEvent.click(screen.getByRole('button', { name: 'Mã' }));
  expect(onMove).toHaveBeenCalledWith([...moves, 'gxh1=N'], 'g2', 'h1', 'n');
});

it('vẽ quân theo skin đang dùng', async () => {
  const { SkinProvider, useSkin } = await import('../ui/SkinProvider');
  const { SKINS } = await import('../ui/skin');
  const reg = { ...SKINS, night: { id: 'night', baseTheme: 'dark' as const, pieces: true } };
  let setSkin: (id: string) => void = () => {};
  function Grab() { setSkin = useSkin().setSkin; return null; }
  localStorage.clear();
  render(<SkinProvider registry={reg}><Grab /><GameBoard moves={[]} orientation="white" enabled={false} onMove={() => {}} /></SkinProvider>);
  act(() => setSkin('night'));
  const queen = render(<>{board.pieces!.wQ!()}</>);
  expect(queen.container.querySelector('img')?.getAttribute('src')).toBe('/art/skins/night/pieces/wq.png');
  localStorage.clear();
  delete document.documentElement.dataset.skin;
  delete document.documentElement.dataset.theme;
});

it('ô bàn react-chessboard lấy màu từ token', () => {
  render(<GameBoard moves={[]} orientation="white" enabled onMove={() => {}} />);
  expect(board.lightSquareStyle).toMatchObject({ backgroundColor: 'var(--board-light, var(--sq-light))', backgroundImage: 'var(--sq-light-img, none)' });
  expect(board.darkSquareStyle).toMatchObject({ backgroundColor: 'var(--board-dark, var(--sq-dark))', backgroundImage: 'var(--sq-dark-img, none)' });
  act(() => board.onSquareClick!({ square: 'e2', piece: { pieceType: 'wP' } } as never));
  expect(board.squareStyles!.e2).toMatchObject({ backgroundColor: 'var(--sq-sel)' });
  expect(String(board.squareStyles!.e4!.backgroundImage)).toContain('var(--target-dot)');
});

it('tokenColor đọc biến CSS, rỗng thì dùng màu dự phòng', async () => {
  const { tokenColor } = await import('../ui/token');
  expect(tokenColor('--hint-arrow', '#4c9f50')).toBe('#4c9f50');
  document.documentElement.style.setProperty('--hint-arrow', '#123456');
  expect(tokenColor('--hint-arrow', '#4c9f50')).toBe('#123456');
  document.documentElement.style.removeProperty('--hint-arrow');
});

it('phát tiếng nước sai cho cả bấm ô và kéo thả, giữ im lặng khi chọn lại quân', () => {
  const play = vi.spyOn(sound, 'playSfx').mockReturnValue(true);
  const onMove = vi.fn();
  render(<GameBoard moves={[]} orientation="white" enabled onMove={onMove} />);
  const click = (square: string) => act(() => board.onSquareClick!({ square, piece: null }));

  click('e2');
  click('d2');
  click('d2');
  expect(play).not.toHaveBeenCalled();

  click('e2');
  click('e5');
  expect(play.mock.calls).toEqual([['illegal']]);
  act(() => {
    board.onPieceDrop!({ sourceSquare: 'e2', targetSquare: 'e5', piece: { position: 'e2', pieceType: 'wP', isSparePiece: false } });
  });
  expect(play.mock.calls).toEqual([['illegal'], ['illegal']]);
  expect(onMove).not.toHaveBeenCalled();

  click('e2');
  click('e4');
  expect(onMove).toHaveBeenCalledWith(['e4'], 'e2', 'e4', undefined);
  expect(play).toHaveBeenCalledTimes(2);
});

const fxOf = (square: string) => {
  const view = render(<>{board.squareRenderer!({ square, children: null, piece: null })}</>);
  const root = view.container.firstChild as HTMLElement;
  const layer = (name: string) => root.querySelector<HTMLElement>(`.wc-fx[data-fx='${name}']`);
  return { fx: root.dataset.fx, layer };
};

it('gắn data-fx cho nước vừa đi, theo skin của bên đi, rồi gỡ đi', () => {
  vi.useFakeTimers();
  try {
    const view = render(<GameBoard moves={['e4']} orientation="white" enabled={false} onMove={() => {}} sideSkins={{ b: 'royal-crimson' }} />);
    expect(fxOf('e4').fx).toBeUndefined();
    view.rerender(<GameBoard moves={['e4', 'd5']} orientation="white" enabled={false} onMove={() => {}} sideSkins={{ b: 'royal-crimson' }} />);
    expect(fxOf('d5').fx).toBe('move');
    expect(fxOf('d5').layer('move')?.dataset.skin).toBe('royal-crimson');
    expect(fxOf('d5').layer('idle')?.dataset.skin).toBe('royal-crimson');
    expect(fxOf('e4').layer('idle')?.dataset.skin).toBe('default');
    view.rerender(<GameBoard moves={['e4', 'd5', 'exd5']} orientation="white" enabled={false} onMove={() => {}} />);
    expect(fxOf('d5').fx).toBe('capture');
    act(() => void vi.advanceTimersByTime(1300));
    expect(fxOf('d5').fx).toBeUndefined();
  } finally {
    vi.useRealTimers();
  }
});

it('đánh dấu chiếu, đánh giá nước đi và kết quả ván', () => {
  const mate = ['f3', 'e5', 'g4', 'Qh4#'];
  render(<GameBoard moves={mate} orientation="white" enabled={false} onMove={() => {}} />);
  expect(fxOf('e1').fx).toBe('check mate result-lose');
  expect(fxOf('e1').layer('mate')?.dataset.skin).toBe('default');
  expect(fxOf('e1').layer('result-lose')?.dataset.skin).toBe('default');

  render(<GameBoard moves={['e4']} orientation="black" enabled={false} onMove={() => {}} lastMoveKind="great" result="draw" />);
  expect(fxOf('e4').layer('eval-great')).toBeTruthy();
  expect(fxOf('e8').fx).toBe('result-draw');
});

it('does not infer an online draw when the terminal position arrives before authoritative result', () => {
  const moves=['Nf3','Nf6','Ng1','Ng8','Nf3','Nf6','Ng1','Ng8'];
  const game=(result?:'draw')=><GameBoard moves={moves} orientation="white" enabled={false}
    onMove={()=>{}} authoritativeResultOnly result={result}/>;
  const {rerender}=render(game());
  expect(fxOf('e1').fx).toBeUndefined();
  rerender(game('draw'));
  expect(fxOf('e1').fx).toBe('result-draw');
});
