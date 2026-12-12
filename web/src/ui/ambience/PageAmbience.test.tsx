// @vitest-environment jsdom
import { act, cleanup, render } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { SkinProvider } from '../SkinProvider';
import PageAmbience, { GUST, WALK } from './PageAmbience';

const fixed = () => 0.3;
const mount = (skin: string) => {
  localStorage.setItem('wc-skin', skin);
  return render(<SkinProvider><PageAmbience random={fixed} /></SkinProvider>);
};

beforeEach(() => { localStorage.clear(); vi.useFakeTimers(); });
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  delete document.documentElement.dataset.motion;
  delete document.documentElement.dataset.skin;
  delete document.documentElement.dataset.theme;
  localStorage.clear();
});

it('Anh đào: có cơn gió thì cánh hoa rơi và cỏ ngả, hết gió thì thôi', () => {
  mount('sakura-blossom');
  const layer = document.querySelector('.wca-sakura')!;
  expect(layer).not.toBeNull();
  expect(layer.querySelector('.wca-grass')).not.toBeNull();
  expect(layer.hasAttribute('data-gust')).toBe(false);
  act(() => { vi.advanceTimersByTime(GUST.first); });
  expect(layer.hasAttribute('data-gust')).toBe(true);
  const petals = layer.querySelectorAll('.wca-fall i img');
  expect(petals.length).toBe(20);
  for (const img of petals) expect(img.getAttribute('src')).toMatch(/^\/art\/skins\/sakura-blossom\/fx-(petal-\d|blossom)\.png$/);
  act(() => { vi.advanceTimersByTime(GUST.length); });
  expect(layer.hasAttribute('data-gust')).toBe(false);
  expect(layer.querySelector('.wca-fall')).toBeNull();
});

it('Crimson: lấp lánh trên các món vàng và thỉnh thoảng có quân đi ngang', () => {
  mount('royal-crimson');
  const layer = document.querySelector('.wca-crimson')!;
  expect(layer.querySelectorAll('.wca-at i').length).toBeGreaterThan(20);
  for (const at of ['crown', 'chest', 'corner-tl', 'corner-tr', 'banner-l', 'banner-r', 'frieze']) {
    expect(layer.querySelector(`.wca-at-${at} i`)).not.toBeNull();
  }
  expect(layer.querySelector('.wca-walk')).toBeNull();
  act(() => { vi.advanceTimersByTime(WALK.first); });
  const walker = layer.querySelector('.wca-walk img');
  expect(walker?.getAttribute('src')).toMatch(/^\/art\/skins\/royal-crimson\/pieces\/[wb][kq]\.png$/);
  act(() => { vi.advanceTimersByTime(WALK.length); });
  expect(layer.querySelector('.wca-walk')).toBeNull();
});

it('skin khác không có hoạt ảnh nền', () => {
  mount('default');
  expect(document.querySelector('.wca')).toBeNull();
});

it('tắt hẳn khi bật giảm chuyển động, kể cả khi đổi lúc đang chạy', async () => {
  document.documentElement.dataset.motion = 'reduce';
  mount('sakura-blossom');
  expect(document.querySelector('.wca')).toBeNull();
  await act(async () => { document.documentElement.dataset.motion = 'full'; });
  expect(document.querySelector('.wca')).not.toBeNull();
  await act(async () => { document.documentElement.dataset.motion = 'reduce'; });
  expect(document.querySelector('.wca')).toBeNull();
});
