# Gate 01 · Giao diện biên nhận mở hòm H01–H06

**Đề xuất riêng, chưa tích hợp. Gate 01 BLOCKED.** [Phiếu điều phối](https://github.com/3danhvu-art/co-vua-online/blob/eddfee297aee32e79d60e2bf51281bf4c0272c05/reports/r32/coordinator/db30-independent-review.md). Không sửa Q01–Q04, không đổi layout #112, không chạy lại lỗi trên ứng dụng cũ.

## Định danh

- Gốc Web [#112](https://github.com/3danhvu-art/co-vua-online/commit/19967977a38fafa9b2faffea4bf867ac34eb0462), tree `e0eeb2c09c0898e105c814933f465fcff9acd799`.
- [Patch Web](chest-receipt-web.patch) `5f7539eca8aa40ca63da09a845ec90e99e7154236b1e5c7c5d8f8019e854a15a`. [Kiểm apply từ bản gốc](web-apply-check.txt) dựng đúng tree `79b36a6d4847283786434a05d2cd00b4de270fe9`, 11 tệp Web. Tách riêng patch SQL; byte migration DB31 đối chiếu SHA-256 `82d070b20c2ed8401da0a9586caf8d301b496d2fca4364baac7fa73d918d16b7`, Git blob `02a9132a35da20921395ac80c9230d3505a08f95`.
- Hợp đồng bản thử: RPC ghi `open_chest_with_receipt(p_chest_id,p_request_id,p_expected_owner)` với kiểm `auth.uid()` khớp tài khoản; RPC đọc `get_chest_receipt(p_request_id)`. Kết quả `committed` có biên nhận; `legacy` chỉ có tiền đã trừ/hoàn; `unknown` chưa đủ kết luận. Không thay thế RPC cũ nếu V2 không hoạt động.

## Hành vi và giới hạn

Trước khi gửi lần mở mới đã xác nhận, trình duyệt lưu đúng ID/SKU dưới khóa riêng theo tài khoản. Web Locks chỉ giữ trong lúc kiểm/lưu ý định, không giữ trong lúc gọi mạng. Tab có hộp xác nhận cũ không ghi đè ID mới; sự kiện lưu trữ ở tab khác chỉ tra biên nhận. Không có Web Locks hoặc không ghi được storage thì không gửi yêu cầu mua. Cách này chỉ điều phối các tab chung origin và profile trình duyệt; không gộp hai ý định được tạo độc lập trên hai thiết bị hoặc origin. Cùng ID vẫn được server bảo vệ riêng.

Khi phản hồi thiếu, không liên lạc được, không đọc được hoặc không thấy biên nhận, UI giữ trạng thái đối soát. Tải lại hoặc bấm Kiểm tra lại chỉ đọc. Chỉ hai lỗi nghiệp vụ PostgreSQL đã biết (`P0001` thiếu tiền / `P0002` không còn bán, đúng thông báo từ lần ghi V2) xác nhận không có ghi để giải phóng ID khớp. Không dùng timeout, lỗi quyền hay dữ liệu trống để suy ra rollback. Nếu mất mạng trước khi ghi và không có xác nhận cuối, ID vẫn chờ; bản thử không tự hủy hoặc tự phát sinh ID mới.

Biên nhận hiện khoản trừ/hoàn và món thực nhận; dòng cũ không đoán món. Ví, sổ và kho tải từ nguồn hiện tại; không dùng `balanceAfter` lịch sử để đè số dư mới. Với lần mở mới, người chơi xác nhận riêng. Không lưu số tiền, receipt hoặc token trong localStorage. Giữ các bản dịch vi, en-US (en-GB kế thừa), de, zh-CN, zh-TW.

## Đã kiểm

[Ma trận](web-matrix.tsv) · [Log rút gọn](web-verification.txt). TypeScript/preflight/Vite build trả 0. Vitest chạy với mạng chỉ loopback: **111/111 tệp, 1.092/1.092 ca**, gồm 9 ca H trong component Shop với Supabase mock. Đây là bằng chứng UI/mô phỏng, không xác nhận PostgreSQL hoặc PostgREST thật; dùng báo cáo SQL và Chromium độc lập riêng. Cảnh báo Vite về kích thước chunk và giới hạn media của jsdom không làm ca fail.

Chỉ dùng trên bản sao. Khi quay lại bản cũ phải giữ biên nhận và sổ đã commit, đóng mở hòm mới cho đến khi đường đối soát tương thích còn dùng được; không xóa trạng thái người chơi, không đảo ghi ví. Chưa duyệt deploy, W05, P04 hay hai lỗi giá/hòm lịch sử dựa trên kết quả mô phỏng.
