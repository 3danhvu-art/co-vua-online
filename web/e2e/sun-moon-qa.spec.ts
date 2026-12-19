import { expect, test } from '@playwright/test';

const lab = '/qa/nhat-nguyet/';
const find = { qualifier: 'Dữ liệu mẫu', normalRoute: '/events/sun-moon-launch' };

test('standalone rehearsal has independent seeds, no account/payment controls and no write requests', async ({ page }) => {
  const requests: string[] = [];
  page.on('request', req => { if (req.method() !== 'GET' || ['fetch','xhr'].includes(req.resourceType())) requests.push(req.method() + ' ' + req.url()); });
  await page.goto(lab);
  await expect(page.getByText('Mô phỏng · Không trao quà thật · Không thanh toán')).toBeVisible();
  await expect(page.locator('[data-balance="sun"]')).toHaveText('Nhật50 Ấn · 61 Sao');
  await expect(page.locator('[data-balance="moon"]')).toHaveText('Nguyệt900 Ấn · 7 Sao');
  const chooser = page.getByLabel(find.qualifier);
  await expect(chooser.locator('option')).toHaveCount(8);
  await chooser.selectOption('pity');
  await expect(page.getByText('100%', {exact:true})).toBeVisible();
  await page.getByRole('button', {name:'Quay 1 Sao thử'}).click();
  const reveal = page.getByRole('dialog', { name: 'Quay thử · Nhật' });
  await reveal.getByRole('button', { name: /^(Bỏ qua|Đóng)$/ }).click();
  if (await reveal.isVisible()) await reveal.getByRole('button', { name: 'Đóng' }).click();
  await expect(page.getByText('Lượt quay gần nhất: Nhật · Bộ trang phục Ngày')).toBeVisible();
  await expect(page.getByText('Đã quay: 70')).toBeVisible();
  await expect(page.locator('[data-balance="moon"]')).toHaveText(/1 Sao/);
  await chooser.selectOption('shop');
  await expect(page.getByRole('button', {name:/Đổi bằng 250 Wpoint/})).toBeDisabled();
  await expect(page.getByRole('button', {name:/Nhận 1 Sao miễn phí/})).toBeDisabled();
  await page.getByRole('button', {name:/Đổi bằng 150 Ấn/}).click();
  await expect(page.locator('[data-balance="sun"]')).toHaveText(/150 Ấn · 10 Sao/);
  await page.getByRole('button', {name:'Nạp lại mẫu'}).click();
  await expect(page.locator('[data-balance="sun"]')).toHaveText(/300 Ấn · 9 Sao/);
  await chooser.selectOption('duplicate');
  await expect(page.getByText('Hòm thường: 2 · Hiếm: 2 · Sử thi: 2')).toBeVisible();
  await chooser.selectOption('login');
  await expect(page.locator('.wcsm-calendar li[data-claimed="true"]')).toHaveCount(7);
  await chooser.selectOption('matches');
  await expect(page.getByRole('button', {name:'Mô phỏng thắng bot'})).toBeDisabled();
  await expect(page.locator('.wcsm-offers button[disabled]')).toHaveCount(3);
  await page.getByRole('button', {name:'Ví trống'}).click();
  await expect(page.locator('[data-balance="sun"]')).toHaveText(/0 Ấn · 0 Sao/);
  await expect(page.getByRole('grid', {name:'Bàn cờ thử thách'})).toBeVisible();
  await page.reload();
  await expect(page.locator('[data-balance="sun"]')).toHaveText(/61 Sao/);
  await expect(page.getByRole('form')).toHaveCount(0);
  expect(requests).toEqual([]);
});

test('QA phone shows the board before the map and scrolls to puzzle 20 without horizontal overflow', async ({page}) => {
  await page.setViewportSize({width:320,height:760});
  await page.goto(lab);
  await page.getByRole('button', {name:'Ví trống'}).click();
  const board = page.getByRole('grid', {name:'Bàn cờ thử thách'});
  const map = page.getByRole('group', {name:'Chọn câu'});
  const b = await board.boundingBox();
  const m = await map.boundingBox();
  expect(b!.y + b!.height).toBeLessThan(m!.y);
  await map.getByRole('button', {name:'Nhật 20', exact:true}).click();
  await expect(page.locator('.wcsm-objective strong')).toHaveText('Câu 20');
  await expect(board).toBeInViewport();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(321);
});

test('player event route neither exposes fixtures nor hydrates the QA wallet', async ({page}) => {
  await page.addInitScript(() => localStorage.setItem('wc-locale', 'vi'));
  await page.goto(lab);
  await expect(page.locator('[data-balance="sun"]')).toHaveText(/61 Sao/);
  await page.goto(find.normalRoute);
  await expect(page.getByLabel(find.qualifier)).toHaveCount(0);
  await expect(page.getByText(/Túi đồ thử/)).toHaveCount(0);
  await expect(page.locator('[data-balance="sun"]')).toHaveText(/0 Ấn · 0 Sao/);
  await expect(page.locator('[data-balance="moon"]')).toHaveText(/0 Ấn · 0 Sao/);
  await expect(page.getByRole('grid', {name:'Bàn cờ thử thách'})).toBeVisible();
});
