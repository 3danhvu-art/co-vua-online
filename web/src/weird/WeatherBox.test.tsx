// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { newWeirdGame, PRESETS, presetFor, type Weather } from 'shared';
import WeatherBox, { WeatherSquareInfo } from './WeatherBox';
import WeirdBoard from './WeirdBoard';

afterEach(cleanup);

const base: Weather = { kind: 'ice', rng: 1, ply: 10, next: 18, warn: 8, plan: null, pending: null, tiles: [], burned: 0, fallen: 0, lost: null };

describe('WeatherBox', () => {
  it('báo trước khi còn ≤ 8 nước, ẩn khi còn 9', () => {
    const { rerender } = render(<WeatherBox weather={base} />);
    expect(screen.getByText('Kỷ Băng Hà')).toBeTruthy();
    expect(screen.getByText('Đợt thời tiết sau 8 nước')).toBeTruthy();
    rerender(<WeatherBox weather={{ ...base, next: 19 }} />);
    expect(screen.queryByText(/Đợt thời tiết sau/)).toBeNull();
  });

  it('hiện kỹ năng đang chạy và bộ đếm chết', () => {
    render(
      <WeatherBox
        weather={{ ...base, next: null, tiles: [{ skill: 'wall', squares: [27], left: 3 }], pending: { skill: 'chill', at: 12, squares: [27, 36] }, burned: 2, fallen: 1 }}
      />,
    );
    expect(screen.getByText('Tường Băng: còn 3 nước')).toBeTruthy();
    expect(screen.getByText('Băng Lạnh: sau 2 nước, ô d4, e5')).toBeTruthy();
    expect(screen.getByText('Chết vì cháy: 2 · Rơi hố: 1')).toBeTruthy();
  });
});

describe('WeatherSquareInfo', () => {
  it('hiện đồng thời thảm lửa và cảnh báo đá rơi trên đúng ô', () => {
    const game = newWeirdGame({ w: presetFor('w', PRESETS[0]), b: presetFor('b', PRESETS[0]) }, { seed: 1 });
    const state = {
      ...game,
      weather: {
        ...base,
        kind: 'lava' as const,
        tiles: [{ skill: 'carpet' as const, squares: [27], left: 6 }],
        pending: { skill: 'rock' as const, at: 11, squares: [27] },
        plan: { skill: 'rock' as const, at: 21, squares: [28] },
      },
    };
    const { rerender } = render(<WeatherSquareInfo state={state} square="d4" announce />);
    expect(screen.getByText('Thảm Lửa: còn 6 nước')).toBeTruthy();
    expect(screen.getByText('Cảnh báo · Đá Lửa sau 1 nước')).toBeTruthy();
    rerender(<WeatherSquareInfo state={state} square="e4" announce />);
    expect(screen.getByText('Ô này yên bình.')).toBeTruthy();
    expect(screen.queryByText(/Đá Lửa/)).toBeNull();
  });
});

describe('WeirdBoard với thời tiết', () => {
  it('ô có tile được đánh dấu cho trình đọc màn hình', () => {
    const game = newWeirdGame({ w: presetFor('w', PRESETS[0]), b: presetFor('b', PRESETS[0]) }, { seed: 1 });
    // d4 = 27 (tường + băng lạnh → hiện tường), e4 = 28 hố, e2 = 12 tường (quân đóng băng)
    const state = {
      ...game,
      weather: {
        ...game.weather!,
        tiles: [
          { skill: 'wall' as const, squares: [27, 12], left: 3 },
          { skill: 'chill' as const, squares: [27], left: 3 },
          { skill: 'collapse' as const, squares: [28], left: 3 },
        ],
      },
      board: game.board.map((p, i) => (i === 11 && p ? { ...p, burn: 2, stun: 1, weak: 1 } : p)),
    };
    render(<WeirdBoard state={state} orientation="white" enabled onMove={() => {}} />);
    const cell = (sq: string) => screen.getByRole('gridcell', { name: new RegExp(`^${sq}\\b`) });
    expect(cell('d4').getAttribute('aria-label')).toContain('Tường Băng');
    expect(cell('d4').getAttribute('aria-label')).not.toContain('Băng Lạnh');
    expect(cell('e4').getAttribute('aria-label')).toContain('Sụp Đổ');
    expect(cell('e2').getAttribute('aria-label')).toContain('đóng băng');
    expect(cell('d2').getAttribute('aria-label')).toContain('Cháy: 2 tầng');
    expect(cell('d2').querySelector('[data-counter-metric="group"]')?.textContent).toBe('3');
    expect(cell('d2').getAttribute('aria-label')).toContain('choáng 1 lượt');
  });
});
