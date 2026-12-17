# Gate 01 · Báo giá Shop Q01–Q04 · Gói Web thử riêng

**Chưa tích hợp. Gate 01 BLOCKED.** [Quyết định điều phối](https://github.com/3danhvu-art/co-vua-online/blob/4182b854a8b02edf5a08a9ab9ccc5fb2adca776e/reports/r32/coordinator/chest-receipt-review.md). Không chỉnh patch biên nhận đã công bố, không mở PR, không deploy.

## Định danh

- Gốc thử Web là tree `79b36a6d4847283786434a05d2cd00b4de270fe9` từ [#112](https://github.com/3danhvu-art/co-vua-online/commit/19967977a38fafa9b2faffea4bf867ac34eb0462) + [patch biên nhận DB31](https://github.com/3danhvu-art/co-vua-online/blob/2be694bf4eadf382ac6880a1be16e091bccc6929/reports/r32/web/20261217T152619Z-web-chest-receipt/web/chest-receipt-web.patch).
- [Patch bổ sung](shop-quote-web.patch) SHA-256 `2c84893d7f5d080a6ddd92a6b8381b752ce2e8c00e9398090347126e12d4e628`, dựng đúng tree `31dce51c085c834af462dfbcf3b3bcc23169a034`. [Kiểm apply](apply-check.txt) áp thành công ở gốc trên và chỉ đổi chín tệp Web.
- Hợp đồng DB32 đối chiếu migration `20261217040000_shop_checkout_quotes.sql`, SHA-256 `5a144dbddf0740f0f1d70e706271d6149c4d4aa36cb843afa818b0a7f4ab301c`, blob `f6dac7dc8c955bebb3e53562ae8c6ab852a7f15a`. Test component dùng hợp đồng đó qua mock, không chạy trình duyệt xuyên qua DB32 thật trong lane Web này.

## Hành vi đề xuất

Hộp xác nhận lấy báo giá từ server; không dùng ảnh chụp giá hoặc tỷ lệ trên thẻ kệ để mua. Hiện giá, ưu đãi, danh sách món và quà, hạn sử dụng. Hòm hiện tỷ lệ, danh sách skin/phần có thể nhận, phần đã có và **số Wpoint hoàn chính xác** khi trùng. Lấy báo giá có thể lưu metadata báo giá trên server, nhưng không mua, không trừ và không cấp vật phẩm.

Sau `quote_changed` hoặc `quote_expired`, UI chỉ lấy báo giá khác để người chơi đọc và **xác nhận lại bằng lần bấm riêng**; không tự gửi mua. Hết hạn tại trình duyệt chỉ là chặn sớm, DB vẫn quyết định theo đồng hồ và điều khoản tại lúc ghi. Nếu không bán hay thiếu RPC, UI không chuyển sang hàm mua cũ.

Trình duyệt lưu ID báo giá đã chấp nhận làm ID yêu cầu dưới khóa tài khoản, dùng Web Locks khi xét và lưu. Hai tab thông thường cùng origin/profile với cùng ý định chỉ gửi một yêu cầu ở tầng ứng dụng. Thiếu khóa/lưu trữ thì không gửi. Không gộp hai ý định độc lập từ khác origin/thiết bị. Mất phản hồi không phải đã hủy: hòm tiếp tục tra biên nhận H; bộ/món tra RPC biên nhận mới theo cùng mã. Không tự gửi lại sau timeout/reload. Đọc số dư hiện tại độc lập với số dư lịch sử trong biên nhận.

## Vòng đời, tương thích và quay lui

- **Unknown lâu:** chỉ đọc cùng ý định. Không xóa theo giờ, không tự mở thêm. Quyết định terminal “không ghi” cần tín hiệu có thẩm quyền cho đúng mã, hoặc quy trình đối soát riêng. Kiểm hỗ trợ người chơi trước mở rộng.
- **Không có Web Locks:** vẫn đọc/đối soát, không mở mua trên trình duyệt đó. Chỉ mở rộng khi có cơ chế dự trữ nguyên tử tương đương và được kiểm lại, không dùng localStorage so/ghi không khóa.
- **Biên nhận:** chưa đặt TTL xóa. Cần chính sách theo chủ tài khoản, đủ thời gian đối soát/khiếu nại, và vẫn giữ bằng chứng chống ghi lặp; chỉ đọc có quyền. Dữ liệu cũ chỉ có sổ không dựng lại phần thưởng. Không nới quyền bảng và không đảo giao dịch khi quay lui.
- **Đường cũ vẫn có thể ghi theo hợp đồng cũ.** Không được công bố mọi đường Shop đều kiểm quote chỉ từ gói Web này. Khi quay lui Web phải giữ DB và đường đọc biên nhận hoạt động; nếu không bảo đảm quote và đối soát đồng thời, giữ mua hàng đóng. Không gắn B2/B3 PASS hoặc mở W05/P04.

## Kiểm thử và giới hạn

[Xem ma trận Web](web-matrix.tsv) và [tóm tắt chạy](web-verification.txt). H01–H06 kế thừa đều được kiểm lại qua mô phỏng Web; hành vi nguyên tử, quyền DB và khả năng nâng cấp cần bằng chứng SQL độc lập. Chromium mock (báo cáo riêng) không thay kiểm thử Chrome + GoTrue + PostgREST + DB32. Các lần chạy khác tree được tách rõ; không bỏ kết quả FAIL của lượt đầu.
