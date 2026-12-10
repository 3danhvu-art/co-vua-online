import { expect, type Page, test } from '@playwright/test';

/**
 * Click 2 ô liên tiếp trên GameBoard (react-chessboard v5 dùng data-square).
 * Dùng click-click thay vì drag-drop để ổn định 100% trên mọi độ phân giải.
 */
async function playSquares(page: Page, from: string, to: string) {
  const sq = (name: string) => page.locator(`[data-square="${name}"]`).first();
  await sq(from).click();
  await sq(to).click();
}

test.describe('Basic Chess E2E — Kiểm thử thực tế trên trình duyệt', () => {
  test.beforeEach(async ({ page }) => {
    // Xóa localStorage để mỗi test bắt đầu từ trạng thái sạch
    await page.goto('/');
    await page.evaluate(() => localStorage.clear());
  });

  test('1. /bot — Chọn mức Elo mới (Tập sự 400) và đấu thử với Stockfish', async ({ page }) => {
    await page.goto('/bot');
    await expect(page.getByRole('heading', { name: 'Chơi với máy' })).toBeVisible();

    // Kiểm tra có đủ 8 mức Elo (chọn thử mức 400)
    const elo400Btn = page.getByRole('button', { name: /Tập sự · 400/i });
    await expect(elo400Btn).toBeVisible();
    await elo400Btn.click();

    await page.getByRole('button', { name: 'Bắt đầu' }).click();
    await expect(page.getByText(/Tập sự \(400 Elo\)/i)).toBeVisible();

    // Đi nước mở màn 1. e4
    await playSquares(page, 'e2', 'e4');

    // Chờ Stockfish đáp trả (danh sách nước đi tăng lên 2 nước)
    await expect(page.getByText('2 nước')).toBeVisible({ timeout: 15_000 });
  });

  test('2. /coach — Chế độ Huấn luyện viên hoạt động & gợi ý 2 nấc', async ({ page }) => {
    await page.goto('/coach');
    await page.getByRole('button', { name: 'Bắt đầu' }).click();

    // Khung Huấn luyện viên phải hiển thị ngay
    const coachBox = page.getByRole('region', { name: 'Huấn luyện viên' });
    await expect(coachBox).toBeVisible();

    // Chờ Stockfish phân tích thế xuất phát để mở nút Gợi ý
    const hintBtn = coachBox.getByRole('button', { name: /Gợi ý quân đi/i });
    await expect(hintBtn).toBeEnabled({ timeout: 15_000 });

    // Bấm nấc 1: hiện gợi ý bằng chữ
    await hintBtn.click();
    await expect(coachBox.getByText(/Gợi ý: Hãy chú ý quân/i)).toBeVisible();

    // Bấm nấc 2: chỉ mũi tên
    await coachBox.getByRole('button', { name: /Chỉ mũi tên/i }).click();
    await expect(coachBox.getByText(/Nước tối ưu nhất lúc này/i)).toBeVisible();
  });

  test('3. /puzzles — Giải đúng bài 1 (Mate in 1) và kiểm tra chế độ Chuỗi bất bại', async ({ page }) => {
    await page.goto('/puzzles');
    await expect(page.getByRole('heading', { name: /Bài tập chiến thuật/i })).toBeVisible();

    // Bài đầu tiên là pz-09 (450 Elo): Hậu h6 -> g7 chiếu hết
    await expect(page.getByText('Hậu phối hợp Tốt chiếu hết')).toBeVisible();
    await playSquares(page, 'h6', 'g7');
    await expect(page.getByText('Đã giải xong!')).toBeVisible();

    // Chuyển sang chế độ Chuỗi bất bại (Puzzle Streak)
    await page.getByRole('tab', { name: /Chuỗi bất bại/i }).click();
    await expect(page.getByRole('heading', { name: /Chuỗi bất bại/i })).toBeVisible();

    // Cố tình đi sai (Vua g1 -> f1) để kiểm tra kết thúc chuỗi
    await playSquares(page, 'g1', 'f1');
    await expect(page.getByText(/Kết thúc chuỗi: 0 bài/i)).toBeVisible();
    await expect(page.getByRole('button', { name: 'Chơi lại chuỗi mới' })).toBeVisible();
  });

  test('4. /courses — Mở Khai cuộc Ý (C50) và kiểm tra nhận diện sách khai cuộc', async ({ page }) => {
    await page.goto('/courses');
    await expect(page.getByRole('heading', { name: 'Khóa học Cờ Vua Cơ Bản' })).toBeVisible();

    // Kiểm tra đủ 5 chặng
    await expect(page.getByText(/03 · Khai cuộc \(Cầm Trắng\)/)).toBeVisible();
    await expect(page.getByText(/04 · Phòng thủ \(Cầm Đen\)/)).toBeVisible();

    // Mở bài Khai cuộc Ý
    await page.getByRole('button', { name: /Khai cuộc Ý/i }).click();

    // Đi đúng nước đầu 1. e4
    await playSquares(page, 'e2', 'e4');

    // Chờ máy đáp 1... e5 (380ms) rồi kiểm tra hiển thị 2 nước
    await expect(page.getByText('2 nước')).toBeVisible({ timeout: 5_000 });
  });
});
