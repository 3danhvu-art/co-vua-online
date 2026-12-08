# WeirdChess: hướng đi UI/UX (AI 1)

Ngày: 2026-12-09. Nhánh: `design/ai1-ui-nen`. Dựa trên `docs/design/style.md` (Antique Gold, đã duyệt) và mục "Đã chốt" trong `docs/roles/README.md`.

Xem nhanh: `npm run dev` rồi mở http://localhost:5173/src/ui/gallery.html (trang mẫu, không vào bản build). Ảnh chụp trong `shots/`.

## 1. Nguyên tắc

1. **Bàn cờ là nhân vật chính.** Mọi thứ khác là panel xám tối, viền pixel. Vàng chỉ dành cho: hành động chính, lựa chọn đang bật, ô đang chọn, đồng hồ bên đang đi, năng lượng. Giữ khoảng 10% màn hình.
2. **Pixel thật.** Hình chỉ phóng số nguyên (`--art`: 1 trên điện thoại, 2 trên máy tính). Khung UI dùng đơn vị `--u = 2px`: viền, góc cắt, vát sáng trên-trái, tối dưới-phải (cùng hướng sáng với AI 3).
3. **Không dùng màu làm dấu hiệu duy nhất.** Lựa chọn có `▶`, bên đang đi có `▶`, ability có hình dạng riêng + chữ, thời tiết có biểu tượng riêng + tên, lỗi có `!` và vạch trái, nút khoá có viền đứt.
4. **Không bao giờ để quân biến mất không lý do.** Mọi hiệu ứng ghi vào nhật ký sự kiện, mới nhất ở trên, có lượt và bên.
5. **Chuyển động ngắn và theo bước** (`steps(3)`, 120–240ms). Tắt hết khi `prefers-reduced-motion`.

## 2. Font

**VT323** (SIL OFL 1.1), tự host ở `web/public/ui/fonts/`, giấy phép kèm theo.

Đã thử hiển thị thật chuỗi đủ dấu ("Tìm trận · Lượt Đen · Chiếu hết! ẮẰẲẴẶ ỐỒỔỖỘ ữựỳ đ") với 13 font pixel OFL:

| Font | Kết quả |
|---|---|
| **VT323** | Đủ dấu, dấu chồng rõ ở 16–40px. **Chọn.** |
| Tiny5 | Có dấu nhưng dấu chữ hoa đè lên dòng trên |
| Handjet | Đủ dấu nhưng nét mảnh, không ra chất pixel |
| Pixelify Sans, Jersey 10, Micro 5, Bytesized, Doto | Chữ hoa có dấu (Ắ, Ỗ…) phải mượn font khác |
| Press Start 2P, Silkscreen, Sixtyfour | Thiếu dấu, mượn font khác |

Cỡ chữ: 16 (phụ), 20 (thường), 28 (trạng thái, tiêu đề phụ), 40 (logo).

## 3. Màu ngoài bảng của AI 3

| Token | Hex | Dùng |
|---|---|---|
| `--danger` | `#e2445c` | lỗi, chiếu (hồng đỏ, tránh trùng màu Dung Nham) |
| `--success` | `#5fbf7a` | thắng, lưu thành công |
| `--ice` `--lava` `--portal` | `#7fe3ff` `#ff4a1c` `#a24bff` | chỉ cho nhãn thời tiết; AI 2 quyết sắc độ hiệu ứng |

## 4. Bàn cờ

| Màn | Ô | Bàn | Khung |
|---|---|---|---|
| Điện thoại (mặc định) | 40px | 320px | không |
| Rộng ≥ 760 và cao ≥ 820 | 80px | 640px | không |
| Rộng ≥ 900 và cao ≥ 940 | 80px | 720px | có (CSS tạm, thay bằng `frame.png`) |

Ô chọn: nền vàng + viền vàng sáng. Ô đi được: chấm vuông vàng. Ô ăn được: khung vàng quanh quân.

Hiện tại tô lại màu `react-chessboard` bằng CSS (dựa vào style inline của thư viện). Khi dev ráp hình AI 3, thay bằng option của thư viện (xem `yeu-cau.md`).

## 5. Luồng màn hình

```
Đăng nhập ──► Trang chủ ─┬─► Tìm trận ──► [Weird] Công bố thời tiết + chọn skill 20s ──► Ván online ──► Kết quả ─┐
                         ├─► Chơi với máy (Cổ điển)                                                         │
                         ├─► Chung máy ──► [Weird] Trang bị nhanh ──► Ván                                    │
                         ├─► Grimoire (ability 10 quân, bộ 10 lá, skill)                                     │
                         ├─► Gacha (tỉ lệ, bảo hiểm x/30, mảnh)                                              │
                         └─► Lịch sử ──► Xem lại ◄──────────────────────────────────────────────────────────┘
```

Trang chủ cần thêm chọn chế độ **Cổ điển / Weird** (Elo riêng) trước "Tìm trận".

## 6. Màn trong trận Weird

Điện thoại 360px, trên xuống dưới:

```
┌ Đối thủ: tên (Elo) · [▯▯ cầm 2 lá ▸ bộ bài] · 04:12 ┐
├ Cảnh báo thời tiết (báo trước / còn N lượt)          ┤
├ Bàn cờ 320px, quân có ability mang huy hiệu góc      ┤
├ ▶ Bạn (Elo) · 05:31 (vàng khi đến lượt)              ┤
├ Năng lượng ▮▮▮▮▮▯ 2,5/3 · Đã nhận 3/10 lá            ┤
├ Tay bài (lá 96×128, cuộn ngang)                       ┤
├ Nút board skill (sáng + nhấp nháy khi dùng được)      ┤
├ Nhật ký sự kiện (cuộn, mới nhất trên)                 ┤
└ Xin hoà · Đầu hàng                                    ┘
```

Máy tính: bàn bên trái, cột phải theo thứ tự năng lượng, tay bài, skill, nhật ký, nút.

| Phần | Cách nhận ra (không chỉ màu) |
|---|---|
| Huy hiệu ability | Tầm xa = thoi "T", Chặn = khiên "C", Làm chậm = bát giác "L", Kéo theo = tam giác "K". Bên mình vàng, đối thủ trắng; bên cũng nhận ra qua hình quân. Thay bằng icon 24px của AI 3 khi có |
| Năng lượng | 6 nấc, mỗi nấc 0,5 điểm (vì Mã/Tượng 1,5) + số |
| Lá bài | Tên vẽ lên ô tên của hình 48×64 (x2). Đang chọn: nhấc lên + `▼`. Không phải lượt mình: xám |
| Bài đối thủ | Số lá úp + mở danh sách bộ 10 lá (công khai theo spec) |
| Thời tiết | Biểu tượng + tên + số lượt. Báo trước: vạch đứt, nháy 3 lần |
| Board skill | Khoá: viền đứt, "Chưa đủ điều kiện". Sẵn sàng: vàng, nháy chậm. Đã dùng: gạch ngang |

## 7. Còn phải làm

| Việc | Trạng thái |
|---|---|
| Nền CSS cho 8 màn đã có | Xong (đăng nhập, online, lịch sử: dùng chung class, chưa chụp thật vì thiếu `.env.local`) |
| Component trong trận Weird (`web/src/ui/weird.tsx`) | Bản đầu xong: AbilityBadges, EnergyBar, CardHand, OpponentCards, WeatherAlert, BoardSkillButton, EventLog, SkillPick |
| Grimoire (2 ability/quân, ≤10 quân, ≥4 tốt, bộ 10 lá) | Chưa |
| Gacha (tỉ lệ 80/17/3, bảo hiểm x/30, mảnh) | Chưa |
| Logo pixel "WeirdChess" | Chưa (đang dùng chữ VT323 vàng) |
| Hình chính thức (quân, lá, icon) | Chờ AI 3 đưa vào `web/public/art/` |
