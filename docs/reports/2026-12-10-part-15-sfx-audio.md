# Báo cáo hoàn tất: Hệ thống Âm thanh Hiệu ứng SFX (Part 15 - Giai đoạn SFX)

- **Ngày cập nhật:** 2026-12-10
- **Nhánh:** `main`
- **Phạm vi:** Tích hợp 78 file `.wav` SFX cho 6 gói âm thanh, xây dựng `web/src/audio/*`, và gắn đầy đủ 13 sự kiện SFX vào các màn chơi Cờ Vua & Cờ Weird. Phần UI chọn theme/gói âm thanh, nhạc nền (`audio/music/*.wav`) và VFX tạm thời giữ nguyên để làm ở đợt sau theo yêu cầu.

## 1. Tài nguyên âm thanh (`web/public/audio/sfx/`)
- Đã chép đủ **6 gói × 13 hiệu ứng = 78 file `.wav`** (`RIFF/WAVE`):
  - **6 gói (`SoundPackId`):** `chess-default`, `pixel-default`, `classic-dark`, `meadow-light`, `sakura-blossom`, `royal-crimson`.
  - **13 sự kiện (`SfxName`):** `move`, `capture`, `castle`, `check`, `promote`, `illegal`, `game-start`, `game-win`, `game-lose`, `game-draw`, `puzzle-correct`, `clock-low`, `ui-click`.
- `web/public/audio/music/*.wav` chưa có file nên `soundManager` hiện không tải hoặc phát BGM để tránh lỗi HTTP 404.

### Nguồn tiếng cảnh báo giờ của gói mặc định

- `chess-default/clock-low.wav` được thay bằng hai tiếng gõ tổng hợp bằng dao động tắt dần và nhiễu lọc có hạt giống cố định. Quá trình tạo WAV không sử dụng bản ghi tham chiếu. Âm thanh dài 225 ms, mono PCM 16 bit ở 44,1 kHz.
- Commit nhập các gói ban đầu (`1bef94e`) và báo cáo tích hợp chưa ghi nguồn hoặc giấy phép của các WAV cũ. Kết quả so sánh dạng sóng với mẫu công khai chỉ phản ánh độ tương quan của tín hiệu.

### Gói điện tử cho giao diện mặc định

- `chess-electronic` dùng đủ 13 WAV từ bản nghe thử riêng. Các đoạn được tổng hợp bằng dao động, quét tần số và nhiễu lọc, không dùng mẫu ghi âm.
- Chọn giữa gói gỗ `chess-default` và gói điện tử `chess-electronic` trong Cài đặt. Lựa chọn được lưu theo trình duyệt. Thiết lập mới tiếp tục dùng gói gỗ theo mặc định.

### Thông báo trong ván Online

- Bốn WAV tổng hợp đã duyệt nằm tại `web/public/audio/sfx/online/` và được dùng chung giữa các gói. Game nạp trước khi vào màn ván Online để tiếng mất kết nối có thể phát khi mạng đã rớt.
- Hủy ván có tiếng riêng. Lời mời hòa chỉ báo khi nhận từ đối thủ. Tiếng mất kết nối và kết nối lại bám theo thay đổi trạng thái trong ván đang chơi.

## 2. Kiến trúc mã nguồn (`web/src/audio/`)
- **`web/src/audio/themes.ts`:**
  - Khai báo `VisualThemeId`, `SoundPackId`, `SfxName`, `SOUND_PACK_IDS`, `SFX_NAMES`, `SOUND_PACK_LABELS`, `VISUAL_THEME_MUSIC` (giữ đúng cấu trúc Part 15 v2), và `isSoundPackId`.
- **`web/src/audio/soundManager.ts`:**
  - `DEFAULT_AUDIO_SETTINGS`: mặc định `soundPack: 'chess-default'`, `sfxEnabled: true`, `sfxVolume: 0.85`, `musicEnabled: false`, `musicVolume: 0.35`, `vfxEnabled: false`.
  - `loadAudioSettings` / `saveAudioSettings` (`co-vua:audio-settings`): tự động ánh xạ `soundPack: 'default'` cũ về `'chess-default'`, chấp nhận đủ 6 `SoundPackId`, xử lý an toàn khi `localStorage` bị chặn hoặc JSON hỏng.
  - `soundManager.playSfx(name, packOverride?)`: cache `HTMLAudioElement` theo `${pack}:${name}`, chống lặp quá sát nhau (35ms), bắt promise lỗi autoplay của trình duyệt, và tự bỏ qua trong môi trường SSR / JSDOM để không phát sinh cảnh báo console khi chạy test.
  - `installUiClickSfx()`: lắng nghe `click` (capture phase) ở cấp `document` để phát `ui-click` cho nút UI (`button`, `[role="button"]`, `[role="tab"]`, `[role="switch"]`, `a.wc-btn`), đồng thời tự bỏ qua ô bàn cờ (`.board`, `[data-square]`, `.wcb`, `[data-sq]`), nút đang disabled và phần tử có `data-sfx`.
- **`web/src/audio/chessSfx.ts`:**
  - `classifyChessMoveSfx`: phân loại nước đi cuối (`game-win` / `game-lose` / `game-draw` > `check` > `promote` > `castle` > `capture` > `move`).
  - `useMoveSfx`, `useOutcomeSfx`, `useClockLowSfx`: hook dùng chung bảo đảm không phát âm thanh ngoài ý muốn khi mới tải lại ván đang lưu từ `localStorage`, khi lùi nước, hoặc khi nạp PGN nhiều nước cùng lúc.

## 3. Các màn chơi đã gắn SFX
- **`App.tsx`:** Cài `installUiClickSfx()` toàn cục.
- **`GameBoard.tsx` & `ui/board.tsx`:** Phát `illegal` khi người chơi kéo thả quân sang ô không hợp lệ (không phát khi mở hộp chọn phong cấp).
- **`BotGame.tsx`:** `game-start` khi bắt đầu từ Setup, `move`/`capture`/`castle`/`check`/`promote` và kết thúc trận (kể cả hết giờ theo FIDE), `clock-low` khi đồng hồ người chơi vượt xuống `<= 15s`.
- **`OnlineGame.tsx`:** `game-start` khi vào trận mới, move SFX, kết thúc trận từ server (`result`), và `clock-low` cho phía người chơi (`<= 15s`).
- **`LocalGame.tsx`:** `game-start` khi bấm Ván mới, move & outcome SFX cho mỗi nước đi.
- **`PuzzleGame.tsx` & `CoursePage.tsx`:** `illegal` khi đi sai đáp án/bài học, `puzzle-correct` khi hoàn thành bài/bài học, và move SFX cho các nước trung gian cùng nước đáp lại của máy/đối thủ.
- **`EndgameDrill.tsx`:** `game-start` khi chọn thế cờ tàn, move SFX và `game-win` / `game-draw` / `game-lose` theo mục tiêu thắng hoặc thủ hòa của bài tập.
- **`AnalysisBoard.tsx` & `Review.tsx`:** Move SFX (`pieceOnly`) khi đi quân mới hoặc tiến từng nước `+1`.
- **`WeirdLocal.tsx` & `ui/weird-play.tsx`:** `game-start` khi bắt đầu, cùng `move`/`capture`/`promote`/`check`/`game-win`/`game-draw`.

## 4. Ghi chú cho đợt sau (UI Settings, Nhạc nền & VFX)
- UI cài đặt âm thanh/chủ đề có thể gọi thẳng `soundManager.getSettings()` / `soundManager.updateSettings({ soundPack, sfxEnabled, sfxVolume, ... })` mà không cần sửa lại logic phát SFX ở từng màn chơi.
- Khi bổ sung 4 file `web/public/audio/music/*.wav`, danh sách đường dẫn đã sẵn sàng trong `VISUAL_THEME_MUSIC` (`web/src/audio/themes.ts`).
