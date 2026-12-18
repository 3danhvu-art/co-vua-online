import { expect, test, type Locator } from '@playwright/test';

const lab = '/qa/nhat-nguyet/';
const route = '/events/sun-moon-launch';
const draw = 'Quay 1 Sao thử';
const skip = 'Bỏ qua';
const returnButton = (modal: Locator) => modal.getByTestId('sun-moon-reveal-return');

async function expectCover(modal: Locator) {
  // Verify the native top-layer backdrop/interaction fills the viewport,
  // independent of the contained 16:9 art in a tall orientation.
  expect(await modal.evaluate(el => {
    const rect = el.getBoundingClientRect();
    return [rect.x, rect.y, rect.width - innerWidth, rect.height - innerHeight]
      .every(delta => Math.abs(delta) < 1);
  })).toBe(true);
}

for (const [side, time] of [['sun', 3.7], ['moon', 4.3]] as const) {
  test(side + ': media cue, centred overlay and silent looping handoff on the real player route', async ({ page }) => {
    test.skip(!await page.evaluate(() => !!document.createElement('video').canPlayType('video/mp4; codecs="avc1.42E01E, mp4a.40.2"')),
      'This browser build lacks H.264/AAC. Static fallback is tested separately.');
    await page.setViewportSize(side === 'sun' ? {width:1280, height:800} : {width:375, height:740});
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.addInitScript(() => {
      localStorage.setItem('wc-locale', 'vi');
      localStorage.setItem('wc-settings', JSON.stringify({ motion: 'full' }));
      localStorage.setItem('co-vua:audio-settings', JSON.stringify({ sfxVolume: 0.4 }));
    });
    await page.goto(route);
    const panel = page.locator('#nhat-nguyet-preview');
    await panel.getByRole('button', {name:'Đổi Sao', exact:true}).click();
    await panel.locator('[data-side=' + side + ']').click();
    await panel.getByRole('button', {name:'Nhận 1 Sao miễn phí'}).click();
    await panel.getByRole('button', {name:'Quay thử', exact:true}).click();
    await panel.getByRole('button', {name:draw}).click();
    const modal = page.getByRole('dialog');
    await expect(modal).toHaveAttribute('data-banner', side);
    expect(await modal.evaluate(el => el.matches(':modal'))).toBe(true);
    await expectCover(modal);
    await expect(modal.getByRole('button')).toHaveCount(1);
    await expect(modal.getByRole('button', {name:skip, exact:true})).toBeVisible();
    await expect(returnButton(modal)).toHaveCount(0);
    const opener = modal.locator('video:not([loop])');
    await expect.poll(() => opener.evaluate((el: HTMLVideoElement) => el.currentTime)).toBeGreaterThan(0);
    await opener.evaluate((el: HTMLVideoElement, at) => { el.pause(); el.currentTime = at - .1; }, time);
    await expect(opener).toHaveJSProperty('volume', .4);
    const prize = modal.locator('.wcsm-prize');
    await expect(prize).toHaveCount(0);
    await opener.evaluate((el: HTMLVideoElement, at) => { el.currentTime = at + .05; }, time);
    await expect(prize).toBeVisible();
    await expect(modal.getByRole('button', {name:skip, exact:true})).toBeVisible();
    await expect(returnButton(modal)).toHaveCount(0);
    const result = await modal.getByRole('status').innerText();
    expect(result).toBeTruthy();
    await opener.evaluate((el: HTMLVideoElement) => el.play());
    await expect(modal).toHaveAttribute('data-phase', 'loop');
    const loop = modal.locator('video[loop]');
    await expect(loop).toHaveJSProperty('muted', true);
    await expect(loop).toHaveJSProperty('paused', false);
    for (const hidden of [true, false]) {
      await page.evaluate(value => {
        Object.defineProperty(document, 'hidden', { configurable: true, value });
        document.dispatchEvent(new Event('visibilitychange'));
      }, hidden);
      await expect(loop).toHaveJSProperty('paused', hidden);
    }
    await expect(opener).toHaveCount(0);
    await loop.evaluate((el: HTMLVideoElement) => { el.currentTime = el.duration - .2; });
    await expect.poll(() => loop.evaluate((el: HTMLVideoElement) => el.currentTime)).toBeLessThan(2);
    await expect(modal.getByRole('status')).toHaveText(result);
    const film = (await loop.boundingBox())!;
    const item = (await prize.boundingBox())!;
    expect(Math.abs((item.x + item.width / 2 - film.x) / film.width - .5)).toBeLessThan(.001);
    expect(Math.abs((item.y + item.height / 2 - film.y) / film.height - .4852)).toBeLessThan(.001);
    expect(item.width / film.width).toBeLessThanOrEqual(.2251);
    expect(item.height / film.height).toBeLessThanOrEqual(.3038);
    await expectCover(modal);
    await expect(returnButton(modal)).toBeVisible();
    await expect(modal.getByRole('button')).toHaveCount(1);
    await page.mouse.click(4, page.viewportSize()!.height - 4);
    await expect(modal).toHaveCount(0);
    await expect(panel.locator('.wcsm-actions button:enabled')).toBeFocused();
    await expect(panel.getByRole('status')).toContainText(result);
    await expect(panel.locator('[data-balance=' + side + ']')).toContainText('0 Sao');
  });
}

test('rejected playback falls back to the committed result and a duplicate refunds exactly once', async ({ page }) => {
  await page.goto(lab);
  await page.route('**/sun-open.mp4', route => route.abort());
  const roll = page.getByRole('button', { name:draw });
  const modal = page.getByRole('dialog');
  for (let n = 0; n < 2; n++) {
    await roll.focus();
    await roll.evaluate((button: HTMLButtonElement) => {
      const random = Math.random;
      Math.random = () => .99;
      try { button.click(); button.click(); } finally { Math.random = random; }
    });
    await expect(modal).toHaveAttribute('data-phase', 'still');
    await expect(modal.locator('video')).toHaveCount(0);
    await expect(modal.getByRole('status')).toContainText('Bộ trang phục Ngày');
    if (!n) {
      await expect(modal.locator('.wcsm-prize img')).toHaveCount(3);
    } else {
      await expect(modal.locator('.wcsm-prize')).toHaveText('+30');
      await expect(modal.getByRole('status')).toContainText('Trùng: hoàn 30 Ấn cùng tuyến');
    }
    await returnButton(modal).click();
    await expect(roll).toBeFocused();
  }
  await expect(page.locator('[data-balance=sun]')).toHaveText('Nhật80 Ấn · 59 Sao');
  await expect(page.getByText('Đã quay: 2')).toBeVisible();
});

test('autoplay denial retries muted; skipping and Escape never spend extra Stars', async ({ page }) => {
  await page.addInitScript(() => {
    HTMLMediaElement.prototype.play = function () {
      return this.muted ? Promise.resolve() : Promise.reject(new DOMException('No audio', 'NotAllowedError'));
    };
  });
  await page.goto(lab);
  const modal = page.getByRole('dialog');
  await page.getByRole('button', {name:draw}).click();
  await expect(modal.getByRole('button')).toHaveCount(1);
  await expect(modal.locator('video:not([loop])')).toHaveJSProperty('muted', true);
  await modal.getByRole('button', {name:'Bỏ qua'}).click();
  await expect(modal).toHaveAttribute('data-phase', /^(loop|still)$/);
  await expect(modal.locator('video:not([loop])')).toHaveCount(0);
  await expect(returnButton(modal)).toBeVisible();
  const result = await modal.getByRole('status').innerText();
  await page.keyboard.press('Escape');
  await expect(page.locator('.wcsm-feedback')).toContainText(result);
  await expect(page.locator('[data-balance=sun]')).toHaveText('Nhật50 Ấn · 60 Sao');
});

test('disabled SFX stays silent; Escape first reveals, then dismisses the same result', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('co-vua:audio-settings', JSON.stringify({ sfxEnabled: false }));
    HTMLMediaElement.prototype.play = () => Promise.resolve();
  });
  await page.goto(lab);
  const roll = page.getByRole('button', { name:draw });
  await roll.focus();
  await page.keyboard.press('Enter');
  const modal = page.getByRole('dialog');
  await expect(modal.locator('video:not([loop])')).toHaveJSProperty('muted', true);
  await expect(modal.getByRole('button')).toHaveCount(1);
  await page.keyboard.press('Escape');
  await expect(modal).toHaveAttribute('data-phase', /^(loop|still)$/);
  await expect(returnButton(modal)).toBeFocused();
  const result = await modal.getByRole('status').innerText();
  await page.keyboard.press('Escape');
  await expect(roll).toBeFocused();
  await expect(page.locator('.wcsm-feedback')).toContainText(result);
  await expect(page.locator('[data-balance=sun]')).toHaveText('Nhật50 Ấn · 60 Sao');
});

test('reduced motion: localized instant result, no MP4 request even on a narrow screen', async ({ page }) => {
  await page.setViewportSize({width:320, height:675});
  await page.addInitScript(() => {
    localStorage.setItem('wc-locale', 'de');
    localStorage.setItem('wc-settings', JSON.stringify({ motion: 'reduce' }));
  });
  const requests: string[] = [];
  page.on('request', req => { if (req.url().includes('sun-moon-reveal-v7')) requests.push(req.url()); });
  await page.goto(route);
  const panel = page.locator('#nhat-nguyet-preview');
  await panel.getByRole('button', {name:'Sterne eintauschen', exact:true}).click();
  await panel.getByRole('button', {name:'1 Gratisstern abholen'}).click();
  await panel.getByRole('button', {name:'Probeziehung', exact:true}).click();
  expect(requests).toEqual([]);
  await panel.getByRole('button', {name:'1 Teststern einsetzen'}).click();
  const modal = page.getByRole('dialog');
  await expect(modal).toHaveAttribute('data-phase', 'still');
  await expect(modal.locator('video')).toHaveCount(0);
  await expect(modal.locator('.wcsm-prize')).toBeVisible();
  await expect(modal.getByRole('status')).not.toBeEmpty();
  await expectCover(modal);
  await expect(returnButton(modal)).toBeInViewport();
  await expect(returnButton(modal)).not.toHaveAccessibleName('Chạm vào màn hình để quay lại');
  expect(requests.map(url => url.split('/').pop())).toEqual(['sun-end.webp']);
  await page.mouse.click(4, 4);
  await expect(modal).toHaveCount(0);
});


test.describe('touch controls', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 375, height: 670 } });

  for (const when of ['before cue', 'after cue'] as const) {
    test(when + ': Skip reveals the same reward; a second tap returns without another draw', async ({ page }) => {
      // Keep the clock deterministic while exercising the real dialog and pointer controls.
      await page.addInitScript(() => {
        localStorage.setItem('wc-locale', 'vi');
        localStorage.setItem('wc-settings', JSON.stringify({ motion: 'full' }));
        HTMLMediaElement.prototype.play = () => Promise.resolve();
      });
      // Hold media requests until the Skip interaction so native buffering neither
      // reaches the cue by itself nor triggers the fallback on codec-limited CI.
      await page.route('**/sun-*.mp4', () => {});
      await page.goto(lab);
      const roll = page.getByRole('button', {name:draw});
      // Pin the sampled value so we can assert the same specific reward end to end.
      await roll.evaluate((button: HTMLButtonElement) => {
        const random = Math.random;
        Math.random = () => .99;
        try { button.click(); } finally { Math.random = random; }
      });
      const modal = page.getByRole('dialog');
      await expectCover(modal);
      const status = modal.getByRole('status');
      if (when === 'after cue') {
        await modal.locator('video:not([loop])').evaluate(el => {
          Object.defineProperty(el, 'currentTime', {configurable:true, value:3.8});
          el.dispatchEvent(new Event('timeupdate', { bubbles: true }));
        });
        await expect(status).toContainText('Bộ trang phục Ngày');
      } else {
        await expect(modal.locator('.wcsm-prize')).toHaveCount(0);
        await expect(returnButton(modal)).toHaveCount(0);
        await page.touchscreen.tap(5, 6);
        await expect(modal).toHaveAttribute('data-phase', 'open');
      }
      await modal.getByRole('button', {name:skip, exact:true}).tap();
      await expect(modal).toHaveAttribute('data-phase', /^(loop|still)$/);
      await expect(modal.locator('video:not([loop])')).toHaveCount(0);
      await expect(status).toContainText('Bộ trang phục Ngày');
      await expect(returnButton(modal)).toBeVisible();
      // Touch the opposite edge, not the hint text or the reward.
      await page.touchscreen.tap(page.viewportSize()!.width - 5, 6);
      await expect(modal).toHaveCount(0);
      await expect(roll).toBeFocused();
      await expect(page.locator('.wcsm-feedback')).toContainText('Bộ trang phục Ngày');
      await expect(page.locator('[data-balance=sun]')).toHaveText('Nhật50 Ấn · 60 Sao');
      await expect(page.getByText('Đã quay: 1')).toBeVisible();
    });
  }
});
