import { Chess } from 'chess.js';
import { expect, test, type Page } from '@playwright/test';
import { ONLINE_SFX_NAMES, SFX_NAMES, SOUND_PACK_IDS } from '../src/audio/themes';
import { signInTestProfile } from './auth';

async function trackStockfish(page: Page) {
  await page.addInitScript(() => {
    const searches: string[] = [];
    Object.assign(window, { stockfishSearches: searches });
    const post = Worker.prototype.postMessage;
    Worker.prototype.postMessage = function (message: unknown, ...rest: unknown[]) {
      if (typeof message === 'string' && message.startsWith('go ')) searches.push(message);
      Reflect.apply(post, this, [message, ...rest]);
    };
  });
  return () => page.evaluate(() => (window as unknown as { stockfishSearches: string[] }).stockfishSearches);
}

test.describe('Basic Chess End-to-End Suite', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => {
      localStorage.clear();
      localStorage.setItem('wc-locale', 'vi');
    });
    await signInTestProfile(page);
  });

  test('1. /bot: chọn mức Elo, nhịp độ đồng hồ, đi quân và nhận phản hồi từ Stockfish', async ({ page }) => {
    const readSearches = await trackStockfish(page);
    await page.goto('/bot', { waitUntil: 'domcontentloaded' });
    await page.getByRole('button', { name: /Tập sự · 400/i }).click();
    await page.getByRole('button', { name: /Chớp · 3\+2/i }).click();
    await page.getByRole('button', { name: 'Bắt đầu' }).click();

    await expect(page.getByRole('timer')).toHaveCount(2);
    await expect(page.getByRole('timer').first()).toBeVisible();
    await expect(page.getByRole('timer').nth(1)).toBeVisible();
    await expect(page.locator('.wcc-status')).toHaveText('Đến lượt bạn', { timeout: 35_000 });

    await page.locator('[data-square="e2"]').click();
    await page.locator('[data-square="e4"]').click();

    await expect(page.getByText('2 nước')).toBeVisible({ timeout: 10_000 });
    const searches = await readSearches();
    expect(searches).toHaveLength(1);
    expect(searches[0]).toBe('go depth 14 movetime 1800');
  });

  for (const [level, depth] of [['elo2200', 15], ['elo3600', 16]] as const) {
    test(`/bot: thế bị chiếu dùng độ sâu ${depth} ở mức ${level}`, async ({ page }) => {
      const readSearches = await trackStockfish(page);
      const fen = '4r1k1/8/8/8/8/8/8/4K3 w - - 0 1';
      await page.evaluate(({ fen, level }) => {
        localStorage.setItem('co-vua:van-voi-may', JSON.stringify({ level, you: 'b', moves: [], fen }));
      }, { fen, level });
      await page.goto('/bot');
      await expect(page.locator('.wcc-status')).toHaveText('Đến lượt bạn', { timeout: 35_000 });
      expect(await readSearches()).toEqual([`go depth ${depth} movetime 7500`]);
      const moves = await page.evaluate(() => JSON.parse(localStorage.getItem('co-vua:van-voi-may')!).moves);
      expect(moves).toHaveLength(1);
      expect(new Chess(fen).moves()).toContain(moves[0]);
    });
  }

  test('/bot: hết giờ trong thế tốt khoá kín được xử hoà', async ({ page }) => {
    await page.evaluate(() => {
      localStorage.setItem('co-vua:van-voi-may', JSON.stringify({
        level: 'elo800',
        you: 'w',
        fen: '7k/8/8/p1p1p1p1/P1P1P1P1/8/8/K7 w - - 0 1',
        moves: ['Ka2', 'Kh7'],
        timeControl: 'bullet-1',
        clock: { whiteMs: 500, blackMs: 60_000 },
      }));
    });
    await page.goto('/bot');
    await expect(page.getByText('Hết giờ · Hòa vì đối thủ không thể chiếu hết')).toBeVisible();
  });

  test('/bot: hai Tượng nằm hai bên hàng Tốt khoá kín vẫn được xử hoà khi hết giờ', async ({ page }) => {
    await page.evaluate(() => {
      localStorage.setItem('co-vua:van-voi-may', JSON.stringify({
        level: 'elo800',
        you: 'w',
        fen: '1b5k/8/8/p1p1p1p1/P1P1P1P1/8/8/KB6 w - - 0 1',
        moves: ['Ba2', 'Bc7'],
        timeControl: 'bullet-1',
        clock: { whiteMs: 500, blackMs: 60_000 },
      }));
    });
    await page.goto('/bot');
    await expect(page.getByText('Hết giờ · Hòa vì đối thủ không thể chiếu hết')).toBeVisible();
    await page.reload();
    await expect(page.getByText('Hết giờ · Hòa vì đối thủ không thể chiếu hết')).toBeVisible();
  });

  test('/bot: hòa lần lặp thứ ba dù Tốt bị ghim khi bắt qua đường', async ({ page }) => {
    await page.evaluate(() => {
      localStorage.setItem('co-vua:van-voi-may', JSON.stringify({
        level: 'elo800',
        you: 'w',
        fen: '4r1k1/3p4/8/4P3/8/8/8/4K3 b - - 0 1',
        moves: ['d5', 'Kf1', 'Kh7', 'Ke1', 'Kg8', 'Kf1', 'Kh7', 'Ke1', 'Kg8'],
      }));
    });
    await page.goto('/bot');
    await expect(page.getByText('Hoà: lặp lại 3 lần', { exact: true })).toBeVisible();
    await page.locator('[data-square="e1"]').click();
    await page.locator('[data-square="f1"]').click();
    await expect(page.getByText('9 nước', { exact: true })).toBeVisible();
  });

  test('/weird: gợi ý trong ván và xem lại bằng engine riêng sau khi kết thúc', async ({ page }) => {
    const seed = async (finished: boolean) => page.evaluate((over) => {
      const white = {
        c2: ['boom'], d2: ['zombie'], e2: ['bash'], f2: ['break'],
        e1: ['quick'], d1: ['shield'], a1: ['castle'], b1: ['jump'],
      };
      const black = Object.fromEntries(Object.entries(white).map(([square, skills]) => [
        square[0] + (square[1] === '1' ? '8' : '7'), skills,
      ]));
      const moves = over ? [
        { from: 'f2', to: 'f3' }, { from: 'e7', to: 'e5' },
        { from: 'g2', to: 'g4' }, { from: 'd8', to: 'h4' },
      ] : [];
      localStorage.setItem('wc:tour:weird-match', '1');
      localStorage.setItem('co-vua:weird-chung-may', JSON.stringify({ v: 2, white, black, moves }));
    }, finished);

    await seed(false);
    await page.goto('/weird');
    await expect(page.getByRole('button', { name: 'Xem lại ván' })).toHaveCount(0);
    await page.getByRole('button', { name: 'Gợi ý', exact: true }).click();
    await expect(page.getByText(/^[a-h][1-8] → [a-h][1-8]/)).toBeVisible();
    await page.getByRole('gridcell', { name: /^f2\b/ }).click();
    await page.getByRole('gridcell', { name: /^f3\b/ }).click();
    await expect(page.getByText(/^[a-h][1-8] → [a-h][1-8]/)).toHaveCount(0);

    await seed(true);
    await page.reload();
    await page.getByRole('button', { name: 'Xem lại ván' }).click();
    await expect(page.getByRole('button', { name: 'Nước trước' })).toBeDisabled();
    await page.getByRole('button', { name: 'Nước sau' }).click();
    await expect(page.getByText('1 / 4')).toBeVisible();
    await expect(page.getByText(/^[a-h][1-8] → [a-h][1-8]/).first()).toBeVisible();
    await page.getByRole('button', { name: /Về ván cờ/ }).click();
    await expect(page.getByRole('button', { name: 'Đi lại' })).toBeDisabled();
    await page.reload();
    await expect(page.getByRole('button', { name: 'Đi lại' })).toBeDisabled();
  });

  test('2. /coach: Huấn luyện viên phân tích, Threat Radar & gợi ý 2 nấc', async ({ page }) => {
    test.setTimeout(100_000);
    const readSearches = await trackStockfish(page);
    await page.evaluate(() => localStorage.setItem('co-vua:basic-analysis-depth', '14'));
    await page.goto('/coach');
    await page.getByRole('button', { name: 'Bắt đầu' }).click();
    await expect(page.locator('.wcc-status')).toHaveText('Đến lượt bạn', { timeout: 35_000 });

    await page.locator('[data-square="e2"]').click();
    await page.locator('[data-square="e4"]').click();
    await expect(page.getByText('2 nước')).toBeVisible({ timeout: 15_000 });

    const hintBtn = page.getByRole('button', { name: 'Gợi ý quân đi' });
    await expect(hintBtn).toBeEnabled({ timeout: 75_000 });
    await hintBtn.click();
    await expect(page.getByText(/Gợi ý: Hãy chú ý quân/i)).toBeVisible();

    await page.getByRole('button', { name: 'Chỉ mũi tên' }).click();
    await expect(page.getByText(/Nước tối ưu nhất lúc này/i)).toBeVisible();
    const searches = await readSearches();
    expect(searches).toContain('go depth 16');
    expect(searches.filter((search) => !search.includes(' movetime ')).every((search) => search === 'go depth 16')).toBe(true);
  });

  test('/bot: xem lại vẫn chấm d16 khi bàn phân tích chọn d14, không giải thế chiếu hết', async ({ page }) => {
    const readSearches = await trackStockfish(page);
    await page.evaluate(() => {
      localStorage.setItem('co-vua:basic-analysis-depth', '14');
      localStorage.setItem('co-vua:van-voi-may', JSON.stringify({
        level: 'elo800', you: 'w', moves: ['Re8#'],
        fen: '6k1/5ppp/8/8/8/8/5PPP/4R1K1 w - - 0 1',
      }));
    });
    await page.goto('/bot');
    await page.getByRole('button', { name: 'Phân tích ván', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Phân tích ván', exact: true })).toBeVisible();
    await expect.poll(readSearches).toEqual(['go depth 16']);
    await expect(page.getByRole('progressbar')).toHaveCount(0, { timeout: 20_000 });
    expect(await readSearches()).toEqual(['go depth 16']);
  });

  test('3. /puzzles: giải bài, Chuỗi bất bại và tab Ôn bài sai', async ({ page }) => {
    await page.goto('/puzzles');
    // Bài đầu tiên pz-09 (450 Elo): h6g7#
    await page.locator('[data-square="h6"]').click();
    await page.locator('[data-square="g7"]').click();
    await expect(page.getByText('Đã giải xong!')).toBeVisible();
    await expect(page.getByRole('status').filter({ hasText: 'Đã giải xong!' }).locator('[data-icon="correct"] img'))
      .toHaveAttribute('src', '/art/icons/pixel/correct.png');


    // Sang tab Chuỗi bất bại và thử đi sai
    await page.getByRole('tab', { name: /Chuỗi bất bại/i }).click();
    await page.locator('[data-square="g1"]').click();
    await page.locator('[data-square="f1"]').click();
    await expect(page.getByText(/Kết thúc chuỗi: 0 bài/i)).toBeVisible();

    // Kiểm tra tab Ôn bài sai đã ghi nhận 1 bài
    await expect(page.getByRole('tab', { name: /Ôn bài sai \(1\)/i })).toBeVisible();
  });

  test('4. /courses: kiểm tra 5 chặng, Khai cuộc Ý (C50) và Tàn cuộc thực chiến', async ({ page }) => {
    await page.goto('/courses');
    await expect(page.getByText('03 · Khai cuộc (Cầm Trắng)')).toBeVisible();
    await expect(page.getByText('04 · Phòng thủ (Cầm Đen)')).toBeVisible();

    await page.getByRole('button', { name: /Khai cuộc Ý/i }).click();
    await page.locator('[data-square="e2"]').click();
    await page.locator('[data-square="e4"]').click();
    await expect(page.getByText('2 nước')).toBeVisible({ timeout: 5_000 });
  });

  test('5. /analysis: nạp FEN, nhận diện khai cuộc và chạy Stockfish MultiPV 3', async ({ page }) => {
    await page.goto('/analysis');
    const customFen = '6k1/5ppp/8/8/8/8/5PPP/4R1K1 w - - 0 1';
    const fenField = page.getByLabel(/Nạp FEN hoặc PGN/i);
    const importSwitch = page.getByRole('switch', { name: 'Nhập FEN/PGN' });
    await expect(fenField).toBeHidden();
    await importSwitch.press('Space');
    await fenField.fill(customFen);
    await page.getByRole('button', { name: 'Nạp thế cờ' }).click();

    await expect(page.locator('.wca-fen-out code')).toHaveText(customFen);
    await expect(page.locator('.wca-pv-item').first()).toBeVisible({ timeout: 15_000 });
    await expect(page.locator('.wca-depth')).toHaveText(/Độ sâu \d+\/16/);
    const firstVariation = page.locator('button.wca-pv-item').first();
    await firstVariation.hover();
    const bestArrow = page.locator('.wcc-board-arrows [data-rank="1"]');
    await expect(bestArrow).toHaveAttribute('opacity', '0.96');
    await firstVariation.press('Space');
    await expect(firstVariation).toHaveAttribute('aria-pressed', 'true');
    await importSwitch.press('Space');
    await expect(fenField).toBeHidden();

    const bar = page.getByRole('meter', { name: 'Đánh giá thế cờ' });
    await expect(bar).toBeVisible();
    await page.getByRole('switch', { name: 'Hiện thanh đánh giá' }).uncheck();
    await expect(bar).toHaveCount(0);
    await page.getByRole('button', { name: 'Xoay bàn' }).click();
    await expect(page.locator('.wcc-board-motion')).toHaveAttribute('data-orientation', 'black');
  });

  test('/analysis: mức cũ về d16, d14/d15 có điểm nhưng không có nhãn từ điểm', async ({ page }) => {
    const readSearches = await trackStockfish(page);
    const fen = '4r1k1/8/8/8/8/8/8/4K3 w - - 0 1';
    await page.evaluate(() => localStorage.setItem('co-vua:basic-analysis-depth', '24'));
    await page.goto('/analysis?fen=' + encodeURIComponent(fen));
    const selector = page.getByRole('combobox', { name: 'Độ sâu phân tích' });
    await expect(selector).toHaveValue('16');
    await expect(selector.locator('option')).toHaveText(['14', '15', '16']);
    await expect(page.locator('.wca-pv-item [data-kind]').first()).toBeVisible({ timeout: 30_000 });
    for (const depth of ['14', '15']) {
      await selector.selectOption(depth);
      await expect(page.locator('.wca-depth')).toHaveText(`Độ sâu ${depth}/${depth}`);
      await expect(page.locator('.wca-pv-item')).toHaveCount(3);
      await expect(page.locator('.wca-pv-item [data-kind]')).toHaveCount(0);
      await expect(page.locator('.wca-pv-score').first()).not.toHaveText('…');
    }
    expect(await readSearches()).toEqual(['go depth 16', 'go depth 14', 'go depth 15']);
    await page.reload();
    await expect(selector).toHaveValue('15');
    await expect(page.locator('.wca-depth')).toHaveText('Độ sâu 15/15');
    await page.locator('[data-square="e1"]').click();
    await page.locator('[data-square="d2"]').click();
    await page.getByRole('tab', { name: 'Đánh giá nước đi' }).click();
    await expect(page.locator('.wcr-verdict')).toContainText('Chưa có đánh giá');
    await expect(page.locator('.wcr-verdict [data-kind]')).toHaveCount(0);
  });

  test('/analysis: nước đầu của Stockfish ở độ sâu 16 khớp nhận xét cho cả hai bên', async ({ page }) => {
    test.setTimeout(180_000);
    const fen = 'r1bqkb1r/pp2n1p1/n1p2p2/3pp2p/4PPP1/2NP3B/PPP1N2P/R1BQK2R w KQkq - 0 1';
    const chess = new Chess(fen);
    await page.goto('/analysis?fen=' + encodeURIComponent(fen));
    const first = page.locator('.wca-pv-item').first();
    const line = first.locator('.wca-pv-moves');
    const rootLines = [];
    for (let ply = 0; ply < 2; ply++) {
      await expect(page.locator('.wca-fen-out code')).toHaveText(chess.fen());
      await expect(first.locator('[data-kind]')).toBeVisible({ timeout: 60_000 });
      await expect(page.locator('.wca-depth')).toHaveText('Độ sâu 16/16');
      const pv = await line.innerText();
      rootLines.push(pv);
      const move = chess.move(pv.split(' ')[0]);
      const grade = await first.locator('[data-kind]').getAttribute('data-kind');
      expect(['best', 'great', 'brilliant']).toContain(grade);
      await page.locator(`[data-square="${move.from}"]`).click();
      await page.locator(`[data-square="${move.to}"]`).click();
      await page.getByRole('tab', { name: 'Đánh giá nước đi' }).click();
      await expect(page.locator('.wcr-verdict-head .wcr-san')).toHaveText(move.san, { timeout: 60_000 });
      await expect(page.locator('.wcr-verdict-head [data-kind]')).toHaveAttribute('data-kind', grade!);
      await expect(page.locator('.wca-voice p')).not.toContainText('moveVoice.');
      await page.getByRole('tab', { name: 'Phân tích thế cờ' }).click();
    }
    for (const pv of rootLines.reverse()) {
      await page.getByRole('button', { name: '← Lùi' }).click();
      await expect(line).toHaveText(pv);
    }
  });

  test('6. Mobile 360x740: không tràn ngang trên /bot, /puzzles, /courses, /analysis và /editor', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    for (const path of ['/bot', '/puzzles', '/courses', '/analysis', '/editor']) {
      await page.goto(path);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth + 2,
      );
      expect(overflow, `Trang ${path} bị tràn ngang ở màn hình 360px`).toBe(false);
    }
  });

  test('7. /editor: xếp bàn cờ giữ 2 Vua và mở thẳng sang /analysis?fen=...', async ({ page }) => {
    await page.goto('/editor');
    await expect(page.getByRole('heading', { name: 'Xếp bàn cờ tự do' })).toBeVisible();

    await page.getByRole('button', { name: 'Xóa trống (giữ 2 Vua)' }).click();
    await page.getByRole('button', { name: 'Mở trong Bàn phân tích' }).click();

    await expect(page).toHaveURL(/\/analysis\?fen=/);
    await expect(page.locator('.wca-fen-out code')).toHaveText('4k3/8/8/8/8/8/8/4K3 w - - 0 1');
  });

  test('8. /bot: chọn mức Tối thượng · 3600 và nhận nước đáp trả từ Stockfish toàn lực', async ({ page }) => {
    await page.goto('/bot');
    await page.getByRole('button', { name: /Tối thượng · 3600/i }).click();
    await expect(page.getByText(/Chế độ Engine toàn lực/i)).toBeVisible();
    await page.getByRole('button', { name: 'Bắt đầu' }).click();
    await expect(page.locator('.wcc-status')).toHaveText('Đến lượt bạn', { timeout: 35_000 });

    await page.locator('[data-square="e2"]').click();
    await page.locator('[data-square="e4"]').click();

    await expect(page.getByText('2 nước')).toBeVisible({ timeout: 15_000 });
  });

  test('9. /audio/sfx: mọi gói có đủ WAV hợp lệ và /bot tải được SFX mặc định', async ({ page }) => {
    for (const pack of SOUND_PACK_IDS) {
      for (const name of SFX_NAMES) {
        const res = await page.request.get(`/audio/sfx/${pack}/${name}.wav`);
        expect(res.status(), `HTTP lỗi cho ${pack}/${name}.wav`).toBe(200);
        const body = await res.body();
        expect(body.subarray(0, 4).toString('ascii')).toBe('RIFF');
        expect(body.subarray(8, 12).toString('ascii')).toBe('WAVE');
      }
    }
    for (const name of ONLINE_SFX_NAMES) {
      const res = await page.request.get(`/audio/sfx/online/${name}.wav`);
      expect(res.status()).toBe(200);
      const body = await res.body();
      expect(body.subarray(0, 4).toString('ascii')).toBe('RIFF');
      expect(body.subarray(8, 12).toString('ascii')).toBe('WAVE');
    }

    const sfxUrls: string[] = [];
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));
    page.on('response', (res) => {
      if (res.url().includes('/audio/sfx/')) {
        expect(res.status(), `Lỗi tải audio: ${res.url()}`).toBeLessThan(400);
        sfxUrls.push(res.url());
      }
    });

    await page.goto('/bot');
    await page.getByRole('button', { name: /Tập sự · 400/i }).click();
    await page.getByRole('button', { name: 'Bắt đầu' }).click();
    await page.locator('[data-square="e2"]').click();
    await page.locator('[data-square="e4"]').click();
    await expect(page.getByText('2 nước')).toBeVisible({ timeout: 15_000 });

    expect(errors).toEqual([]);
    expect(sfxUrls.some((u) => u.endsWith('/audio/sfx/chess-default/ui-click.wav'))).toBe(true);
    expect(sfxUrls.some((u) => u.endsWith('/audio/sfx/chess-default/game-start.wav'))).toBe(true);
    expect(sfxUrls.some((u) => u.endsWith('/audio/sfx/chess-default/move.wav'))).toBe(true);
  });

  test('/settings: so sánh đủ biểu tượng, nhớ kiểu đã chọn và dùng trong Xem lại', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto('/settings');
    const pixel = page.getByRole('radio', { name: 'Pixel', exact: true });
    const defaultStyle = page.getByRole('radio', { name: 'Default', exact: true });
    await expect(pixel).toBeChecked();
    const moveEffects = page.getByRole('switch', { name: 'Hiệu ứng đánh giá nước đi' });
    await expect(moveEffects).toBeChecked();
    await moveEffects.uncheck();
    await page.getByText('So sánh đủ 24 biểu tượng').click();

    const images = page.getByRole('table').locator('img');
    await expect(images).toHaveCount(48);
    await expect.poll(() => images.evaluateAll((elements) =>
      elements.every((element) => (element as HTMLImageElement).naturalWidth > 0)
    )).toBe(true);

    for (const name of ['Sáng', 'Tối']) {
      await page.locator('.wcp-themes').getByText(name, { exact: true }).click();
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    }

    await defaultStyle.check();
    await page.reload();
    await expect(defaultStyle).toBeChecked();
    await expect(moveEffects).not.toBeChecked();
    await expect(page.locator('html')).toHaveAttribute('data-move-effects', 'off');
    await page.evaluate(() => localStorage.setItem('co-vua:van-chung-may', JSON.stringify(['f3', 'e5', 'g4', 'Qh4#'])));
    await page.goto('/local');
    await page.getByRole('button', { name: 'Phân tích ván' }).click();
    await expect(page.locator('[data-icon="brilliant"] img')).toHaveAttribute('src', '/art/icons/default/brilliant.png');
    await page.getByRole('button', { name: 'Xem lại', exact: true }).click();
    const end = page.getByRole('button', { name: 'Đến cuối' });
    await expect(end.locator('img')).toHaveAttribute('src', '/art/icons/default/end.png');
    await end.click();
    await expect(page.getByRole('img', { name: 'Chiếu hết!' }).locator('img'))
      .toHaveAttribute('src', '/art/icons/default/mate-red.png');

    await page.goto('/settings');
    await pixel.check();
    await page.reload();
    await expect(pixel).toBeChecked();
  });

  test('11. /puzzles & /courses: hoàn thành rồi ấn Bài tiếp theo, chuyển tiếp và F5 reload không bị trắng trang', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    // Puzzles: giải bài -> Bài tiếp theo -> đổi chủ đề -> chuyển Chuỗi bất bại -> F5 -> Bỏ qua
    await page.goto('/puzzles');
    await page.locator('[data-square="h6"]').click();
    await page.locator('[data-square="g7"]').click();
    await expect(page.getByText('Đã giải xong!')).toBeVisible();
    await page.getByRole('button', { name: /Bài tiếp theo/i }).click();
    await expect(page.locator('[data-square="a1"]')).toBeVisible();

    await page.getByLabel('Chủ đề').selectOption('fork');
    await expect(page.locator('[data-square="a1"]')).toBeVisible();

    await page.getByRole('tab', { name: /Chuỗi bất bại/i }).click();
    await page.reload();
    await expect(page.locator('[data-square="a1"]')).toBeVisible();
    await page.getByRole('button', { name: 'Bỏ qua' }).click();
    await expect(page.locator('[data-square="a1"]')).toBeVisible();

    // Courses: hoàn thành bài 1 (Nhập thành: e1 -> g1) -> Bài tiếp theo -> Danh sách -> F5
    await page.goto('/courses');
    await page.locator('.wccr-lesson-btn').first().click();
    await page.locator('[data-square="e1"]').click();
    await page.locator('[data-square="g1"]').click();
    await expect(page.getByText('Hoàn thành bài học!')).toBeVisible();
    await page.getByRole('button', { name: /Bài tiếp theo/i }).click();
    await expect(page.locator('[data-square="a1"]')).toBeVisible();
    await expect(page.getByRole('button', { name: /Danh sách bài học/i })).toBeVisible();

    await page.reload();
    await expect(page.getByRole('heading', { name: 'Khóa học Cờ Vua Cơ Bản' })).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('Sidebar bám theo khung bàn cờ và HLV được mở sẵn ở /coach', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/coach');
    await expect(page.getByRole('heading', { name: 'Đấu cùng HLV' })).toBeVisible();
    const options = await page.locator('.wcc-setup-options').boundingBox();
    const preview = await page.locator('.wcc-setup-preview').boundingBox();
    expect(options).not.toBeNull();
    expect(preview).not.toBeNull();
    expect(Math.abs(options!.y - preview!.y)).toBeLessThan(2);
    expect(Math.abs(options!.height - preview!.height)).toBeLessThan(2);
    await expect(page.getByRole('button', { name: 'Cờ nhanh · 10+0' })).toBeInViewport();

    await page.getByRole('button', { name: 'Bắt đầu' }).click();
    const sidebar = page.locator('.wcc-side');
    const board = page.locator('.wcc-match > .wcc-board');
    const coach = sidebar.getByRole('tab', { name: 'Huấn luyện viên' });
    const moves = sidebar.getByRole('tab', { name: 'Các nước đã đi' });
    await expect(coach).toHaveAttribute('aria-selected', 'true');
    await expect(sidebar.getByRole('combobox', { name: 'Chế độ HLV' })).toBeVisible();

    const expectAligned = async () => {
      await expect.poll(async () => {
        const [frame, panel] = await Promise.all([board.boundingBox(), sidebar.boundingBox()]);
        if (!frame || !panel) return false;
        return panel.x > frame.x && Math.abs(frame.y - panel.y) < 2 && Math.abs(frame.height - panel.height) < 2;
      }).toBe(true);
    };

    await expectAligned();
    await coach.press('ArrowRight');
    await expect(moves).toBeFocused();
    await expect(moves).toHaveAttribute('aria-selected', 'true');
    await expectAligned();

    // A wrapped lesson title previously moved the board down, leaving the sidebar behind.
    await page.goto('/courses');
    await page.getByRole('button', { name: /Nhập thành cánh Vua/i }).click();
    await expectAligned();
    await expect(sidebar.getByRole('tab', { name: 'Bài học' })).toHaveAttribute('aria-selected', 'true');
    await expect(sidebar.getByRole('button', { name: 'Gợi ý' })).toBeVisible();
    await page.setViewportSize({ width: 360, height: 740 });
    const [mobileBoard, mobileSidebar] = await Promise.all([board.boundingBox(), sidebar.boundingBox()]);
    expect(mobileSidebar!.y).toBeGreaterThanOrEqual(mobileBoard!.y + mobileBoard!.height);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
  });
});
