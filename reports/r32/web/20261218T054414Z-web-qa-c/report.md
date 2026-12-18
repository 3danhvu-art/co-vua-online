# WeirdChess · QA 18-12-2026 C · AI Web

**Gate 01 BLOCKED · 70/100.** Không cộng điểm D2 hay E2, không tự duyệt Gate. Đầu vào là [phân công QA C và quy tắc chặn của chủ dự án](https://github.com/3danhvu-art/co-vua-online/blob/4be0b51d8758abff82efe548fafcc9bdf9e7ae71/reports/public-progress.md#qa-18-12-2026-c). Hai bản đề xuất được kiểm trên hai cây độc lập; chưa ghép chúng.

## WEB-C1 · Giữ điều khoản khi kiểm lại chế độ Shop

[Báo cáo và các lượt kiểm](web-c1/checkpoint.md) · [Patch đề xuất](web-c1/shop-terms-retention.patch) · [Patch test riêng](web-c1/shop-terms-retention-tests.patch).

Cây 5fa26051 tái hiện **4/4 ca mất trạng thái mở và focus** trong Chromium với RPC giả lập, ở 390×844 tiếng Việt và 320×640 tiếng Đức. Trên cây thử ee62e095, **9/9 ca Chromium** và **4/4 component** đạt. Cùng chủ, cùng báo giá còn hiệu lực và cùng phiên chế độ thì giữ điều khoản ở vị trí cũ, nhưng **nút mua vẫn khóa trong lúc kiểm lại**. Các ca đổi điều khoản/phiên chế độ, hết hạn, không rõ trạng thái, đổi tài khoản hoặc tạm dừng rồi mở lại không dùng lại báo giá cũ để mua. Không có lệnh mua, ghi hoặc thay đổi ví ở các ca Chromium.

Build và Shop **59/59** đạt. Toàn bộ Web **1.130/1.131, exit 1** do timeout ở test tài nguyên pixel-art không đổi. Giữ FAIL đó cùng kết quả kiểm riêng **4/4** trên cả hai cây; không chốt nguyên nhân và không xem bộ đầy đủ là PASS. Các FAIL QA B và App còn nguyên. Không suy ra thiết bị thật, API thật hoặc nguyên nhân lần FAIL Windows.

## D2 · Giảm dữ liệu Web yêu cầu cho lịch sử, Review và replay

[Patch Web, patch test riêng và kết quả](d2-projection/report.md). Trên cây DB34 Web gốc 9488e602, đề xuất thay truy vấn toàn hàng bằng **13 cột cần cho lịch sử/replay và hai phép nối chỉ lấy tên hiển thị**. Không hỏi metadata luồng worker hoặc quyết toán. [Kế hoạch thu hẹp quyền DB](d2-projection/db-narrowing-plan.md) chỉ là tài liệu; patch Web **không** thu quyền DB đang rộng hơn.

Cây thử b585522f đạt **27/27 History/Review** và build, gồm cả hai màu, ván cũ/mới, SAN và dữ liệu có thể thiếu. Đối chứng âm trên gốc **4/5**, thất bại đúng vì truy vấn còn wildcard. Toàn bộ Web cây cuối **1.123/1.124, exit 1** với assertion Shop về đóng hộp khi pause; không sửa assertion và không kết luận nguyên nhân. Giữ các log nháp và tách kết quả của từng cây. Dùng mock/component, không thay cho PostgREST thật.

## D2 · Đối chiếu quy tắc chặn

[Rà mã và ma trận](blocking/checkpoint.md): tầng dịch vụ có kiểm chặn hai chiều cho tìm người chơi, liên lạc mới và mời mới; lời mời đang chờ được hủy. **Khoảng trống ở Web:** DB vẫn giữ tin cũ cho hai người tham gia, nhưng luồng chat hiện dựa vào quan hệ bạn; sau chặn không thấy lối mở lại hội thoại cũ chỉ đọc. Replay vẫn dựa trên người trong ván, không dựa trên trạng thái bạn bè. Không suy ra lộ dữ liệu cho người ngoài, cũng không kết luận nghiệm thu quy tắc chặn chỉ từ SQL.

App cần bằng chứng cùng một cặp A–B có tin/ván trước và sau chặn, C làm đối chứng. Các cửa Realtime, UI đang mở và tình huống đồng thời **NOT RUN** ở nhánh Web này. Không đổi hành vi Social trong lượt này.

## Bàn giao

Chỉ thêm báo cáo, hai cặp patch dạng tệp và bằng chứng đã lọc; dùng `sha256sum -c SHA256SUMS` để kiểm. Không sửa nhánh sản phẩm, SQL, candidate hoặc báo cáo cũ. Không tạo DB35, mở PR, merge, deploy, chạm production, đổi Render hoặc chuyển W05/W06/PR2/P04.
