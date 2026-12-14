// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { type CardCode, type Color, newWeirdGame, type SwapInput, type WeirdState } from 'shared';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import CardPanel, { nextSquares } from './CardPanel';
import { DECKS, LOADOUTS } from './cards.test-utils';

const panel = (state: WeirdState, props: Partial<{ onSwap: (input: SwapInput) => void; side: Color }> = {}) =>
  render(<CardPanel state={state} side={props.side ?? 'w'} selected={null} onSelect={() => {}} onSwap={props.onSwap ?? (() => {})} disabled={false}>
    {(slots) => <>{slots?.energy}{slots?.hand}{slots?.info}</>}
  </CardPanel>);

beforeAll(() => {
  HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) { this.setAttribute('open', ''); };
  HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) { this.removeAttribute('open'); };
});
afterEach(cleanup);

describe('CardPanel', () => {
  it('đầu ván hiện 3 lá, năng lượng 0/3, bộ còn 17, đã đánh 0/10', () => {
    panel(newWeirdGame(LOADOUTS, { seed: 1, decks: DECKS }));
    expect(screen.getByLabelText('Bài trên tay').querySelectorAll('.wc-card')).toHaveLength(3);
    expect(screen.getByText('0/3')).toBeTruthy();
    expect(screen.getByText('Bộ còn 17')).toBeTruthy();
    expect(screen.getByText('Đã đánh 0/10')).toBeTruthy();
    // Bài đối thủ: chỉ số lá, danh sách 20 lá gốc công khai.
    expect(screen.getByText(/Đối thủ cầm 3 lá/)).toBeTruthy();
    expect(screen.getByText('Bộ đối thủ còn 17')).toBeTruthy();
  });

  it('không phải lượt mình: lá mờ với lý do "Chưa đến lượt"', () => {
    panel(newWeirdGame(LOADOUTS, { seed: 1, decks: DECKS }), { side: 'b' });
    const cards = [...screen.getByLabelText('Bài trên tay').querySelectorAll<HTMLButtonElement>('.wc-card')];
    expect(cards.every((c) => c.dataset.blocked === 'true' && c.title === 'Chưa đến lượt')).toBe(true);
    fireEvent.click(cards[0], { detail: 0 });
    expect(screen.getByRole('dialog')).toBeTruthy();
  });

  it('hàng chờ: bấm vào để bỏ 1 lá trên tay hoặc bỏ lá mới', () => {
    // Tay đã đủ 5 lá và có 1 lá chờ (dựng thẳng phần bài của Trắng).
    const start = newWeirdGame(LOADOUTS, { seed: 1, decks: DECKS });
    const hand: CardCode[] = ['supply', 'stun', 'stun', 'expose', 'cool'];
    const state: WeirdState = { ...start, cards: { ...start.cards!, w: { ...start.cards!.w, hand, queue: ['fog'] } } };
    const onSwap = vi.fn();
    panel(state, { onSwap });
    fireEvent.click(screen.getByRole('button', { name: 'Hàng chờ đổi: 1' }));
    expect(screen.getByText('Lá mới: Sương Mù. Bỏ 1 lá trên tay để lấy lá mới, hoặc bỏ lá mới.')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Bỏ Hạ Nhiệt' }));
    expect(onSwap).toHaveBeenLastCalledWith({ swap: 4 });
    fireEvent.click(screen.getByRole('button', { name: 'Hàng chờ đổi: 1' }));
    fireEvent.click(screen.getByRole('button', { name: 'Bỏ lá mới' }));
    expect(onSwap).toHaveBeenLastCalledWith({ swap: 'drop' });
  });

  it('bước chọn mục tiêu: ô kế tiếp theo phần đã bấm', () => {
    const targets = [['a1', 'b2'], ['a1', 'c3'], ['d4', 'e5']];
    expect(nextSquares({ targets, picked: [] }).sort()).toEqual(['a1', 'd4']);
    expect(nextSquares({ targets, picked: ['a1'] }).sort()).toEqual(['b2', 'c3']);
    expect(nextSquares({ targets, picked: ['d4', 'e5'] })).toEqual([]);
  });

  it('mặt trước có tên, mô tả, khung vàng theo loại, icon chi phí/lá và lật được sang mặt sau theo quân cờ', () => {
    const start = newWeirdGame(LOADOUTS, { seed: 1, decks: DECKS });
    const hand: CardCode[] = ['stun', 'cool', 'fog'];
    const state: WeirdState = { ...start, cards: { ...start.cards!, w: { ...start.cards!.w, hand } } };
    panel(state);
    const stunBtn = screen.getByRole('button', { name: 'Choáng' });
    const face = stunBtn.querySelector('.wcw-card-face')!;
    expect(face.getAttribute('data-category')).toBe('control');
    expect(face.querySelector('.wcw-card-title')?.textContent).toBe('Choáng');
    expect(face.querySelector('.wcw-card-effect')?.textContent).toContain('choáng 1 lượt');
    const srcs = [...face.querySelectorAll('img')].map((img) => img.getAttribute('src'));
    expect(srcs).toEqual([
      '/art/cards/frame-control.png',
      '/art/cards/cost-move.png',
      '/art/icons/cards/stun.png',
    ]);

    fireEvent.click(stunBtn, { detail: 0 });
    const preview = screen.getByRole('dialog');
    expect(preview.querySelector('.wcw-preview-face .wcw-card-frame')?.getAttribute('src')).toBe('/art/cards/frame-control.png');
    fireEvent.click(screen.getByRole('button', { name: 'Xem mặt sau' }));
    expect(preview.querySelector('.wcw-preview-face .wcw-card-frame')?.getAttribute('src')).toBe('/art/cards/back-control.png');
    fireEvent.click(screen.getByRole('button', { name: 'Xem mặt trước' }));
    expect(preview.querySelector('.wcw-preview-face .wcw-card-frame')?.getAttribute('src')).toBe('/art/cards/frame-control.png');
  });
});
