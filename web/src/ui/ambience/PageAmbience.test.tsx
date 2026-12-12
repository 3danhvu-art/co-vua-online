// @vitest-environment jsdom
import { act, cleanup, render } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { SkinProvider } from '../SkinProvider';
import PageAmbience, { GUST, STROLL, WALK } from './PageAmbience';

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

it('Pet Board: thú cưng ngồi đúng chỗ, thỉnh thoảng một con đi dạo rồi về chỗ', () => {
  mount('pet-board');
  const layer = document.querySelector('.wca-pet')!;
  for (const name of ['cat-white', 'cat-grey', 'shiba', 'hamster']) {
    const pet = layer.querySelector(`.wcp-${name}`)!;
    expect(pet.querySelector('.wcp-sit')).not.toBeNull();
    expect(pet.querySelector('.wcp-walk')).not.toBeNull();
  }
  expect(layer.querySelector('[data-act], .wcp-visit')).toBeNull();
  act(() => { vi.advanceTimersByTime(STROLL.first); });
  // Mỗi lượt chỉ có một màn: một con đi dạo, hoặc ếch, thỏ nhảy qua.
  const acting = layer.querySelectorAll('[data-act]').length;
  const visiting = layer.querySelector('.wcp-visit') ? 1 : 0;
  expect(acting + visiting).toBe(1);
  act(() => { vi.advanceTimersByTime(STROLL.length); });
  expect(layer.querySelector('[data-act], .wcp-visit')).toBeNull();
  expect(layer.querySelectorAll('.wcp').length).toBe(4);
});

it('Pet Board: mèo xám, shiba và hamster đều có lượt đi dạo, mèo trắng thì ngồi yên trên tháp', () => {
  const seen = new Set<string>();
  for (let i = 1; i < 40; i += 1) {
    localStorage.setItem('wc-skin', 'pet-board');
    const view = render(<SkinProvider><PageAmbience random={() => i / 40} /></SkinProvider>);
    act(() => { vi.advanceTimersByTime(STROLL.first); });
    const pet = document.querySelector('.wca-pet [data-act]');
    if (pet) seen.add(pet.className);
    view.unmount();
  }
  expect([...seen].sort()).toEqual(['wcp wcp-cat-grey', 'wcp wcp-hamster', 'wcp wcp-shiba']);
});

it('Pet Board: có lượt ếch vua, thỏ hậu nhảy ngang qua sàn', () => {
  localStorage.setItem('wc-skin', 'pet-board');
  render(<SkinProvider><PageAmbience random={() => 0.9} /></SkinProvider>);
  const layer = document.querySelector('.wca-pet')!;
  act(() => { vi.advanceTimersByTime(STROLL.first); });
  expect(layer.querySelector('[data-act]')).toBeNull();
  const hoppers = [...layer.querySelectorAll('.wcp-visit i')].map((i) => i.className);
  expect(hoppers.length).toBeGreaterThan(0);
  for (const c of hoppers) expect(c).toMatch(/^wcp-(frog|bunny)$/);
  act(() => { vi.advanceTimersByTime(STROLL.length); });
  expect(layer.querySelector('.wcp-visit')).toBeNull();
});

it('Pet Board khi giảm chuyển động: thú cưng vẫn ngồi trong phòng nhưng không đi dạo', () => {
  document.documentElement.dataset.motion = 'reduce';
  mount('pet-board');
  const layer = document.querySelector('.wca-pet')!;
  expect(layer.hasAttribute('data-still')).toBe(true);
  expect(layer.querySelectorAll('.wcp').length).toBe(4);
  act(() => { vi.advanceTimersByTime(STROLL.first + STROLL.every[1]); });
  expect(layer.querySelector('[data-act], .wcp-visit')).toBeNull();
});

it('ảnh thú cưng mà CSS dùng đều có trong public', async () => {
  const fs = (await import(/* @vite-ignore */ 'node:fs' as string)) as { readFileSync: (p: string, e: 'utf8') => string; existsSync: (p: string) => boolean };
  const css = fs.readFileSync('src/ui/ambience/ambience.css', 'utf8');
  const urls = [...css.matchAll(/url\('(\/art\/skins\/pet-board\/[^']+)'\)/g)].map((m) => m[1]);
  expect(urls.length).toBe(6);
  for (const u of urls) expect(fs.existsSync('public' + u)).toBe(true);
});
