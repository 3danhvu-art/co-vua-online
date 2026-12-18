# Gate 01 · App/CLI · Biên nhận hòm và phục hồi lease R3.2

**3/3 ca PASS trong phạm vi bên dưới. Gate 01 vẫn BLOCKED, mốc 70/100 không đổi; W04-W01 lịch sử chưa đóng.**

Đầu vào: mục [QA 18-12-2026](https://github.com/3danhvu-art/co-vua-online/blob/73573318e7031da912698d596f1208331e3caf1d/reports/public-progress.md#qa-18-12-2026). [Ma trận](matrix.csv) · [Đối chiếu môi trường](logs/environment.json) · [Checksum](SHA256SUMS).

Máy Windows QA offline. Lượt này chạy trên **Linux cloud cô lập**, với Chrome for Testing 142, GoTrue 2.199.0, PostgREST 16.7, PostgreSQL 17.12 và hai DB thử riêng. Mọi dịch vụ chỉ bind loopback và dùng dữ liệu giả. Tái lập đúng cây Web `9488e6029a32b4801474292bf529146c6e0e7b11`, SQL DB34 `80a38eae8251ca3435fd6af0d0e383e0adc9836c` (34/34 migration mỗi DB) và worker R3.2 `da0c1119c77e6cb381c0a1ec07481c92220bf996`, không ghép mã. Không dùng mock cho các kết quả PASS.

## 1. Biên nhận hòm sau khi tải lại

Hai tài khoản mới, mỗi tài khoản **một** lần xác nhận qua UI. Kệ QA chỉ chào hòm Common để cố định mặt hàng, không thay xác suất mở; tài khoản đối chứng trùng đã có tất cả món đủ điều kiện. API thật trả HTTP 200 và biên nhận committed trước khi bỏ phản hồi tại trình duyệt. Cả hai ca hiện [trạng thái đang chờ](images/new-pending.png). Tải lại đọc biên nhận **một lần** đúng mã, payload khớp bản gốc; **0 checkout, 0 quote** sau reload.

| Ca | Biên nhận trên UI (ảnh và cây trợ năng) | Ví hiện tại | Lượt ghi |
|---|---|---:|---:|
| Nhận mới | [Trừ 5.000, hoàn 0; cấp khung Pet Board](images/new-receipt.png). Vùng có tên `Chest receipt`, có trạng thái và danh sách 1 món. | [55.000](images/new-wallet.png) | 1 |
| Trùng | [Trừ 5.000, hoàn 1.750; không cấp thêm món](images/duplicate-receipt.png). Vùng có tên `Chest receipt`, có trạng thái hoàn; không có danh sách vật phẩm. | [56.750](images/duplicate-wallet.png) | 1 |

[JSON chi tiết và cây trợ năng](logs/chest.json). Đối chiếu đúng vùng biên nhận, không dùng chuỗi số dư/biên nhận bộ để tìm. Giữ nguyên [hai chỉ số hiển thị âm tính của lượt Windows cũ](https://github.com/3danhvu-art/co-vua-online/blob/ab25a7640ad28d5b06dd178fc64cb4c838f709eb/reports/r32/phase-b/20261218T015412Z-overnight-app/logs/app05-chest.json): ảnh cũ chỉ có pending và số dư, chưa có ảnh vùng biên nhận hoặc cây trợ năng để kết luận. Lượt mới chạy `quoted_only`, không lặp paused hay khoản cộng ngoài 321 Wpoint; không thay thế bằng chứng lượt cũ.

## 2. Worker nhận lại ván có lease đang hiệu lực

Một ván hòa ranked 20 lượt đơn, 5+3, từ chuỗi nước hợp lệ giả lập **qua recorder sản phẩm**, không phải ván live Socket.IO; hàng chờ, lease, worker R3.2, Stockfish 19 Lite WASM và settlement đều chạy thật. [Nhật ký đã lọc](logs/lease.json) dùng một bí danh nhất quán cho cùng UUID ván; không công bố mã lease.

- Lease đầu khoảng **11:53:41,384**, suy từ hạn 75 giây của sản phẩm và thời hạn DB chính xác **11:54:56,384** (giờ Việt Nam). DB quan sát lease đang hiệu lực, lần nhận thứ nhất, chưa review/chốt. Dừng có kiểm soát đúng worker QA. Không sửa lease, thời hạn, khóa hay dữ liệu của ván.
- Khởi động lại worker lúc lease cũ còn hiệu lực. Snapshot **11:53:44,220** vẫn lease cũ, một lần nhận. Sau khi hết hạn tự nhiên, quan sát **11:54:57,656** có lease mới trên **cùng ván**, lần nhận thứ hai. Quan sát này sau hạn cũ **1,272 giây**; đó không phải thời điểm cấp chính xác.
- Chấm **14 vị trí**, một dòng ván confirmed/reviewed, Elo **1200/1200** giữ nguyên. Ví **0/0 → 25/25**, mỗi bên đúng một dòng +25, không có trả dở hoặc trả trùng; đọc lại sau 10 giây vẫn nguyên. Không sửa đồng hồ, không ép khóa, không chốt tay.

Ca này bổ sung cho [lượt cũ chỉ phục hồi ván chưa claim](https://github.com/3danhvu-art/co-vua-online/blob/ab25a7640ad28d5b06dd178fc64cb4c838f709eb/reports/r32/phase-b/20261218T015412Z-overnight-app/logs/app02-pre.json). Không kiểm phục hồi sau `40P01`, không chạy Shop cùng DB/ví của worker, không đo chồng thực thi SQL. Chưa đủ căn cứ đóng W04 hoặc tự duyệt Gate.

## Dọn và tái lập

Dựng hai DB mới bằng cùng 34 migration đã ghim, chạy GoTrue/PostgREST thật sau loopback, dùng Chrome mở đúng Web đã ghim và xác nhận mỗi hòm một lần. Chỉ bỏ phản hồi ở lớp Chrome sau khi xác minh native trả biên nhận committed; đối chiếu mã gốc, ảnh, AX và số RPC. Với worker, chạy một ván fixture bằng recorder, quan sát lease thật, dừng worker QA, khởi động lại và chờ lease hết hạn tự nhiên. Hai runner thoát 0; dịch vụ QA đã dừng, staging Windows và production không truy cập hoặc sửa. Không thay candidate, nhánh sản phẩm, SEC-020, DB35, Render; không merge/deploy hoặc chuyển W05/W06/PR2/P04. Không công bố log thô hay dữ liệu đăng nhập.
