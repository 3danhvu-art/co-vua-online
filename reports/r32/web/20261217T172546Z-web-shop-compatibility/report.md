# Gate 01 · B3: ngừng mua và chỉ mở lại đường có báo giá

**Gate 01 BLOCKED.** Bản thử riêng để điều phối rà soát; không phê duyệt phát hành. Giữ nguyên sáu patch DB31–DB33, candidate R3.2, nhánh sản phẩm và production. W05, PR2 và P04 vẫn dừng.

[Đầu vào](inputs.md) · [Dựng bản sao](reproduce-bases.sh) · [Ma trận](matrix.tsv) · [Checksum](SHA256SUMS)

## Hành vi bản thử

- **Tạm dừng:** mọi đường Shop liên quan từ chối lệnh mua mới, kể cả khi tab cũ vẫn hiện nút. Không phát báo giá mới. Chính chủ vẫn đọc được biên nhận/dấu hủy; người dùng vẫn có thể chủ động kết thúc chờ. Việc đó có thể ghi dấu hủy nhưng không trừ Wpoint, khác với chế độ API hoàn toàn chỉ đọc.
- **Chỉ nhận mua theo báo giá:** lệnh mua mới đi qua RPC mới và kiểm báo giá ở DB; đường thiếu báo giá và đường checkout chung của web DB32/DB33 không nhận lệnh mới. Tên RPC phân biệt hợp đồng gọi, không chứng minh danh tính bản web. Báo giá chưa dùng của một lượt mở cũ phải làm mới. Biên nhận đã commit vẫn giữ nguyên và được tra cứu theo chủ.
- **Chuyển chế độ:** tạm dừng đã xác nhận không có nghĩa bỗng hủy lệnh mua đang gửi. Hàng rào giao dịch chỉ bao phủ các writer đã qua chính sách mới; phải ngừng và kiểm lệnh DB33 cũ trước lần chuyển đầu. Khi quay lui web, giữ DB và đường đọc, không xóa dữ liệu hoặc bật lại RPC cũ để chữa tương thích. Tab cũ có thể vẫn báo lỗi chung hoặc hiện đang chờ; cần hướng dẫn người chơi mở trang tương thích.

## Kết quả

**PostgreSQL 17.12: 11/11.** Pause đợi giao dịch đã qua hàng rào hoàn tất; giao dịch sau đó thấy pause và không ghi. Khi mở lại, hòm/bộ/món qua v2 mua được; báo giá trước pause dù còn hạn không dùng được, biên nhận cũ giữ nguyên. Kiểm thêm hồi quy giá 32.000 → 28.800 và chốt thưởng ranked bằng fixture SQL khi Shop pause. [Patch và log SQL](sql/sql-report.md).

**Web:** build đạt, 1.119/1.119 Vitest. Hiển thị riêng “tạm dừng mua”, “cần cập nhật” và “chưa xác minh được”; không hạ cấp RPC. Phiên bản chế độ trong UI là tín hiệu làm mới, không cấp quyền. [Patch Web](web/shop-b3-web.patch) · [Bằng chứng](web/web-report.md).

**Chromium với backend giả lập: bằng chứng một phần, không có PASS toàn bộ.** Đã quan sát không mua khi pause, thông báo đúng hai dạng thiếu/cũ và không xác minh được, tra cứu ledger cũ không bịa vật phẩm và kết thúc chờ khi pause. Hai lượt TAP không đạt do bộ kiểm tra kỳ vọng nhãn không khớp giao diện; giữ cả hai kết quả. [Bằng chứng Chromium](browser/).

## Bàn giao

[Ma trận năm phiên bản và hướng dẫn giữ đối soát](browser/b3-drain-and-rollback.md) · [Đối chiếu áp hai patch](root-apply-check.txt).

Chưa kiểm xuyên Chrome → GoTrue/PostgREST → DB34 thật, chưa xác minh cắt chuyển trên môi trường đích hay hành vi dưới tải. Không tự tính điểm B3, không xác nhận lại W04. Chờ phân công tiếp theo.
