import { expect, test } from '@playwright/test';
import type { Cell, Effect, Img, Sprite } from '../src/vfx/pixels';

test('approved control atlas: 25fps, material variants, occlusion and projection', async ({ page }) => {
  // Exercise the actual Vite asset and browser decoder without requiring a game fixture.
  await page.route('**/control-atlas-check', r => r.fulfill({ contentType: 'text/html', body: '<!doctype html>' }));
  await page.goto('/control-atlas-check');
  const check = await page.evaluate(async () => {
    const path = '/src/vfx/approvedCardsB.ts';
    const art: typeof import('../src/vfx/approvedCardsB') = await import(path);
    const shots = art.approvedCardShotsB, loops = art.approvedCardLoopsB;
    await art.prepareApprovedCardsB();
    const target = { x: 120, y: 160 };
    function render(effect: Effect, frame = effect.still, cells: Cell[] = [target], sprite?: Sprite) {
      const back: Img[] = [], front: Img[] = [];
      function foreground(img: Img, x: number, y: number) {
        const cell = cells[0];
        if (x < cell.x || y < cell.y || x + img.w > cell.x + 40 || y + img.h > cell.y + 40)
          throw new Error('foreground covers a bystander');
        if (effect === shots['card.cleanse.both'] && (y < cell.y + 23 || y + img.h > cell.y + 34))
          throw new Error('ribbon covers the face or feet');
        front.push(img);
      }
      const fallback = () => { throw new Error('expected decoded WebP, not a placeholder'); };
      effect.draw({ frame, cells, sprite, under: fallback, over: fallback, underImage: img => back.push(img), overImage: foreground });
      return { back, front };
    }
    const unseen: string[] = [];
    for (const [name, fx] of Object.entries({ ...shots, ...loops })) {
      if (fx.fps !== 25 || fx.still < 0 || fx.still >= fx.frames) throw new Error(name + ' timing');
      const still = render(fx);
      if (!still.back.length || still.back[0] !== render(fx).back[0]) throw new Error(name + ' blank or uncached still');
      const empty = render(fx, fx.still, []);
      if (empty.back.length || empty.front.length) unseen.push(name);
      for (let n = 0; n < fx.frames; n++) render(fx, n);
    }
    const ring = shots['card.weaken'];
    const white = render(ring).back[0], black = render(ring, ring.still, [{ x: 160, y: 120 }]).back[0];
    const opposite = new Uint32Array(black.data.buffer);
    const cleanse = ['card.cleanse', 'card.cleanse.burn', 'card.cleanse.stun', 'card.cleanse.both'];
    const expose = shots['card.expose'];
    const visible = { pixels: [{ x: 13, y: 12, color: '#fff', lum: 1 }] };
    return {
      unseen,
      rotated: new Uint32Array(white.data.buffer).every((p, i) => p === opposite[opposite.length - 1 - i]),
      cleanseLayers: cleanse.map(name => render(shots[name]).back.length),
      wrapped: render(shots['card.cleanse']).front.length,
      steam: render(shots['card.cool.quench']).front.length,
      ice: render(shots['card.cool.chill']).front.length,
      orbitalFrames: Object.values(loops).map(fx => new Set(Array.from({ length: fx.frames }, (_, k) => render(fx, k).back[0])).size),
      addedContour: render(expose, 11, [target], visible).front.length - render(expose, 11).front.length,
    };
  });
  expect(check).toEqual({
    unseen: [], rotated: true, cleanseLayers: [2, 3, 3, 4], wrapped: 1,
    steam: 1, ice: 0, orbitalFrames: [50, 50, 72], addedContour: 1,
  });
});
