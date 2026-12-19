// @vitest-environment jsdom
import { act, cleanup, render } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { SkinProvider } from '../SkinProvider';
import { pickMinimalScene } from '../skin';
import PageAmbience from './PageAmbience';
import skinCss from '../skins/minimalist.css?raw';
import ambienceCss from './minimalist-ambience.css?raw';
import ambienceTsx from './MinimalistAmbience.tsx?raw';
import {
  FLOCK, GAME, HOP, HOTSPOTS, MOVE, type MinimalScene, PIECE_HOME, PLANE, POKE_MS, SHOOTING, gameAt, hotspotAt, pan, squareShift, toScene,
} from './MinimalistAmbience';

/** Ảnh của cảnh vịnh băng có trong web/public (theo tên tệp). */
const SCENE_FILES = new Set(Object.keys(import.meta.glob('../../../public/art/skins/minimalist/scene/*.svg')).map((p) => p.split('/').pop()));
const CAMPUS_FILES = Object.keys(import.meta.glob('./minimalist/*.svg'));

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
  expect(pickMinimalScene(other, () => 0.6)).toBe('campus');
  expect(pickMinimalScene(document.createElement('div'), () => 0.999999)).toBe('campus');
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
  const [gx, gy] = toScene('campus', 395 * s, 844 - (900 - 666) * s, 390, 844);
  expect(gx).toBeCloseTo(395);
  expect(hotspotAt('campus', 'night', gx, gy)).toBe('fountain');
  expect(hotspotAt('campus', 'night', 1240, 150)).toBe('sun');
  expect(hotspotAt('campus', 'day', 190, 170)).toBe('sun');
  expect(hotspotAt('fjord', 'night', 720, 200)).toBe('sky');
  expect(hotspotAt('fjord', 'day', 720, 200)).toBeNull();
  expect(Object.keys(HOTSPOTS.campus.day)).toEqual(Object.keys(HOTSPOTS.campus.night));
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

it('khu Bauhaus: ván cờ của các quân khổng lồ lặp lại, sau 8 nước mọi quân về chỗ cũ', () => {
  expect(gameAt(0)).toEqual(PIECE_HOME);
  expect(gameAt(GAME.length)).toEqual(PIECE_HOME);
  expect(gameAt(1).wp).toEqual([5, 10]);
  // Trắng và đen đi luân phiên.
  GAME.forEach(([pc], k) => expect(pc.startsWith('w')).toBe(k % 2 === 0));
  // Mỗi nước chỉ đi một ô sang bên cạnh.
  GAME.forEach(([pc, i, j], k) => {
    const [fi, fj] = gameAt(k)[pc];
    expect(Math.abs(fi - i) + Math.abs(fj - j)).toBe(1);
  });
  expect(squareShift(1, 1)).toEqual([0, 85]);
});

it('khu Bauhaus, Ngày: base tĩnh + lớp động dày đặc; quân đi, đồng hồ bấm, ô vừa đi sáng, mã đỏ nhảy, hải âu bay', () => {
  mount('campus', 'light');
  const layer = document.querySelector('.wca-min')!;
  expect(layer.getAttribute('data-scene')).toBe('campus');
  expect(layer.querySelector('img.wcm-campus-base')!.getAttribute('src')).toContain('campus-day-base');
  const live = layer.querySelector('.wcm-campus')!;
  const svg = live.querySelector('svg')!;
  expect(svg.querySelectorAll('.c-pc').length).toBe(5);
  expect(svg.querySelectorAll('.c-walk').length).toBeGreaterThanOrEqual(6);
  expect(svg.querySelectorAll('.c-rib').length).toBe(16);
  for (const sel of ['.c-sun', '.c-balloon', '.c-cab', '.c-gondola', '.c-fountain', '.c-clock', '.c-knight', '.c-bike', '.c-glint']) {
    expect(svg.querySelector(sel), sel).not.toBeNull();
  }
  expect(svg.querySelector('.c-star')).toBeNull();
  expect(live.getAttribute('data-turn')).toBe('w');
  act(() => { vi.advanceTimersByTime(MOVE.first + 10); });
  const wp = svg.querySelector<SVGGElement>('[data-pc="wp"]')!;
  const [dx, dy] = squareShift(1, 0);
  expect(wp.style.transform).toBe(`translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)`);
  expect(wp.hasAttribute('data-moving')).toBe(true);
  expect(live.getAttribute('data-turn')).toBe('b');
  expect(svg.querySelector<SVGElement>('.c-last[data-last="b"]')!.style.transform).toContain('translate(');
  expect(svg.querySelector('.c-land')!.hasAttribute('data-go')).toBe(true);
  act(() => { vi.advanceTimersByTime(HOP.first - MOVE.first); });
  expect(live.hasAttribute('data-hop')).toBe(true);
  act(() => { vi.advanceTimersByTime(HOP.length); });
  expect(live.hasAttribute('data-hop')).toBe(false);
  act(() => { vi.advanceTimersByTime(FLOCK.first); });
  expect(layer.querySelector('.wcm-flock')).not.toBeNull();
  expect(layer.querySelector('.wcm-plane')).toBeNull();
});

it('khu Bauhaus, Đêm: sao, trăng vòng đỏ, cửa sổ sáng, đèn đường; máy bay và sao băng thỉnh thoảng bay qua', () => {
  mount('campus', 'dark');
  const layer = document.querySelector('.wca-min')!;
  expect(layer.querySelector('img.wcm-campus-base')!.getAttribute('src')).toContain('campus-night-base');
  const svg = layer.querySelector('.wcm-campus svg')!;
  expect(svg.querySelectorAll('.c-star').length).toBeGreaterThan(10);
  expect(svg.querySelectorAll('.c-win').length).toBeGreaterThan(30);
  expect(svg.querySelectorAll('.c-lamp').length).toBe(2);
  expect(svg.querySelector('.c-core')).not.toBeNull();
  expect(svg.querySelector('.c-burner')).not.toBeNull();
  act(() => { vi.advanceTimersByTime(Math.max(PLANE.first, SHOOTING.first) + 10); });
  expect(layer.querySelector('.wcm-plane')).not.toBeNull();
  expect(layer.querySelector('.wcm-shooting')).not.toBeNull();
});

it('đổi Ngày/Đêm thì đổi cảnh tương ứng mà vẫn giữ cảnh đã chọn', async () => {
  mount('campus', 'light');
  expect(document.querySelector('.wca-min')!.getAttribute('data-mode')).toBe('day');
  await act(async () => { document.documentElement.dataset.theme = 'dark'; await Promise.resolve(); });
  const layer = document.querySelector('.wca-min')!;
  expect(layer.getAttribute('data-mode')).toBe('night');
  expect(layer.getAttribute('data-scene')).toBe('campus');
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

it('khu Bauhaus: rê chuột vào tháp, đài phun nước, đồng hồ, tượng mã thì gắn data-hot cho CSS', () => {
  mount('campus', 'dark');
  const stage = () => document.querySelector('.wcm-stage')!;
  pointTo('campus', 395, 666);
  expect(stage().getAttribute('data-hot')).toBe('fountain');
  expect(document.querySelectorAll('.wcm-poke-fountain .wcm-ring').length).toBe(2);
  pointTo('campus', 60, 470);
  expect(stage().getAttribute('data-hot')).toBe('fountain tower');
  pointTo('campus', 1050, 845);
  expect(stage().getAttribute('data-hot')).toContain('clock');
  pointTo('campus', 1106, 700);
  expect(stage().getAttribute('data-hot')).toContain('knight');
  expect(document.querySelector('.wcm-campus')!.hasAttribute('data-hop')).toBe(true);
  expect(document.querySelector('.wcm-poke-knight .wcm-ring')).not.toBeNull();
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
  expect(CAMPUS_FILES.sort()).toEqual(['day', 'night'].flatMap((m) => ['', '-base', '-live'].map((k) => `./minimalist/campus-${m}${k}.svg`)).sort());
});

/** Đọc thẳng tệp CSS: trong vitest, `?raw` của tệp .css trả về chuỗi rỗng. */
const readCss = async (rel: string) => {
  const { readFileSync } = (await import(/* @vite-ignore */ 'node:fs' as string)) as { readFileSync: (p: URL, e: 'utf8') => string };
  return readFileSync(new URL(rel, import.meta.url), 'utf8');
};

it('cỡ mặc định của vật trong cảnh không đè cỡ riêng của vệt sáng, tia loé và đàn hải âu', async () => {
  const ambienceCss = await readCss('./minimalist-ambience.css');
  // :is() lấy độ ưu tiên của phần tử mạnh nhất (.wcm-sail), nên quy tắc gốc sẽ thắng .wcm-shimmer, .wcm-glint, .wcm-flock.
  expect(ambienceCss).toMatch(/\.wcm-stage :where\(i, \.wcm-sail, \.wcm-flock\) \{/);
  expect(ambienceCss).not.toMatch(/\.wcm-stage :is\(/);
  expect(ambienceCss).toMatch(/\.wcm-shimmer \{\s*background: url\([^)]+\) 0 0 \/ calc\(520 \* var\(--S\)\) calc\(200 \* var\(--S\)\) repeat-x;/);
  expect(ambienceCss).toMatch(/\.wcm-flock \{ width: 0; height: 0;/);
});

it('ô đích trên bàn Tối Giản vẽ mượt, không vỡ hạt', async () => {
  const boardFxCss = await readCss('../board-effects.css');
  // Giả phần tử (::after) trong :is() bị trình duyệt bỏ qua, nên ô đích cần một bộ chọn riêng ngoài :is().
  expect(boardFxCss).not.toMatch(/:is\([^)]*::after[^)]*\)/);
  const rule = boardFxCss.match(/\[data-skin='minimalist'\] \.wcb-sq\.tgt::after \{\s*image-rendering: auto;/);
  expect(rule).not.toBeNull();
});
