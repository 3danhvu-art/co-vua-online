# WEB-01 · Kiểm tính nhất quán cơ sở dữ liệu

Đầu nhánh ghim `841ab9e3ca04c3e2145c6e5c822c8c4a6e6da22a`. Cây SQL `80a38eae8251ca3435fd6af0d0e383e0adc9836c`. 34/34 migration và 8/8 patch DB31–34 đúng byte. Mốc sạch và nâng cấp DB27, DB29, DB30, DB33 là **chuỗi Git thử nghiệm đã cấu thành**, không phải nhật ký schema đã áp ở môi trường đích, cũng không phải đường nâng schema từ nhánh main riêng. Giữ 70/100, Gate 01 BLOCKED.

## Kết luận theo số liệu, không thay log cũ

- **Lượt native đầu 5/6, exit 1.** DB34 sạch, DB29/30/33 có dữ liệu, ACL/RLS đều đạt. DB27 chọn Sakura, SKU đang tắt từ seed gốc nên RPC trả đúng `P0002` trước nâng cấp. Không gọi đây là lỗi dữ liệu sau upgrade.
- **Lượt DB27 bổ sung đầu exit 1.** Mua Horrorfic đang bán hợp lệ; suite đối chiếu còn thiếu tác dụng hợp lệ: migration Shop V2 tặng avatar/khung cho C đã có Sakura. Giữ log thất bại. **DB27 bổ sung cuối 1/1, exit 0**: giữ kiểm Sakura bị từ chối, kiểm đúng hai món của A mua Horrorfic và hai món của C có Sakura, không trừ thêm. Đây không phải lượt toàn suite chạy lại hay kết quả 6/6 của lượt đầu.
- Mỗi đường sau khi đủ fixture giữ ván đã trả và ván pending với đúng chủ, 20 SAN và hai đồng hồ 5+3/10+0. Elo không đồng hạng: A −16 hai lần trên hai ván khác nhau, lần chờ chỉ thưởng sau hoàn thành qua lease. Đối chiếu ví, từng dòng sổ và quyền sở hữu; retry vô hiệu ghi thêm. DB29/30 đọc được khoản trừ/hoàn từ lịch sử hòm nhưng không suy vật phẩm; DB33 giữ nguyên biên nhận/dấu hủy, không tiêu báo giá chưa dùng dù còn hạn qua lần chuyển.
- Quyền thực thi kiểm 16 RPC; kiểm RLS/quyền đọc–ghi trên 11 bảng và theo cột cho anon/authenticated/service_role. Tài khoản A đọc dữ liệu của mình, B không đọc được game ngoài ván của mình, ví/sổ/kho hoặc biên nhận của A. Các client giả không có ghi trực tiếp ở các bảng kiểm; `service_role` có SELECT/UPDATE bảng profiles trong fixture, không có ghi trực tiếp vào games hoặc bảng tư nhân được kiểm. Quyền gọi RPC cũ không đồng nghĩa quyền trừ, hành vi chặn đã kiểm. Không coi quyền service là quyền client hoặc kết luận về cấu hình triển khai.

## Phạm vi và chạy lại

Native PostgreSQL 17.12 (170012), Node 22.24.0, network namespace chỉ loopback, ba cờ sức bền bật; role/JWT giả lập bên trong SQL. Kiểm SQL thực thi khác với đối chiếu lịch sử Git; không GoTrue, PostgREST, worker thật, migration ledger đích hoặc quyền mặc định của một Supabase hosted. Nếu DB sạch chính thức, vai trò mặc định có thể khác, không suy parity.

Nguồn lấy theo hai báo cáo [Web 285796b](https://github.com/3danhvu-art/co-vua-online/commit/285796b05c05e7415f686cb8cacd8a1bc0f195df) và [App 427d357](https://github.com/3danhvu-art/co-vua-online/commit/427d35705cc304ab8f7c3d802306b4bbde878c7f). Dùng các [manifest](pinned-8-patches.sha256) và [script dựng từ Git](reconstruct-sql.sh) với hai SQL Shop, test gốc Shop, hai patch DB30 và các SQL đã ghim. Lần chuẩn bị đầu thiếu test gốc Shop trong cây DB29, cổng mã cây từ chối trước khi chạy DB; xem [exit](exits.txt). Chỉ cây đủ file mới chạy.

Để chạy bộ test: dựng đúng cây DB34 tại đường dẫn tuyệt đối đặt vào `DB34_QA_DIR`. Node 22.24.0 và prefix riêng ghim `embedded-postgres@17.12.0-beta.19` cùng `@embedded-postgres/linux-x64@17.12.0-beta.19`; đặt prefix vào `EVENT_TEST_POSTGRES_DEPS`. Trên Linux trong thư mục checkpoint: `unshare --user --map-root-user --net python3 loopback-only.py node --test verify-web01.qa.cjs`. Tách ca DB27 bằng `--test-name-pattern='W01-UPGRADE DB27'`. Các lượt gốc không bị ghi đè; [ma trận](matrix.tsv) và [kết quả đã lọc](results.json) giữ phân loại từng phần. Không sửa sản phẩm hoặc ghi GitHub.
