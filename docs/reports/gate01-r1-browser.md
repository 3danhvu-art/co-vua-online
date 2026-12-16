# Gate 01 · P02-R1 · Đối chiếu Playwright theo từng ca

## Phạm vi

- Base `7a20aef11eb19e6deef02442a30b0ce3ead82fd6` và đầu nhánh trước R1 `55e2d75e9cab29e7200fc1beeba1027b312736ea`. Kết quả này so sánh đúng hai Git commit trên, không phải CI của PR khác.
- Debian 13, Node `22.24.0`, Playwright `1.65.2`, Chromium headless `158.0.8127.0` riêng (SHA-256 `78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121`). Config giống hệt về test timeout 45s, assertion timeout 10s, viewport, không retry, Vite/local fixtures; chỉ tách cổng 5207/5208. Hai worker mỗi nhánh. Không có tài khoản, API hay dữ liệu thật. Không bỏ qua, tắt, sửa test hoặc tăng timeout.
- Chạy đủ **33 ca đã fail** trong lần quét 158 ca cũ (125 pass, 33 fail). Hai nhánh đều có 1 pass, 25 fail ở assert, 7 timeout, 0 skip. 30 ca khớp assert/locator và dòng lỗi, hoặc timeout ở cùng thao tác. Đây là phép thử có cùng browser setup, không chứng minh các lỗi UI tồn tại ở mọi môi trường.
- Ba ca khác nhau được chạy lại 3 lượt trên mỗi nhánh với một worker và đảo cổng. Ca 22 và 32 pass 3/3 trên cả hai nhánh, không tái hiện chênh trong lần chạy kiểm chứng. Ca 33 fail 3/3 ở cả hai nhánh, cùng assertion chuyển động, số frame/lớp lấy mẫu khác nhau. **31 lỗi tái hiện trên base, 2 kết quả không ổn định, 0 lỗi chỉ head được xác nhận.** Không xác nhận E2E xanh.

## Bảng kết quả

| # | Test | Base | Head | Phân loại |
|---:|---|---|---|---|
| 1 | `e2e/basic-chess.spec.ts:255:3` · Basic Chess End-to-End Suite › /analysis: bỏ mức cũ d24, dùng d19 khi bị bó hẹp, cho phép giới hạn d18 | failed | failed | Tái hiện trên base |
| 2 | `e2e/basic-chess.spec.ts:388:3` · Basic Chess End-to-End Suite › /settings: so sánh đủ biểu tượng, nhớ kiểu đã chọn và dùng trong Xem lại | timedOut | timedOut | Cùng thao tác timeout trên base |
| 3 | `e2e/guest-play.spec.ts:39:1` · ván khách khôi phục sau F5, dùng một ô lưu trong tab và mất khi đóng tab | failed | failed | Tái hiện trên base |
| 4 | `e2e/guest-play.spec.ts:102:1` · cờ chung máy hiện lời mời đăng ký mỗi ván và ghi nhớ khi khách đóng popup | failed | failed | Tái hiện trên base |
| 5 | `e2e/guest-play.spec.ts:141:1` · Bot khách hiện lời mời khi hết giờ và mở thẳng biểu mẫu tạo tài khoản | failed | failed | Tái hiện trên base |
| 6 | `e2e/heavy-ambient-drag.spec.ts:17:3` · Basic /horrorfic-chess: page pointer decor holds then resumes; board motion stays active | timedOut | timedOut | Cùng thao tác timeout trên base |
| 7 | `e2e/heavy-ambient-drag.spec.ts:17:3` · Basic /sun-moon-goddess: page pointer decor holds then resumes; board motion stays active | timedOut | timedOut | Cùng thao tác timeout trên base |
| 8 | `e2e/heavy-ambient-drag.spec.ts:17:3` · Basic /minimalist: page pointer decor holds then resumes; board motion stays active | timedOut | timedOut | Cùng thao tác timeout trên base |
| 9 | `e2e/horrorfic-shop.spec.ts:74:1` · starts a Legendary trial with no Wpoint and restores the equipped skin | failed | failed | Tái hiện trên base |
| 10 | `e2e/horrorfic-shop.spec.ts:147:1` · plays Basic idle atlases and chooses the actual attacker for consecutive captures on d5 | failed | failed | Tái hiện trên base |
| 11 | `e2e/horrorfic-shop.spec.ts:167:1` · uses one Horrorfic effect per Weird move and keeps the zombie face across files at 360 px | timedOut | timedOut | Cùng thao tác timeout trên base |
| 12 | `e2e/horrorfic-shop.spec.ts:183:1` · promotes both pawn faces to the chosen pieces without a second capture effect | failed | failed | Tái hiện trên base |
| 13 | `e2e/horrorfic-shop.spec.ts:196:1` · Weird promotes with the selected rook art rather than a default queen | timedOut | timedOut | Cùng thao tác timeout trên base |
| 14 | `e2e/horrorfic-shop.spec.ts:206:1` · a live mate transitions to held art, preserves the winner after flipping and resets on a new game | failed | failed | Tái hiện trên base |
| 15 | `e2e/horrorfic-shop.spec.ts:236:1` · threefold repetition holds a single draw and reopening the board skips the opening | failed | failed | Tái hiện trên base |
| 16 | `e2e/horrorfic-shop.spec.ts:249:1` · reduced motion shows a still result, while effects off leaves the final position unobstructed | failed | failed | Tái hiện trên base |
| 17 | `e2e/horrorfic-shop.spec.ts:271:1` · Weird keeps the live result on the losing king and does not replay it on reload | timedOut | timedOut | Cùng thao tác timeout trên base |
| 18 | `e2e/horrorfic-shop.spec.ts:291:1` · Basic review restores real pieces in older positions and returns to the hold without replay | failed | failed | Tái hiện trên base |
| 19 | `e2e/lobby-banners.spec.ts:36:3` · language picker changes all four hero slides in place at 1280px | failed | failed | Tái hiện trên base |
| 20 | `e2e/lobby-banners.spec.ts:36:3` · language picker changes all four hero slides in place at 375px | failed | failed | Tái hiện trên base |
| 21 | `e2e/minimalist-frame.spec.ts:11:1` · Basic uses the animated inlaid frame and honors motion preferences | failed | failed | Tái hiện trên base |
| 22 | `e2e/minimalist-vfx.spec.ts:149:1` · Basic /bot 360px: flipped Black rook makes a six-square move and leaves a painted trailing wake | passed | failed | Không tái hiện chênh; pass 3/3 mỗi nhánh |
| 23 | `e2e/minimalist-vfx.spec.ts:229:1` · Basic human capture retains the approved capture art and does not start a body trail | failed | failed | Tái hiện trên base |
| 24 | `e2e/minimalist-vfx.spec.ts:241:1` · Effects off or reduced motion preserves legal input and the untouched static sprites | failed | failed | Tái hiện trên base |
| 25 | `e2e/nguyet-nhat.spec.ts:118:1` · Basic: idle is visibly animated, and day/night plus board flip do not change faction layers | failed | failed | Tái hiện trên base |
| 26 | `e2e/nguyet-nhat.spec.ts:165:1` · Basic: pawn capture-promotions choose the actual Queen and black Bishop v2 layers | failed | failed | Tái hiện trên base |
| 27 | `e2e/nguyet-nhat.spec.ts:184:3` · /local: legal promotion uses the Mã atlas and finishes after its full delayed timeline | failed | failed | Tái hiện trên base |
| 28 | `e2e/nguyet-nhat.spec.ts:184:3` · /local: legal promotion uses the Tượng atlas and finishes after its full delayed timeline | failed | failed | Tái hiện trên base |
| 29 | `e2e/nguyet-nhat.spec.ts:184:3` · /weird: legal promotion uses the Xe atlas and finishes after its full delayed timeline | failed | failed | Tái hiện trên base |
| 30 | `e2e/nguyet-nhat.spec.ts:224:1` · Basic and Weird: reduced motion and VFX off preserve the native capture sprite | failed | failed | Tái hiện trên base |
| 31 | `e2e/nguyet-nhat.spec.ts:243:1` · Horrorfic still plays its distinct capture and reaches the original held outcome | failed | failed | Tái hiện trên base |
| 32 | `e2e/reinforce-ghost-parity.spec.ts:138:1` · Trợ Quân: chỉ phe chủ thấy Hậu, dấu chờ và vệt nước giả; đối thủ chỉ thấy Tốt | failed | passed | Không tái hiện chênh; pass 3/3 mỗi nhánh |
| 33 | `e2e/weird-motion.spec.ts:4:1` · Weird trượt quân đúng một lần cho mỗi nước và không rung khi ăn | failed | failed | Tái hiện trên base; fail 3/3 mỗi nhánh, lượng mẫu biến đổi |

## P02-R1 · Luồng chạy tích hợp

`node --test supabase/tests/gate01-app-flow.test.cjs` khởi động tiến trình `server/src/main.ts` qua TSX, mở hai Socket.IO client trên loopback, ghép xếp hạng và vào phòng riêng. 19 lượt hợp lệ (10/9) lưu ván hòa để xem lại, không đổi Elo/Wpoint. 20 lượt (10/10) qua restart/outbox, chấm Stockfish depth 18, chốt một ván, cập nhật Elo qua socket, 25 Wpoint mỗi người, đúng hai dòng sổ và không cộng lặp. Client lịch sử thật dựng lại cùng FEN từ SAN trên cả hai ván. Bộ kiểm thử lớp lobby vẫn kiểm tra cả hai ngưỡng ở cả hai đường, hòa theo luật và chơi giao lưu.

Hợp đồng Auth/PostgREST dùng adapter HTTP local với người dùng giả. SQL, RLS lịch sử, process Node, Stockfish và PostgreSQL là thật trong fixture. Đây không phải xác minh backend PostgREST, trình duyệt hay dịch vụ đã triển khai. Báo cáo đầy đủ đi cùng Gate 01-R1.
