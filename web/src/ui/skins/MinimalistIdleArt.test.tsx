// @vitest-environment jsdom
import { cleanup, render, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MinimalistIdleArt, minimalistIdleOffset } from './MinimalistIdleArt';

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

describe('approved Minimalist idle', () => {
  it('uses the approved square, side and piece-specific timing offsets', () => {
    expect(minimalistIdleOffset('a1', 'wr')).toBe(105);
    expect(minimalistIdleOffset('a8', 'br')).toBe(61);
    expect(minimalistIdleOffset('h8', 'bn')).toBe(83);
    expect(minimalistIdleOffset('e2', 'wp')).toBe(110);
    expect(minimalistIdleOffset('e3', 'wp')).toBe(83);
    expect(minimalistIdleOffset('i5', 'wk')).toBeUndefined();
    expect(minimalistIdleOffset('e9', 'br')).toBeUndefined();
  });

  it('uses the original art while decoding, then enables only the correct atlas', async () => {
    let complete!: () => void;
    const decode = vi.fn(() => new Promise<void>(resolve => { complete = resolve; }));
    vi.stubGlobal('Image', class { decode = decode; });
    const src = '/art/skins/minimalist/pieces/wr.png';
    const { container } = render(<MinimalistIdleArt sprite="wr" src={src} square="a1" active />);
    const idle = () => container.querySelector('.wc-mn-idle-item');
    expect(container.querySelector('img')?.getAttribute('src')).toBe(src);
    expect(idle()?.getAttribute('data-ready')).toBeNull();
    complete();
    await waitFor(() => expect(idle()?.getAttribute('data-ready')).toBe('true'));
    expect(idle()?.getAttribute('style')).toContain('/approved-idle/idle-wr-sheet.png');
    expect(decode).toHaveBeenCalledTimes(1);
  });

  it('preserves the raw piece when art errors or when this piece should not idle', async () => {
    const decode = vi.fn(() => Promise.reject(new Error('optional image unavailable')));
    vi.stubGlobal('Image', class { decode = decode; });
    const src = '/art/skins/minimalist/pieces/br.png';
    const piece = { sprite: 'br' as const, src };
    const { container, rerender } = render(<MinimalistIdleArt {...piece} square="a8" active />);
    await waitFor(() => expect(decode).toHaveBeenCalledTimes(1));
    expect(container.querySelector('img')?.getAttribute('src')).toBe(src);
    expect(container.querySelector('[data-ready="true"]')).toBeNull();
    rerender(<MinimalistIdleArt {...piece} active />);
    expect(container.querySelector('.wc-mn-idle-item')).toBeNull();
    rerender(<MinimalistIdleArt {...piece} square="a8" active={false} />);
    expect(container.querySelector('.wc-mn-idle-item')).toBeNull();
  });
});
