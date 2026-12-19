# WeirdChess · QA R · App/CLI độc lập

**19/12/2026 (UTC+7) · Gate 01 BLOCKED · 72/100.** Đề xuất xét riêng **SLIDE + bản bổ sung** cho phạm vi desktop đã kiểm; không đề xuất SLIDE gốc, F1/F1a hoặc F + cảnh báo để phát hành. Đây là kết quả QA, không phải duyệt merge/deploy.

## Tính độc lập, phiên bản và phạm vi

- [Phân công QA R](https://github.com/3danhvu-art/co-vua-online/blob/c1cde8ffbceb7175078ef0082c30ce820cb9bd46/reports/r32/coordinator/qa-r-main-handoff.md). Nền `fc43ee2e955e5f53f9833c9bbf2b18e75b444c4d` không đổi. Khớp đủ 9/9 Git blob, SHA-256 và mã cây từng bước, cả áp Git native và dựng lại độc lập từ blob. Windows build 5 cây riêng: gốc `bfc0afbe`, F `7b652216`, F + cảnh báo `88f80f6a`, SLIDE `042e35cf`, SLIDE + bổ sung `f28455a4`. Không áp lại D2 hoặc gộp FLIP.
- Windows Chrome 159.0.8154.60, Node 26.13.0, Docker 29.10.2. F dùng PostgreSQL 17.12, GoTrue 2.199.0, PostgREST 16.7 thật trên DB34 `80a38eae8251ca3435fd6af0d0e383e0adc9836c`, chỉ loopback/mạng riêng/dữ liệu giả. Giữ bản dừng ENOTCACHED; build bằng bản phụ thuộc ngoại tuyến khớp lock và liên kết workspace riêng. Motion dùng gói local, không suy ra máy thật/production.
- Ref báo cáo bắt đầu `c1cde8ff`, lúc bàn giao `1b65120`, chỉ thêm 25 tệp thuộc thư mục Web R; không đọc kết quả Web để điền PASS. [Mã cây](trees.json) · [Mã bundle và phiên bản](versions.json) · [Cách tái lập, giới hạn](reproduction.md) · [Dọn QA](cleanup.json).

## F1/F1a và F + cảnh báo: BLOCKED

[Ma trận](learning-db.tsv): 32 PASS, 3 FAIL, 3 BLOCKED, 3 NOT RUN, gồm cả đối chứng/kiểm thử thiết lập. F/F đổi A → khách → B → A, tải lại và các mẫu đọc cùng chủ cũ/mới đạt. Bản cũ mở trước và đổi thứ tự đều chỉ đọc với cùng chủ, không phát sinh ghi. Lưu hợp lệ trên F: đúng một yêu cầu, HTTP 201 và đúng một hàng của chủ đã thao tác. Ca ACK cùng chủ: dịch vụ xử lý 587 ms, giữ phản hồi thêm 857 ms; không phải đối chứng phản hồi A về sau khi sang B. Ca đổi chủ với GET/ghi/ACK cũ đang chờ và quay lui không hạn chế chưa được xác nhận. [Bằng chứng dữ liệu](learning-evidence.json).

**Nguồn yêu cầu Q chưa xác định.** Hồ sơ Q xác nhận một lần ghi bị bộ kiểm chặn trước dịch vụ, nhưng không gắn yêu cầu với tab, bundle hoặc thời điểm phát. Không hồi suy nguồn từ phiên đọc sạch R. Không phát lại yêu cầu Q hay chuyển tiếp lệnh cũ dưới chủ mới; không có HTTP từ chối native hay bằng chứng ghi sai chủ. [Catalog DB34](db-contract.json) xác nhận RLS theo chủ hàng, không chứng minh đây là cơ chế chặn phiên bản cũ tại dịch vụ.

**Ngoại tuyến:** ca F cùng chủ xác nhận kho v2 giữ một mục sau đóng trang/mở tài liệu mới trong cùng hồ sơ, DB vẫn 0, không tự gửi ghi. Khi cố tình tạo lỗi quota trong QA, F hiện `saving`; F + cảnh báo hiện `memory-only` trên trang tổng quan (không thấy badge trong trang bài học). Cả hai có một bài chỉ còn trong RAM và mất sau reload; không có ghi DB. Cảnh báo hữu ích, không phải bảo đảm lưu bền hay đã đồng bộ.

**Giữ cả hai ứng viên F.** [Đề xuất kỹ thuật riêng](rollback.md) nêu phạm vi/quyền cần duyệt cho đường ghi do dịch vụ quản lý, cách chặn bản cũ, đối soát lệnh đang chờ và quay lui không mất dữ liệu theo chủ/môi trường. Chưa thực hiện thay đổi quyền, Auth, DB hay hạ tầng. Các ca cần điều kiện an toàn mới vẫn là BLOCKED/NOT RUN.

## SLIDE: chỉ trình bản bổ sung, phạm vi đã kiểm

[Spec gốc không đổi](stock-spec.json): gốc FAIL, SLIDE và SLIDE + bổ sung PASS. Với nước thông thường trên bàn mặc định ở 1280/375 px, gốc bắt đầu trượt 2 lần mỗi nước ở e4, d5, exd5; hai bản sửa 1 lần mỗi nước. Chế độ giảm chuyển động 0 lần. [Ma trận](motion.tsv): 23 PASS, 10 FAIL, 1 BLOCKED, 11 NOT RUN; trong đó có đối chứng gốc, chẩn đoán sớm, giới hạn UI và thiết lập, không phải 45 tính năng khác nhau.

| 1280 px, chuột Chrome được trình duyệt xác nhận | Click sau lúc bắt đầu trượt | Kết quả trên cùng quân e4 |
| --- | ---: | --- |
| Gốc | +14,9 ms | Bắt đầu, hủy, bắt đầu lại |
| SLIDE | +11,7 ms | Bắt đầu, hủy, bắt đầu lại |
| SLIDE + bổ sung | +14,1 ms | Bắt đầu, hủy, **không phát lại** |

Cả ba click nằm trong 180 ms và trước lúc ngắt. Bản bổ sung giữ đúng một ply e2–e4 và hướng sau khi xoay; d7–d5 sau đó thêm đúng một ply và một lần trượt. Đạt mẫu tải lại, đi tiếp, hoàn tác desktop, dấu ăn quân Horrorfic và kéo thả/trail Minimalist. [Dấu vết đã lọc](motion-evidence.json). [VFX unit](vfx-threshold.json) 57/57 mỗi cây, có ba kiểm tra cấu hình ngưỡng 24 fps; không phải đo fps hiển thị thật.

**Giới hạn còn lại:** ca kết luận hướng tuyệt đối trong 140 ms đầu giữ nguyên FAIL; đối chứng hướng sau khi giao diện ổn định có PASS riêng, không xóa lượt đầu. Nút Xoay/Đi lại ở layout 375 px mẫu không khả dụng để chạy thao tác tương ứng; giữ NOT RUN, không suy thành PASS mobile. Chưa kiểm thiết bị vật lý, fps thực hoặc tương tác FLIP. Nếu duyệt cho phạm vi rộng hơn, cần chốt hành vi hẹp/thời điểm gắn bàn và re-pin nếu main thay đổi.

Không merge, deploy, truy cập production, thay đổi sản phẩm hoặc tự duyệt Gate. W05/W06, PR2 #107, P04 giữ nguyên.
