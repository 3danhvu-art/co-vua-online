// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { Chess, type Square } from 'chess.js';
import { afterEach, expect, it, vi } from 'vitest';
import EventChallenge from './EventChallenge';
import { EVENT_CHALLENGE_FIXTURES, getChallenges } from './gameContent';
import { applyChallengeAction, initialChallengeState, shiftTargets } from './eventChallengeRules';

afterEach(cleanup);
const click = (sq: string) => fireEvent.click(document.querySelector<HTMLElement>(`[data-sq='${sq}']`)!);

it('accepts the 18 authored solutions and rejects unknown, truncated, out-of-order or repeated actions', () => {
  const seen = new Set<string>();
  for (const fixtures of Object.values(EVENT_CHALLENGE_FIXTURES)) {
    for (const fixture of fixtures) {
      expect(seen.has(fixture.id)).toBe(false);
      seen.add(fixture.id);
      let state = initialChallengeState(fixture);
      expect(applyChallengeAction(fixture, state, 'move:a1:a1')).toBeNull();
      if (fixture.solution.length > 1) expect(applyChallengeAction(fixture, state, fixture.solution[1])).toBeNull();
      for (const [index, token] of fixture.solution.entries()) {
        const next = applyChallengeAction(fixture, state, token);
        expect(next?.actions.length).toBe(index + 1);
        state = next!;
      }
      const solved = new Chess(state.fen);
      if (fixture.id.startsWith('sun') || fixture.id === 'puzzle-sun1') expect(solved.isCheckmate()).toBe(true);
      expect(applyChallengeAction(fixture, state, fixture.solution.at(-1)!)).toBeNull();
    }
  }
  expect(seen.size).toBe(18);
});

it('keeps canonical revive placements unique and protects the king while delivering the intended threat', () => {
  const targetMap = [['e8'], ['c7', 'd6'], ['b4']];
  for (const [index, fixture] of EVENT_CHALLENGE_FIXTURES['horrorfic-night'].entries()) {
    const possible = fixture.reserve?.flatMap((piece) => fixture.wards?.flatMap((ward) => {
      const chess = new Chess(fixture.fen);
      if (!chess.put({ type: piece, color: 'w' }, ward as Square) || chess.inCheck()) return [];
      return targetMap[index].every((target) => chess.attackers(target as Square, 'w').includes(ward as Square))
        ? [`revive:${piece}:${ward}`] : [];
    }) ?? []);
    expect(possible).toEqual(fixture.solution);
  }
});

it('shows the real Sun/Moon skin day and night and allows retry without sending practice rewards', async () => {
  const onComplete = vi.fn();
  const view = render(<EventChallenge eventId="sun-moon-launch" locale="vi" onComplete={onComplete} practiceMode />);
  expect(screen.getByText('Luyện tập · Không cấp thưởng')).toBeTruthy();
  expect(document.querySelector('.event-challenge-board')?.getAttribute('data-theme')).toBe('light');
  expect(document.querySelector('[data-sq=e1] img')?.getAttribute('src')).toContain('/art/skins/sun-moon-goddess/pieces/wr.png');
  click('e1');
  click('e7');
  expect(screen.getByRole('status').textContent).toContain('Chưa đạt mục tiêu');
  click('e8');
  expect(screen.getByRole('status').textContent).toContain('Xe lên e8 chiếu hết');
  await act(async () => {});
  expect(onComplete).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: 'Chơi lại' }));
  expect(screen.getByRole('status').textContent).toBe('');
  view.rerender(<EventChallenge eventId="sun-moon-launch" challengeIndex={1} locale="vi" onComplete={onComplete} practiceMode />);
  expect(document.querySelector('.event-challenge-board')?.getAttribute('data-theme')).toBe('dark');
  expect(document.querySelector('.event-challenge-board [data-sq=h1]')).toBeTruthy();
});

it('submits only the ordered authored solution after a real two-step WeirdChess challenge', async () => {
  const onComplete = vi.fn();
  render(<EventChallenge eventId="weird-mastery" locale="vi" challengeIndex={2} onComplete={onComplete} />);
  click('e1');
  click('e2');
  expect(onComplete).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: 'Rút Ngắn' }));
  click('e2');
  expect(screen.getByRole('status').textContent).toContain('Vẫn lượt Trắng');
  click('e1');
  click('e2');
  await act(async () => {});
  expect(onComplete).toHaveBeenCalledExactlyOnceWith('solo3', ['shorten:e2', 'move:e1:e2']);
  click('e2');
  expect(onComplete).toHaveBeenCalledTimes(1);
});

it('uses the real Horrorfic piece in a custom revive exercise and sends only the solved actions', async () => {
  const onComplete = vi.fn();
  render(<EventChallenge eventId="horrorfic-night" locale="en-US" onComplete={onComplete} />);
  expect(document.querySelector('.event-challenge-board')?.getAttribute('data-skin')).toBe('horrorfic-chess');
  expect(document.querySelector('.event-challenge-note')?.textContent).toMatch(/revival.*(?:challenge|exercise)/i);
  fireEvent.click(screen.getByRole('button', { name: 'Rook' }));
  click('e2');
  await act(async () => {});
  expect(onComplete).toHaveBeenCalledExactlyOnceWith('horror1', ['revive:r:e2']);
  expect(document.querySelector('[data-sq=e2] img')?.getAttribute('src')).toContain('/art/skins/horrorfic-chess/pieces/wr');
});

it('models legal Shift Tile board destinations without shifting onto a king, active tile or too far', () => {
  const fixture = getChallenges('weird-mastery')[1];
  const state = initialChallengeState(fixture);
  const targets = shiftTargets(state, 'e1');
  expect(targets).toContain('f3');
  expect(targets).not.toContain('e1');
  expect(targets).not.toContain('f4');
  expect(applyChallengeAction(fixture, state, 'shift:e1:f3')?.tiles).toEqual({ f3: 6 });
});
