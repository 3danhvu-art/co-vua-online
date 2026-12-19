// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import EventsPage from '../EventsPage';
import { LESSONS } from '../../courses/data';
import { PUZZLES } from '../../puzzles/data';
import { academyContinueHref, buildAcademySnapshot } from './academyData';
import {
  TOWER_FLOORS, clearedCount, loadTowerProgress, nextTowerFloor, recordTowerClear, starsFor,
} from './towerData';

beforeEach(() => localStorage.clear());
afterEach(() => cleanup());

const page = (path: string) => render(
  <MemoryRouter initialEntries={[path]}>
    <Routes>
      <Route path="/events" element={<EventsPage />} />
      <Route path="/events/:eventId" element={<EventsPage />} />
    </Routes>
  </MemoryRouter>,
);

describe('Academy notebook data', () => {
  it('groups lessons by chapter and walks puzzles in rising rating order', () => {
    const snap = buildAcademySnapshot(
      { completedIds: [LESSONS[0].id] },
      { rating: 1000, streak: 2, bestStreak: 5, solvedIds: [], failedIds: [] },
    );
    expect(snap.chapters).toHaveLength(5);
    expect(snap.chapters.reduce((n, ch) => n + ch.lessons.length, 0)).toBe(LESSONS.length);
    expect(snap.lessonsDone).toBe(1);
    expect(snap.nextLesson?.id).toBe(LESSONS[1].id);
    const ratings = snap.trail.map((step) => step.puzzle.rating);
    expect(ratings).toEqual([...ratings].sort((a, b) => a - b));
    expect(snap.nextPuzzle?.rating).toBe(Math.min(...PUZZLES.map((p) => p.rating)));
    expect(academyContinueHref(snap)).toBe(`/courses?lesson=${LESSONS[1].id}`);
  });

  it('continues to the next puzzle once every lesson is done', () => {
    const snap = buildAcademySnapshot(
      { completedIds: LESSONS.map((l) => l.id) },
      { rating: 800, streak: 0, bestStreak: 0, solvedIds: [], failedIds: [] },
    );
    expect(snap.chapters.every((ch) => ch.complete)).toBe(true);
    expect(academyContinueHref(snap)).toMatch(/^\/puzzles\?puzzle=/);
  });
});

describe('Weird tower data', () => {
  const ids = ['solo1', 'solo2', 'solo3'];

  it('has 12 floors: lava, ice, disaster and a bot boss on top', () => {
    expect(TOWER_FLOORS.map((f) => f.band)).toEqual([
      'lava', 'lava', 'lava', 'lava', 'ice', 'ice', 'ice', 'ice', 'disaster', 'disaster', 'disaster', 'boss',
    ]);
    expect(TOWER_FLOORS[11].bot).toBe(true);
    expect(TOWER_FLOORS.filter((f) => f.challengeIndex !== undefined)).toHaveLength(3);
  });

  it('scores stars by wrong tries and keeps the best run', () => {
    expect([starsFor(0), starsFor(1), starsFor(2), starsFor(3)]).toEqual([3, 2, 2, 1]);
    let progress = loadTowerProgress(localStorage);
    progress = recordTowerClear(localStorage, progress, 'solo1', 0);
    progress = recordTowerClear(localStorage, progress, 'solo1', 5);
    expect(loadTowerProgress(localStorage).stars.solo1).toBe(3);
    expect(clearedCount(ids, progress)).toBe(1);
    expect(nextTowerFloor(ids, progress).number).toBe(2);
  });

  it('points at the boss once every written floor is clear, and ignores bad stored values', () => {
    localStorage.setItem('co-vua:weird-tower', JSON.stringify({ stars: { solo1: 3, solo2: 1, solo3: 2, bad: 9 } }));
    const progress = loadTowerProgress(localStorage);
    expect(progress.stars).toEqual({ solo1: 3, solo2: 1, solo3: 2 });
    expect(nextTowerFloor(ids, progress).number).toBe(12);
  });
});

describe('Permanent event pages', () => {
  it('shows the notebook with chapters, the puzzle trail and continue links', () => {
    localStorage.setItem('co-vua:courses', JSON.stringify({ completedIds: [LESSONS[0].id] }));
    page('/events/puzzle-course-sprint');
    const book = screen.getByRole('region', { name: 'Sổ tay Học viện' });
    expect(within(book).getByRole('heading', { name: `Chương học · 1/${LESSONS.length}` })).toBeTruthy();
    expect(within(book).getByRole('img', { name: /Đường Puzzle từ \d+ đến \d+ Elo/ })).toBeTruthy();
    expect(within(book).getByRole('link', { name: 'Học tiếp →' }).getAttribute('href')).toBe(`/courses?lesson=${LESSONS[1].id}`);
    expect(within(book).getByRole('link', { name: 'Giải tiếp →' }).getAttribute('href')).toMatch(/^\/puzzles\?puzzle=/);
    // The shared five-tab activity block is not used for permanent events.
    expect(screen.queryByRole('navigation', { name: 'Hoạt động sự kiện' })).toBeNull();
  });

  it('shows the tower, opens a floor from the list and marks unwritten floors', () => {
    page('/events/weird-mastery');
    const tower = screen.getByRole('region', { name: 'Tháp Thử thách' });
    const floors = within(tower).getByRole('list', { name: 'Các tầng' });
    expect(within(floors).getAllByRole('button')).toHaveLength(12);
    expect(within(tower).getByRole('heading', { name: /Tầng 1 · Dung Nham/ })).toBeTruthy();
    fireEvent.click(within(floors).getByRole('button', { name: /Tầng 6 · Sắp mở/ }));
    expect(within(tower).getByRole('heading', { name: /Tầng 6 · Băng/ })).toBeTruthy();
    expect(within(tower).getByText(/đang được soạn/)).toBeTruthy();
    fireEvent.click(within(floors).getByRole('button', { name: /Tầng 12/ }));
    expect(within(tower).getAllByRole('link', { name: 'Đấu Bot Weird →' })[0].getAttribute('href')).toBe('/bot?mode=weird');
  });

  it('gives both permanent cards a progress line and one Continue button on /events', () => {
    localStorage.setItem('co-vua:weird-tower', JSON.stringify({ stars: { solo1: 3 } }));
    page('/events');
    const links = screen.getAllByRole('link', { name: 'Làm tiếp →' });
    expect(links.map((a) => a.getAttribute('href'))).toEqual([
      '/events/weird-mastery?floor=2',
      `/courses?lesson=${LESSONS[0].id}`,
    ]);
    expect(screen.getByText('Đã qua 1/12 tầng')).toBeTruthy();
    expect(screen.getByText(`0/${LESSONS.length} bài học · Streak 0`)).toBeTruthy();
  });
});
