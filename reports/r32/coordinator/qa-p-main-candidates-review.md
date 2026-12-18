# WeirdChess · Rà báo cáo web chính và phân công QA P

**19/12/2026 (UTC+7) · Gate 01 BLOCKED · Tiến độ toàn lộ trình 72/100 · D1 0/2**

**Quyết định đề xuất** — Giữ hai hồ sơ xét duyệt độc lập. Ưu tiên D2 Lịch sử nếu đủ xác nhận schema. Kiểm ngay rủi ro đổi tài khoản của F1/F1a song song. Chưa phê duyệt mở PR sản phẩm, merge, deploy hay đưa toàn bộ staging lên web. Giữ nguyên [thang điểm hiện hành](../../public-progress.md), không cộng lại D2.

## Những gì đã thay đổi từ báo cáo 18/12

- Báo cáo dùng [#118](https://github.com/3danhvu-art/co-vua-online/pull/118) tại `1f3d99d` và [bàn giao QA O](qa-o-guest-118-handoff.md) tại `44c5bfd`. Các mốc này phù hợp để kiểm lại kết quả lịch sử. [#119](https://github.com/3danhvu-art/co-vua-online/pull/119) đã gỡ bản thử công khai theo duyệt của chủ dự án, [triển khai thành công](https://github.com/3danhvu-art/co-vua-online/actions/runs/50341764385). [#120](https://github.com/3danhvu-art/co-vua-online/pull/120) thêm hộp thoại chi tiết Hướng dẫn. [CI](https://github.com/3danhvu-art/co-vua-online/actions/runs/50364477810) và [Cloudflare](https://github.com/3danhvu-art/co-vua-online/actions/runs/50365232509) đều đạt. Mốc kiểm mới là [main 4213100](https://github.com/3danhvu-art/co-vua-online/commit/4213100d46a2c91ea1e4d76e1318ee072ba91161).
- Quan sát trực tiếp trên Cloudflare bằng Chrome, giao diện en-US, không đăng nhập hay gửi biểu mẫu. Mở `/beta-khach/` cuối cùng về `/`. Sảnh `/guest` có lối vào `/bot` và `/local`, đã mở được hai màn hình chọn. Ở `/guide`, Jump trong bản nhanh, Cool Down và Ice Wall trong bản đầy đủ đều mở, đóng bằng Escape và trả tiêu điểm về đúng nút. Dùng sảnh khách chính khi giới thiệu cho tester. Không khôi phục gói #118.
- Chưa kiểm lại toàn bộ 8 màn hình × 2 tên miền, 6 ngôn ngữ, điện thoại thật hay kết quả 9/10 Chromium cục bộ. Chưa xác nhận bản đang phục vụ trên Cloud Run. 11 ca trình duyệt CI dùng [bộ lọc @pr-smoke](https://github.com/3danhvu-art/co-vua-online/blob/4213100d46a2c91ea1e4d76e1318ee072ba91161/.github/workflows/pr-checks.yml), không bao phủ toàn bộ kiểm thử Hướng dẫn và chuyển động Weird.

## Kiểm lại hai bản sửa

Khớp 8/8 Git blob. Dựng riêng từng cây từ hai mốc, dùng `git apply --check --index` trước từng patch rồi `git apply --index` và `git write-tree`. Dưới đây là mã cây, dùng để so khớp nội dung. Không dùng chúng làm mã commit để checkout.

| Nền và phạm vi | Git tree | Build Web | Vitest tập trung | Vitest toàn Web |
| --- | --- | --- | --- | --- |
| #118 + D2 | `9221e0e8aa5715275c013b095d01b5741ced615c` | Đạt | 11/11 | 1.092/1.092 |
| #118 + F1/F1a + test G | `61fc427c40b1e901ba4b27966262ae777a879954` | Đạt | 85/85 | 1.105/1.105 |
| #120 gốc | `3b5ef698d9e07f53ffaebe1e836989c1bb64c928` | Đạt | — | 1.087/1.087 |
| #120 + D2 | `1881ddb9010ba55fa9bc083e08b589602a8de653` | Đạt | 11/11 | 1.092/1.092 |
| #120 + F1/F1a + test G | `878199a9e00e860bbc7dd23a552fb7eee5580b7f` | Đạt | 85/85 | 1.105/1.105 |
| #120 + D2 rồi F1/F1a + test G, chỉ mô phỏng thứ tự | `c2c34abce50c170b444805fbddfd680a4864f54a` | Đạt | 96/96 | Chưa chạy |

Nguồn patch được ghim tại `44c5bfd4eee678dc72c8ff68023de2a7cd399f11`. Áp theo thứ tự dưới đây, bắt đầu mỗi ứng viên từ `4213100d46a2c91ea1e4d76e1318ee072ba91161`.

1. **D2** — [Thư mục D2](https://github.com/3danhvu-art/co-vua-online/tree/44c5bfd4eee678dc72c8ff68023de2a7cd399f11/reports/r32/web/20261218T054414Z-web-qa-c/d2-projection), `d2-history-projection-web.patch` rồi `d2-history-projection-test-only.patch`.
2. **F1/F1a** — [F1](https://github.com/3danhvu-art/co-vua-online/tree/44c5bfd4eee678dc72c8ff68023de2a7cd399f11/reports/r32/web/20261218T073229Z-web-qa-f/early), `web-f1-learning-scope.patch` rồi `web-f1-learning-scope-test-only.patch`. Tiếp [F1a](https://github.com/3danhvu-art/co-vua-online/tree/44c5bfd4eee678dc72c8ff68023de2a7cd399f11/reports/r32/web/20261218T073229Z-web-qa-f/final/f1a-auth-shell), `web-f1a-auth-shell.patch` rồi `web-f1a-auth-shell-test-only.patch`. Cuối cùng [G1](https://github.com/3danhvu-art/co-vua-online/tree/44c5bfd4eee678dc72c8ff68023de2a7cd399f11/reports/r32/web/20261218T085336Z-web-qa-g/web-g1) `web-g1-owned-fixture-test-only.patch` và [G2](https://github.com/3danhvu-art/co-vua-online/tree/44c5bfd4eee678dc72c8ff68023de2a7cd399f11/reports/r32/web/20261218T085336Z-web-qa-g/web-g2) `web-g2-learning-surfaces-test-only.patch`.

Node 22.24.0, CI, không đặt biến dịch vụ. Lượt cài ngoại tuyến mới thiếu gói trong cache nên dùng lại bản cài theo cùng lockfile đã so khớp. Chạy `npm run build -w web`, `npm test -w web -- --maxWorkers=2` và lọc riêng `src/history` hoặc 6 tệp App, learningScope, learningAuthScope, learningSurfaceGuards, EventsHub, LobbyShowcaseStrip. Số tập trung nằm trong bộ đầy đủ.

Trên #120, Server 92/92 và Shared 411/411 với 2 worker. Lượt Shared đầu thiếu fixture do checkout chọn lọc, đã lấy lại thư mục fixture từ đúng commit và chạy lại. Ca 40 ván trên #118 khi chạy riêng đạt khoảng 63 giây với giới hạn gốc 120 giây. Giữ nguyên lần timeout 410/411 trong báo cáo trước.

## Các điều kiện còn thiếu trước khi trình duyệt

**D2 Lịch sử.** Thay dấu sao bằng 13 cột và giữ hai liên kết tên hồ sơ. [Bản gốc](https://github.com/3danhvu-art/co-vua-online/blob/4213100d46a2c91ea1e4d76e1318ee072ba91161/web/src/history/games.ts#L57-L65) xử lý được giá trị thiếu trong hàng đã trả về. Truy vấn mới vẫn có thể lỗi nếu schema không có `rated`, `integrity_reason`, `time_control` hoặc PostgREST không thấy quan hệ tương ứng. Khai báo kiểu TypeScript không xác nhận schema. [Lượt App 17/17](../phase-b/20261218T061010Z-app-cli-qa-d/app-d2/verification.md) dùng cây `b585522`. Cần kết quả riêng trên `1881ddb` và xác nhận tương thích của schema đích.

**F1/F1a tiến độ học.** [App](https://github.com/3danhvu-art/co-vua-online/blob/4213100d46a2c91ea1e4d76e1318ee072ba91161/web/src/App.tsx#L73-L81) gọi [đồng bộ khi đăng nhập](https://github.com/3danhvu-art/co-vua-online/blob/4213100d46a2c91ea1e4d76e1318ee072ba91161/web/src/lib/supabaseProgress.ts#L107-L129). Hai phép đối chứng bổ sung dùng dữ liệu trong bộ nhớ, tách khỏi số ca ở bảng.

- Trên #120 gốc, mô phỏng lần lượt A chỉ có bài Tốt và B chỉ có bài Khai cuộc Ý, dùng chung kho. A không tạo yêu cầu ghi. Khi đến B, hàm gọi upsert giả cho B với cả hai bài. Cho B dùng kho trống thì không có lần ghi. Đây là rủi ro ở mã hiện tại. Chưa quan sát ghi vào DB thật.
- Trên `878199a`, dựng lại kho cũ chứa bài của A. Dùng provider và dịch vụ giả của bộ F1, A → khách → B → khách → A. Mỗi kho tài khoản giữ đúng một bài, kho cũ nguyên vẹn, không ghi lên dịch vụ giả lúc đăng nhập. Chưa kiểm hai phiên bản chạy đồng thời. [Lượt App 16/16 + 7/7](../phase-b/20261218T085332Z-app-cli-qa-g/report.md) dùng cây `049c119` và DB34. Phải kiểm riêng tab cũ và quy trình quay lui trước triển khai. Không tự gán dữ liệu cũ cho tài khoản, xóa kho cũ hoặc coi việc quay lại mã cũ là an toàn.

**Phát hành.** [Workflow Cloudflare](https://github.com/3danhvu-art/co-vua-online/blob/4213100d46a2c91ea1e4d76e1318ee072ba91161/.github/workflows/deploy-web.yml#L3-L13) tự chạy khi đẩy thay đổi `web/**` lên `main`. Cần duyệt phát hành trước merge. Nếu D2 lên trước, ghim lại nền thật, dựng và kiểm lại F1/F1a. Sau mỗi đợt được duyệt, ghi riêng phiên bản thực tế của từng frontend, kết quả kiểm sau triển khai và phương án quay lui. Không suy ra Cloud Run từ Cloudflare.

## Chốt QA O

Đối chiếu tại [0e4f1ea](https://github.com/3danhvu-art/co-vua-online/commit/0e4f1ea6e33ce1dae962ddd983780578e47af341), khớp 43/43 SHA-256 trong 3 danh sách của [Web sớm](../web/20261218T162218Z-web-qa-o/early/report.md), [Web cuối](../web/20261218T162218Z-web-qa-o/final/report.md) và [App](../phase-b/20261218T161808Z-app-cli-qa-o/report.md).

- Hai nhóm cùng ghi nhận thiếu nguồn runtime được phép xác minh đúng chủ, phiên, ngữ cảnh và quyền hiện hành tại thời điểm thực thi. REC-06 giữ đạt ở QA, REC-09 FAIL, APP-N2 thật BLOCKED. Chưa duyệt thay Auth, quyền, schema, cổng xác minh, gửi lại lệnh hoặc kiểm đổi mật khẩu. Kiểm tiến độ với tài khoản giả đăng nhập thông thường là luồng riêng.
- Với #118, Web ghi 80/84 nhóm đạt, 4 lỗi xoay bàn sớm. App đạt các mẫu độc lập đã kiểm. Giữ nguyên bốn lỗi lịch sử, xác minh lại trên đường chơi chung còn tồn tại. GCP chỉ có kế hoạch ngoại tuyến. Không mở Cloud, W05/W06, PR2 #107 hay P04. W04-W01 còn mở. Tin cũ sau chặn, Shop, ví, hòm, Online, xếp hạng và worker chưa thuộc đợt này.

## QA P · AI Web

1. Dựng hai cây #120 riêng theo bảng. Kiểm D2 trên dữ liệu giả trước/sau, 50 ván, hai màu, Elo, loại ván, hồ sơ thiếu, thời gian và phát lại. Phân biệt lỗi truy vấn với danh sách rỗng. Với F1/F1a kiểm đổi chủ, đăng xuất, phản hồi muộn, ngoại tuyến, tải lại, giữ form và các màn hình dùng tiến độ. Đối chiếu Hướng dẫn #120 và sảnh khách chính.
2. Trên bản cục bộ #120, tái kiểm xoay bàn ngay và sau khi ổn định ở `/local/classic`. Tách khỏi lỗi [Weird motion](https://github.com/3danhvu-art/co-vua-online/blob/4213100d46a2c91ea1e4d76e1318ee072ba91161/web/e2e/weird-motion.spec.ts). Với Weird, ghi tên hiệu ứng, đích, bàn, nước, số lần dựng lại và số nước thật. Bộ đếm hiện thu mọi hiệu ứng `wcb-` trong tài liệu. Giữ kỳ vọng gốc, dùng thư mục trace riêng mỗi lượt, phân biệt lỗi bộ đo với dư hiệu ứng hoặc dư nước. Chỉ gửi bản vá đề xuất riêng nếu tái hiện và xác định được nguyên nhân.
3. Đề xuất cách xử lý tab cũ và thông báo tiến độ chưa đồng bộ khi quay lui. Ghi rõ cách giữ dữ liệu chưa xác định chủ. Không tự đưa sửa đổi vào cây cần kiểm.

## QA P · AI App/CLI

1. Dựng độc lập đúng hai cây #120. Dùng dịch vụ Docker QA cô lập đã được phép, dữ liệu giả, lưu phiên bản Auth, PostgREST, DB và mã cây. Với D2, kiểm 13 cột, hai quan hệ, quyền đọc thực tế, lịch sử trước/sau và replay của hai bên, thêm C ngoài ván và khách làm đối chứng. Giữ RLS nguyên trạng. Ghi riêng tình trạng xác nhận schema đích từ hồ sơ đã được phép. Nếu thiếu, giữ BLOCKED cho đích và tiếp tục phần QA độc lập.
2. Với F1/F1a, ưu tiên đối chứng kho chung cũ trên nền gốc rồi bản sửa. Kiểm A → đăng xuất → B → tải lại → A, hai tab cùng bản và cũ/mới, đọc/ghi muộn, ngoại tuyến, mở lại bản cũ, một thao tác học hợp lệ. Ghi UI, số lần gửi, hàng trước/sau theo chủ giả. Tách lần thử ghi bị từ chối khỏi lần ghi đã lưu. Cách ly và khởi tạo lại dữ liệu giả giữa các nhánh đối chứng. Nếu có trộn chủ, giữ FAIL và dừng nhánh ghi đó.
3. Nêu phương án quay lui có kiểm chứng và phần thiếu để xác nhận schema đích. Không chạy lại APP-N2 thật, không thay đổi quyền hay dùng tài khoản người chơi.

## Quy tắc chung

Kiểm HEAD trước khi bắt đầu và khi bàn giao. Nếu lệch mốc, ghi riêng thay đổi và dựng lại những cây bị ảnh hưởng. Hai bên chốt kết quả độc lập trước khi đối chiếu. Chỉ làm cục bộ và ở QA cô lập với dữ liệu giả. Không thao tác production, thay hạ tầng, mở PR sản phẩm, merge hay deploy. Không tạo lại bản khách #118.

Chỉ thêm bằng chứng đã lọc vào `reports/gate01` tại `reports/r32/web/<UTC>-web-qa-p/` hoặc `reports/r32/phase-b/<UTC>-app-cli-qa-p/`. Kèm `report.md`, ma trận, cách tái lập, phiên bản, giới hạn, `SHA256SUMS`. Phân biệt mô phỏng, dịch vụ QA, FAIL, BLOCKED và NOT RUN. Không đưa khóa, phiên, dữ liệu cá nhân hay log thô vào repo. Commit `[skip ci]`, không ghi đè, đọc lại SHA rồi gửi link, quyết định đề xuất riêng cho từng ứng viên và điều kiện còn thiếu.
