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
  it('registers the Horrorfic Chess trailer assets and returns null for skins without a trailer', () => {
    const horrorfic = getSkinTrailer(HORRORFIC);
    expect(horrorfic).not.toBeNull();
    expect(horrorfic?.webm).toContain(`${HORRORFIC}/trailer/trailer.webm`);
    expect(horrorfic?.mp4).toContain(`${HORRORFIC}/trailer/trailer.mp4`);
    expect(horrorfic?.poster).toContain(`${HORRORFIC}/trailer/preview.png`);
    expect(horrorfic?.durationSec).toBeLessThanOrEqual(40);
    expect(getSkinTrailer('sakura-blossom')).toBeNull();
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
});
