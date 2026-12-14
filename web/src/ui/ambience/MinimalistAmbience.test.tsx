// @vitest-environment jsdom
import { act, cleanup, render } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { SkinProvider } from '../SkinProvider';
import { pickMinimalScene } from '../skin';
import PageAmbience from './PageAmbience';
import skinCss from '../skins/minimalist.css?raw';
import ambienceCss from './minimalist-ambience.css?raw';
import ambienceTsx from './MinimalistAmbience.tsx?raw';
import { FLOCK, HOTSPOTS, KNIGHT, type MinimalScene, POKE_MS, SHOOTING, hotspotAt, pan, toScene } from './MinimalistAmbience';

/** Ảnh của cảnh vịnh băng có trong web/public (theo tên tệp). */
const SCENE_FILES = new Set(Object.keys(import.meta.glob('../../../public/art/skins/minimalist/scene/*.svg')).map((p) => p.split('/').pop()));
const GRID_FILES = Object.keys(import.meta.glob('./minimalist/*.svg'));

const mount = (scene: MinimalScene, theme: 'light' | 'dark') => {
  localStorage.setItem('wc-skin', 'minimalist');
  localStorage.setItem('wc-theme', theme);
  document.documentElement.dataset.theme = theme;
  document.documentElement.dataset.minScene = scene;
  return render(<SkinProvider><PageAmbience random={() => 0.3} /></SkinProvider>);
};

/** Toạ độ gốc của cảnh -> toạ độ con trỏ trên khung nhìn của jsdom (ngược với toScene). */
const toClient = (scene: MinimalScene, x: number, y: number) => {
  const w = window.innerWidth;
  const h = window.innerHeight;
  const s = Math.max(w / 1440, h / 900);
  const ox = (w - 1440 * s) * pan(scene, w);
  return { clientX: ox + x * s, clientY: h - (900 - y) * s };
};
const pointTo = (scene: MinimalScene, x: number, y: number) => {
  act(() => {
    window.dispatchEvent(new MouseEvent('pointermove', toClient(scene, x, y)));
    vi.advanceTimersByTime(40);
  });
};

beforeEach(() => { localStorage.clear(); vi.useFakeTimers(); });
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  delete document.documentElement.dataset.motion;
  delete document.documentElement.dataset.theme;
  delete document.documentElement.dataset.minScene;
  localStorage.clear();
});

it('chọn ngẫu nhiên một cảnh mỗi lần mở trang rồi giữ nguyên tới khi tải lại', () => {
  const root = document.createElement('div');
  expect(pickMinimalScene(root, () => 0.1)).toBe('fjord');
  expect(pickMinimalScene(root, () => 0.9)).toBe('fjord');
  expect(root.dataset.minScene).toBe('fjord');
  const other = document.createElement('div');
  expect(pickMinimalScene(other, () => 0.6)).toBe('grid');
  expect(pickMinimalScene(document.createElement('div'), () => 0.999999)).toBe('grid');
});

it('quy đổi toạ độ con trỏ về toạ độ cảnh: máy tính căn giữa, điện thoại lệch về phía nhiều chi tiết', () => {
  // 1440x900: cảnh vừa khít, không lệch.
  const [x, y] = toScene('fjord', 262, 560, 1440, 900);
  expect(x).toBeCloseTo(262);
  expect(y).toBeCloseTo(560);
  expect(hotspotAt('fjord', 'day', x, y)).toBe('lighthouse');
  // 390x844 (điện thoại): s = 844/900; vịnh lệch 12%, lưới sát mép trái.
  const s = 844 / 900;
  const [fx] = toScene('fjord', (390 - 1440 * s) * 0.12 + 262 * s, 844 - (900 - 560) * s, 390, 844);
  expect(fx).toBeCloseTo(262);
  const [gx, gy] = toScene('grid', 260 * s, 844 - (900 - 250) * s, 390, 844);
  expect(gx).toBeCloseTo(260);
  expect(hotspotAt('grid', 'night', gx, gy)).toBe('sun');
  expect(hotspotAt('fjord', 'night', 720, 200)).toBe('sky');
  expect(hotspotAt('fjord', 'day', 720, 200)).toBeNull();
  expect(Object.keys(HOTSPOTS.grid.day)).toEqual(Object.keys(HOTSPOTS.grid.night));
});

it('vịnh băng, Ngày: các lớp thị sai, mây, nắng lấp lánh, hải âu, khói bếp; đàn hải âu bay ngang', () => {
  mount('fjord', 'light');
  const layer = document.querySelector('.wca-min')!;
  expect(layer.getAttribute('data-scene')).toBe('fjord');
  expect(layer.getAttribute('data-mode')).toBe('day');
  const imgs = [...layer.querySelectorAll('img.wcm-art')].map((i) => i.getAttribute('src'));
  expect(imgs).toEqual(['sky', 'far', 'near', 'head'].map((n) => `/art/skins/minimalist/scene/fjord-day-${n}.svg`));
  expect(layer.querySelectorAll('.wcm-cloud').length).toBe(4);
  expect(layer.querySelectorAll('.wcm-gull-loop').length).toBe(3);
  expect(layer.querySelectorAll('.wcm-puff').length).toBe(4);
  expect(layer.querySelector('.wcm-glitter')).not.toBeNull();
  expect(layer.querySelector('.wcm-aurora')).toBeNull();
  expect(layer.querySelector('.wcm-beam')).toBeNull();
  expect(layer.querySelector('.wcm-flock')).toBeNull();
  act(() => { vi.advanceTimersByTime(FLOCK.first + 10); });
  expect(layer.querySelectorAll('.wcm-flock .wcm-gull').length).toBe(6);
  act(() => { vi.advanceTimersByTime(FLOCK.length); });
  expect(layer.querySelector('.wcm-flock')).toBeNull();
});

it('vịnh băng, Đêm: cực quang, sao, đèn hải đăng quét, cửa sổ ấm; sao băng thỉnh thoảng', () => {
  mount('fjord', 'dark');
  const layer = document.querySelector('.wca-min')!;
  expect(layer.getAttribute('data-mode')).toBe('night');
  expect(layer.querySelector('img.wcm-art')!.getAttribute('src')).toBe('/art/skins/minimalist/scene/fjord-night-sky.svg');
  expect(layer.querySelectorAll('.wcm-aurora').length).toBe(2);
  expect(layer.querySelectorAll('.wcm-star').length).toBe(16);
  expect(layer.querySelectorAll('.wcm-beam').length).toBe(1);
  expect(layer.querySelectorAll('.wcm-window').length).toBe(3);
  expect(layer.querySelector('.wcm-lantern')).not.toBeNull();
  expect(layer.querySelector('.wcm-cloud')).toBeNull();
  expect(layer.querySelector('.wcm-shooting')).toBeNull();
  act(() => { vi.advanceTimersByTime(SHOOTING.first + 10); });
  expect(layer.querySelector('.wcm-shooting')).not.toBeNull();
});

it('lưới Bauhaus: vẽ SVG theo Ngày/Đêm, quân mã đỏ nhảy chữ L', () => {
  mount('grid', 'light');
  const layer = document.querySelector('.wca-min')!;
  expect(layer.getAttribute('data-scene')).toBe('grid');
  const svg = layer.querySelector('.wcm-svg svg')!;
  expect(svg).not.toBeNull();
  expect(svg.querySelectorAll('.g-pip').length).toBe(7);
  expect(svg.querySelectorAll('.g-cell').length).toBe(16);
  expect(svg.querySelector('.g-clock')).not.toBeNull();
  expect(layer.querySelector('.wcm-knight')).toBeNull();
  act(() => { vi.advanceTimersByTime(KNIGHT.first + 10); });
  expect(layer.querySelector('.wcm-knight')).not.toBeNull();
  act(() => { vi.advanceTimersByTime(KNIGHT.length); });
  expect(layer.querySelector('.wcm-knight')).toBeNull();
});

it('đổi Ngày/Đêm thì đổi cảnh tương ứng mà vẫn giữ cảnh đã chọn', async () => {
  mount('grid', 'light');
  expect(document.querySelector('.wca-min')!.getAttribute('data-mode')).toBe('day');
  await act(async () => { document.documentElement.dataset.theme = 'dark'; await Promise.resolve(); });
  const layer = document.querySelector('.wca-min')!;
  expect(layer.getAttribute('data-mode')).toBe('night');
  expect(layer.getAttribute('data-scene')).toBe('grid');
});

it('rê chuột vào vật thì vật phản ứng một lần, xong mới chạy lại được', () => {
  mount('fjord', 'light');
  const stage = () => document.querySelector('.wcm-stage')!;
  pointTo('fjord', 262, 560);
  expect(stage().getAttribute('data-hot')).toBe('lighthouse');
  expect(document.querySelector('.wcm-poke-lighthouse .wcm-beam-flash')).not.toBeNull();
  pointTo('fjord', 120, 760);
  expect(document.querySelector('.wcm-boat')!.hasAttribute('data-rock')).toBe(true);
  pointTo('fjord', 1185, 150);
  expect(document.querySelectorAll('.wcm-poke-sun').length).toBe(2);
  act(() => { vi.advanceTimersByTime(POKE_MS); });
  expect(stage().hasAttribute('data-hot')).toBe(false);
  expect(document.querySelector('.wcm-boat')!.hasAttribute('data-rock')).toBe(false);
});

it('lưới: rê chuột vào hình thoi, ô cờ, chấm đỏ thì gắn data-hot cho CSS', () => {
  mount('grid', 'dark');
  const stage = () => document.querySelector('.wcm-stage')!;
  pointTo('grid', 1215, 620);
  expect(stage().getAttribute('data-hot')).toBe('diamond');
  pointTo('grid', 100, 700);
  expect(stage().getAttribute('data-hot')).toBe('diamond checker');
  pointTo('grid', 1328, 428);
  expect(document.querySelector('.wcm-poke-dot .wcm-ring')).not.toBeNull();
});

it('tắt hẳn khi giảm chuyển động', () => {
  document.documentElement.dataset.motion = 'reduce';
  mount('fjord', 'light');
  expect(document.querySelector('.wca-min')).toBeNull();
});

it('mọi ảnh mà CSS và hoạt ảnh dùng đều có trong dự án', () => {
  const urls = new Set<string>();
  for (const text of [skinCss, ambienceCss, ambienceTsx]) {
    for (const m of text.matchAll(/\/art\/skins\/minimalist\/scene\/[a-z-]+\.svg/g)) urls.add(m[0]);
  }
  for (const mode of ['day', 'night']) {
    for (const n of ['sky', 'far', 'near', 'head', 'boat', 'floe']) urls.add(`/art/skins/minimalist/scene/fjord-${mode}-${n}.svg`);
  }
  expect(urls.size).toBeGreaterThan(10);
  for (const url of urls) expect(SCENE_FILES.has(url.split('/').pop()), url).toBe(true);
  expect(GRID_FILES.sort()).toEqual(['./minimalist/grid-day.svg', './minimalist/grid-night.svg']);
});
