// @vitest-environment jsdom
/** Không lộ điều bị ẩn qua VFX, dấu chiếu, trạng thái, danh sách nước, bảng thông tin (spec thẻ bài 1, 3.5, 4). */
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { type Color, newWeirdGame, parseSquare, type Played, type WeirdPiece, weirdFromFen, type WeirdState, type WeirdStatus } from 'shared';

const mocks = vi.hoisted(() => ({ vfxState: null as WeirdState | null, vfxFog: undefined as Record<string, 'thin' | 'thick'> | undefined }));
vi.mock('./WeirdVfx', () => ({
  default: ({ state, fog }: { state: WeirdState; fog?: Record<string, 'thin' | 'thick'> }) => {
    mocks.vfxState = state;
    mocks.vfxFog = fog;
    return null;
  },
}));
import { vietnamese as t } from '../i18n/locale';
import { DECKS, LOADOUTS } from './cards.test-utils';
import { actionNotation, ForbiddenDialog, pieceInfo, shownShots, shownStatus } from './gameView';
import { loopsOf } from './vfxPlan';
import WeirdBoard from './WeirdBoard';

const sq = (name: string) => parseSquare(name)!;

/** Thế cờ FEN có bài (sương của fog nếu có), thời tiết tile tường ở walls; patch: ô → trường ghi đè của quân. */
function world(fen: string, { fog, walls = [], patch = {} }: { fog?: Color; walls?: string[]; patch?: Record<string, Partial<WeirdPiece>> } = {}): WeirdState {
  const game = newWeirdGame(LOADOUTS, { seed: 1, decks: DECKS });
  const base = weirdFromFen(fen);
  const board = base.board.map((p, i) => {
    const name = 'abcdefgh'[i % 8] + (Math.floor(i / 8) + 1);
    return p ? { ...p, ...patch[name] } : null;
  });
  return {
    ...base,
    board,
    weather: { ...game.weather!, next: 99, plan: null, pending: null, tiles: walls.length ? [{ skill: 'wall', squares: walls.map(sq), left: 3 }] : [] },
    cards: { ...game.cards!, fog: fog ? { color: fog, left: 6 } : null },
  };
}

const MASKED_QUEEN = { id: 'Rw0', type: 'q', masked: true, wait: 3 } as const;

beforeAll(() => {
  HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) { this.setAttribute('open', ''); };
  HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) { this.removeAttribute('open'); };
});
afterEach(() => {
  cleanup();
  mocks.vfxState = null;
  mocks.vfxFog = undefined;
});

const board = (state: WeirdState, own: Color) =>
  render(<WeirdBoard state={state} orientation={own === 'w' ? 'white' : 'black'} enabled={false} ownSide={own} onMove={() => {}} />);
const loopsAt = (square: string) => loopsOf(mocks.vfxState!, mocks.vfxFog).filter((l) => l.squares.includes(square));

describe('VFX lặp theo góc nhìn', () => {
  it('quân trong sương đang cháy: đối thủ không có dấu cháy, chủ có', () => {
    const s = world('k7/p7/8/8/3N4/8/7P/4K3 b - - 0 1', { fog: 'w', patch: { d4: { burn: 2 } } });
    board(s, 'b');
    expect(loopsAt('d4').map((l) => l.name)).toEqual(['card.fog.thick']);
    cleanup();
    board(s, 'w');
    expect(loopsAt('d4').map((l) => l.name)).toContain('status.burn.2');
    expect(loopsAt('d4').map((l) => l.name)).toContain('card.fog.thin');
  });

  it('quân mang Băng Lạnh và Phục Sinh trong sương: đối thủ chỉ thấy sương dày, chủ thấy đủ dấu', () => {
    const s = world('k7/p7/8/8/3N4/8/7P/4K3 b - - 0 1', { fog: 'w', patch: { d4: { chill: 2, revive: 1 } } });
    board(s, 'b');
    expect(loopsAt('d4').map((l) => l.name)).toEqual(['card.fog.thick']);
    cleanup();
    board(s, 'w');
    const names = loopsAt('d4').map((l) => l.name);
    expect(names).toContain('status.chill');
    expect(names).toContain('status.revive');
    expect(names).toContain('card.fog.thin');
  });

  it('Hậu Trợ Quân giả dạng đứng trên Tường Băng: đối thủ thấy băng phủ Tốt, không thấy wq', () => {
    const s = world('k7/p7/8/8/8/3P4/7P/4K3 b - - 0 1', { walls: ['d3'], patch: { d3: MASKED_QUEEN } });
    board(s, 'b');
    expect(loopsAt('d3')).toContainEqual(expect.objectContaining({ name: 'weather.wall', sprite: 'wp' }));
    expect(JSON.stringify(loopsOf(mocks.vfxState!))).not.toContain('wq');
  });
});

describe('VFX một lần theo góc nhìn', () => {
  it('quân trong sương cháy chết vì thời tiết: đối thủ không có hiệu ứng chết, chủ có', () => {
    // Định danh quân là ô xuất phát (Mã g1).
    const before = world('k7/p7/8/8/3N4/8/7P/4K3 b - - 0 1', { fog: 'w', patch: { d4: { id: 'g1' } } });
    const after = { ...before, board: before.board.map((p, i) => (i === sq('d4') ? null : p)) };
    const events = [{ type: 'burned', piece: before.board[sq('d4')]!.id, square: 'd4' }] as const;
    const move = { from: 'a7', to: 'a6' };
    expect(shownShots(before, after, move, events, 'b').map((s) => s.name)).not.toContain('death.burned');
    expect(shownShots(before, after, move, events, 'w').map((s) => s.name)).toContain('death.burned');
  });

  it('Suy Giảm không lộ ô của quân địch đang ẩn trong sương đối thủ', () => {
    const before = world('k7/p7/8/8/8/2N5/7P/4K3 b - - 0 1', { fog: 'w', patch: { c3: { weak: 1 } } });
    const after = world('k7/p7/8/8/8/2N5/7P/4K3 b - - 0 1', { fog: 'w', patch: { c3: { weak: 2 } } });
    const events = [{ type: 'card', card: 'weaken', color: 'b', targets: [] }] as const;
    const enemyView = shownShots(before, after, { from: '', to: '' }, events, 'b');
    const ownerView = shownShots(before, after, { from: '', to: '' }, events, 'w');
    expect(enemyView[0]?.squares).not.toContain('c3');
    expect(ownerView[0]?.squares).toContain('c3');
  });
});

describe('chiếu Vua bị ẩn với người xem', () => {
  // Xe Trắng e1 chiếu Vua Đen e8 trong sương của Đen.
  const checked = world('4k3/p7/8/8/8/8/8/K3R3 b - - 0 1', { fog: 'b' });
  const played: Played = { state: checked, events: [], notation: 'Ra1-e1+' };

  it('danh sách nước: Trắng không thấy dấu +, Đen thấy; hiện thật thì thấy', () => {
    expect(actionNotation({ from: 'a1', to: 'e1' }, played, 'w', 'w', t)).toBe('Ra1-e1');
    expect(actionNotation({ from: 'a1', to: 'e1' }, played, 'w', 'b', t)).toBe('Ra1-e1+');
    expect(actionNotation({ from: 'a1', to: 'e1' }, played, 'w', null, t)).toBe('Ra1-e1+');
  });

  it('trạng thái: Trắng không thấy "chiếu", Đen thấy', () => {
    const status: WeirdStatus = { over: false, turn: 'b', check: true };
    expect(shownStatus(status, checked, 'w')).toEqual({ over: false, turn: 'b', check: false });
    expect(shownStatus(status, checked, 'b')).toEqual(status);
  });
});

describe('danh sách nước: tên lá theo ngôn ngữ', () => {
  const played: Played = { state: world('k7/p7/8/8/8/8/7P/4K3 w - - 0 1'), events: [], notation: '[x]' };
  it('lá, đổi bài, nước giả, phục sinh', () => {
    expect(actionNotation({ card: 'stun', hand: 0, targets: ['g8'] }, played, 'w', 'b', t)).toBe('[Choáng g8]');
    expect(actionNotation({ card: 'reinforce', hand: 0, targets: ['d3'], piece: 'q' }, played, 'w', 'b', t)).toBe('[Trợ Quân d3]');
    expect(actionNotation({ card: 'fog', hand: 0 }, played, 'w', 'b', t)).toBe('[Sương Mù]');
    expect(actionNotation({ swap: 'drop' }, played, 'w', 'b', t)).toBe('[Đổi bài]');
    expect(actionNotation({ ghost: { from: 'e2', to: 'e4' } }, played, 'w', 'b', t)).toBe('[Nước giả]');
    expect(actionNotation({ ghost: { from: 'e2', to: 'e4' } }, played, 'w', 'w', t)).toBe('[Nước giả e2-e4]');
    expect(actionNotation({ ghost: null }, played, 'w', 'w', t)).toBe('[Nước giả]');
    const raised: Played = {
      ...played,
      events: [{ type: 'revive', piece: 'Vwp1', square: 'd4', kind: 'p' }],
    };
    expect(actionNotation({ revive: 'd4' }, raised, 'w', 'b', t)).toBe('[Phục Sinh d4]');
    expect(actionNotation({ revive: 'd4' }, played, 'w', 'b', t)).toBe('[Bỏ phục sinh]');
    expect(actionNotation({ revive: null }, played, 'w', 'w', t)).toBe('[Bỏ phục sinh]');
  });
});

describe('Trợ Quân đã bị Lộ Diện: số chờ hiện cho cả hai bên', () => {
  const fen = 'k7/p7/8/8/8/3P4/7P/4K3 b - - 0 1';
  const label = (square: string) => screen.getByRole('gridcell', { name: new RegExp(`^${square}\\b`) }).getAttribute('aria-label') ?? '';

  it('nhãn ô và bảng thông tin', () => {
    const known = world(fen, { patch: { d3: { ...MASKED_QUEEN, known: true } } });
    board(known, 'b');
    expect(label('d3')).toContain(t('cards.tag.waiting', 3));
    expect(pieceInfo(known.board[sq('d3')]!, 'd3', t, 'b').status).toContain(t('cards.tag.waiting', 3));
    cleanup();
    // Chưa bị Lộ Diện: đối thủ không thấy số chờ.
    const hidden = world(fen, { patch: { d3: MASKED_QUEEN } });
    board(hidden, 'b');
    expect(label('d3')).not.toContain('Trợ Quân chờ');
  });
});

describe('cảnh báo bị cấm (spec 3.4 mục 1)', () => {
  it('controlled: "Không thể đi: ô này đang bị khống chế."; effect: lời cũ', () => {
    render(<ForbiddenDialog reason="controlled" onClose={() => {}} />);
    expect(screen.getByText('Không thể đi: ô này đang bị khống chế.')).toBeTruthy();
    cleanup();
    render(<ForbiddenDialog reason="effect" onClose={() => {}} />);
    expect(screen.getByText(t('weirdLocal.forbiddenWarning'))).toBeTruthy();
  });
});
