# Gate 01 · B3 · Giao diện tạm dừng mua và kiểm phiên bản

**Đề xuất riêng trên bản sao, chưa tích hợp hoặc triển khai.** [Quyết định điều phối](https://github.com/3danhvu-art/co-vua-online/blob/11e08326ec4d1300abac4052861753917640d561/reports/r32/coordinator/shop-pending-review.md). Giữ nguyên sáu patch DB31–33 và candidate R3.2.

## Định danh

- Gốc DB33 Web `8662ad67e54cbf1b47d6d451021e391722724014`; [patch bổ sung](shop-b3-web.patch) SHA-256 `aa9b2e436f2b139e7e5f6d98d4ba47ffdf6da944e11694892e025433b1ed652a`; output `9488e6029a32b4801474292bf529146c6e0e7b11`. [Kiểm apply](apply-check.txt) từ gốc đúng và chỉ thay 11 tệp Web.
- Hợp đồng SQL đối chiếu `20261217060000_shop_purchase_admission.sql`, SHA-256 `d2c980c4c5fae2d503a0acf7adddea612cfcf283a4896455c5fdcac71690a7ce`, blob `f78bc3fa7ce32e85abd1c1a782998ca0690e850d`. Lane SQL quản lý fixture và định danh của patch SQL riêng.

## Hành vi trên Web

`get_shop_purchase_mode` là phép đọc. Phiên bản Web chỉ mở thao tác mua khi server báo `quoted_only`, cấp báo giá và đúng RPC `checkout_shop_quote_v2`. Nếu server báo paused, Web ghi rõ **tạm dừng mua**. Nếu thiếu phiên bản/RPC thì ghi **cần cập nhật**. Nếu chưa xác minh được do mạng hoặc dữ liệu không hợp lệ, chỉ tra cứu; không suy là paused hay có thể mua. Không có đường gọi RPC mua cũ khi thất bại.

Đọc trạng thái khi vào Shop, khi cửa sổ trở lại, định kỳ lúc trang hiện, hoặc bấm kiểm tra. Quan sát được pause hoặc đổi phiên chính sách thì bỏ quote đang mở. Khi mở lại phải lấy quote mới và xác nhận riêng; không tự gửi mua. Kiểm tra UI chỉ hỗ trợ người chơi, không thay bảo vệ trong giao dịch DB. UI dùng revision hợp lệ nếu có để nhận ra thay đổi; thiếu revision riêng lẻ không thay quyết định dựa trên mode/RPC/cờ, và không cấp quyền server. RPC V2 bảo vệ báo giá cũ bằng revision và không trông vào độ mới của trình duyệt.

Nếu RPC từ chối cấp quote vì paused, không tạo ý định mua ở Web. Nếu lệnh mua **đã gửi**, giữ đúng ID khi bị từ chối hoặc mất phản hồi. “Tạm dừng” không đồng nghĩa ID đó đã hủy. Biên nhận đã commit vẫn hiện và ví lấy số dư hiện tại. Lịch sử, đọc biên nhận và kết thúc chờ sau xác nhận riêng vẫn dùng được khi nút mua đóng.

## Tab cũ và quay lui

[Ma trận theo phiên bản](legacy-routes.tsv) dựa trên mã client và hợp đồng SQL DB34, không chạy lại các UI cũ. Tab đang mở không thể nhận giao diện mới ngay tức thì, có thể hiện nút mua, lỗi chung hoặc trạng thái chờ. Đây là lý do phải chặn bằng server. DB32 quote Web và DB33 H04 Web cùng dùng `checkout_shop_quote`, không tách đáng tin bằng URL đó; cả hai chỉ được trả kết quả đã có khi khớp, không được mua mới. Không bật lại `buy_skin`. RPC V2 là ranh giới hợp đồng mua có báo giá, không phải chứng thực một binary/trình duyệt cụ thể.

Lần đầu áp DB34, cần chặn đường nhận ghi cũ và xác nhận các giao dịch DB33 đang chạy đã kết thúc; thay định nghĩa hàm không xác nhận công việc cũ đã dừng. Với DB34, chỉ xác nhận tạm dừng sau khi chuyển chế độ đã commit và khóa điều phối đã đợi xong các giao dịch đã được nhận. Giữ đường tra cứu ở cả hai chế độ. Nếu quay lui frontend khi giữ DB34, ưu tiên giữ paused; frontend cũ có thể không diễn giải được trạng thái mới, nhưng giữ dữ liệu đã commit và không mở lại các đường ghi cũ. Không hạ DB, xóa dấu hủy/biên nhận hoặc coi việc khóa mua là hoàn trả.

## Bằng chứng

[Ma trận](web-matrix.tsv) · [Tóm tắt chạy](web-verification.txt). Dùng dữ liệu giả, RPC giả lập và mạng loopback. Kiểm Chromium độc lập có báo cáo riêng; chưa kiểm tích hợp trình duyệt + GoTrue/PostgREST + DB34 trong lane Web này. Không kết luận đóng B3/W04 hoặc phát hành trên cơ sở bằng chứng mô phỏng. W05, PR2 và P04 vẫn dừng.
