# WeirdChess Gate 01 · QA F · APP-F1 bổ sung

**WEB-F1 đạt đối chứng phân tách đã chạy trên Chrome Windows và DB34 thật. Gate 01 vẫn BLOCKED.** Bản đề xuất `a6bf1ade1ca8e338d4dba8d34bf38b4c0941e907`, nhận từ [WEB-F1](https://github.com/3danhvu-art/co-vua-online/commit/2201e19822d93e898b38d4948f24fb75004bfb71). [Mã cây, checksum gốc và môi trường](provenance.md).

| Kiểm chứng | Kết quả |
| --- | --- |
| Tiến độ học/câu đố, đổi A → B → A | **PASS.** A/B sạch và trong cùng hồ sơ Chrome đều chỉ thấy tiến độ của mình. B tải lại vẫn đúng; hai tab đổi theo phiên, đăng xuất đưa tab còn lại về đăng nhập. Một quan sát từ lúc hiển thị trang Học của B không thấy khung tiến độ A. Phản hồi native GET và kho trình duyệt đúng chủ; DB của A/B giữ nguyên. |
| Dữ liệu cũ chưa rõ chủ và khách | **PASS trong fixture.** Ba khóa cũ tổng hợp giữ nguyên từng giá trị, không nhập, xóa hoặc gán chủ. Các trang học đi tới đăng nhập cho khách và không gửi yêu cầu học riêng. Không truy cập dữ liệu cũ thật. |
| Tự ghi khi đăng nhập/đổi phiên | **Không quan sát POST tiến độ** ở các ca phân tách, kể cả đổi phiên và tải lại. Không có payload trộn được chuyển tới DB. |
| Một lần lưu hợp lệ | **PASS ở lượt bổ sung.** Một chủ fixture riêng hoàn thành bài học qua thao tác bàn cờ thông thường, phát đúng một lần lưu thực qua PostgREST (HTTP 201) và có đúng một bản ghi mong đợi. Hai bản ghi đối chứng riêng không đổi. |

- [Lượt chính](app-f1.json): **15 PASS / 1 NOT RUN**. Nút trên ô bàn cờ không phải selector phù hợp cho bước lưu; giữ NOT RUN. [Thử launcher đo tọa độ](app-f1-save-initial.json) vẫn chọn nhầm role, không có lần lưu nào. [Lượt bổ sung có bằng chứng ghi thật](app-f1-save.json): 2 PASS (fixture DB và một lưu đúng chủ). Không thay mã sản phẩm hoặc nới timeout.
- Không coi một mẫu giao diện đầu tiên là chứng minh trên mọi trang hay mọi thiết bị. App chưa kiểm độc lập các độ trễ/mất mạng giả lập sâu hoặc mọi banner/sự kiện. Không khẳng định bản sửa xử lý được tiến độ đã trộn trên cloud; không đụng hàng cũ. Giữ FAIL APP-E2 và mọi FAIL/NOT RUN trước đây.
- [Ma trận](matrix.csv) · [SHA-256 đã lọc](SHA256SUMS) · [APP-F2 và APP-F3](https://github.com/3danhvu-art/co-vua-online/blob/a89477ef43d9b97e703a638a562f3f013d1b4f9a/reports/r32/phase-b/20261218T073227Z-app-cli-qa-f/report.md). Không đổi điểm, không tự duyệt Gate. Không sửa candidate hay nhánh sản phẩm, không tạo DB35, merge, deploy, Render hay production. W05/W06/PR2/P04 tiếp tục dừng.
