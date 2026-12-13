// @vitest-environment jsdom
import { act, cleanup, render } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import PixelBoard, { type MoveFx } from './board';
import { outcomeFor } from './board-fx';
import type { PieceCode } from './game-data';
import { HORRORFIC } from './skin';

afterEach(cleanup);
beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

const src = (code: PieceCode) => `/art/pieces/${code}.png`;
const pieces: Partial<Record<string, PieceCode>> = { e4: 'wp', e1: 'wk', e8: 'bk', d5: 'bp' };

const square = (sq: string) => document.querySelector<HTMLElement>(`[data-sq='${sq}']`)!;
const layer = (sq: string, fx: string) => square(sq).querySelector<HTMLElement>(`.wc-fx[data-fx='${fx}']`);

it('gắn data-fx move lên ô đích rồi gỡ sau hiệu ứng', () => {
  const fx: MoveFx = { id: 1, from: 'e2', to: 'e4', capture: false, check: null };
  render(<PixelBoard pieces={pieces} pieceSrc={src} fx={fx} />);
  expect(square('e4').dataset.fx).toBe('move');
  expect(layer('e4', 'move')?.dataset.skin).toBe('default');
  act(() => void vi.advanceTimersByTime(1300));
  expect(square('e4').dataset.fx).toBeUndefined();
  expect(layer('e4', 'move')).toBeNull();
});

it('ăn quân và phong cấp dùng capture và promote thay cho move', () => {
  const fx: MoveFx = { id: 2, from: 'e4', to: 'd5', capture: true, check: null, promote: true };
  render(<PixelBoard pieces={{ ...pieces, d5: 'wq' }} pieceSrc={src} fx={fx} />);
  expect(square('d5').dataset.fx).toBe('capture promote');
});

it('uses both Horrorfic layers on promotion and the winning side on the ground', () => {
  const fx: MoveFx = { id: 2, from: 'f2', to: 'e1', capture: true, check: null, promote: true };
  const view = render(
    <PixelBoard pieces={{ ...pieces, e1: 'bn' }} pieceSrc={src} fx={fx} showcaseSkin={HORRORFIC} result="lose" orientation="w" />,
  );
  const vfx = Array.from(square('e1').querySelectorAll<HTMLElement>("[data-fx='promote']"));
  expect(vfx.map((effect) => [effect.dataset.layer, effect.dataset.side])).toEqual([['under', 'b'], ['over', 'b']]);
  expect(square('e1').dataset.fx).toBe('promote');
  expect(view.container.querySelector('.wc-horror-engraving')?.getAttribute('data-winner')).toBe('b');
  expect(square('e4').querySelector('img')?.getAttribute('src')).toContain('/pieces/wz.png');
  act(() => void vi.advanceTimersByTime(1300));
  expect(layer('e1', 'promote')).toBeNull();
  expect(view.container.querySelector('.wc-horror-engraving')?.getAttribute('data-winner')).toBe('b');
});

it('keeps the same Horrorfic capture effect for a rerender and restarts it for a new move on the same square', () => {
  const fx: MoveFx = { id: 1, from: 'f3', to: 'd4', capture: true, check: null };
  const board = (id: number, piece: PieceCode) => (
    <PixelBoard pieces={{ ...pieces, d4: piece }} pieceSrc={src} fx={{ ...fx, id }} showcaseSkin={HORRORFIC} />
  );
  const view = render(board(1, 'wn'));
  const first = layer('d4', 'capture');
  expect(first?.dataset.side).toBe('w');
  expect(square('d4').querySelector('.wc-horror-idle-effect')?.getAttribute('data-sprite')).toBe('wn');
  view.rerender(board(1, 'wn'));
  expect(layer('d4', 'capture')).toBe(first);
  view.rerender(board(2, 'bb'));
  expect(layer('d4', 'capture')).not.toBe(first);
  expect(layer('d4', 'capture')?.dataset.side).toBe('b');
  expect(square('d4').querySelector('.wc-horror-idle-effect')?.getAttribute('data-sprite')).toBe('bb');
});

it('đánh dấu ô vua bị chiếu chừng nào nước đó còn hiện', () => {
  const fx: MoveFx = { id: 3, from: 'e2', to: 'e4', capture: false, check: 'e8' };
  render(<PixelBoard pieces={pieces} pieceSrc={src} fx={fx} />);
  act(() => void vi.advanceTimersByTime(1300));
  expect(square('e8').dataset.fx).toBe('check');
});

it('hiệu ứng của nước đi theo skin của bên vừa đi, idle theo skin của chủ quân', () => {
  const fx: MoveFx = { id: 4, from: 'd7', to: 'd5', capture: false, check: null };
  render(<PixelBoard pieces={pieces} pieceSrc={src} fx={fx} sideSkins={{ b: 'royal-crimson' }} />);
  expect(layer('d5', 'move')?.dataset.skin).toBe('royal-crimson');
  expect(layer('d5', 'idle')?.dataset.skin).toBe('royal-crimson');
  expect(layer('e4', 'idle')?.dataset.skin).toBe('default');
  expect(layer('e5', 'idle')).toBeNull();
});

it('đánh giá nước đi và kết quả ván luôn dùng skin của mình', () => {
  render(
    <PixelBoard pieces={pieces} pieceSrc={src} sideSkins={{ w: 'sakura-blossom', b: 'royal-crimson' }}
      judgement={{ square: 'd5', kind: 'blunder' }} result="win" orientation="b" />,
  );
  expect(layer('d5', 'eval-blunder')?.dataset.skin).toBe('default');
  expect(square('e8').dataset.fx).toBe('result-win');
  expect(layer('e8', 'result-win')?.dataset.skin).toBe('default');
});

it('có lớp ambient cho khung bàn theo skin của mình', () => {
  const { container } = render(<PixelBoard pieces={pieces} pieceSrc={src} sideSkins={{ b: 'royal-crimson' }} />);
  expect(container.querySelector<HTMLElement>(".wc-fx[data-fx='ambient']")?.dataset.skin).toBe('default');
});

it('đổi kết quả ván thành thắng, thua hoặc hòa theo phía của người chơi', () => {
  expect(outcomeFor({ winner: 'w' }, 'w')).toBe('win');
  expect(outcomeFor({ winner: 'w' }, 'b')).toBe('lose');
  expect(outcomeFor({ winner: null }, 'b')).toBe('draw');
  expect(outcomeFor(null, 'w')).toBeUndefined();
});

it('gắn mate lên ô vua bị chiếu hết theo skin của bên bị chiếu hết, cả hai phía', () => {
  render(<PixelBoard pieces={pieces} pieceSrc={src} sideSkins={{ b: 'royal-crimson' }} mated="b" />);
  expect(square('e8').dataset.fx).toBe('mate');
  expect(layer('e8', 'mate')?.dataset.skin).toBe('royal-crimson');
  cleanup();
  render(<PixelBoard pieces={pieces} pieceSrc={src} sideSkins={{ b: 'royal-crimson' }} mated="w" result="lose" orientation="w" />);
  expect(square('e1').dataset.fx).toBe('mate result-lose');
  expect(layer('e1', 'mate')?.dataset.skin).toBe('default');
});

it('bóng giả Lượt Ma của phía bên kia bàn cũng xoay khi bật quay quân', () => {
  const { container } = render(
    <PixelBoard pieces={pieces} pieceSrc={src} orientation="w" ghosts={{ c3: 'wn', f6: 'bn' }} />,
  );
  const ghost = (sq: string) => container.querySelector(`[data-sq="${sq}"] .wcb-piece.ghost`) as HTMLElement;
  expect(ghost('c3').hasAttribute('data-far')).toBe(false);
  expect(ghost('f6').hasAttribute('data-far')).toBe(true);
});
