// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { approvedCardShotsSupport as shots, approvedCardLoopsSupport as loops, supportPose } from './approvedCardsSupport';
import { type Effect, type Img, type Sprite } from './pixels';

function render(effect: Effect, frame: number, sprite?: Sprite) {
  const bottom: Img[] = [], top: Img[] = [], positions: number[][] = [];
  effect.draw({
    cells: [{ x:120, y:200 }, { x:120, y:160 }], frame, sprite,
    under: () => {}, over: () => {},
    underImage: (img,x,y) => { bottom.push(img); positions.push([x,y]); },
    overImage: img => top.push(img),
  });
  return { bottom: bottom[0], top: top[0], pos: positions[0] };
}
const occupied = (img: Img) => {
  const indices: number[] = [];
  for (let i = 0; i < img.w * img.h; i++) if (img.data[4*i+3]) indices.push(i);
  return indices;
};

describe('Phục Sinh / Trợ Quân approved support art', () => {
  it('uses native 25 fps and cached, tile-sized, visible stills', () => {
    for (const fx of Object.values({ ...shots, ...loops })) {
      expect(fx.fps).toBe(25);
      const image = () => {
        const { bottom, top } = render(fx, fx.still);
        return bottom ?? top;
      };
      const first = image();
      expect(first).toMatchObject({ w:40, h:40 });
      expect(occupied(first).length).toBeGreaterThan(0);
      expect(image()).toBe(first);
    }
    for (const fx of Object.values(shots)) expect(fx.frames / fx.fps).toBeLessThanOrEqual(1.2);
  });

  it('keeps the halo lit throughout the 1.6 s pulse and the wing off the upper-right turn badge', () => {
    const halo = loops['card.halo'];
    expect(halo.frames / halo.fps).toBe(1.6);
    const frames = Array.from({ length:halo.frames }, (_,i) => render(halo, i).bottom);
    for (const img of frames) {
      expect(img.data[24*4+3]).toBe(255);
      expect(occupied(img).every(i => i < 5*40)).toBe(true);
    }
    expect(frames[20].data[24*4+1]).toBeGreaterThan(frames[0].data[24*4+1]);
    expect(occupied(render(loops['card.revenge'], 0).top).every(i => i % 40 < 16 && i < 10*40)).toBe(true);
  });

  it('sweeps light downward then welds only the actual restored silhouette upward', () => {
    const fx = shots['card.revived'];
    const sprite = { pixels: [35, 5].map(y => ({ x:20, y, color:'#fff', lum:1 })) };
    expect(render(fx, 2).bottom.data[4*20+3]).toBeGreaterThan(0);
    expect(render(fx, 2).bottom.data[4*(40*20+20)+3]).toBe(0);
    expect(render(fx, 6).bottom.data[4*(40*20+20)+3]).toBeGreaterThan(0);
    expect(occupied(render(fx, 6, sprite).top)).toEqual([35*40+20]);
    expect(occupied(render(fx, 19, sprite).top)).toEqual([5*40+20]);
    expect(render(fx, 6).top).toBeUndefined();
  });

  it('keeps the seal at the foot and separates the real capture from a decoy hit', () => {
    expect(occupied(render(loops['card.wait'], 0).bottom).every(i => i >= 34*40)).toBe(true);
    const loss = shots['card.reinforceLost'], hit = shots['card.ghostHit'];
    expect(loss.frames / loss.fps).toBe(.68);
    expect(occupied(render(loss, 3).bottom).length).toBeGreaterThan(20);
    expect(occupied(render(hit, 3).bottom).length).toBeLessThanOrEqual(6);
    expect(occupied(render(hit, 9).bottom)).toEqual([]);
    expect(render(shots['card.ghostMove'], 3).pos).toEqual([120,180]);
  });
});

describe('support DOM poses', () => {
  afterEach(() => { delete document.documentElement.dataset.motion; delete document.documentElement.dataset.moveEffects; });
  it('moves the visible ghost only, respecting board orientation, delay and cancellation', () => {
    const el = document.createElement('div');
    el.innerHTML = '<button data-sq="d3"><span class="wcb-piece"></span></button>' +
      '<button data-sq="d4"><span class="wcb-piece ghost"></span></button>';
    const [from,to] = el.querySelectorAll('button');
    from.getBoundingClientRect = () => new DOMRect(200, 120, 40, 40);
    to.getBoundingClientRect = () => new DOMRect(200, 160, 40, 40);
    const cancel = vi.fn(), pose = vi.fn(() => ({ cancel }) as unknown as Animation);
    from.querySelector('span')!.animate = vi.fn();
    to.querySelector('span')!.animate = pose;
    const stop = supportPose(el,'card.ghostMove',['d3','d4'],120);
    expect(pose).toHaveBeenCalledWith([expect.objectContaining({transform:'translate(0px,-40px)'}), expect.anything()],
      expect.objectContaining({delay:120, duration:280, fill:'backwards'}));
    expect(from.querySelector('span')!.animate).not.toHaveBeenCalled();
    stop?.();
    expect(cancel).toHaveBeenCalledOnce();
  });
  it('does not hide a piece when motion is reduced or effects are disabled', () => {
    const el = document.createElement('div');
    el.innerHTML = '<button data-sq="e3"><span class="wcb-piece"></span></button>';
    const animate = vi.fn(() => ({ cancel:vi.fn() }) as unknown as Animation);
    el.querySelector('span')!.animate = animate;
    document.documentElement.dataset.motion = 'reduce';
    expect(supportPose(el, 'card.revived', ['e3'], 0)).toBeUndefined();
    document.documentElement.dataset.motion = 'full';
    document.documentElement.dataset.moveEffects = 'off';
    expect(supportPose(el, 'card.revived', ['e3'], 0)).toBeUndefined();
    expect(animate).not.toHaveBeenCalled();
    delete document.documentElement.dataset.moveEffects;
    supportPose(el,'card.revived',['e3'],0)?.();
    expect(animate).toHaveBeenCalledOnce();
  });
});
