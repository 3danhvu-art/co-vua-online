# Gate 01 · R1 · Kết quả kiểm tra và việc còn chặn

**Trạng thái: BLOCKED cho phát hành.** Nhánh `security/hardening`, tiếp nối `55e2d75e9cab29e7200fc1beeba1027b312736ea`. Không phát hành, không sửa main hoặc cấu hình hạ tầng, không chạy P04. Mọi thử nghiệm dùng tài khoản giả, loopback và cơ sở dữ liệu tạm.

- [P01-R1: đối soát lịch sử](gate01-r1-reconciliation.md). Hai tệp chuyển timestamp giữ nguyên từng byte. Có bản đồ quyết định cho từng cặp và tiêu chí nghiệm thu storage/Stockfish; chưa truy cập lịch sử Supabase hay xác nhận một persistent disk trên đích.
- [P02-R1: 33 ca browser và luồng ứng dụng](gate01-r1-browser.md). 10/9 không hưởng Elo/Wpoint nhưng vẫn có ván/SAN/replay; 10/10 đủ điều kiện xét, không trả trước khi chấm. Kiểm tra từ tiến trình app và Socket.IO thật qua PostgreSQL, một adapter HTTP cục bộ, Stockfish thật và client xem lịch sử.
- P03-R1: bổ sung bằng chứng và thay đổi nhỏ có kiểm thử cho SQL assertion, worker và outbox. Giữ nguyên luật xếp hạng và cơ chế duyệt độc lập.

| Mục | Kết quả cục bộ | Giới hạn |
|---|---|---|
| SEC-017 | Hai assert thiếu Wpoint bắt đúng `P0001` và nội dung lỗi; assert nằm ngoài handler. So sánh null-safe, xác nhận ví/sổ không đổi khi từ chối và vẫn kiểm tra mua thành công. | Đây là sửa bộ kiểm thử SQL, không sửa nghiệp vụ shop ở production. |
| SEC-018 | Kiểm tra bắt tay UCI có giới hạn trước khi nhận việc, hủy phân tích khi worker dừng hoặc mất lease, gia hạn lease bằng giờ của DB qua RPC chỉ cho service_role. Local Stockfish 19 lite WASM chấm 14 vị trí ở depth 18; không trả trước hoặc trả lặp. | Binary local khác binary sẽ triển khai. Adapter chạy SQL/RLS thật, không phải hosted PostgREST. Thiếu executable giữ pending; các lỗi chấm theo từng ván vẫn đi hàng đợi thử lại/duyệt theo chính sách cũ. |
| SEC-019 | Sync thư mục cha đã cấp sẵn và thư mục spool; phân loại tệp ghi dở/tệp sai vào `.held-*`, giữ nguyên bằng chứng, không gửi payload hỏng qua RPC, không ghi token. Thử ngắt tiến trình, khởi động lại PostgreSQL và mất response sau commit; cùng ID phục hồi, ván/Elo/ví/sổ nhất quán. | Process restart trên volume cục bộ không chứng minh mount sản phẩm bền qua thay instance/mất điện. Cần storage POSIX, một tiến trình mỗi thư mục, cảnh báo backlog và quy trình xử lý file held. |
| SEC-020 | Đánh giá, không thay đổi chính sách: server xét kết thúc ván theo thời điểm do server biết, nhưng payload chưa mang thời điểm đó; `finished_at` và cửa sổ 10/30 phút ở DB dựa vào thời điểm nhận bản ghi. Outbox giữ lâu hoặc hồi phục không theo thứ tự có thể dịch cửa sổ và thứ tự history. Giới hạn Wpoint theo ngày là giờ ghi sổ (VN), là khái niệm riêng. | Đề xuất lưu riêng giờ kết thúc do server xác định, giờ DB nhận, giờ settlement. Cần chốt cách xử lý ván đến trễ/không theo thứ tự, tổ hợp restart và ranh giới nửa đêm; không tự áp dụng hồi tố hay thay luật hiện tại. |
| SEC-021 | Chỉ đề xuất. Mô tả gốc của mục này chưa xác minh độc lập; một khoảng trống nhìn thấy là trạng thái Elo/Wpoint ở kết quả/xem lại qua reconnect. Đề xuất dùng nhãn trung tính “Đang chờ xử lý”, “Không đủ điều kiện”, “Đã chốt”, “Cần đối chiếu”, “Không ghi thưởng”, tách biệt kết quả ván, không công khai cờ kiểm tra nội bộ hay danh tính. | Không sửa UI, API công khai hoặc luật. Cần xác nhận mô tả mục và thiết kế trước gói sau. |

## Kiểm thử và vận hành

- Cài dependencies bằng lockfile, Node 22. Dùng `node --test supabase/tests/*.test.cjs` với các đường dẫn fixture cục bộ như [baseline](gate01-baseline.md). Bài tích hợp gọi entrypoint của máy chủ bằng `BIND_HOST=127.0.0.1` và cổng ngẫu nhiên, không dùng .env hay khóa thật. `BIND_HOST` là tùy chọn, không đổi hành vi bind mặc định.
- Việc chạy thử dừng trước triển khai. Không tự áp dụng migration mới hoặc đồng bộ lịch sử cũ. Khi có môi trường thử riêng được phê duyệt, dùng đúng server/schema, đúng một worker flow, một mount giữ ổn định và xác nhận Stockfish sẵn sàng. Không dùng bản cũ và bản mới cùng schema trong lúc thử chuyển đổi.
- File giữ lại không có cơ chế tự trả. Người vận hành đối chiếu ID và trạng thái ván/giao dịch trước khi quyết định phục hồi; không sửa file sản phẩm khi process đang ghi. Khôi phục liên quan sổ tiền hoặc dữ liệu thực cần phê duyệt độc lập.
- Còn phải có biên bản lịch sử migration đích, mount/executable đã xác nhận và E2E xanh trên cấu hình chạy được duyệt. Không mở khoá Gate bằng lựa chọn bỏ qua test hoặc bằng kết quả CI của nhánh khác.
