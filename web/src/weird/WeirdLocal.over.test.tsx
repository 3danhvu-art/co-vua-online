// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PRESETS, presetFor } from 'shared';

// Ván đã hết (luật thật không còn nước) trong khi góc nhìn của bên đi vẫn còn nước ăn bị cấm.
const mocks = vi.hoisted(() => ({ over: true, view: 1, reason: 'stalemate' as 'stalemate' | 'checkmate' | 'fifty' }));
vi.mock('shared', async (orig) => {
  const real = await orig<typeof import('shared')>();
  return {
    ...real,
    weirdStatus: (state: Parameters<typeof real.weirdStatus>[0]) =>
      mocks.over ? { over: true as const, winner: null, reason: mocks.reason } : real.weirdStatus(state),
    viewMoves: (state: Parameters<typeof real.viewMoves>[0]) => (mocks.view ? real.viewMoves(state) : []),
  };
});
import WeirdLocal from './WeirdLocal';

const KEY = 'co-vua:weird-chung-may';
const NOTE = 'Các nước ăn còn lại đều bị cấm vì hiệu ứng của quân bị ăn sẽ làm lộ Vua.';
beforeEach(() => {
  localStorage.setItem(KEY, JSON.stringify({ v: 2, white: presetFor('w', PRESETS[0]), black: presetFor('b', PRESETS[0]), moves: [] }));
  mocks.over = true;
  mocks.view = 1;
  mocks.reason = 'stalemate';
});
afterEach(cleanup);

describe('WeirdLocal hết ván vì nước ăn bị cấm', () => {
  it('hiện dòng giải thích khi hết ván mà góc nhìn còn nước', () => {
    render(<WeirdLocal />);
    expect(screen.getByText(NOTE)).toBeTruthy();
  });
  it('không hiện khi ván hòa vì luật khác (còn nước thật)', () => {
    mocks.reason = 'fifty';
    render(<WeirdLocal />);
    expect(screen.queryByText(NOTE)).toBeNull();
  });
  it('không hiện khi góc nhìn cũng hết nước, hoặc ván chưa hết', () => {
    mocks.view = 0;
    const { unmount } = render(<WeirdLocal />);
    expect(screen.queryByText(NOTE)).toBeNull();
    unmount();
    mocks.over = false;
    mocks.view = 1;
    render(<WeirdLocal />);
    expect(screen.queryByText(NOTE)).toBeNull();
  });
});

describe('WeirdLocal chiếu hết', () => {
  it('gắn hiệu ứng mate lên vua của bên bị chiếu hết', () => {
    mocks.reason = 'checkmate';
    const { container } = render(<WeirdLocal />);
    const king = container.querySelector<HTMLElement>("[data-sq='e1']");
    expect(king?.dataset.fx?.split(' ')).toContain('mate');
    expect(container.querySelector("[data-sq='e8'] .wc-fx[data-fx='mate']")).toBeNull();
  });
});
