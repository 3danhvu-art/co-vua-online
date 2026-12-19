# Kiểm WeirdChess sau merge #126 / #128 — 19/12/2026

## Kết luận theo phạm vi

Đã xác minh bản web thật hoạt động cho khách ở hai đường cờ thường được phép: chung máy và Bot có thể đi nước thực rồi tải lại. Mã giai đoạn 1 và bản sửa tô ô thoát chiếu đã được đưa lên `main` và Cloudflare; **không đồng nghĩa kích hoạt v4 cho người chơi**. Không dùng tài khoản, không chỉnh hay triển khai production. Kết quả cho v4 bên dưới là trên bản sao đúng mã nguồn, không phải một ván v4 trên web công khai.

## Bản đã phát hành

- [#126](https://github.com/3danhvu-art/co-vua-online/pull/126) merge 09:52:06 UTC, SHA `22be9c4199450b433cc1b6978557ddaa4d450776`. Tree `b94d87390134bc433a42d914f866d25f960b9f74` trùng bản QA đã duyệt `808dd8a`. [Build và Cloudflare thành công](https://github.com/3danhvu-art/co-vua-online/actions/runs/50472985043).
- [#128](https://github.com/3danhvu-art/co-vua-online/pull/128) merge 10:11:54 UTC vào SHA `f34b017eda8ad651703d5a5a2c2df3ad43c02df0`, tree `a2fcfc84062c98353e0669508ad8ef332b2de164` và parent thứ nhất là chính merge của #126. [CI trước merge](https://github.com/3danhvu-art/co-vua-online/actions/runs/50474375702): 925 shared + 92 server + 1.123 web = **2.140 Vitest**, **11 Chromium**. [Job triển khai](https://github.com/3danhvu-art/co-vua-online/actions/runs/50474810869) checkout đúng full SHA, build rồi ghi URL `co-vua-online.3danhvu.workers.dev` cùng Worker version `7e31295d-6934-46ef-a414-a70657717221` tại 10:12:31 UTC. Xem [biên nhận máy đọc được](deployment.json). Phiên bản được xác nhận bằng log Wrangler, không lấy từ chuỗi hiển thị trong UI.

## Chrome trên web chính

Bối cảnh trình duyệt khách độc lập, khoảng 10:22–10:23 UTC. [Biên bản các thao tác](live-browser.json).

| Đường đi | Thao tác | Kết quả thực |
|---|---|---|
| Trang chủ → sảnh khách | Kiểm lựa chọn Weird | Sảnh ghi cần đăng nhập để chơi Weird; thẻ Weird ở trang chọn Local/Bot dẫn tới đăng nhập. |
| Chung máy / cờ thường | `1.e4 d5 2.exd5`, tải lại, rồi `…Qxd5` | Tải lại còn Tốt trắng d5, tới lượt Đen; sau khi Hậu bắt, đúng Hậu đen d5 và tới lượt Trắng. Lịch sử bốn nửa nước đúng. |
| Bot / cờ thường | 800 Elo, Trắng, không đồng hồ; e2–e4, chờ Bot rồi tải lại | Máy chuyển “đang nghĩ” → “đến lượt bạn”, đáp c7–c6; sau reload giữ Tốt trắng e4, Tốt đen c6 và hai nửa nước. |

Không đăng nhập production nên **không** kết luận đã test trực tiếp Weird có tài khoản, đấu xếp hạng, quyền thưởng hay dữ liệu server. Không thử trên điện thoại vật lý. [Local](https://github.com/3danhvu-art/co-vua-online/blob/f34b017eda8ad651703d5a5a2c2df3ad43c02df0/web/src/weird/WeirdLocal.tsx#L183) và [Bot](https://github.com/3danhvu-art/co-vua-online/blob/f34b017eda8ad651703d5a5a2c2df3ad43c02df0/web/src/weird/WeirdBot.tsx#L215) của chính SHA đang phát hành vẫn không truyền `ruleset:4` khi tạo ván. Cổng đăng nhập và cờ bật v4 là hai việc khác nhau.

## Kiểm luật v4 riêng trên chính `f34b017`

- [48/48 bảo hộ](protection.json): hai màu, Khiên/Phản Chấn/Break, đòn thường và ngoài tầm; phân biệt đến ô thực khỏi đòn bị đỡ. Con Bạc không tự lộ chỉ vì định ăn.
- [4/4 Tự Tin](lane-boost.json): khi Tốt Con Bạc thực sự ăn tới ô vượt tầm gốc thì lộ, cả khi có buff lẫn không.
- [36/36 ca về Con Bạc và lượt dùng kỹ năng](lane-gambler.json): quan sát từ hai phía, nước trong/ngoài tầm, trạng thái lộ/ẩn, chiếu, hiển thị lối thoát có/không bài. Hai ca có bài, trước đây chỉ API chấp nhận nhưng bộ chọn nước bỏ sót, nay cả hai hiển thị đúng theo đầu ra của engine. Đây chưa phải kiểm tra chạm trên thiết bị thật. [Runner nguồn của ba bộ](https://github.com/3danhvu-art/co-vua-online/tree/83266ac2a459bd0b12271e8aa160f959e6b8c61d/docs/qa/weird-skills/release/checkpoints/pr126-fix-con-bac/evidence).
- [8/8 ca dựng](active-combos.json) trên cùng thế thoát chiếu: hai màu × bốn cấu hình (không hiệu ứng, Sương Mù, mồi nhử, đồng thời cả hai). Ở mỗi ca, chỉ có một nước đi bàn hợp lệ; danh sách đích cho phép chọn nước đó, API đi được và đổi lượt, Con Bạc không lộ cho đối phương. Các effect được dựng trực tiếp, không phải tám ván ngẫu nhiên. [Runner](active-combos.ts): đặt ở gốc checkout `f34b017` rồi chạy bằng `node_modules/.bin/tsx active-combos.ts` sau khi cài dependency.

Các suite trên có fixture trùng nhau, không cộng thành số ván độc lập và không suy ra cân bằng. Chưa kiểm trong đợt này: chơi v4 qua tài khoản trên web, thao tác cảm ứng thực, lưu/phát lại đầy đủ ván v4, hay toàn bộ thẻ/năng lượng/thời tiết giai đoạn sau. Không thay thế các cửa kiểm trước khi bật v4.

## Phụ lục: chạy lại các bộ tự động sau merge

Trên checkout `f34b017eda8ad651703d5a5a2c2df3ad43c02df0`:

| Bộ | Kết quả |
|---|---:|
| `shared/src` (58 tệp) + `shared/training` (1 tệp), chạy riêng | **925/925** (923 + 2) |
| `prototypes/weird-skills` (6 tệp) | **128/128** |
| Web cục bộ: `useWeirdBot.test.tsx` và `hiddenLeaks.test.tsx`, cài lại dependency theo lockfile | **52/52** |

[Log Vitest](postmerge-vitest.log). Các lượt chạy lại này không cộng vào CI trước merge. Hai bài Web là kiểm thử component trên máy, không phải xác nhận Weird đăng nhập, thao tác chạm thật hay v4 đã bật trên web chính.
