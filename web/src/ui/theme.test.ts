// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { applyTheme } from './theme';

afterEach(() => {
  vi.useRealTimers();
  document.documentElement.className = '';
  delete document.documentElement.dataset.theme;
  delete document.documentElement.dataset.motion;
});

describe('applyTheme', () => {
  it('xóa hẹn giờ cũ khi đổi màu nhanh liên tiếp và gỡ wc-theme-swap đúng sau 150ms', () => {
    vi.useFakeTimers();
    const root = document.documentElement;

    applyTheme('light', true);
    expect(root.dataset.theme).toBe('light');
    expect(root.classList.contains('wc-theme-swap')).toBe(true);

    vi.advanceTimersByTime(100);
    applyTheme('dark', true);
    expect(root.dataset.theme).toBe('dark');
    expect(root.classList.contains('wc-theme-swap')).toBe(true);

    // Tại mốc +100ms sau lần bấm 2 (tổng 200ms), hẹn giờ cũ đã bị hủy nên vẫn mượt đến hết 150ms.
    vi.advanceTimersByTime(100);
    expect(root.classList.contains('wc-theme-swap')).toBe(true);

    vi.advanceTimersByTime(55);
    expect(root.classList.contains('wc-theme-swap')).toBe(false);
  });

  it('bỏ qua class hiệu ứng wc-theme-swap khi bật giảm chuyển động', () => {
    const root = document.documentElement;
    root.dataset.motion = 'reduce';

    applyTheme('light', true);
    expect(root.dataset.theme).toBe('light');
    expect(root.classList.contains('wc-theme-swap')).toBe(false);
  });
});
