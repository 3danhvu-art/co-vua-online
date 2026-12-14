// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { HORRORFIC, SKINS } from '../../ui/skin';
import SkinShowcase from '../SkinShowcase';
import { getSkinTrailer } from './trailers';

afterEach(() => {
  cleanup();
  delete document.documentElement.dataset.motion;
});

beforeAll(() => {
  HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) { this.setAttribute('open', ''); };
  HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) { this.removeAttribute('open'); };
  HTMLMediaElement.prototype.play = vi.fn(() => Promise.resolve());
  HTMLMediaElement.prototype.pause = vi.fn();
});

describe('getSkinTrailer', () => {
  it('registers Horrorfic Chess and Sakura Blossom trailer assets and returns null for skins without a trailer', () => {
    const horrorfic = getSkinTrailer(HORRORFIC);
    expect(horrorfic).not.toBeNull();
    expect(horrorfic?.webm).toContain(`${HORRORFIC}/trailer/trailer.webm`);
    expect(horrorfic?.mp4).toContain(`${HORRORFIC}/trailer/trailer.mp4`);
    expect(horrorfic?.poster).toContain(`${HORRORFIC}/trailer/preview.png`);
    expect(horrorfic?.durationSec).toBeLessThanOrEqual(40);

    const sakura = getSkinTrailer('sakura-blossom');
    expect(sakura).not.toBeNull();
    expect(sakura?.webm).toContain('sakura-blossom/trailer/trailer.webm');
    expect(sakura?.mp4).toContain('sakura-blossom/trailer/trailer.mp4');
    expect(sakura?.poster).toContain('sakura-blossom/trailer/preview.png');
    expect(sakura?.durationSec).toBeLessThanOrEqual(40);

    const royal = getSkinTrailer('royal-crimson');
    expect(royal).not.toBeNull();
    expect(royal?.webm).toContain('royal-crimson/trailer/trailer.webm');
    expect(royal?.mp4).toContain('royal-crimson/trailer/trailer.mp4');
    expect(royal?.poster).toContain('royal-crimson/trailer/preview.png');
    expect(royal?.durationSec).toBeLessThanOrEqual(40);

    expect(getSkinTrailer('pet-board')).toBeNull();
    expect(getSkinTrailer('default')).toBeNull();
  });
});

describe('SkinShowcase trailer mode', () => {
  it('plays the WebM/MP4 trailer for Horrorfic Chess, skips to the final card, and replays', () => {
    const onClose = vi.fn();
    render(
      <SkinShowcase
        skin={SKINS[HORRORFIC]}
        name="Horrorfic Chess"
        rarity="legendary"
        description="Ấn đá cổ, quân cờ Tử Địa và hiệu ứng phong cấp Nghi thức hồi sinh."
        actions={<button type="button">Chơi thử</button>}
        onClose={onClose}
      />,
    );

    const dialog = screen.getByRole('dialog', { name: 'Horrorfic Chess' });
    expect(dialog.dataset.trailer).toBe('true');
    expect(dialog.dataset.done).toBeUndefined();

    const video = dialog.querySelector('video');
    expect(video).not.toBeNull();
    expect(video?.getAttribute('poster')).toContain(`${HORRORFIC}/trailer/preview.png`);
    const sources = [...dialog.querySelectorAll('video source')].map((el) => el.getAttribute('src'));
    expect(sources.some((s) => s?.includes('trailer.webm'))).toBe(true);
    expect(sources.some((s) => s?.includes('trailer.mp4'))).toBe(true);

    // Kết thúc video chuyển thẳng sang màn thẻ skin cuối.
    fireEvent.ended(video!);
    expect(dialog.dataset.done).toBe('true');
    expect(within(dialog).getByRole('button', { name: 'Chơi thử' })).toBeTruthy();
    expect(within(dialog).getByRole('button', { name: 'Xem lại' })).toBeTruthy();

    // Bấm Xem lại phát lại video, rồi Bỏ qua quay lại thẻ cuối.
    fireEvent.click(within(dialog).getByRole('button', { name: 'Xem lại' }));
    expect(dialog.dataset.done).toBeUndefined();
    expect(dialog.querySelector('video')).not.toBeNull();

    fireEvent.click(within(dialog).getByRole('button', { name: 'Bỏ qua' }));
    expect(dialog.dataset.done).toBe('true');
    expect(dialog.querySelector('video')).toBeNull();
    expect(dialog.querySelector('img.wcs-trailer-poster')?.getAttribute('src')).toContain('preview.png');
  });

  it('respects reduced motion by showing the static preview.png poster without autoplay', () => {
    document.documentElement.dataset.motion = 'reduce';
    render(
      <SkinShowcase
        skin={SKINS[HORRORFIC]}
        name="Horrorfic Chess"
        rarity="legendary"
        description="Ấn đá cổ."
        actions={<button type="button">Chơi thử</button>}
        onClose={() => {}}
      />,
    );

    const dialog = screen.getByRole('dialog', { name: 'Horrorfic Chess' });
    expect(dialog.dataset.still).toBe('true');
    expect(dialog.dataset.done).toBe('true');
    expect(dialog.querySelector('video')).toBeNull();
    expect(dialog.querySelector('img.wcs-trailer-poster')?.getAttribute('src')).toContain(`${HORRORFIC}/trailer/preview.png`);
    expect(within(dialog).queryByRole('button', { name: 'Bỏ qua' })).toBeNull();
    expect(within(dialog).queryByRole('button', { name: 'Xem lại' })).toBeNull();
  });

  it('plays the Sakura Blossom trailer with light theme and Sakura media sources', () => {
    render(
      <SkinShowcase
        skin={SKINS['sakura-blossom']}
        name="Anh đào"
        rarity="rare"
        description="Ô giấy washi, khung cành anh đào, quân hình hoa."
        actions={<button type="button">Mua · 3.000 Wpoint</button>}
        onClose={() => {}}
      />,
    );

    const dialog = screen.getByRole('dialog', { name: 'Anh đào' });
    expect(dialog.dataset.skin).toBe('sakura-blossom');
    expect(dialog.dataset.theme).toBe('light');
    expect(dialog.dataset.trailer).toBe('true');
    const video = dialog.querySelector('video');
    expect(video?.getAttribute('poster')).toContain('sakura-blossom/trailer/preview.png');
    const sources = [...dialog.querySelectorAll('video source')].map((el) => el.getAttribute('src'));
    expect(sources.some((s) => s?.includes('sakura-blossom/trailer/trailer.webm'))).toBe(true);
    expect(sources.some((s) => s?.includes('sakura-blossom/trailer/trailer.mp4'))).toBe(true);
  });

  it('plays the Royal Crimson trailer with dark theme and Royal media sources', () => {
    render(
      <SkinShowcase
        skin={SKINS['royal-crimson']}
        name="Hoàng gia đỏ"
        rarity="epic"
        description="Thảm đỏ có lối đi giữa bàn, khung mạ vàng, quân mặc giáp và lụa."
        actions={<button type="button">Mua · 8.000 Wpoint</button>}
        onClose={() => {}}
      />,
    );

    const dialog = screen.getByRole('dialog', { name: 'Hoàng gia đỏ' });
    expect(dialog.dataset.skin).toBe('royal-crimson');
    expect(dialog.dataset.theme).toBe('dark');
    expect(dialog.dataset.trailer).toBe('true');
    const video = dialog.querySelector('video');
    expect(video?.getAttribute('poster')).toContain('royal-crimson/trailer/preview.png');
    const sources = [...dialog.querySelectorAll('video source')].map((el) => el.getAttribute('src'));
    expect(sources.some((s) => s?.includes('royal-crimson/trailer/trailer.webm'))).toBe(true);
    expect(sources.some((s) => s?.includes('royal-crimson/trailer/trailer.mp4'))).toBe(true);
  });
});
