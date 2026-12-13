// @vitest-environment jsdom
import { act, cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { SKINS, type SkinDef } from './skin';
import { SkinProvider, useSkin } from './SkinProvider';
import { ThemeToggle } from './components';
import { SettingsPage, type Settings } from './pages';

const reg: Record<string, SkinDef> = {
  ...SKINS,
  night: { id: 'night', baseTheme: 'dark', pieces: true },
  plain: { id: 'plain', baseTheme: 'light', pieces: false },
};

let setSkin: (id: string) => void = () => {};
function Probe() {
  const skin = useSkin();
  setSkin = skin.setSkin;
  return <img alt="queen" src={skin.pieceSrc('wq')} />;
}

beforeEach(() => localStorage.clear());
afterEach(() => {
  cleanup();
  delete document.documentElement.dataset.skin;
  delete document.documentElement.dataset.theme;
});

it('đổi hình quân và data-skin khi đổi skin', () => {
  render(<SkinProvider registry={reg}><Probe /></SkinProvider>);
  expect(screen.getByAltText('queen').getAttribute('src')).toBe('/art/pieces/wq.png');
  expect(document.documentElement.dataset.skin).toBe('default');
  act(() => setSkin('night'));
  expect(screen.getByAltText('queen').getAttribute('src')).toBe('/art/skins/night/pieces/wq.png');
  expect(document.documentElement.dataset.skin).toBe('night');
  expect(localStorage.getItem('wc-skin')).toBe('night');
});

it('skin không có bộ quân riêng dùng quân mặc định', () => {
  localStorage.setItem('wc-skin', 'plain');
  render(<SkinProvider registry={reg}><Probe /></SkinProvider>);
  expect(screen.getByAltText('queen').getAttribute('src')).toBe('/art/pieces/wq.png');
  expect(document.documentElement.dataset.skin).toBe('plain');
});

it('ngoài provider dùng skin default', () => {
  render(<Probe />);
  expect(screen.getByAltText('queen').getAttribute('src')).toBe('/art/pieces/wq.png');
});

it('ẩn nút Ngày/Đêm ở skin có giao diện cố định', () => {
  localStorage.setItem('wc-skin', 'night');
  const fixed = render(<SkinProvider registry={reg}><ThemeToggle theme="dark" onToggle={() => {}} /></SkinProvider>);
  expect(fixed.container.innerHTML).toBe('');
  fixed.unmount();
  localStorage.clear();
  const free = render(<SkinProvider registry={reg}><ThemeToggle theme="dark" onToggle={() => {}} /></SkinProvider>);
  expect(free.getByRole('button')).toBeTruthy();
});

const settings: Settings = { motion: 'system', coords: true, confirmResign: true, iconStyle: 'pixel', moveEffects: true };
function renderSettings() {
  return render(
    <MemoryRouter>
      <SkinProvider registry={reg}>
        <SettingsPage theme="dark" onToggleTheme={() => {}} themeChoice="dark" onTheme={() => {}} settings={settings} onChange={() => {}} backTo="/" />
      </SkinProvider>
    </MemoryRouter>,
  );
}

it('trang Cài đặt bỏ lựa chọn Ngày/Đêm ở skin cố định', () => {
  localStorage.setItem('wc-skin', 'night');
  const fixed = renderSettings();
  expect(fixed.container.querySelectorAll('input[name="theme"]')).toHaveLength(0);
  fixed.unmount();
  localStorage.clear();
  const free = renderSettings();
  expect(free.container.querySelectorAll('input[name="theme"]')).toHaveLength(3);
});

it('skin huyền thoại giữ lựa chọn Ngày/Đêm, ghi chú theo hai phe', () => {
  localStorage.setItem('wc-theme', 'light');
  localStorage.setItem('wc-skin', 'horrorfic-chess');
  const page = renderSettings();
  expect(document.documentElement.dataset.theme).toBe('light');
  expect(page.container.querySelectorAll('input[name="theme"]')).toHaveLength(3);
  expect(page.getByText('Phe trắng: xương ngà, máu khô, lửa than')).toBeTruthy();
  expect(page.getByText('Phe đen: đá mộ, lửa ma xanh')).toBeTruthy();
});

it('về skin default thì trả lại Ngày/Đêm người chơi đã chọn', () => {
  localStorage.setItem('wc-theme', 'light');
  localStorage.setItem('wc-skin', 'night');
  render(<SkinProvider registry={reg}><Probe /></SkinProvider>);
  expect(document.documentElement.dataset.theme).toBe('dark');
  act(() => setSkin('default'));
  expect(document.documentElement.dataset.theme).toBe('light');
});

it('xem thử đổi cả trang mà không lưu, rồi trả về skin đã lưu', () => {
  let ctx: ReturnType<typeof useSkin> | undefined;
  function Trial() {
    ctx = useSkin();
    return null;
  }
  render(<SkinProvider registry={reg}><Trial /></SkinProvider>);
  act(() => ctx!.tryOn('night'));
  expect(document.documentElement.dataset.skin).toBe('night');
  expect(document.documentElement.dataset.theme).toBe('dark');
  expect(ctx!.trial).toBe('night');
  expect(localStorage.getItem('wc-skin')).toBeNull();
  act(() => ctx!.tryOn(null));
  expect(document.documentElement.dataset.skin).toBe('default');
  expect(ctx!.trial).toBeNull();
  act(() => ctx!.tryOn('plain'));
  act(() => ctx!.setSkin('night'));
  expect(ctx!.trial).toBeNull();
  expect(document.documentElement.dataset.skin).toBe('night');
});
