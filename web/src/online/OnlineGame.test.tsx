// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import OnlineGame from './OnlineGame';

vi.mock('react-chessboard', () => ({ Chessboard: () => null }));
afterEach(cleanup);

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

  it('labels the leave button "Về menu" after the game', () => {
    const actions = { move: vi.fn(), resign: vi.fn(), offerDraw: vi.fn(), declineDraw: vi.fn(), leaveGame: vi.fn(), search: vi.fn() };
    const done = { ...game, snapshot: { ...game.snapshot, result: { winner: 'b' as const, reason: 'resign' as const } } };
    render(<OnlineGame game={done} connected ratingChange={null} actions={actions} confirmResign />);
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
});
