import { expect, test } from '@playwright/test';

const events = [
  { id: 'sun-moon-launch', cover: '01-sun-moon', skin: 'sun-moon-goddess' },
  { id: 'horrorfic-night', cover: '02-horrorfic', skin: 'horrorfic-chess' },
] as const;

for (const [size, theme] of [
  [{ width: 1280, height: 900 }, 'light'],
  [{ width: 390, height: 844 }, 'dark'],
] as const) {
  test(`all dedicated event pages remain playable and skin-aware at ${size.width}px`, async ({ page }) => {
    await page.setViewportSize(size);
    await page.addInitScript((selectedTheme) => {
      localStorage.setItem('wc-locale', 'vi');
      localStorage.setItem('wc-theme', selectedTheme);
    }, theme);
    for (const event of events) {
      await page.goto('/events/' + event.id);
      const experience = page.locator('.wcex');
      const sunMoon = event.id === 'sun-moon-launch';
      await expect(experience.getByRole('button', { name: sunMoon ? 'Giải đố' : 'Chơi đơn', exact: true })).toHaveAttribute('aria-pressed', 'true');
      await expect(experience.getByRole('grid')).toBeVisible();
      await expect(experience.getByRole('gridcell')).toHaveCount(64);
      await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
      if (event.skin) await expect(experience.locator('.event-challenge-board')).toHaveAttribute('data-skin', event.skin);
      await expect.poll(() => page.locator('.wcev-detail-stage img.wcev-cover-img')
        .evaluate((image: HTMLImageElement) => image.complete && image.naturalWidth > 0 && image.currentSrc)).toContain(event.cover);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
      if (sunMoon) {
        await experience.getByRole('button', { name: 'Đấu mô phỏng', exact: true }).click();
        await expect(experience).toContainText('không phải trận đấu thật');
        await experience.getByRole('button', { name: 'Quay thử', exact: true }).click();
        await expect(experience.getByRole('button', { name: 'Quay 1 Sao thử' })).toBeDisabled();
        await expect(experience.locator('.wcsm-odds > div')).toHaveCount(8);
        continue;
      }
      await experience.getByRole('button', { name: 'Đấu online', exact: true }).click();
      await expect(experience).toContainText('Chưa có ghép trận sự kiện.');
      await experience.getByRole('button', { name: 'Vòng quay', exact: true }).click();
      await expect(experience.getByRole('link', { name: 'Đăng nhập', exact: true }).first()).toBeVisible();
      await expect(experience.getByRole('button', { name: /Quay ·/ })).toHaveCount(0);
    }
  });
}

for (const size of [{ width: 1366, height: 768 }, { width: 390, height: 844 }]) {
  test(`permanent event pages fit without sideways scroll at ${size.width}px`, async ({ page }) => {
    await page.setViewportSize(size);
    await page.addInitScript(() => localStorage.setItem('wc-locale', 'vi'));
    await page.goto('/events/weird-mastery');
    const tower = page.getByRole('region', { name: 'Tháp Thử thách' });
    await expect(tower.getByRole('list', { name: 'Các tầng' }).getByRole('button')).toHaveCount(12);
    await expect(tower.getByRole('gridcell')).toHaveCount(64);
    await expect(page.locator('.wcev-detail-stage img.wcev-cover-img')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
    await page.goto('/events/puzzle-course-sprint');
    const book = page.getByRole('region', { name: 'Sổ tay Học viện' });
    await expect(book.getByRole('link', { name: 'Học tiếp →' })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
  });
}

test('a guest can solve a practice board without submitting rewards', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('wc-locale', 'vi'));
  const requests: string[] = [];
  page.on('request', (request) => {
    if (request.url().includes('/rpc/event_')) requests.push(request.url());
  });
  await page.goto('/events/sun-moon-launch');
  await page.locator('.event-challenge [data-sq=f3]').click();
  await page.locator('.event-challenge [data-sq=h3]').click();
  await expect(page.locator('.event-challenge-feedback')).toHaveAttribute('data-result', 'won');
  expect(requests).toEqual([]);
});

for (const [width, locale, theme] of [
  [320, 'de', 'dark'],
  [390, 'vi', 'light'],
  [768, 'zh-TW', 'dark'],
  [860, 'en-US', 'light'],
  [861, 'de', 'dark'],
  [1024, 'zh-CN', 'light'],
  [1280, 'en-GB', 'dark'],
] as const) {
  test(`event content shares a responsive grid at ${width}px (${locale})`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.addInitScript(({locale, theme}) => {
      localStorage.setItem('wc-locale', locale);
      localStorage.setItem('wc-theme', theme);
    }, {locale, theme});
    for (const event of events) {
      await page.goto('/events/' + event.id);
      await expect(page.locator('.wcb-sq')).toHaveCount(64);
      await expect(page.locator('html')).toHaveAttribute('lang', locale);
      await page.evaluate(async () => {
        await document.fonts.ready;
        await Promise.all(document.getAnimations()
          .filter((animation) => animation.effect?.getTiming().iterations === 1)
          .map((animation) => animation.finished.catch(() => {})));
      });
      const bounds = await page.evaluate(() => {
        const rect = (selector: string) => {
          const element = document.querySelector(selector);
          if (!element) throw new Error(`Missing ${selector}`);
          const {left, right, top, bottom, width, height} = element.getBoundingClientRect();
          return {left, right, top, bottom, width, height};
        };
        const phase = [...document.querySelectorAll('.wcex-mobile-phase, .wcex-desktop-phase')]
          .filter((element) => element.getClientRects().length > 0).length;
        return {
          hero: rect('.wcev-detail-stage'), art: rect('.wcev-detail-art'),
          caption: rect('.wcev-detail-stage .wcev-stage-top'), tabs: rect('.wcex-tabs'),
          main: rect('.wcex-main'), select: rect('.wcex-select'), board: rect('.wcb-frame'),
          rail: rect('.wcex-side'), progress: rect('.wcex-progress'), rules: rect('.wcex-info'),
          other: rect('.wcev-other-events'), overflow: document.documentElement.scrollWidth - innerWidth,
          phase,
        };
      });
      const {hero, art, caption, tabs, main, select, board, rail, progress, rules, other} = bounds;
      expect(bounds.overflow).toBeLessThanOrEqual(1);
      expect(bounds.phase).toBe(1);
      expect(Math.abs(hero.left - tabs.left)).toBeLessThan(1);
      expect(Math.abs(hero.right - tabs.right)).toBeLessThan(1);
      expect(Math.abs(hero.left - main.left)).toBeLessThan(1);
      expect(Math.abs(hero.right - other.right)).toBeLessThan(1);
      expect(Math.abs(progress.left - rules.left)).toBeLessThan(1);
      expect(Math.abs(progress.right - rules.right)).toBeLessThan(1);
      expect(Math.abs(board.left + board.width / 2 - (select.left + select.width / 2))).toBeLessThan(1);
      expect(Math.abs(board.width - board.height)).toBeLessThan(1);
      expect(board.left).toBeGreaterThanOrEqual(select.left - 1);
      expect(board.right).toBeLessThanOrEqual(select.right + 1);
      if (width <= 860) {
        expect(Math.abs(main.right - rail.right)).toBeLessThan(1);
        expect(rail.top - main.bottom).toBeGreaterThanOrEqual(12);
      } else {
        expect(Math.abs(main.top - rail.top)).toBeLessThan(1);
        expect(rail.left - main.right).toBeGreaterThanOrEqual(16);
      }
      if (width < 768) {
        expect(art.bottom).toBeLessThanOrEqual(caption.top + 1);
        expect(Math.abs(art.width / art.height - 32 / 15)).toBeLessThan(.05);
      }
    }
  });
}

const treatments = [
  {id: 'sun-moon-launch', effect: 'wcex-orbit', light: 'rgb(255, 248, 226)', dark: 'rgb(14, 22, 43)'},
  {id: 'horrorfic-night', effect: 'wcex-ember', light: 'rgb(242, 233, 214)', dark: 'rgb(21, 29, 44)'},
] as const;

for (const theme of ['light', 'dark'] as const) {
  test(`the timed event palettes distinguish sections, active controls and cues in ${theme}`, async ({page}) => {
    await page.emulateMedia({reducedMotion:'no-preference'});
    await page.addInitScript((mode) => {
      localStorage.setItem('wc-locale', 'vi');
      localStorage.setItem('wc-theme', mode);
    }, theme);
    for (const {id,effect,[theme]:surface} of treatments) {
      await page.goto('/events/' + id);
      const experience = page.locator('.wcex');
      const tab = experience.getByRole('button', {name:id === 'sun-moon-launch' ? 'Đấu mô phỏng' : 'Đấu online',exact:true});
      await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
      await tab.focus();
      await tab.press('Enter');
      await expect(tab).toHaveAttribute('aria-pressed', 'true');
      await expect(tab).toHaveCSS('outline-style', 'solid');
      const seal = experience.locator('.wcex-activity-title .wcex-seal');
      await expect(seal).toHaveAttribute('aria-hidden', 'true');
      await expect(seal.locator('svg')).toHaveCSS('animation-name', effect);
      for (const selector of ['.wcex-main', '.wcex-progress', '.wcex-info', '.wcev-other-events']) {
        const panel = page.locator(selector).first();
        await expect(panel).toHaveCSS('background-color', surface);
      }
      const contrasts = await experience.evaluate((el) => {
        const luminance = (s: string) => s.match(/[\d.]+/g)!.slice(0,3)
          .map(Number).map(n => n / 255).map(n => n <= .04045 ? n / 12.92 : ((n + .055) / 1.055) ** 2.4)
          .reduce((total,n,i) => total + n * ([.2126, .7152, .0722][i] ?? 0), 0);
        return ['.wcex-main', '.wcex-activity-title', '.wcex-tab[aria-pressed=true]', '.wcex-tab[aria-pressed=false]'].map((selector) => {
          const node = el.querySelector(selector)!;
          const fg = luminance(getComputedStyle(node).color);
          const bg = luminance(getComputedStyle(selector === '.wcex-activity-title' ? node.parentElement! : selector.endsWith('false]') ? node.parentElement! : node).backgroundColor);
          return (Math.max(fg,bg) + .05) / (Math.min(fg,bg) + .05);
        });
      });
      for (const ratio of contrasts) expect(ratio).toBeGreaterThanOrEqual(4.5);
      if (id === 'sun-moon-launch') {
        await expect(seal.locator(theme === 'dark' ? '.wcex-seal-day' : '.wcex-seal-night')).toHaveCSS('display','none');
      }
    }
  });
}

test('reduced motion keeps the visual mark and real practice feedback without animating it', async ({page}) => {
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.addInitScript(() => localStorage.setItem('wc-locale','vi'));
  await page.goto('/settings');
  await page.getByRole('radio', { name: 'Giảm tối đa' }).check();
  await expect(page.locator('html')).toHaveAttribute('data-motion', 'reduce');
  await page.goto('/events/horrorfic-night');
  const seal = page.locator('.wcex-activity-title .wcex-seal svg');
  await expect(seal).toBeVisible();
  await expect(seal).toHaveCSS('animation-name','none');
  await page.getByRole('button',{name:'Xe',exact:true}).click();
  await page.locator('.event-challenge [data-sq=e2]').click();
  await expect(page.locator('.event-challenge-feedback')).toHaveAttribute('data-result','won');
  await expect(page.locator('[data-cue=solved] svg')).toHaveCSS('animation-name','none');
  await expect(page.locator('[data-cue=reward]')).toHaveCount(0);
});

test('the timed events show five distinct activity illustrations, with motion only on the selected tab', async ({page}) => {
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.addInitScript(() => {
    localStorage.setItem('wc-locale','vi');
    localStorage.setItem('wc-theme','light');
  });
  const environments = new Set<string>();
  for (const event of events) {
    await page.goto('/events/' + event.id);
    const tabs = page.locator('.wcex-tabs .wcex-tab');
    await expect(tabs).toHaveCount(5);
    await expect(page.locator('.wcex-tab-art')).toHaveCount(5);
    await expect(page.locator('.wcex-tab-art svg[shape-rendering="crispEdges"]')).toHaveCount(5);
    for (const subject of await page.locator('.wcex-art-subject').all()) {
      // No stroked outlines: each sprite uses solid pixel cells in four or more shades.
      const fills = await subject.locator('path[data-ink]').evaluateAll((paths) =>
        paths.map((path) => ({fill:getComputedStyle(path).fill,stroke:getComputedStyle(path).stroke, d:path.getAttribute('d')})));
      expect(new Set(fills.map(({fill}) => fill)).size).toBeGreaterThanOrEqual(4);
      expect(fills.every(({stroke,d}) => stroke === 'none' && /^(M\d+ \d+h\d+v1h-\d+z)+$/.test(d ?? ''))).toBe(true);
    }
    const subjects = await page.locator('.wcex-art-subject').evaluateAll((nodes) => nodes.map((node) => node.innerHTML));
    expect(new Set(subjects).size).toBe(5);
    environments.add(await page.locator('.wcex-art-scenery').first().evaluate((el) => el.innerHTML));

    const selected = page.locator('.wcex-tabs .wcex-tab[aria-pressed=true]');
    const expectedAnimation = ['wc-tab-sunrise','wc-tab-wisp','wc-tab-spell','wc-tab-mark'][events.indexOf(event)];
    const controls = event.id === 'sun-moon-launch'
      ? [['Đấu mô phỏng','signal'],['Điểm danh','check'],['Quay thử','turn'],['Đổi Sao','unbox'],['Giải đố','hop']]
      : [['Đấu online','signal'],['Điểm danh','check'],['Vòng quay','turn'],['Đổi quà','unbox'],['Chơi đơn','hop']];
    for (const [name, action] of controls) {
      const control = page.locator('.wcex-tabs').getByRole('button', {name,exact:true});
      await control.focus();
      await control.press('Enter');
      await expect(selected).toHaveAccessibleName(name);
      await expect(selected.locator('.wcex-art-motion')).toHaveCSS('animation-name', expectedAnimation);
      await expect(selected.locator('.wcex-art-motion')).toHaveCSS('animation-iteration-count','1');
      await expect(selected.locator('.wcex-art-action')).toHaveCSS('animation-name', 'wc-tab-' + action);
      const inactive = await page.locator('.wcex-tab[aria-pressed=false] .wcex-art-motion')
        .evaluateAll((nodes) => nodes.map((node) => getComputedStyle(node).animationName));
      expect(inactive).toEqual(['none','none','none','none']);
      await expect(selected.locator('.wcex-tab-art')).toHaveAttribute('aria-hidden','true');
      await expect(page.locator('.wcex-activity-title')).toHaveText(name);
    }
  }
  expect(environments.size).toBe(events.length);
});

test('compact activity artwork fits a 320 px phone and keeps a still illustration with reduced motion', async ({page}) => {
  await page.setViewportSize({width:320,height:740});
  await page.addInitScript(() => localStorage.setItem('wc-locale','vi'));
  await page.goto('/settings');
  await page.getByRole('radio', {name:'Giảm tối đa'}).check();
  await expect(page.locator('html')).toHaveAttribute('data-motion','reduce');
  await page.goto('/events/horrorfic-night');
  for (const button of await page.locator('.wcex-tabs .wcex-tab').all()) {
    await expect(button.locator('.wcex-tab-art svg')).toBeVisible();
    await expect(button.locator('.wcex-art-motion')).toHaveCSS('animation-name','none');
    await expect(button.locator('.wcex-art-action')).toHaveCSS('animation-name','none');
    const size = await button.boundingBox();
    expect(size?.width).toBeGreaterThanOrEqual(44);
    expect(size?.height).toBeGreaterThanOrEqual(44);
  }
  await page.locator('.wcex-tabs').getByRole('button',{name:'Đổi quà'}).click();
  await expect(page.locator('.wcex-tab[aria-pressed=true] .wcex-art-motion')).toHaveCSS('animation-name','none');
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
});
