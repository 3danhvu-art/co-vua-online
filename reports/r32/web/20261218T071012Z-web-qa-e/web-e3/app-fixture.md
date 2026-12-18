# WEB-E3 · Dựng lại fixture và đối chiếu trên App sau khi được phân công

Chỉ thực hiện trên một clone QA dùng một lần với người/tài sản giả; không trỏ browser hoặc SQL vào đích thật, không chạy migration ở nơi khác. Cây SQL ghim `80a38eae8251ca3435fd6af0d0e383e0adc9836c`; dùng [cấu thành WEB-01](https://github.com/3danhvu-art/co-vua-online/blob/752229e200abb0f86fe38316bae14eeb75e5ed07/reports/r32/web/20261218T015347Z-overnight-web/web-01/checkpoint.md) và [manifest 34 tệp](db34.sha256). Không thay vào mã nguồn hay rút thời hạn. Cây Web cho lần kiểm độc lập do phân công App chỉ định; cặp QA D trước đó dùng `ee62e09515a504e26c1ea681a9da364629c75223`, không tự ghép cây khác.

1. Chuẩn bị một người dùng giả có ví **60.000**, chưa có món của bộ. Chọn một bộ thực sự đang bán có đủ bốn phần chưa sở hữu. Minimalist là mẫu đã chạy; nếu kệ khác thì ghi SKU/giá quan sát thật, không thay rotation để ép kết quả. Cần cửa sổ bán đủ dài để lấy và xác nhận báo giá còn hiệu lực. Chuyển chế độ từ mặc định sang `quoted_only` đúng một lần trong setup và chụp revision. Từ đây không đổi mode, revision, chủ hay SKU.
2. Mở điều khoản mua theo UI bình thường, ghi giá, SKU, các mục/quà, khuyến mại, cửa sổ và hạn. Dùng **quản trị viên của clone fixture** thay đúng `price_wp` của một hàng thành phần đang hoạt động, thuộc bộ và chưa sở hữu, tăng **1.000**; không sửa giá thủ công vào payload, không đổi phần/quà, quyền sở hữu, tiền tệ, chính sách, khuyến mại, thời gian hoặc quote đã lưu. Tra giá hiện tại để xác nhận chỉ giá gốc và giá giảm dẫn xuất đổi. Với mẫu Minimalist và 20%, **32.000 → 32.800**.
3. Chỉ nếu UI bình thường vẫn cho thử báo giá đang mở và cả thời hạn lẫn phiên còn đúng, người dùng giả xác nhận giá cũ một lần. Kỳ vọng `quote_changed` không có `purchase_mode_changed`; chụp UI, ví, sổ, kho, kết quả biên nhận. Nếu UI đã vô hiệu hóa trước khi gửi, ghi bằng chứng vô hiệu hóa và đánh dấu phản hồi checkout từ Chrome chưa kiểm, không ép lệnh hoặc tự gửi API thay cho kết quả browser. Nếu không tách được giá khỏi biến khác, ghi NOT RUN với lý do.
4. Lấy báo giá mới qua UI. Đọc/đối soát không được ghi tiền hay cấp đồ. Nếu có ý định còn chờ, dùng đúng luồng xác minh/kết thúc chờ mà App được phép kiểm và ghi riêng mọi dấu hủy; không xóa khóa, bộ nhớ hay trạng thái để đi tiếp. Nếu không thể thao tác hợp lệ, ghi phần còn lại NOT RUN. Khi điều khoản mới đã hiển thị rõ, xác nhận mới bằng thao tác riêng đúng một lần; đối chiếu giá mới, một khoản trừ, quyền lợi như báo giá, một biên nhận và số dư **27.200** với mẫu này. Giữ riêng số RPC đọc, xác nhận cũ/mới và mọi quyết định hủy (nếu có). Không thu khóa, token, định danh hoặc trace thô để công bố.

## Tái lập bằng chứng Web SQL hiện tại

Dùng Node `22.24.0`, deps riêng `embedded-postgres@17.12.0-beta.19` và `@embedded-postgres/linux-x64@17.12.0-beta.19`. Gán `DB34_QA_DIR` là đường dẫn tuyệt đối tới cây đã ghim, `EVENT_TEST_POSTGRES_DEPS` tới prefix dependency, `TMPDIR` là thư mục tạm riêng. Trong Linux chạy:

```sh
unshare --user --map-root-user --net python3 loopback-only.py node --test bundle-price-only.qa.cjs
```

[Harness SQL](bundle-price-only.qa.cjs) tự kiểm đúng manifest và bộ tạo cluster. Cluster mới chỉ bind loopback, tự dừng và dọn thư mục khi xong. Harness chọn bộ đủ điều kiện đang bán, không sửa hạn thời gian hoặc phát lệnh đồng thời để tạo khóa. Lưu mã thoát riêng; TAP phải có dòng chứng cứ `WEB_E3 ... "status":"PASS"`. Nếu không còn bộ hoặc cửa sổ sắp đổi, harness ghi `NOT_RUN` (không coi wrapper exit 0 là PASS). SQL này không kiểm xác thực, gateway, Realtime hay browser.
