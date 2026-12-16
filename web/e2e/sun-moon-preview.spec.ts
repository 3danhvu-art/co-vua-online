import { expect, test } from '@playwright/test';

const route = '/events/sun-moon-launch';

test('preview awards only disposable marks, exchanges Stars and never calls a rewards endpoint', async ({ page }) => {
  const writes: string[] = [];
  page.on('request', request => {
    if (/\/rest\/v1\//.test(request.url()) && !['GET','HEAD'].includes(request.method())) writes.push(request.url());
  });
  await page.goto(route);
  const panel = page.locator('#nhat-nguyet-preview');
  await expect(page.getByRole('heading', { name: 'Temple of Sun and Moon', level: 1 })).toBeVisible();
  await expect(panel.getByRole('group', { name: 'Choose a path' })).toBeVisible();
  await expect(panel.locator('.wcsm-grid button')).toHaveCount(20);
  const board = panel.getByRole('grid', { name: 'Puzzle board' });
  await board.locator('[data-sq=f3]').click();
  await board.locator('[data-sq=h3]').click();
  await expect(panel.getByRole('status')).toHaveText('Puzzle solved!');
  const sun = panel.locator('[data-balance=sun]');
  await expect(sun).toContainText('30 Seals · 0 Stars');
  await panel.getByRole('button', { name: 'Retry puzzle' }).click();
  await board.locator('[data-sq=f3]').click();
  await board.locator('[data-sq=h3]').click();
  await expect(sun).toContainText('30 Seals · 0 Stars');

  const paths = panel.getByRole('group', { name: 'Choose a path' });
  await paths.getByRole('button', { name: 'Moon' }).click();
  await expect(panel.locator('.wcsm-grid button')).toHaveCount(20);
  await board.locator('[data-sq=e8]').click();
  await board.locator('[data-sq=f7]').click();
  await expect(panel.getByRole('status')).toHaveText('Puzzle solved!');
  await expect(panel.locator('[data-balance=moon]')).toContainText('30 Seals · 0 Stars');

  await panel.getByRole('button', { name: 'Check-in', exact: true }).click();
  await panel.getByRole('button', { name: 'Claim today’s milestone' }).click();
  await expect(panel.getByRole('button', { name: 'Claim today’s milestone' })).toBeDisabled();
  await panel.getByRole('button', { name: 'Advance one day' }).click();
  await panel.getByRole('button', { name: 'Claim today’s milestone' }).click();
  await expect(sun).toContainText('130 Seals · 1 Star');
  await panel.getByRole('button', { name: 'Exchange Stars', exact: true }).click();
  await panel.getByRole('button', { name: /Claim 1 free Star/ }).click();
  await paths.getByRole('button', { name: 'Sun' }).click();
  await expect(panel.getByRole('button', { name: /Claim 1 free Star/ })).toBeDisabled();

  await panel.getByRole('button', { name: 'Simulated draws', exact: true }).click();
  await expect(panel.getByText('Day skin set', { exact: true })).toHaveCount(2);
  await expect(panel.getByText('Night skin set', { exact: true })).toHaveCount(0);
  await panel.getByRole('button', { name: 'Spend 1 Test Star' }).click();
  const reveal = page.getByRole('dialog', { name: 'Simulated draws · Sun' });
  await reveal.getByRole('button', { name: /^(Skip|Close)$/ }).click();
  if (await reveal.isVisible()) await reveal.getByRole('button', { name: 'Close' }).click();
  await expect(panel.getByRole('status')).toContainText('Sun');
  await expect(sun).toContainText('0 Stars');
  await page.reload();
  await expect(sun).toContainText('0 Seals · 0 Stars');
  expect(writes).toEqual([]);
});

const titles = {
  vi:'Nhật Nguyệt Thần Điện',
  'en-US':'Temple of Sun and Moon',
  'en-GB':'Temple of the Sun and Moon',
  de:'Tempel von Sonne und Mond',
  'zh-CN':'日月神殿',
  'zh-TW':'日月神殿',
};
for (const [locale, title] of Object.entries(titles)) {
  test(`mobile layout and localised preview: ${locale}`, async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 800 });
    await page.addInitScript(language => localStorage.setItem('wc-locale', language), locale);
    await page.goto(route);
    const panel = page.locator('#nhat-nguyet-preview');
    await expect(page.getByRole('heading', { name: title, level: 1 })).toBeVisible();
    await expect(panel.locator('.wcex-tab-art')).toHaveCount(5);
    for (const tab of await panel.locator('.wcex-tab').all()) {
      await tab.click();
      await expect(tab).toHaveAttribute('aria-pressed', 'true');
      await expect(panel.locator('.wcex-activity-title')).toHaveText((await tab.innerText()).trim());
      expect(await panel.evaluate(el => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
    }
    const bounds = await panel.boundingBox();
    expect(bounds).not.toBeNull();
    expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(376);
    expect(await panel.evaluate(el => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
  });
}

test('the preview map, check-in history, banner art and daily match caps follow the current state', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('wc-locale', 'vi'));
  await page.goto(route);
  const panel = page.locator('#nhat-nguyet-preview');
  const button = (name: string) => panel.getByRole('button', { name, exact: true });
  const section = async (name: string) => {
    await panel.getByRole('navigation').getByRole('button', { name, exact: true }).click();
    await expect(panel.locator('.wcex-activity-title')).toHaveText(name);
    const main = await panel.locator('.wcex-main').boundingBox();
    const rail = await panel.locator('.wcex-info').boundingBox();
    expect(Math.abs(main!.y + main!.height - rail!.y - rail!.height)).toBeLessThan(1);
  };
  await page.getByRole('button', { name: 'Mở Popup tổng quan' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toContainText('40 thế cờ');
  await expect(dialog).not.toContainText('15.000 Wpoint');
  await expect(dialog.locator('a[href="/shop"]')).toHaveCount(0);
  await page.keyboard.press('Escape');

  await section('Giải đố');
  await button('Nguyệt').click();
  await button('Nguyệt 20').click();
  await expect(panel.locator('.wcsm-objective')).toContainText('Câu 20');
  await expect(panel.locator('.wcsm-board')).toHaveAttribute('data-theme', 'dark');
  await expect(panel.locator('.wcsm-grid [aria-pressed=true]')).toHaveText('20');

  await section('Điểm danh');
  await expect(panel.locator('.wcsm-days li')).toHaveCount(14);
  await button('Sang ngày tiếp theo').click();
  await button('Nhận mốc hôm nay').click();
  await expect(panel.locator('.wcsm-days [data-claimed=true]')).toHaveAccessibleName('Ngày 2 · Đã nhận');
  await expect(panel.locator('.wcsm-calendar [data-claimed=true]')).toContainText('Mốc 1');
  await section('Đổi Sao');
  await button('Nhận 1 Sao miễn phí').click();
  await expect(panel.locator('[data-balance=moon]')).toContainText('2 Sao');
  await section('Quay thử');
  await expect(panel.locator('.wcsm-scene')).toHaveAttribute('src', /bg-scene-night/);
  await expect(panel.locator('.wcsm-pieces img[src*="pieces/b"]')).toHaveCount(6);
  await button('Nhật').click();
  await expect(panel.locator('.wcsm-pieces img[src*="pieces/w"]')).toHaveCount(6);
  await expect(button('Quay 1 Sao thử')).toBeDisabled();
  await section('Đấu mô phỏng');
  for (let i = 0; i < 4; i++) await button('Mô phỏng thắng bot').click();
  await expect(button('Mô phỏng thắng bot')).toBeDisabled();
  await expect(panel.locator('[data-balance=sun]')).toContainText('100 Ấn');
  await button('Nguyệt').click();
  await expect(button('Mô phỏng thắng bot')).toBeDisabled();
  await expect(panel.locator('progress[aria-label="Bot"]')).toHaveAttribute('value', '100');
});
