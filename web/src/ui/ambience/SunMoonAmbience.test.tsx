// @vitest-environment jsdom
import { act, cleanup, render } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { SkinProvider } from '../SkinProvider';
import PageAmbience from './PageAmbience';
import { CONFETTI, DOVES, FISH, HOTSPOTS, JUMPS, KEEPER, POKE_MS, PROCESSION, SHOOTING, type SunMoonMode, hotspotAt, pan, toScene } from './SunMoonAmbience';

const mount = (theme: 'light' | 'dark') => {
  localStorage.setItem('wc-skin', 'sun-moon-goddess');
  localStorage.setItem('wc-theme', theme);
  document.documentElement.dataset.theme = theme;
  return render(<SkinProvider><PageAmbience random={() => 0.3} /></SkinProvider>);
};

/** Toạ độ gốc của cảnh -> toạ độ con trỏ trên khung nhìn của jsdom (ngược với toScene). */
const toClient = (mode: SunMoonMode, x: number, y: number) => {
  const w = window.innerWidth;
  const h = window.innerHeight;
  const s = Math.max(w / 640, h / 360);
  const ox = (w - 640 * s) * pan(mode, w);
  return { clientX: ox + x * s, clientY: h - (360 - y) * s };
};
const pointTo = (mode: SunMoonMode, x: number, y: number) => {
  act(() => {
    window.dispatchEvent(new MouseEvent('pointermove', toClient(mode, x, y)));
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

it('quy đổi toạ độ con trỏ về toạ độ cảnh: máy tính căn giữa, điện thoại Ngày lệch trái, Đêm lệch phải', () => {
  // 1440x900: cảnh phóng 2.5 lần, mép trái cảnh ở -80px, đáy cảnh trùng đáy màn hình.
  const [x, y] = toScene('day', -80 + 150 * 2.5, 900 - (360 - 190) * 2.5, 1440, 900);
  expect(x).toBeCloseTo(150);
  expect(y).toBeCloseTo(190);
  expect(hotspotAt('day', x, y)).toBe('statue');
  // 390x844 (điện thoại): s = 844/360; Ngày lệch 12%, Đêm lệch 88%.
  const s = 844 / 360;
  const [dx] = toScene('day', (390 - 640 * s) * 0.12 + 86 * s, 844 - (360 - 278) * s, 390, 844);
  expect(dx).toBeCloseTo(86);
  const [nx, ny] = toScene('night', (390 - 640 * s) * 0.88 + 560 * s, 844 - (360 - 150) * s, 390, 844);
  expect(nx).toBeCloseTo(560);
  expect(hotspotAt('night', nx, ny)).toBe('statue');
  expect(hotspotAt('day', 330, 200)).toBeNull();
});

it('Ngày: tia nắng, cờ bay, lửa bốn lò, vòng thiên cầu, mây trôi, bụi vàng; bồ câu bay ngang', () => {
  mount('light');
  const layer = document.querySelector('.wca-sunmoon')!;
  expect(layer.getAttribute('data-mode')).toBe('day');
  expect(layer.querySelectorAll('.wcs-rays').length).toBe(2);
  expect(layer.querySelectorAll('.wcs-pennant').length).toBe(2);
  expect(layer.querySelectorAll('.wcs-flame').length).toBe(4);
  expect(layer.querySelectorAll('.wcs-ember').length).toBe(16);
  expect(layer.querySelector('.wcs-meridian')).not.toBeNull();
  expect(layer.querySelectorAll('.wcs-haze').length).toBe(2);
  expect(layer.querySelectorAll('.wcs-sheen').length).toBe(2);
  expect(layer.querySelectorAll('.wcs-glint').length).toBe(14);
  expect(layer.querySelector('.wcs-star')).toBeNull();
  expect(layer.querySelector('.wcs-doves')).toBeNull();
  act(() => { vi.advanceTimersByTime(DOVES.first); });
  expect(layer.querySelectorAll('.wcs-doves[data-dir="ltr"] i').length).toBe(7);
  act(() => { vi.advanceTimersByTime(DOVES.length); });
  expect(layer.querySelector('.wcs-doves')).toBeNull();
});

it('Ngày: đoàn hành hương đi ngang sân và hoa giấy rơi từ dây cờ', () => {
  mount('light');
  const layer = document.querySelector('.wca-sunmoon')!;
  act(() => { vi.advanceTimersByTime(PROCESSION.first); });
  expect(layer.querySelectorAll('.wcs-parade[data-dir="ltr"] .wcs-pilgrim').length).toBe(5);
  act(() => { vi.advanceTimersByTime(CONFETTI.first - PROCESSION.first); });
  expect(layer.querySelectorAll('.wcs-confetti i').length).toBe(14);
  act(() => { vi.advanceTimersByTime(CONFETTI.length); });
  expect(layer.querySelector('.wcs-confetti')).toBeNull();
  act(() => { vi.advanceTimersByTime(PROCESSION.first + PROCESSION.length - CONFETTI.first - CONFETTI.length); });
  expect(layer.querySelector('.wcs-parade')).toBeNull();
});

it('Đêm: sao, đom đóm, hoa tím rơi, gợn hồ, cửa sổ, đèn đá, cột sáng, hào quang nữ thần, khói nhang, nến; sao băng', () => {
  mount('dark');
  const layer = document.querySelector('.wca-sunmoon')!;
  expect(layer.getAttribute('data-mode')).toBe('night');
  expect(layer.querySelectorAll('.wcs-star').length).toBe(12);
  expect(layer.querySelectorAll('.wcs-firefly').length).toBe(16);
  expect(layer.querySelectorAll('.wcs-bloom').length).toBe(10);
  expect(layer.querySelectorAll('.wcs-ripple').length).toBe(3);
  expect(layer.querySelectorAll('.wcs-window').length).toBe(6);
  expect(layer.querySelectorAll('.wcs-lamp').length).toBe(2);
  expect(layer.querySelector('.wcs-pillar')).not.toBeNull();
  expect(layer.querySelector('.wcs-aura')).not.toBeNull();
  expect(layer.querySelectorAll('.wcs-aura-mote').length).toBe(5);
  expect(layer.querySelectorAll('.wcs-incense').length).toBe(3);
  expect(layer.querySelectorAll('.wcs-candle').length).toBe(2);
  expect(layer.querySelectorAll('.wcs-far-light').length).toBe(8);
  // Lửa lam trong chén đá đã bỏ, thay bằng bàn thờ dưới chân tượng.
  expect(layer.querySelector('.wcs-flame-blue')).toBeNull();
  expect(layer.querySelector('.wcs-bowl')).toBeNull();
  expect(layer.querySelector('.wcs-flame')).toBeNull();
  act(() => { vi.advanceTimersByTime(SHOOTING.first); });
  expect(layer.querySelector('.wcs-shooting')).not.toBeNull();
  act(() => { vi.advanceTimersByTime(SHOOTING.length); });
  expect(layer.querySelector('.wcs-shooting')).toBeNull();
});

it('Đêm: cá nhảy khỏi mặt hồ, toé nước chỗ nhảy lên và chỗ rơi xuống, lượt chẵn có hai con', () => {
  mount('dark');
  const layer = document.querySelector('.wca-sunmoon')!;
  expect(layer.querySelector('.wcs-fish')).toBeNull();
  act(() => { vi.advanceTimersByTime(FISH.first); });
  let fish = layer.querySelectorAll('.wcs-fish');
  expect(fish.length).toBe(1);
  const [x, y, d, kind] = JUMPS[0];
  const f = fish[0] as HTMLElement;
  expect(f.style.getPropertyValue('--x')).toBe(String(x - 7));
  expect(f.style.getPropertyValue('--y')).toBe(String(y - 6));
  expect(f.style.getPropertyValue('--d')).toBe(String(d));
  expect(f.style.getPropertyValue('--k')).toBe(String(kind));
  expect(layer.querySelectorAll('.wcs-splash').length).toBe(2);
  expect(layer.querySelectorAll('.wcs-leap-ripple').length).toBe(2);
  act(() => { vi.advanceTimersByTime(FISH.length); });
  expect(layer.querySelector('.wcs-fish')).toBeNull();
  // random() = 0.3: nghỉ every[0] + 0.3 * (every[1] - every[0]) rồi tới lượt thứ hai, có hai con.
  act(() => { vi.advanceTimersByTime(FISH.every[0] + 0.3 * (FISH.every[1] - FISH.every[0])); });
  fish = layer.querySelectorAll('.wcs-fish');
  expect(fish.length).toBe(2);
  expect((fish[1] as HTMLElement).style.getPropertyValue('--t')).toBe('0.55s');
});

it('mọi chỗ cá nhảy đều nằm trong mặt hồ, cả chỗ rơi xuống', () => {
  const inPond = (px: number, py: number) => ((px - 330) / 150) ** 2 + ((py - 320) / 18) ** 2 < 1;
  for (const [x, y, d] of JUMPS) {
    expect(inPond(x, y)).toBe(true);
    expect(inPond(x + d * 30, y)).toBe(true);
  }
});

it('Đêm: người giữ đền ra khỏi nhà, tới tượng cầu nguyện rồi về, trọn một vòng', () => {
  mount('dark');
  const layer = document.querySelector('.wca-sunmoon')!;
  expect(layer.querySelector('.wcs-keeper')).toBeNull();
  act(() => { vi.advanceTimersByTime(KEEPER.first); });
  const keeping = layer.querySelector('.wcs-keeping')!;
  expect(keeping.querySelector('.wcs-door')).not.toBeNull();
  expect(keeping.querySelector('.wcs-keeper .wcs-keeper-walk')).not.toBeNull();
  expect(keeping.querySelector('.wcs-keeper .wcs-keeper-pose')).not.toBeNull();
  expect(keeping.querySelector('.wcs-keeper .wcs-lantern-glow')).not.toBeNull();
  expect(keeping.querySelectorAll('.wcs-pray-glow').length).toBe(3);
  expect(keeping.querySelector('.wcs-pray-goddess')).not.toBeNull();
  expect(keeping.querySelector('.wcs-pray-altar')).not.toBeNull();
  expect(keeping.querySelectorAll('.wcs-pray-mote').length).toBe(6);
  // Khung 20x28 neo ở chân (10, 27): toạ độ đường đi trong CSS là toạ độ chân.
  const keeper = keeping.querySelector('.wcs-keeper') as HTMLElement;
  expect(keeper.style.getPropertyValue('--x')).toBe('-10');
  expect(keeper.style.getPropertyValue('--y')).toBe('-27');
  act(() => { vi.advanceTimersByTime(KEEPER.length - 1); });
  expect(layer.querySelector('.wcs-keeper')).not.toBeNull();
  act(() => { vi.advanceTimersByTime(1); });
  expect(layer.querySelector('.wcs-keeper')).toBeNull();
});

it('đổi Ngày/Đêm thì đổi cảnh hiệu ứng theo', async () => {
  mount('dark');
  expect(document.querySelector('.wca-sunmoon')!.getAttribute('data-mode')).toBe('night');
  await act(async () => { document.documentElement.dataset.theme = 'light'; });
  expect(document.querySelector('.wca-sunmoon')!.getAttribute('data-mode')).toBe('day');
});

it('rê chuột vào vật trong cảnh thì vật phản ứng trọn một lượt', () => {
  mount('light');
  const layer = document.querySelector('.wca-sunmoon')!;
  const [ax, ay] = HOTSPOTS.day.armillary;
  pointTo('day', ax, ay);
  expect(layer.querySelector('.wcs-poke-armillary .wcs-spin')).not.toBeNull();
  expect(layer.getAttribute('data-hot')).toBe('armillary');
  pointTo('day', 330, 200);
  expect(layer.querySelector('.wcs-poke-armillary')).not.toBeNull();
  act(() => { vi.advanceTimersByTime(POKE_MS); });
  expect(layer.querySelector('.wcs-poke-armillary')).toBeNull();
  const [tx, ty] = HOTSPOTS.day.temple;
  pointTo('day', tx, ty);
  expect(layer.querySelectorAll('.wcs-poke-temple .wcs-doves[data-dir="up"] i').length).toBe(6);
  const [fx, fy] = HOTSPOTS.day['fire-a'];
  pointTo('day', fx, fy);
  expect(layer.querySelectorAll('.wcs-poke-fire-a .wcs-spark').length).toBe(10);
});

it('Đêm: rê vào cây thì mưa hoa, vào nhà thì cửa sổ sáng, vào trăng thì có sao băng', () => {
  mount('dark');
  const [tx, ty] = HOTSPOTS.night.tree;
  pointTo('night', tx, ty);
  expect(document.querySelectorAll('.wcs-poke-tree .wcs-shower').length).toBe(20);
  const [hx, hy] = HOTSPOTS.night.house;
  pointTo('night', hx, hy);
  expect(document.querySelectorAll('.wcs-poke-house .wcs-flare').length).toBe(7);
  const [mx, my] = HOTSPOTS.night.moon;
  pointTo('night', mx, my);
  expect(document.querySelector('.wcs-poke-moon .wcs-shooting')).not.toBeNull();
});

it('Đêm: rê vào bàn thờ thì nến bùng và khói nhang cuộn, vào mép hồ thì có cá nhảy', () => {
  mount('dark');
  const [ax, ay] = HOTSPOTS.night.altar;
  pointTo('night', ax, ay);
  expect(document.querySelectorAll('.wcs-poke-altar .wcs-flare').length).toBe(2);
  expect(document.querySelectorAll('.wcs-poke-altar .wcs-puff').length).toBe(3);
  const [px, py] = HOTSPOTS.night['pond-l'];
  pointTo('night', px, py);
  expect(document.querySelector('.wcs-poke-pond-l .wcs-fish')).not.toBeNull();
  expect(document.querySelectorAll('.wcs-poke-pond-l .wcs-splash').length).toBe(2);
});

it('tắt hẳn khi bật giảm chuyển động', () => {
  document.documentElement.dataset.motion = 'reduce';
  mount('light');
  expect(document.querySelector('.wca-sunmoon')).toBeNull();
});

it('ảnh hiệu ứng mà CSS dùng đều có trong public', async () => {
  const fs = (await import(/* @vite-ignore */ 'node:fs' as string)) as { readFileSync: (p: string, e: 'utf8') => string; existsSync: (p: string) => boolean };
  const css = fs.readFileSync('src/ui/ambience/sun-moon-ambience.css', 'utf8');
  const urls = [...new Set([...css.matchAll(/url\('(\/art\/skins\/sun-moon-goddess\/[^']+)'\)/g)].map((m) => m[1]))];
  expect(urls.length).toBe(18);
  for (const u of urls) expect(fs.existsSync('public' + u)).toBe(true);
});
