// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { type CardCode, type Color, newWeirdGame, type SwapInput, type WeirdState } from 'shared';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { reconcileHandUids, spawnCastTrail } from './cardMotion';
import CardPanel, { nextSquares } from './CardPanel';
import { DECKS, LOADOUTS } from './cards.test-utils';

const panel = (
  state: WeirdState,
  props: Partial<{
    onSwap: (input: SwapInput) => void;
    onSelect: (hand: number | null) => void;
    side: Color;
    selected: number | null;
  }> = {},
) =>
  render(
    <CardPanel
      state={state}
      side={props.side ?? 'w'}
      selected={props.selected ?? null}
      onSelect={props.onSelect ?? (() => {})}
      onSwap={props.onSwap ?? (() => {})}
      disabled={false}
    >
      {(slots) => <>{slots?.backs}{slots?.energy}{slots?.hand}{slots?.info}</>}
    </CardPanel>,
  );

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
    const hand: CardCode[] = ['revive', 'stun', 'stun', 'expose', 'cool'];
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
    expect(face.querySelector('.wcw-card-effect')?.textContent).toContain('choáng 2 lượt');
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

  it('chống ấn nhầm: bấm đơn vào Sương Mù chỉ nhấc lá & hiện nút Dùng lá, không tự kích hoạt', () => {
    const start = newWeirdGame(LOADOUTS, { seed: 1, decks: DECKS });
    const hand: CardCode[] = ['fog', 'stun'];
    const state: WeirdState = { ...start, cards: { ...start.cards!, w: { ...start.cards!.w, hand } } };
    const onSelect = vi.fn();
    panel(state, { onSelect });
    const fogBtn = screen.getByRole('button', { name: 'Sương Mù' });

    fireEvent(fogBtn, new MouseEvent('pointerdown', { bubbles: true, button: 0, clientX: 80, clientY: 500 }));
    fireEvent(window, new MouseEvent('pointerup', { bubbles: true, button: 0, clientX: 80, clientY: 500 }));
    expect(onSelect).not.toHaveBeenCalled();

    const confirmBtn = screen.getByRole('button', { name: /Dùng lá/ });
    fireEvent.click(confirmBtn);
    expect(onSelect).toHaveBeenCalledWith(0);
  });

  it('bấm đơn lá bị khóa hiện lý do tại chỗ và không gọi chọn lá', () => {
    const onSelect = vi.fn();
    panel(newWeirdGame(LOADOUTS, { seed: 1, decks: DECKS }), { side: 'b', onSelect });
    const firstCard = screen.getByLabelText('Bài trên tay').querySelector<HTMLButtonElement>('.wc-card')!;

    fireEvent(firstCard, new MouseEvent('pointerdown', { bubbles: true, button: 0, clientX: 60, clientY: 500 }));
    fireEvent(window, new MouseEvent('pointerup', { bubbles: true, button: 0, clientX: 60, clientY: 500 }));
    expect(onSelect).not.toHaveBeenCalled();
    expect(screen.getByLabelText('Bài trên tay').querySelector('.wcw-blocked-pill')?.textContent).toBe('Chưa đến lượt');
  });

  it('chuột phải mở xem chi tiết và lật 3D giữa mặt trước và mặt sau', () => {
    const start = newWeirdGame(LOADOUTS, { seed: 1, decks: DECKS });
    const hand: CardCode[] = ['stun'];
    const state: WeirdState = { ...start, cards: { ...start.cards!, w: { ...start.cards!.w, hand } } };
    panel(state);
    const stunBtn = screen.getByRole('button', { name: 'Choáng' });

    fireEvent.contextMenu(stunBtn);
    const preview = screen.getByRole('dialog');
    const flipper = preview.querySelector('.wcw-preview-flipper')!;
    expect(flipper.getAttribute('data-flipped')).toBe('false');
    fireEvent.click(screen.getByRole('button', { name: 'Xem mặt sau' }));
    expect(flipper.getAttribute('data-flipped')).toBe('true');
  });

  it('bài đối thủ luôn chỉ dùng mặt sau trung tính back.png, không lộ hệ bài', () => {
    panel(newWeirdGame(LOADOUTS, { seed: 1, decks: DECKS }));
    const backs = [...document.querySelectorAll('.wcw-back-fan img')].map((img) => img.getAttribute('src'));
    expect(backs).toEqual(['/art/cards/back.png', '/art/cards/back.png', '/art/cards/back.png']);
  });

  it('reconcileHandUids: giữ UID ổn định, chỉ đánh dấu lá mới rút khi ván chạy thật và không lặp lại khi Undo', () => {
    let seq = 1;
    const alloc = () => seq++;
    const init = { hand: ['stun', 'cool', 'fog'] as CardCode[], deckCount: 17, played: 0, queueCount: 0 };

    const mountStatic = reconcileHandUids(null, [], init, alloc, false);
    expect(mountStatic).toEqual({ uids: [1, 2, 3], drawnUids: [], overflowCount: 0 });

    seq = 1;
    const deal = reconcileHandUids(null, [], init, alloc, true);
    expect(deal).toEqual({ uids: [1, 2, 3], drawnUids: [1, 2, 3], overflowCount: 0 });

    // Đánh 'stun' (index 0) và rút 2 lá mới ('revive', 'expose'): giữ UID của cool(2), fog(3), cấp mới 4,5.
    const afterPlayAndDraw = reconcileHandUids(
      init,
      deal.uids,
      { hand: ['cool', 'fog', 'revive', 'expose'], deckCount: 15, played: 1, queueCount: 0 },
      alloc,
      true,
    );
    expect(afterPlayAndDraw).toEqual({ uids: [2, 3, 4, 5], drawnUids: [4, 5], overflowCount: 0 });

    // Tràn tay 5 lá vào hàng chờ đổi: tính đúng overflowCount = 1.
    const full = { hand: ['cool', 'fog', 'revive', 'expose', 'stun'] as CardCode[], deckCount: 14, played: 1, queueCount: 0 };
    const overflow = reconcileHandUids(
      full,
      [2, 3, 4, 5, 6],
      { ...full, deckCount: 13, queueCount: 1 },
      alloc,
      true,
    );
    expect(overflow).toEqual({ uids: [2, 3, 4, 5, 6], drawnUids: [], overflowCount: 1 });

    // Undo (allowAnimate = false): không có lá mới rút hay overflow.
    const undo = reconcileHandUids(full, [2, 3, 4, 5, 6], init, alloc, false);
    expect(undo.drawnUids).toEqual([]);
    expect(undo.overflowCount).toBe(0);

    // Đổi bài từ hàng chờ: thay đúng khe bị đổi bằng UID mới.
    const swap = reconcileHandUids(
      { ...full, deckCount: 13, queueCount: 1 },
      [2, 3, 4, 5, 6],
      { hand: ['cool', 'shorten', 'revive', 'expose', 'stun'], deckCount: 13, played: 1, queueCount: 0 },
      alloc,
      true,
    );
    expect(swap.uids[0]).toBe(2);
    expect(swap.uids[1]).not.toBe(3);
    expect(swap.drawnUids).toEqual([swap.uids[1]]);
    expect(swap.overflowCount).toBe(0);
  });

  it('weird-play.css không ghi đè layout bàn cờ thẻ bài dù Vite đổi thứ tự CSS', async () => {
    const { readFileSync } = (await import(/* @vite-ignore */ 'node:fs' as string)) as {
      readFileSync: (path: string, encoding: 'utf8') => string;
    };
    const weirdPlayCss = readFileSync('src/ui/weird-play.css', 'utf8');
    expect(weirdPlayCss).toContain('.wcw-table:not(.wcw-card-table) .wcw-board');
    expect(weirdPlayCss).toContain('.wcw-table:not(.wcw-card-table) .wcw-board .wcb-frame');
    expect(weirdPlayCss).not.toMatch(/^\.wcw-table\s*\{[^}]*grid-template-columns/m);
    expect(weirdPlayCss).not.toMatch(/^\.wcw-table\s+\.wcw-board\s*\{/m);

    const weirdCss = readFileSync('src/ui/weird.css', 'utf8');
    expect(weirdCss).toContain('.wc-card:not(.wcw-gesture-card) img');
    const cardTableCss = readFileSync('src/ui/weird-card-table.css', 'utf8');
    expect(cardTableCss).toContain('.wcw-card-face .wcw-card-art-slot .wcw-card-emblem');
    expect(cardTableCss).toContain('overflow: hidden;');
  });

  it('spawnCastTrail tạo canvas .wcw-cast-trail khi có context 2D và bỏ qua khi giảm chuyển động', () => {
    const fillRect = vi.fn();
    const clearRect = vi.fn();
    const strokeRect = vi.fn();
    const origGetContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function () {
      return { fillRect, clearRect, strokeRect, fillStyle: '', strokeStyle: '', lineWidth: 1, globalAlpha: 1, imageSmoothingEnabled: true };
    } as unknown as HTMLCanvasElement['getContext'];
    const prevMotion = document.documentElement.dataset.motion;
    try {
      delete document.documentElement.dataset.motion;
      spawnCastTrail({ x: 80, y: 500 }, [{ x: 240, y: 200 }], 'tile');
      const canvas = document.querySelector<HTMLCanvasElement>('.wcw-cast-trail');
      expect(canvas).toBeTruthy();
      canvas?.remove();

      document.documentElement.dataset.motion = 'reduce';
      spawnCastTrail({ x: 80, y: 500 }, [{ x: 240, y: 200 }], 'tile');
      expect(document.querySelector('.wcw-cast-trail')).toBeNull();
    } finally {
      HTMLCanvasElement.prototype.getContext = origGetContext;
      if (prevMotion === undefined) delete document.documentElement.dataset.motion;
      else document.documentElement.dataset.motion = prevMotion;
    }
  });
});
