import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('wc-locale', 'vi'));
});

test('khách đổi giữa gói âm thanh điện tử và gỗ, rồi tải lại trang', async ({ page }) => {
  await page.goto('/settings');
  const wood = page.getByRole('radio', { name: 'Gỗ cổ điển' });
  const electronic = page.getByRole('radio', { name: 'Điện tử', exact: true });
  await expect(wood).toBeChecked();
  await electronic.check();
  await expect(electronic).toBeChecked();
  await page.reload();
  await expect(electronic).toBeChecked();
  await wood.check();
  await page.reload();
  await expect(wood).toBeChecked();
});

test('khách chọn đúng hai chế độ và URL riêng yêu cầu đăng nhập', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto('/');
  await page.getByRole('link', { name: 'Chơi thử, không cần tài khoản' }).click();
  await expect(page).toHaveURL(/\/guest$/);
  await expect(page.getByRole('heading', { name: 'Chơi với tư cách khách' })).toBeVisible();
  await expect(page.locator('.wcp-guest .wcp-mode')).toHaveCount(2);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);

  for (const path of ['/weird', '/coach', '/puzzles', '/courses', '/analysis', '/editor', '/menu', '/play', '/history']) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByRole('tab', { name: 'Đăng nhập' })).toBeVisible();
  }
  await page.getByRole('link', { name: 'Chơi với tư cách khách' }).click();
  await expect(page).toHaveURL(/\/guest$/);
});

test('ván khách khôi phục sau F5, dùng một ô lưu trong tab và mất khi đóng tab', async ({ page, context }) => {
  await page.goto('/guest');
  await page.evaluate(() => {
    localStorage.setItem('co-vua:van-chung-may', JSON.stringify(['d4']));
    localStorage.setItem('co-vua:van-voi-may', JSON.stringify({ level: 'elo3600', you: 'w', moves: [] }));
  });
  await page.locator('.wcp-guest .wcp-mode[href="/local"]').click();
  await expect(page.getByText('0 nước')).toBeVisible();
  await page.locator('[data-square="e2"]').click();
  await page.locator('[data-square="e4"]').click();
  await expect(page.getByText('1 nước')).toBeVisible();
  await page.reload();
  await expect(page.getByText('1 nước')).toBeVisible();
  await page.locator('[data-square="e7"]').click();
  await page.locator('[data-square="e5"]').click();
  await expect(page.getByText('2 nước')).toBeVisible();

  await page.getByRole('link', { name: '← Về' }).click();
  await expect(page).toHaveURL(/\/guest$/);
  await page.locator('.wcp-guest .wcp-mode[href="/bot"]').click();
  await expect(page.getByRole('button', { name: /· (1500|3600)$/ })).toHaveCount(0);
  await page.getByRole('button', { name: /· 1400$/ }).click();
  await page.getByRole('button', { name: /Chớp · 3\+2/ }).click();
  await page.getByRole('button', { name: 'Bắt đầu' }).click();
  await expect(page.getByRole('tab', { name: 'Huấn luyện viên' })).toHaveCount(0);
  await expect(page.locator('.wcc-status')).toHaveText('Đến lượt bạn', { timeout: 35_000 });
  await page.locator('[data-square="e2"]').click();
  await page.locator('[data-square="e4"]').click();
  await expect(page.getByText('2 nước')).toBeVisible({ timeout: 15_000 });
  await page.reload();
  await expect(page.getByText('2 nước')).toBeVisible();
  await expect(page.getByText(/\(1400 Elo\)/)).toBeVisible();
  await expect(page.getByRole('timer')).toHaveCount(2);

  await page.goto('/local');
  await expect(page.getByText('0 nước')).toBeVisible();
  await page.goto('/bot');
  await expect(page.getByText('2 nước')).toBeVisible();
  expect(await page.evaluate(() => [
    localStorage.getItem('co-vua:van-khach'),
    localStorage.getItem('co-vua:van-chung-may'),
    JSON.parse(localStorage.getItem('co-vua:van-voi-may')!).level,
  ])).toEqual([null, '["d4"]', 'elo3600']);

  await page.close();
  const freshTab = await context.newPage();
  await freshTab.goto('/bot');
  await expect(freshTab.getByRole('button', { name: 'Bắt đầu' })).toBeVisible();
  expect(await freshTab.evaluate(() => sessionStorage.getItem('co-vua:van-khach'))).toBeNull();
});

test('Bot khách bỏ qua FEN trong URL và ván tạm vượt Elo', async ({ page }) => {
  await page.goto('/guest');
  await page.evaluate(() => sessionStorage.setItem('co-vua:van-khach', JSON.stringify({
    mode: 'bot',
    value: JSON.stringify({ level: 'elo3600', you: 'w', moves: ['e4'] }),
  })));
  await page.goto('/bot?fen=4k3/8/8/8/8/8/8/4K3%20w%20-%20-%200%201');
  await expect(page.getByRole('button', { name: 'Bắt đầu' })).toBeVisible();
  await expect(page.getByText('Bàn cờ xuất phát')).toBeVisible();
  expect(await page.evaluate(() => sessionStorage.getItem('co-vua:van-khach'))).toBeNull();
});

test('cờ chung máy hiện lời mời đăng ký mỗi ván và ghi nhớ khi khách đóng popup', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  const workers: string[] = [];
  page.on('worker', (worker) => workers.push(worker.url()));
  await page.addInitScript(() => localStorage.setItem('co-vua:hien-danh-gia', '1'));
  await page.goto('/local');
  const popup = page.getByRole('dialog', { name: 'Mở khóa tính năng với tài khoản' });
  await expect(popup).toHaveCount(0);
  await expect(page.getByRole('checkbox', { name: 'Hiện đánh giá' })).toHaveCount(0);
  await expect(page.locator('.wcc-board')).not.toHaveAttribute('data-evaluation');

  const mate = async () => {
    for (const square of ['f2', 'f3', 'e7', 'e5', 'g2', 'g4', 'd8', 'h4']) {
      await page.locator(`[data-square="${square}"]`).click();
    }
  };
  await mate();
  await expect(popup).toBeVisible();
  await expect(popup.getByText('Chiếu hết. Đen thắng!')).toBeVisible();
  await expect(popup.getByRole('listitem')).toHaveCount(4);
  await page.reload();
  await expect(popup).toBeVisible();
  await expect(popup.getByRole('button', { name: 'Để sau' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(popup).toHaveCount(0);
  await page.reload();
  await expect(page.getByText('4 nước')).toBeVisible();
  await expect(popup).toHaveCount(0);
  await expect(page.getByRole('button', { name: /Phân tích ván|Xem lại/ })).toHaveCount(0);
  await expect(page.locator('.wcc-eval-feedback, .moves [data-kind], .wcc-board [data-kind]')).toHaveCount(0);

  await page.getByRole('button', { name: 'Ván mới' }).click();
  await mate();
  await expect(popup).toBeVisible();
  await popup.getByRole('button', { name: 'Để sau' }).click();
  await expect(popup).toHaveCount(0);
  expect(workers).toEqual([]);
});

test('Bot khách hiện lời mời khi hết giờ và mở thẳng biểu mẫu tạo tài khoản', async ({ page }) => {
  await page.goto('/guest');
  await page.evaluate(() => {
    localStorage.setItem('co-vua:hien-danh-gia', '1');
    sessionStorage.setItem('co-vua:van-khach', JSON.stringify({
      mode: 'bot',
      value: JSON.stringify({
        level: 'elo800', you: 'w', moves: ['e4', 'e5'],
        timeControl: 'bullet-1', clock: { whiteMs: 600, blackMs: 60_000 },
      }),
    }));
  });
  const workers: string[] = [];
  page.on('worker', (worker) => workers.push(worker.url()));
  await page.goto('/bot');
  const popup = page.getByRole('dialog', { name: 'Mở khóa tính năng với tài khoản' });
  await expect(popup.getByText('Hết giờ · Máy thắng!')).toBeVisible();
  await popup.getByRole('link', { name: 'Tạo tài khoản' }).click();
  await expect(page).toHaveURL(/\/login\?mode=signup$/);
  await expect(page.getByRole('tab', { name: 'Tạo tài khoản' })).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByLabel('Tên hiển thị')).toBeVisible();

  await page.goBack();
  await expect(page.getByText('Hết giờ · Máy thắng!')).toBeVisible();
  await expect(popup).toHaveCount(0);
  await expect(page.getByRole('checkbox', { name: 'Hiện đánh giá' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: /Phân tích ván|Xem lại/ })).toHaveCount(0);
  await expect(page.locator('.wcc-board')).not.toHaveAttribute('data-evaluation');
  await expect(page.locator('.wcc-eval-feedback')).toHaveCount(0);
  expect(workers).toEqual([]);
});
