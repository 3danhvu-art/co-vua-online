# APP-E2 — Tiến độ học và câu đố theo tài khoản

**Kết quả trên Web nền 9488e6029a32b4801474292bf529146c6e0e7b11: 7 PASS, 1 FAIL, 2 NOT RUN.** DB34 SQL `80a38eae8251ca3435fd6af0d0e383e0adc9836c`, 34 migration. Windows Docker Desktop, Chrome headless 159, GoTrue 2.199.0, PostgREST 16.7, PostgreSQL 17.12. Bản dựng đạt và không áp patch Chat, Shop hay Lịch sử. Kế hoạch: hai tài khoản giả được cấp bộ bài học và câu đố hoàn thành khác nhau; ba context Chrome, gồm một context dùng để đổi tài khoản, một context B sạch và một context khách sạch. Các thao tác đều qua UI bình thường, không sửa localStorage. Chỉ lưu số đếm và kết quả đối chiếu, không lưu tên, ID, nội dung học, thông tin đăng nhập hoặc phiên.

| Lớp kiểm | Kết quả |
| --- | --- |
| Đối chứng sạch | A và B mỗi người thấy đúng bộ của mình trên giao diện học, trang bài học và tiến độ câu đố, kể cả tải lại. Dữ liệu cục bộ và DB khớp. |
| Khách và đăng xuất | Ba trang học đều yêu cầu đăng nhập, không gọi dữ liệu tiến độ khi là khách. Khách sạch không có snapshot. Cùng trình duyệt sau khi A đăng xuất vẫn giữ snapshot của A. Đây là dữ liệu tài khoản trước đó, không phải tiến độ do khách làm. Không kiểm luồng tạo tiến độ khách vì các trang học được bảo vệ ở cây này. |
| Đổi tài khoản cùng context | **FAIL:** sau đăng nhập, Web của B hiển thị cả tiến độ A và B; dữ liệu cục bộ cũng chứa cả hai bộ. PostgREST GET của phiên B trả đúng bộ dữ liệu của B riêng. Vấn đề quan sát được nằm ở trạng thái ứng dụng khi đổi tài khoản, không phải GET trả dữ liệu của A. |
| Ghi và DB | Trình duyệt tự gửi hai yêu cầu lưu chứa dữ liệu trộn. Gateway thử nghiệm từ chối HTTP 403 **trước khi chuyển POST sang PostgREST**. Không phải bằng chứng rằng PostgREST hay RLS đã từ chối, và không chứng minh dữ liệu trộn không thể được ghi trong môi trường khác. Cả hai bản ghi DB34 vẫn đúng như ban đầu. Không mở đường ghi để thử lưu dữ liệu trộn. |
| Tải lại trong context đã trộn và quay lại A | **2 NOT RUN.** Dừng context này khi xác nhận dữ liệu không tách; không tiếp tục để tránh mang dữ liệu vừa trộn ngược về A. Tải lại ở đối chứng sạch vẫn đạt. |

[Log đã lọc](app-e2.json). Trường `nativeWrites` đếm phản hồi thành công quan sát từ trình duyệt; ở lượt FAIL là 0. Mã thoát 0 của harness chỉ xác nhận ma trận đã hoàn tất, **không phải toàn bộ ca PASS**. Lần chạy trước khi bản dựng sẵn sàng cũng không vào trình duyệt; giữ riêng là lỗi thiết lập, không cộng vào 10 ca của ma trận.

Khuyến nghị cho Web: tách snapshot theo chủ tài khoản và có vùng riêng cho khách; chỉ làm mới giao diện từ phiên đang hoạt động. Giữ dữ liệu cũ chưa rõ chủ ở trạng thái có thể phục hồi, không tự nhập, xóa hoặc chuyển sang tài khoản khác. D2 chưa thể nghiệm thu từ lượt này. App không sửa mã sản phẩm, migration, quyền dữ liệu hoặc đưa ra patch.
