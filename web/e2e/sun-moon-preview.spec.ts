import { expect, test } from '@playwright/test';

const route = '/events/sun-moon-launch';

test('preview awards only disposable marks, exchanges Stars and never calls a rewards endpoint', async ({ page }) => {
  const writes: string[] = [];
  page.on('request', request => {
    if (/\/rest\/v1\//.test(request.url()) && !['GET','HEAD'].includes(request.method())) writes.push(request.url());
  });
  await page.goto(route);
  const panel = page.locator('#nhat-nguyet-preview');
  await expect(panel.getByRole('heading', { name: 'Temple of Sun and Moon' })).toBeVisible();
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
  await expect(sun).toContainText('130 Seals · 1 Stars');
  await panel.getByRole('button', { name: 'Exchange Stars', exact: true }).click();
  await panel.getByRole('button', { name: /Claim 1 free Star/ }).click();
  await paths.getByRole('button', { name: 'Sun' }).click();
  await expect(panel.getByRole('button', { name: /Claim 1 free Star/ })).toBeDisabled();

  await panel.getByRole('button', { name: 'Simulated draws', exact: true }).click();
  await expect(panel.getByText('Day skin set', { exact: true })).toHaveCount(2);
  await expect(panel.getByText('Night skin set', { exact: true })).toHaveCount(0);
  await panel.getByRole('button', { name: 'Spend 1 Test Star' }).click();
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
    await expect(panel.getByRole('heading', { name: title })).toBeVisible();
    const bounds = await panel.boundingBox();
    expect(bounds).not.toBeNull();
    expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(376);
    expect(await panel.evaluate(el => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
  });
}
