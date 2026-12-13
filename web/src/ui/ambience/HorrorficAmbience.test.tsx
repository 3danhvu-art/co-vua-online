// @vitest-environment jsdom
import { act, cleanup, render } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { SkinProvider } from '../SkinProvider';
import PageAmbience from './PageAmbience';
import { BATS, CROW, DEBRIS, HOTSPOTS, LIGHTNING, POKE_MS, RAT, SPIDER, SPIRIT, hotspotAt, toScene } from './HorrorficAmbience';

const mount = (theme: 'light' | 'dark') => {
  localStorage.setItem('wc-skin', 'horrorfic-chess');
  localStorage.setItem('wc-theme', theme);
  document.documentElement.dataset.theme = theme;
  return render(<SkinProvider><PageAmbience random={() => 0.3} /></SkinProvider>);
};

/** Toạ độ gốc của cảnh -> toạ độ con trỏ trên khung nhìn của jsdom (ngược với toScene). */
const toClient = (x: number, y: number) => {
  const w = window.innerWidth;
  const h = window.innerHeight;
  const s = Math.max(w / 640, h / 360);
  const ox = (w - 640 * s) * (w <= 767 ? 0.08 : 0.5);
  return { clientX: ox + x * s, clientY: h - (360 - y) * s };
};
const pointTo = (x: number, y: number) => {
  act(() => {
    window.dispatchEvent(new MouseEvent('pointermove', toClient(x, y)));
    vi.advanceTimersByTime(40);
  });
};

beforeEach(() => { localStorage.clear(); vi.useFakeTimers(); });
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  delete document.documentElement.dataset.motion;
  delete document.documentElement.dataset.theme;
  localStorage.clear();
});

it('quy đổi toạ độ con trỏ về toạ độ cảnh: máy tính căn giữa, điện thoại lệch trái', () => {
  // 1440x900: cảnh phóng 2.5 lần, mép trái cảnh ở -80px, đáy cảnh trùng đáy màn hình.
  const [x, y] = toScene(-80 + 121 * 2.5, 900 - (360 - 289) * 2.5, 1440, 900);
  expect(x).toBeCloseTo(121);
  expect(y).toBeCloseTo(289);
  expect(hotspotAt('night', x, y)).toBe('reaper');
  // 390x844 (điện thoại): s = 844/360, lệch trái 8%.
  const s = 844 / 360;
  const ox = (390 - 640 * s) * 0.08;
  const [mx] = toScene(ox + 108 * s, 844 - (360 - 262) * s, 390, 844);
  expect(mx).toBeCloseTo(108);
  expect(hotspotAt('day', 320, 200)).toBeNull();
});

it('Đêm: nghĩa địa có sương, mây, ma trơi, đèn lồng, mắt cú, lá rơi, và đàn dơi bay ngang', () => {
  mount('dark');
  const layer = document.querySelector('.wca-horror')!;
  expect(layer.getAttribute('data-mode')).toBe('night');
  expect(layer.querySelectorAll('.wch-wisp').length).toBe(6);
  expect(layer.querySelectorAll('.wch-fog').length).toBe(3);
  expect(layer.querySelector('.wch-cloud')).not.toBeNull();
  expect(layer.querySelector('.wch-lantern')).not.toBeNull();
  expect(layer.querySelectorAll('.wch-owl').length).toBe(2);
  expect(layer.querySelectorAll('.wch-leaf').length).toBe(7);
  expect(layer.querySelector('.wch-bats')).toBeNull();
  act(() => { vi.advanceTimersByTime(BATS.first); });
  expect(layer.querySelectorAll('.wch-bats i').length).toBe(7);
  act(() => { vi.advanceTimersByTime(BATS.length); });
  expect(layer.querySelector('.wch-bats')).toBeNull();
});

it('Đêm: thỉnh thoảng có sét loé, và hồn ma trồi lên rồi tan', () => {
  mount('dark');
  const layer = document.querySelector('.wca-horror')!;
  expect(layer.querySelector('.wch-storm')).toBeNull();
  act(() => { vi.advanceTimersByTime(LIGHTNING.first); });
  expect(layer.querySelector('.wch-storm .wch-flash')).not.toBeNull();
  expect(layer.querySelector('.wch-storm .wch-bolt')).not.toBeNull();
  act(() => { vi.advanceTimersByTime(LIGHTNING.length); });
  expect(layer.querySelector('.wch-storm')).toBeNull();
  act(() => { vi.advanceTimersByTime(SPIRIT.first - LIGHTNING.first - LIGHTNING.length); });
  expect(layer.querySelector('.wch-haunt[data-kind="rise"] .wch-ghost')).not.toBeNull();
  act(() => { vi.advanceTimersByTime(SPIRIT.length); });
  expect(layer.querySelector('.wch-haunt')).toBeNull();
});

it('Ngày: thánh đường có khói, tàn lửa, bụi trong nắng, nến, và đá vụn rơi', () => {
  mount('light');
  const layer = document.querySelector('.wca-horror')!;
  expect(layer.getAttribute('data-mode')).toBe('day');
  expect(layer.querySelectorAll('.wch-smoke').length).toBe(7);
  expect(layer.querySelectorAll('.wch-ember').length).toBe(30);
  expect(layer.querySelectorAll('.wch-dust').length).toBe(24);
  expect(layer.querySelectorAll('.wch-ash').length).toBe(12);
  expect(layer.querySelectorAll('.wch-candle').length).toBe(9);
  expect(layer.querySelector('.wch-beams')).not.toBeNull();
  expect(layer.querySelector('.wch-wisp')).toBeNull();
  act(() => { vi.advanceTimersByTime(DEBRIS.first); });
  expect(layer.querySelectorAll('.wch-fall i').length).toBe(6);
  act(() => { vi.advanceTimersByTime(DEBRIS.length); });
  expect(layer.querySelector('.wch-fall')).toBeNull();
});

it('Ngày: chuột chạy qua nền dưới, quạ đậu lên bộ xương rồi bay đi, nhện thả tơ', () => {
  mount('light');
  const layer = document.querySelector('.wca-horror')!;
  act(() => { vi.advanceTimersByTime(RAT.first); });
  const rat = layer.querySelector('.wch-rat')!;
  expect(rat.getAttribute('data-dir')).toBe('ltr');
  expect(rat.querySelector('.wch-rat-run')).not.toBeNull();
  expect(rat.querySelector('.wch-rat-sniff')).not.toBeNull();
  act(() => { vi.advanceTimersByTime(CROW.first - RAT.first); });
  const crow = layer.querySelector('.wch-crow') as HTMLElement;
  expect(crow.querySelector('.wch-crow-fly b')).not.toBeNull();
  expect(crow.querySelector('.wch-crow-sit')).not.toBeNull();
  // Quạ đậu đúng trên sọ bộ xương (chân ở 107, 247; khung 16x12 vẽ gấp đôi).
  expect(crow.style.getPropertyValue('--x')).toBe('94');
  expect(crow.style.getPropertyValue('--y')).toBe('223');
  act(() => { vi.advanceTimersByTime(SPIDER.first - CROW.first); });
  expect(layer.querySelector('.wch-spider .wch-thread')).not.toBeNull();
  // Chuột chạy xong thì đi mất; quạ đậu xong thì bay đi.
  expect(layer.querySelector('.wch-rat')).toBeNull();
  act(() => { vi.advanceTimersByTime(CROW.first + CROW.length - SPIDER.first); });
  expect(layer.querySelector('.wch-crow')).toBeNull();
});

it('đổi Ngày/Đêm thì đổi cảnh hiệu ứng theo', async () => {
  mount('dark');
  expect(document.querySelector('.wca-horror')!.getAttribute('data-mode')).toBe('night');
  await act(async () => { document.documentElement.dataset.theme = 'light'; });
  expect(document.querySelector('.wca-horror')!.getAttribute('data-mode')).toBe('day');
});

it('rê chuột vào vật trong cảnh thì vật phản ứng trọn một lượt', () => {
  mount('dark');
  const layer = document.querySelector('.wca-horror')!;
  const [gx, gy] = HOTSPOTS.night.grave;
  pointTo(gx, gy);
  expect(layer.querySelector('.wch-poke-grave .wch-hand')).not.toBeNull();
  expect(layer.getAttribute('data-hot')).toBe('grave');
  // Rời đi giữa chừng thì tay vẫn trồi lên hết lượt rồi mới thôi.
  pointTo(320, 200);
  expect(layer.querySelector('.wch-poke-grave')).not.toBeNull();
  act(() => { vi.advanceTimersByTime(POKE_MS); });
  expect(layer.querySelector('.wch-poke-grave')).toBeNull();
  const [rx, ry] = HOTSPOTS.night.reaper;
  pointTo(rx, ry);
  expect(layer.querySelector('.wch-poke-reaper .wch-glint')).not.toBeNull();
  const [ox, oy] = HOTSPOTS.night.owl;
  pointTo(ox, oy);
  expect(layer.querySelectorAll('.wch-poke-owl .wch-flare').length).toBe(2);
});

it('Ngày: rê vào bộ xương thì hốc mắt sáng và rêu rơi', () => {
  mount('light');
  const [x, y] = HOTSPOTS.day.skeleton;
  pointTo(x, y);
  const poke = document.querySelector('.wch-poke-skeleton')!;
  expect(poke.querySelectorAll('.wch-flare').length).toBe(2);
  expect(poke.querySelectorAll('.wch-moss').length).toBe(5);
});

it('tắt hẳn khi bật giảm chuyển động', () => {
  document.documentElement.dataset.motion = 'reduce';
  mount('dark');
  expect(document.querySelector('.wca-horror')).toBeNull();
});

it('ảnh hiệu ứng mà CSS dùng đều có trong public', async () => {
  const fs = (await import(/* @vite-ignore */ 'node:fs' as string)) as { readFileSync: (p: string, e: 'utf8') => string; existsSync: (p: string) => boolean };
  const css = fs.readFileSync('src/ui/ambience/horrorfic-ambience.css', 'utf8');
  const urls = [...new Set([...css.matchAll(/url\('(\/art\/skins\/horrorfic-chess\/[^']+)'\)/g)].map((m) => m[1]))];
  expect(urls.length).toBe(15);
  for (const u of urls) expect(fs.existsSync('public' + u)).toBe(true);
});
