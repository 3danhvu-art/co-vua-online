// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import type { ChessboardOptions } from 'react-chessboard';
import type { Color, Result } from 'shared';
import type { MoveKind } from '../analysis/judge';
import { useAnalysis } from '../analysis/useAnalysis';
import * as sound from '../audio/soundManager';
import { IconStyleContext } from '../ui/GameIcon';
import OnlineGame from './OnlineGame';

let board: ChessboardOptions;
vi.mock('../analysis/useAnalysis', async (importOriginal) => ({
  ...await importOriginal<typeof import('../analysis/useAnalysis')>(),
  useAnalysis: vi.fn(() => ({ reviewed: [] })),
}));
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

const game = {
  snapshot: {
    id: 'g1',
    white: { userId: 'u1', name: 'An', rating: 1200 },
    black: { userId: 'u2', name: 'Bình', rating: 1210 },
    moves: [],
    clock: { w: 300000, b: 300000 },
    drawOffer: null,
    result: null,
  },
  you: 'w' as const,
  at: Date.now(),
  optimistic: null,
};

function setup(confirmResign: boolean) {
  const actions = { move: vi.fn(), resign: vi.fn(), offerDraw: vi.fn(), declineDraw: vi.fn(), leaveGame: vi.fn(), search: vi.fn() };
  render(<OnlineGame game={game} connected ratingChange={null} actions={actions} confirmResign={confirmResign} />);
  return actions;
}

it.each([
  { result: { winner: null, reason: 'aborted' }, sfx: ['online-game-canceled'] },
  { result: { winner: null, reason: 'agreement' }, sfx: ['game-draw'] },
  { result: { winner: 'w', reason: 'resign' }, sfx: ['game-win'] },
  { result: { winner: 'b', reason: 'resign' }, sfx: ['game-lose'] },
] satisfies { result: Result; sfx: string[] }[])('phát đúng SFX Online cho $result', ({ result, sfx }) => {
  const play = vi.spyOn(sound, 'playSfx').mockReturnValue(true);
  const actions = { move: vi.fn(), resign: vi.fn(), offerDraw: vi.fn(), declineDraw: vi.fn(), leaveGame: vi.fn(), search: vi.fn() };
  const view = (result: Result | null) => (
    <OnlineGame game={{ ...game, snapshot: { ...game.snapshot, result } }} connected ratingChange={null} actions={actions} confirmResign />
  );
  const { rerender } = render(view(null));
  play.mockClear();
  rerender(view(result));
  rerender(view({ ...result }));
  expect(play.mock.calls).toEqual(sfx.map((name) => [name]));
});

it('chỉ báo lời mời của đối thủ và mỗi lần kết nối thay đổi trong ván đang chơi', () => {
  const play = vi.spyOn(sound, 'playSfx').mockReturnValue(true);
  const actions = { move: vi.fn(), resign: vi.fn(), offerDraw: vi.fn(), declineDraw: vi.fn(), leaveGame: vi.fn(), search: vi.fn() };
  const view = (connected: boolean, drawOffer: Color | null, result: Result | null = null) => (
    <OnlineGame
      game={{ ...game, snapshot: { ...game.snapshot, moves: ['e4', 'e5'], drawOffer, result } }}
      connected={connected}
      ratingChange={null}
      actions={actions}
      confirmResign
    />
  );
  const { rerender } = render(view(true, null));
  rerender(view(true, 'w'));
  expect(play).not.toHaveBeenCalled();

  rerender(view(true, 'b'));
  rerender(view(true, 'b'));
  rerender(view(false, 'b'));
  rerender(view(false, 'b'));
  rerender(view(true, 'b'));
  rerender(view(true, null));
  rerender(view(true, 'b'));
  expect(play.mock.calls).toEqual([
    ['online-draw-offered'], ['online-disconnected'], ['online-reconnected'], ['online-draw-offered'],
  ]);

  const result = { winner: null, reason: 'aborted' } as const;
  rerender(view(true, null, result));
  rerender(view(false, null, result));
  expect(play).toHaveBeenCalledTimes(5);
  expect(play).toHaveBeenLastCalledWith('online-game-canceled');
});

it('chỉ hiện Thiên tài cho nước của mình đã được server xác nhận', () => {
  const hook = vi.mocked(useAnalysis);
  const actions = { move: vi.fn(), resign: vi.fn(), offerDraw: vi.fn(), declineDraw: vi.fn(), leaveGame: vi.fn(), search: vi.fn() };
  const as = (kind: MoveKind) => hook.mockReturnValue({ reviewed: [{ kind }] } as ReturnType<typeof useAnalysis>);
  const view = (moves: string[], optimistic: string[] | null = null) => (
    <OnlineGame game={{ ...game, snapshot: { ...game.snapshot, moves }, optimistic }}
      connected ratingChange={null} actions={actions} confirmResign moveEffects />
  );
  const marker = (square: string) => render(<>{board.squareRenderer!({ square, children: null, piece: null })}</>);
  try {
    as('brilliant');
    const start = ['e4', 'e5', 'Nf3', 'Nc6'];
    const sacrifice = [...start, 'Nd4'];
    const { rerender } = render(view(start, sacrifice));
    expect(hook).toHaveBeenLastCalledWith(start, false, { range: 'lastMove' });
    expect(marker('d4').queryByRole('img', { name: 'Thiên tài' })).toBeNull();

    rerender(view(sacrifice));
    expect(hook).toHaveBeenLastCalledWith(sacrifice, true, { range: 'lastMove' });
    expect(marker('d4').getByRole('img', { name: 'Thiên tài' })).toBeTruthy();
    expect(screen.queryByRole('meter')).toBeNull();

    as('mistake');
    rerender(view(sacrifice));
    expect(marker('d4').container.querySelector('.move-mark')).toBeNull();

    as('brilliant');
    const reply = [...sacrifice, 'exd4'];
    rerender(view(reply));
    expect(hook).toHaveBeenLastCalledWith(reply, false, { range: 'lastMove' });
    expect(marker('d4').container.querySelector('.move-mark')).toBeNull();

    rerender(view(['e4']));
    expect(hook).toHaveBeenLastCalledWith(['e4'], false, { range: 'lastMove' });
    expect(marker('e4').container.querySelector('.move-mark')).toBeNull();
  } finally {
    hook.mockReturnValue({ reviewed: [] } as unknown as ReturnType<typeof useAnalysis>);
  }
});

describe('OnlineGame resign', () => {
  it('asks in a pixel dialog when confirmResign is on', () => {
    const confirm = vi.spyOn(window, 'confirm');
    const actions = setup(true);
    fireEvent.click(screen.getByRole('button', { name: 'Đầu hàng' }));
    const dialog = screen.getByRole('dialog', { name: 'Đầu hàng?' });
    expect(actions.resign).not.toHaveBeenCalled();

    fireEvent.click(within(dialog).getByRole('button', { name: 'Chơi tiếp' }));
    expect(actions.resign).not.toHaveBeenCalled();
    expect(screen.queryByRole('dialog', { name: 'Đầu hàng?' })).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Đầu hàng' }));
    fireEvent.click(within(screen.getByRole('dialog', { name: 'Đầu hàng?' })).getByRole('button', { name: 'Đầu hàng' }));
    expect(actions.resign).toHaveBeenCalledTimes(1);
    expect(confirm).not.toHaveBeenCalled();
  });

  it('resigns at once when confirmResign is off', () => {
    const actions = setup(false);
    fireEvent.click(screen.getByRole('button', { name: 'Đầu hàng' }));
    expect(actions.resign).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('shows the winner and resignation beside the correct players after the game', () => {
    const actions = { move: vi.fn(), resign: vi.fn(), offerDraw: vi.fn(), declineDraw: vi.fn(), leaveGame: vi.fn(), search: vi.fn() };
    const done = { ...game, snapshot: { ...game.snapshot, result: { winner: 'b' as const, reason: 'resign' as const } } };
    render(
      <IconStyleContext.Provider value="default">
        <OnlineGame game={done} connected ratingChange={null} actions={actions} confirmResign />
      </IconStyleContext.Provider>,
    );
    const white = screen.getByText('An').closest('.wcc-player') as HTMLElement;
    const black = screen.getByText('Bình').closest('.wcc-player') as HTMLElement;
    expect(within(white).getByRole('img', { name: 'Đầu hàng' }).querySelector('img')?.getAttribute('src'))
      .toBe('/art/icons/default/resign-white.png');
    expect(within(black).getByRole('img', { name: 'Người chiến thắng' }).querySelector('img')?.getAttribute('src'))
      .toBe('/art/icons/default/winner.png');
    fireEvent.click(screen.getByRole('button', { name: 'Về menu' }));
    expect(actions.leaveGame).toHaveBeenCalledTimes(1);
  });
});

describe('OnlineGame resign dialog offline', () => {
  it('disables the dialog resign button when disconnected', () => {
    const actions = { move: vi.fn(), resign: vi.fn(), offerDraw: vi.fn(), declineDraw: vi.fn(), leaveGame: vi.fn(), search: vi.fn() };
    const view = (connected: boolean) => <OnlineGame game={game} connected={connected} ratingChange={null} actions={actions} confirmResign />;
    const { rerender } = render(view(true));
    fireEvent.click(screen.getByRole('button', { name: 'Đầu hàng' }));
    rerender(view(false));
    const dialog = screen.getByRole('dialog', { name: 'Đầu hàng?' });
    expect((within(dialog).getByRole('button', { name: 'Đầu hàng' }) as HTMLButtonElement).disabled).toBe(true);
  });

  it('marks your king for the skin result effect when the game ends by resignation', () => {
    const actions = { move: vi.fn(), resign: vi.fn(), offerDraw: vi.fn(), declineDraw: vi.fn(), leaveGame: vi.fn(), search: vi.fn() };
    const done = { ...game, snapshot: { ...game.snapshot, result: { winner: 'b' as const, reason: 'resign' as const } } };
    render(<OnlineGame game={done} connected ratingChange={null} actions={actions} confirmResign />);
    const e1 = render(<>{board.squareRenderer!({ square: 'e1', children: null, piece: null })}</>);
    expect((e1.container.firstChild as HTMLElement).dataset.fx).toBe('result-lose');
  });
});

describe('OnlineGame Wpoint', () => {
  const actions = { move: vi.fn(), resign: vi.fn(), offerDraw: vi.fn(), declineDraw: vi.fn(), leaveGame: vi.fn(), search: vi.fn() };
  const done = { ...game, snapshot: { ...game.snapshot, result: { winner: 'w' as const, reason: 'resign' as const } } };
  const rating = { gameId: 'g1', before: 1200, after: 1216 };

  it('shows the Wpoint this game earned', () => {
    render(<OnlineGame game={done} connected ratingChange={rating} wpoint={{ kind: 'award', amount: 65 }} actions={actions} confirmResign />);
    expect(screen.getByText('+65 Wpoint từ ván này')).toBeTruthy();
  });

  it('says when the daily limit is reached', () => {
    render(<OnlineGame game={done} connected ratingChange={rating} wpoint={{ kind: 'cap', games: 20 }} actions={actions} confirmResign />);
    expect(screen.getByText('Hôm nay bạn đã nhận đủ Wpoint từ 20 ván rank.')).toBeTruthy();
  });
});

describe('OnlineGame ván giao lưu và phòng riêng', () => {
  const casual = {
    ...game,
    snapshot: {
      ...game.snapshot,
      mode: 'casual' as const,
      room: 'K7P2QX',
      timeControl: { baseMinutes: 5, incrementSeconds: 3 },
      result: { winner: 'w' as const, reason: 'resign' as const },
    },
  };

  it('ghi rõ giao lưu, thời gian, mã phòng; không hiện Elo; tìm trận mới ở hàng giao lưu', () => {
    const actions = { move: vi.fn(), resign: vi.fn(), offerDraw: vi.fn(), declineDraw: vi.fn(), leaveGame: vi.fn(), search: vi.fn() };
    render(<OnlineGame game={casual} connected ratingChange={{ before: 1200, after: 1200 }} actions={actions} confirmResign />);
    expect(document.body.textContent).toContain('Cổ điển online · Giao lưu · 5+3 · Phòng K7P2QX');
    expect(screen.queryByText(/Elo của bạn|Điểm của bạn/)).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Tìm trận mới' }));
    expect(actions.search).toHaveBeenCalledWith('casual');
  });
});

it('hiện avatar và khung mà đối thủ đã chọn', () => {
  const actions = { move: vi.fn(), resign: vi.fn(), offerDraw: vi.fn(), declineDraw: vi.fn(), leaveGame: vi.fn(), search: vi.fn() };
  const snapshot = { ...game.snapshot, black: { ...game.snapshot.black, avatar: 'knight', frame: 'ruby' } };
  const { container } = render(<OnlineGame game={{ ...game, snapshot }} connected ratingChange={null} actions={actions} confirmResign />);
  const framed = container.querySelector('.wcc-player [data-frame="ruby"] img.wc-avatar-piece');
  expect(framed?.getAttribute('src')).toBe('/art/pieces/wn.png');
  // Người chưa chọn thì vẫn là avatar sinh từ tên, không khung.
  expect(container.querySelectorAll('.wcc-player [data-frame="none"] svg.wc-avatar')).toHaveLength(1);
});

it('shows a frozen provisional state without result, rating, or game actions', () => {
  const actions = { move: vi.fn(), resign: vi.fn(), offerDraw: vi.fn(), declineDraw: vi.fn(), leaveGame: vi.fn(), search: vi.fn() };
  const play = vi.spyOn(sound,'playSfx').mockReturnValue(true);
  const snapshot={...game.snapshot,moves:['e4','e5'],savingResult:true as const};
  render(<OnlineGame game={{...game,at:Date.now()-20_000,snapshot}} connected
    ratingChange={{before:1200,after:1230}} wpoint={{kind:'award',amount:25}} actions={actions} confirmResign/>);
  expect(screen.getByText('Đang chờ xác nhận lưu kết quả…')).toBeTruthy();
  expect(screen.getAllByText('5:00')).toHaveLength(2);
  expect(screen.queryByRole('button',{name:'Đầu hàng'})).toBeNull();
  expect(screen.queryByRole('button',{name:'Tìm trận mới'})).toBeNull();
  expect(screen.queryByText('1230')).toBeNull();
  expect(board.allowDragging).toBe(false);
  expect(play).not.toHaveBeenCalledWith('game-win');
});

it('holds a locally visible mate during optimistic play and pending save until the result arrives', () => {
  const actions = { move: vi.fn(), resign: vi.fn(), offerDraw: vi.fn(), declineDraw: vi.fn(), leaveGame: vi.fn(), search: vi.fn() };
  const mate=['f3','e5','g4','Qh4#'];
  const current=(moves:string[], result:Result|null, savingResult?:true, optimistic:string[]|null=null) => (
    <OnlineGame game={{...game,optimistic,snapshot:{...game.snapshot,moves,result,savingResult}}}
      connected ratingChange={null} actions={actions} confirmResign/>
  );
  const kingEffect=()=>{
    const marker=render(<>{board.squareRenderer!({square:'e1',children:null,piece:null})}</>);
    const fx=(marker.container.firstChild as HTMLElement).dataset.fx;
    marker.unmount();
    return fx;
  };
  const {rerender}=render(current(mate.slice(0,-1),null,undefined,mate));
  expect(kingEffect()).toBe('check');
  rerender(current(mate,null,true));
  expect(kingEffect()).toBe('check');
  expect(screen.getByText('Đang chờ xác nhận lưu kết quả…')).toBeTruthy();
  rerender(current(mate,{winner:'b',reason:'checkmate'}));
  expect(kingEffect()).toBe('check mate result-lose');
});
