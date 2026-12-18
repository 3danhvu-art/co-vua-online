// @vitest-environment jsdom
import { cleanup, render, screen, act, fireEvent, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { newWeirdGame, parseSquare, weirdFromFen, weirdView, type WeirdPiece } from 'shared';
import { vietnamese } from '../i18n/locale';
import { DECKS, LOADOUTS } from './cards.test-utils';
import WeirdBoard from './WeirdBoard';
import { pieceCountersOf } from './pieceCounterData';

vi.mock('./WeirdVfx', () => ({ default: () => null }));
const i = (name: string) => parseSquare(name)!;
const base = newWeirdGame(LOADOUTS, { decks: DECKS, seed: 35 });
const at = (sq: string) => screen.getByRole('gridcell', { name: new RegExp('^' + sq + '\\b') });
function position(patch: Record<string, Partial<WeirdPiece>>) {
  const s = weirdFromFen('k7/7p/8/8/3N4/4N3/4P3/4K3 w - - 0 1');
  return {
    ...s, weather: null, cards: base.cards,
    board: s.board.map((p, n) => {
      const sq = 'abcdefgh'[n % 8] + (Math.floor(n / 8) + 1);
      return p ? { ...p, ...patch[sq] } : null;
    }),
  };
}
afterEach(() => { cleanup(); vi.useRealTimers(); delete document.documentElement.dataset.motion; });

describe('piece timer UI without rule changes', () => {
  it('projects existing turn values verbatim, including multiple watches, with Burn a separate stack, and excludes 0 or Infinity', () => {
    const state = position({
      d4: { boost: 2, fear: 4, stun: 1, weak: 3, chill: 12, burn: 4, revive: 5 },
      e3: { type: 'z', wait: 1 }, e2: { wait: 1 }, h7: { weak: Infinity },
    });
    state.cards = { ...state.cards!, reviveWatches: [3, 2].map((turns, n) => ({
      color: 'b', type: 'n', square: i('d4'), victimId: `victim${n}`, killerId: state.board[i('d4')]!.id, turns,
    })) };
    const counts = pieceCountersOf(state, null, vietnamese);
    expect(counts.d4?.map(({kind,value}) => [kind,value])).toEqual([
      ['stun', 1], ['chill', 12], ['weak', 3], ['fear', 4], ['boost', 2], ['revive', 5], ['revive-target', 3], ['revive-target', 2], ['burn', 4],
    ]);
    expect(counts.e3?.[0]).toMatchObject({ kind: 'zombie', value: 1 });
    expect(counts.e2?.[0]).toMatchObject({ kind: 'shield', value: 1 });
    expect(counts.d4?.at(-1)).toMatchObject({kind:'burn',value:4,metric:'stack'});
    expect(counts.h7).toBeUndefined();
    expect(state.board[i('d4')]).toMatchObject({ burn: 4, boost: 2 });
  });

  it('hides the disguised wait sentinel and fogged status from the opposing view', () => {
    const s = position({ e3: { id: 'Rw0', type: 'q', masked: true, wait: 7 }, d4: { stun: 2 } });
    const enemy = weirdView(s, 'b');
    expect(enemy.board[i('e3')]?.wait).toBe(1);
    expect(pieceCountersOf(enemy, 'b', vietnamese).e3).toBeUndefined();
    expect(pieceCountersOf(weirdView(s, 'w'), 'w', vietnamese).e3?.[0].value).toBe(7);
    s.cards = { ...s.cards!, fog: { color: 'w', left: 1 } };
    const {container} = render(<WeirdBoard state={s} orientation="black" ownSide="b" enabled={false} onMove={() => {}} />);
    expect(container.querySelectorAll('.wcb-counter, .wcb-counter-detail')).toHaveLength(0);
    expect(at('d4').getAttribute('aria-label')).not.toMatch(/choáng/i);
    expect(at('e3').getAttribute('aria-label')).not.toMatch(/trợ quân/i);
    fireEvent.click(at('e3'));
    expect(container.querySelector('[data-counter-square=e3]')).toBeNull();
  });

  it('shows a two-digit duration alone and a single group size (not turns) for mixed effects', () => {
    const {container} = render(<WeirdBoard state={position({ e3: { chill: 12 }, d4: { chill: 12, fear: 3, burn: 2 } })}
      orientation="black" enabled onMove={() => {}} />);
    expect(at('e3').querySelector('.wcb-counter')?.textContent).toBe('12');
    expect(at('e3').querySelector('.wcb-counter')?.getAttribute('data-counter-metric')).toBe('turn');
    const cell = at('d4');
    expect(cell.querySelectorAll('.wcb-counter')).toHaveLength(1);
    expect(cell.querySelector('.wcb-counter')?.textContent).toBe('3');
    expect(cell.querySelector('.wcb-counter')?.getAttribute('data-counter-metric')).toBe('group');
    expect(cell.querySelector('.wcb-tag')).toBeNull();
    expect(container.querySelector('[data-counter-square=d4]')).toBeNull();
    fireEvent.pointerOver(cell.querySelector('.wcb-counter')!, { pointerType:'mouse', buttons:0 });
    const tip = screen.getByRole('tooltip');
    expect(within(tip).getAllByRole('listitem')).toHaveLength(3);
    expect(tip.textContent).toContain('băng lạnh 12 lượt');
    expect(within(tip).getByText('Cháy: 2 tầng').closest('li')?.getAttribute('data-counter-metric')).toBe('stack');
    fireEvent.keyDown(cell, {key:'Escape'});
    expect(screen.queryByRole('tooltip')).toBeNull();
    expect(cell.getAttribute('aria-label')).toContain('bị giảm tầm, còn 3 nước');
  });

  it('hides the detail and number while the piece slides, then restores the number at the destination', () => {
    vi.useFakeTimers();
    const props = { orientation: 'white' as const, enabled: true, onMove: () => {} };
    const before = position({ e3: { chill: 3 } });
    const moved = { ...before, board: before.board.map((p, n) => n === i('e3') ? null : n === i('f5') ? { ...before.board[i('e3')]!, chill: 2 } : p) };
    const {container, rerender} = render(<WeirdBoard {...props} state={before} />);
    expect(at('e3').querySelector('.wcb-counter')?.textContent).toBe('3');
    rerender(<WeirdBoard {...props} state={moved} fx={{ id: 1, from: 'e3', to: 'f5', capture: false, check: null }} />);
    expect(at('f5').querySelector('.wcb-counter')).toBeNull();
    expect(screen.queryByRole('tooltip')).toBeNull();
    expect(container.querySelector('.wcb-counter-tray')).toBeNull();
    act(() => { vi.advanceTimersByTime(180); });
    expect(at('f5').querySelector('.wcb-counter')?.textContent).toBe('2');
    expect(container.querySelector('[data-counter-square=f5]')).toBeNull();
  });

  it('keeps a stationary badge under reduced motion and removes it at authoritative zero', () => {
    document.documentElement.dataset.motion = 'reduce';
    const props = { orientation: 'white' as const, enabled: true, onMove: () => {} };
    const s = position({ d4: { stun: 1 } });
    const {rerender} = render(<WeirdBoard {...props} state={s} fx={{ id: 1, from: 'e3', to: 'd4', capture: false, check: null }} />);
    expect(at('d4').querySelector('.wcb-counter')?.textContent).toBe('1');
    rerender(<WeirdBoard {...props} state={position({ d4: { stun: 0 } })} />);
    expect(at('d4').querySelector('.wcb-counter')).toBeNull();
  });
});
