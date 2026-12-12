// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PixelScroll } from './PixelScroll';

type Fs = {
  readdirSync: (dir: string, options: { recursive: true }) => string[];
  readFileSync: (path: string, encoding: 'utf8') => string;
  existsSync: (path: string) => boolean;
};
const fs = async () => (await import(/* @vite-ignore */ 'node:fs' as string)) as Fs;

/** jsdom không đo bố cục: giả chiều cao của vùng cuộn và ray. */
function fakeLayout(scrollHeight: number, clientHeight: number) {
  const spies = [
    vi.spyOn(HTMLElement.prototype, 'scrollHeight', 'get').mockImplementation(function (this: HTMLElement) {
      return this.classList.contains('wc-pscroll-view') ? scrollHeight : 0;
    }),
    vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockImplementation(function (this: HTMLElement) {
      if (this.classList.contains('wc-pscroll-view')) return clientHeight;
      if (this.classList.contains('wc-pscroll-rail')) return clientHeight - 40;
      return 0;
    }),
  ];
  return () => spies.forEach((s) => s.mockRestore());
}

describe('PixelScroll', () => {
  let restore = () => {};
  beforeEach(() => {
    HTMLElement.prototype.scrollBy = vi.fn();
  });
  afterEach(() => { restore(); cleanup(); });

  it('không tràn: không có ray, vùng cuộn không nhận Tab', () => {
    restore = fakeLayout(300, 400);
    const { container } = render(<PixelScroll label="Điều hướng"><p>ngắn</p></PixelScroll>);
    expect(container.querySelector('.wc-pscroll-bar')).toBeNull();
    expect(container.querySelector('.wc-pscroll')?.hasAttribute('data-overflow')).toBe(false);
    expect(container.querySelector('.wc-pscroll-view')?.getAttribute('tabindex')).toBeNull();
  });

  it('tràn: hiện ray pixel, con trượt tỉ lệ với phần nhìn thấy, vùng cuộn có tên và nhận Tab', () => {
    restore = fakeLayout(800, 400);
    const { container } = render(<PixelScroll label="Kỹ năng Weird"><p>dài</p></PixelScroll>);
    const region = screen.getByRole('region', { name: 'Kỹ năng Weird' });
    expect(region.getAttribute('tabindex')).toBe('0');
    expect(container.querySelector('.wc-pscroll')?.getAttribute('data-overflow')).toBe('true');
    const bar = container.querySelector('.wc-pscroll-bar')!;
    expect(bar.getAttribute('aria-hidden')).toBe('true');
    // Ray 360px, nhìn thấy một nửa nội dung: con trượt 180px.
    expect((container.querySelector('.wc-pscroll-thumb') as HTMLElement).style.height).toBe('180px');
  });

  it('cuộn xuống cuối thì con trượt chạm đáy ray', () => {
    restore = fakeLayout(800, 400);
    const { container } = render(<PixelScroll label="x"><p>dài</p></PixelScroll>);
    const view = container.querySelector('.wc-pscroll-view') as HTMLElement;
    view.scrollTop = 400;
    act(() => { fireEvent.scroll(view); });
    expect((container.querySelector('.wc-pscroll-thumb') as HTMLElement).style.transform).toBe('translateY(180px)');
  });

  it('hai nút mũi tên cuộn lên và xuống', () => {
    restore = fakeLayout(800, 400);
    const { container } = render(<PixelScroll label="x"><p>dài</p></PixelScroll>);
    fireEvent.click(container.querySelector('.wc-pscroll-step.down')!);
    fireEvent.click(container.querySelector('.wc-pscroll-step.up')!);
    const calls = (HTMLElement.prototype.scrollBy as ReturnType<typeof vi.fn>).mock.calls.map((c) => (c[0] as ScrollToOptions).top);
    expect(calls).toEqual([48, -48]);
  });
});

describe('token thanh cuộn', () => {
  const TOKENS = ['--sb-track', '--sb-dot', '--sb-thumb', '--sb-hi', '--sb-lo', '--sb-edge', '--sb-knob', '--sb-grip'];

  it('Đêm, Ngày và Ngày theo hệ điều hành đều khai báo đủ token', async () => {
    const theme = (await fs()).readFileSync('src/ui/theme.css', 'utf8');
    for (const token of TOKENS) expect(theme.split(`${token}:`).length - 1, token).toBe(3);
  });

  it('mỗi skin có màu riêng và núm hình có thật trong public', async () => {
    const { readFileSync, existsSync } = await fs();
    for (const skin of ['sakura-blossom', 'royal-crimson', 'pet-board']) {
      const css = readFileSync(`src/ui/skins/${skin}.css`, 'utf8');
      for (const token of TOKENS) expect(css, `${skin} ${token}`).toContain(`${token}:`);
      expect(css).toContain(`--sb-knob: url('/art/skins/${skin}/ui-scroll-knob.png')`);
      expect(existsSync(`public/art/skins/${skin}/ui-scroll-knob.png`)).toBe(true);
    }
  });

  it('chỉ chrome.css đặt scrollbar-color, để Chrome vẫn vẽ thanh cuộn pixel', async () => {
    const { readdirSync, readFileSync } = await fs();
    const files = readdirSync('src', { recursive: true }).map((p) => p.replaceAll('\\', '/')).filter((p) => p.endsWith('.css'));
    const offenders = files.filter((p) => p !== 'ui/chrome.css' && readFileSync(`src/${p}`, 'utf8').includes('scrollbar-color'));
    expect(offenders).toEqual([]);
  });
});
