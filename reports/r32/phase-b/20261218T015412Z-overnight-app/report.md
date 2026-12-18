# Gate 01 R3.2 · Kiểm thử staging qua Windows Docker và Chrome

**Gate 01 BLOCKED · Mốc điều phối 70/100, không tự cộng điểm.** Đây là kết quả trên bản sao local dùng một lần, không phải nghiệm thu phát hành.

- Mốc đọc: [841ab9e](https://github.com/3danhvu-art/co-vua-online/commit/841ab9e3ca04c3e2145c6e5c822c8c4a6e6da22a), gồm README, tiến độ và quyết định B3. Đã đọc hai báo cáo [Web 285796b](https://github.com/3danhvu-art/co-vua-online/blob/285796b05c05e7415f686cb8cacd8a1bc0f195df/reports/r32/web/20261217T183943Z-web-db34-copy-test-wallet/report.md) và [App 427d357](https://github.com/3danhvu-art/co-vua-online/blob/427d35705cc304ab8f7c3d802306b4bbde878c7f/reports/r32/phase-b/20261217T183940Z-app-cli-db34-v2-worker/report.md). Hai lượt cũ không được tính vào ma trận mới.
- Pin: R3 gốc `6ba0e71b3dfab25d5df29201c4aead58c51c7d82`; R3.2 `da0c1119c77e6cb381c0a1ec07481c92220bf996`; web DB34 `9488e6029a32b4801474292bf529146c6e0e7b11`; SQL DB34 `80a38eae8251ca3435fd6af0d0e383e0adc9836c`. [Đối chiếu 10 patch](logs/provenance.json) theo byte của nhánh báo cáo. Không ghép mã.
- Bắt đầu 08:54 giờ Việt Nam ngày 18/12/2026. Giới hạn được tính là 16:54 cùng ngày (8 tiếng, sớm hơn 07:00 hôm sau); ngừng mở ca mới chậm nhất 16:34. Mỗi ca được chốt số lượt trước. Không ép giao dịch chồng nhau, không thử tải, ép khóa hoặc chủ động tái hiện lỗi 40P01.
- Chỉ localhost và dữ liệu QA giả. Staging sẵn có loại khỏi thư mục/tài nguyên thử. Các stack thuộc các nhóm được chia lượt do bộ nhớ Windows trống thấp; đây không phải một môi trường đo hiệu năng độc quyền.

[Ma trận](matrix.csv): **27 PASS · 0 FAIL sản phẩm mới · 0 BLOCKED còn tồn ở cuối lượt · 9 NOT RUN**. Mỗi dòng là một mục xác minh, không phải một ván hoặc môi trường riêng. Các lần đầu dừng do thiết lập hoặc assertion được giữ lại, không ghi đè thành PASS. Lỗi W04-W01 và Horrorfic cũ vẫn thuộc báo cáo lịch sử, không đưa vào số ca mới. [Các phát hiện và giới hạn](findings.md).


## APP-01 · Ranked và Shop cùng người chơi

**Ba ván hợp lệ qua Chrome Windows và Socket.IO thật, không nạp kết quả thay bằng fixture.** Mỗi ca dùng hai chính chủ GoTrue giả mới, client R3.2 tương thích và Shop DB34 riêng. Từ 60.000/0 trước Shop, mỗi tác vụ mua thực hiện một lần **trước ghép**; không căn theo worker. [Nhật ký theo ca](logs/app01-checkpoint.json) · [Xác nhận native](logs/app01-native-final.json).

| Ván hòa theo thỏa thuận | Shop cùng người chơi A | Chấm / thưởng | Ví A / B cuối |
|---|---|---|---:|
| 10+0, 19 lượt đơn | Bộ Minimalist −32.000, 6 món | 13 vị trí, một lần; không đủ điều kiện, không thưởng | 28.000 / 0 |
| 10+0, 20 lượt đơn | Avatar Pet King −800, 1 món | 14 vị trí, một lần; +25 mỗi bên | 59.225 / 25 |
| 5+3, 20 lượt đơn | Hòm **NOT RUN**, kệ của người đã chọn không có hòm; không reroll | 14 vị trí, một lần; +25 mỗi bên | 60.025 / 25 |

Elo cả sáu tài khoản vẫn 1200. Cả hai UI có đúng số lượt và kết quả hòa, lịch sử mỗi chủ trả đúng một dòng ván, mở Review rồi quay lại; SAN native dài 19/20/20. Không tua lại từng lượt; không bắt gói ACK của từng nước hoặc thông báo settlement riêng trên client. Có đối chiếu phản hồi ghi ván bền trước khi kiểm settlement độc lập: gateway quan sát native ghi xong sau 21/19/16 ms và chuyển phản hồi sau 1/1/0 ms theo độ phân giải gateway, **không coi giờ gateway quan sát là giờ commit bên trong PostgreSQL**.

Shop trước ghép nên không quan sát hai RPC ghi chồng trong APP-01. **Worker đang chấm, khoảng RPC ghi và khoảng thực thi SQL là ba phép đo khác nhau.** Không đo thời gian thực thi trùng của hai câu SQL, không kết luận W04 hoặc phục hồi 40P01. Các ca hòm APP-05 là Shop độc lập, không thay thế ca cùng ví ranked còn thiếu.

## APP-02 · Persistence và khởi động lại có kiểm soát

Dùng recorder thật với hai ván giả 20 lượt đơn, 5+3, không phải Chrome/socket; DB34 và R3.2 Worker + Stockfish 19 Lite thật. Dừng và mở lại đúng PostgreSQL, GoTrue và PostgREST của QA trên cùng volume đã tạo; cả hai API sẵn sàng sau **5,088 giây**.

- Ván đã chốt, biên nhận bộ, sáu món, ví **28.025/25**, sổ và Elo giữ nguyên. Dấu hủy và ví **60.000/0** của cặp còn lại vẫn nguyên vẹn. Bốn phiên đăng nhập giả đối chiếu đúng chủ.
- Hàng chờ **1 → 1 → 0**: trước và sau restart ván thứ hai chưa được nhận, không có lease. Worker tự nhận ván, chấm 14 vị trí và thưởng mỗi bên +25 một lần, ví **60.025/25**. Từ lúc yêu cầu khởi động worker tới khi thấy DB đã xác nhận là **13,280 giây**; đây là tổng thời gian quan sát, không phải thời gian Stockfish riêng.
- Gửi lại cùng mã biên nhận checkout, kết thúc chờ và ván: ba phản hồi HTTP200, không ghi thêm. Đọc lại sau 10 giây ổn định. Không thay lease, chốt tay, hoặc khởi động lại lúc worker giữ lease. Lỗi thiết lập trước nghiệp vụ được ghi riêng: thứ tự/đối số dựng Docker, và checkout chưa chạy khi DB34 mới mặc định paused.

[Xem trước restart](logs/app02-pre.json) · [Sau restart](logs/app02-post.json) · [Mốc dịch vụ](logs/app02-maintenance.json).

## APP-03 · Nhiều tab, đổi tài khoản và tải lại

- **Hai tab cùng A:** hai quote ban đầu đều bật. Một lượt mua bộ 32.000 hợp lệ, đã ghi trên server nhưng QA bỏ phản hồi phía trình duyệt. Tab 2 khóa xác nhận, có một lần định đọc biên nhận ở lớp trình duyệt (proxy QA giữ trước chuyển tiếp), **0 lần checkout**. Tab 1 có đúng một checkout. Không có ca hai RPC ghi cùng chạy.
- **Đăng xuất A, đăng nhập B và reload:** B không hỏi biên nhận A; ví B 60.000, một dòng sổ, không món. Lượt đầu quay lại A đúng người và resolver HTTP200 nhưng bộ test kiểm sai chỗ mã của biên nhận đã thanh toán. Giữ kết quả harness FAIL, không xem là lỗi sản phẩm; không gửi lại resolver trên dữ liệu cũ.
- **Một lượt kiểm nhắm mục tiêu mới** trên hai tài khoản giả khác, một tab, một checkout và một lần xác nhận kết thúc chờ: A → B → A trả đúng biên nhận gốc. Sau reload đúng một RPC đọc native, không checkout, quote hoặc resolve nữa. Hai lần định đọc trước resolver bị QA giữ; B không định đọc biên nhận A. Đối chiếu PostgreSQL A **28.000**, hai dòng sổ và sáu món, B **60.000**, một dòng sổ, không món. Không ép gửi khi UI khóa, không chèn mã.

[Lần đầu và phân loại](logs/app03-first-checkpoint.json) · [Lượt kiểm mục tiêu](logs/app03-targeted-recheck.json) · [Ảnh đang chờ](images/app03-pending.png) · [Ảnh đã đối soát](images/app03-recovered.png).

## APP-04 · Vòng đời tài khoản

**7 PASS, 1 NOT RUN** trên Chrome Windows + GoTrue 2.199.0, PostgREST 16.7, PostgreSQL 17.12 và Mailpit 1.31.3 riêng. Đăng ký chưa tạo phiên, nhận đúng email local; login trước xác nhận bị chặn; bấm link Mailpit thật, giữ phiên qua reload, logout về khách, login lại. Đăng ký trùng không cấp phiên, không thêm thư, UI báo đã đăng ký. Lần đầu bộ lọc văn bản không nhận đúng thông báo; giữ log và lần kiểm nhắm đúng phần tử trạng thái xác nhận thông báo đã hiện. Không thấy mục khôi phục mật khẩu trên bản web này, **không gọi trực tiếp GoTrue để tính đạt**. Không gửi thư ra ngoài.
[Checkpoint](logs/app04-checkpoint.md) · [Lượt đầu](logs/app04-first.json) · [Kiểm lại thông báo](logs/app04-signup-recheck.json) · [Ảnh đã cắt](images/app04-signup-notice.png).

## APP-05 · Bổ sung tương thích Shop

**Món lẻ: 2/2 PASS, nâng schema thật** (DB32→34, DB33→34). Trên web cũ, chính chủ bấm mua một lần; lỗi đường truyền QA khiến không gửi đến backend. Dùng cùng hồ sơ Chrome, origin và tài khoản, nâng chính DB yên lặng lên DB34. Web cập nhật đọc đúng mã gốc một lần, không tự mua, xin quote hay hủy. Trong paused, chỉ bước xác nhận thứ hai ghi đúng một dấu hủy. Reload và mở lại chỉ đọc; số dư **60.000**, một dòng nạp, không cấp món hay skin. Món đã chọn: Sakura 1.400 và khung Pet 800. Lần đầu harness đọc sai envelope quote trước khi bấm, đã giữ log; không có lượt mua nào trong preflight. Đây không phải thử migration khi đang ghi.
[DB32 → DB34](logs/app05-item-db32.json) · [DB33 → DB34](logs/app05-item-db33.json) · [Ảnh xác nhận hủy](images/app05-item-paused-cancel.png).

**Hòm mới và trùng: 2/2 PASS** cho thanh toán và đọc biên nhận sau mất phản hồi. Mỗi ca đúng một checkout được chính chủ xác nhận, server native trả HTTP200, đọc độc lập xác minh đã ghi trước khi rớt phản hồi phía trình duyệt. Có UI đang chờ; reload trong paused đọc đúng mã biên nhận gốc từ backend; không tạo lệnh ghi mới, mở lại trung tính. Ca hòm mới: **60.000 → 55.000 → 55.321**, nhận bảng Pet. Ca trùng có bộ đã sở hữu từ fixture: **60.000 → 56.750 → 57.071**, một lần trừ 5.000, một lần hoàn 1.750, không thêm món. Mức +321 là khoản cộng riêng trên môi trường giả, giúp kiểm rằng số dư hiện tại không bị biên nhận cũ ghi đè. Không chỉnh tỷ lệ, không reroll; không kiểm chi tiết dòng hoàn/giá trong UI. Đây là nhóm Shop độc lập, không tính là hòm trong ván ranked.
[Ma trận và giao dịch hòm](logs/app05-chest.json) · [Ảnh pending](images/app05-chest-pending.png) · [Ví hòm mới](images/app05-chest-new-wallet.png) · [Ví hòm trùng](images/app05-chest-duplicate-wallet.png).

## APP-06 · Đo vận hành trong các lượt bình thường

- **9 mẫu** Docker stats quanh 3 ván, thêm hai mẫu rời preflight/đang chạy và một mẫu idle của stack tài khoản. Container ranked ở **0,30–119,19% CPU** và **246,2–405,7 MiB RAM** trong 9 mẫu. CPU Docker có thể vượt 100% (hơn một lõi). Dữ liệu PostgreSQL của lane ranked tăng **12.408.499 → 12.498.611 byte**, đã có schema/fixture; không phải dung lượng một ván từ DB trống.
- Hai checkout Chrome **43,660 / 52,424 ms**. Đề nghị hòa tới khi cả hai UI đến kết quả **277,58 / 389,85 / 276,15 ms**. Đề nghị hòa tới quan sát trạng thái lưu cuối **1,312 / 16,924 / 16,096 giây**; ca đầu không đủ điều kiện thưởng, không so như một ca settlement trả thưởng. Ván 5+3 có snapshot pending, cuối lượt **3 reviewed, 2 confirmed, 1 ineligible, 0 pending**, 4 dòng thưởng.
- Windows dùng chung (15,85 GiB; Docker 8 vCPU, khoảng 7,68 GiB bộ nhớ giới hạn). Chụp một thời điểm mỗi mẫu, không phải profiling tải, không có thời gian riêng của Stockfish. Không suy ra công suất production.
[9 mẫu và backlog](logs/app06-ranked-samples.json) · [Mẫu bổ sung](logs/app06-spot-samples.json).

## APP-07 · Bằng chứng, tái lập và dọn

1. Từ HEAD đã ghim, đối chiếu SHA-256 của patch rồi dùng **hai bản web/worker riêng**, PostgreSQL thử đủ 34 migrations, GoTrue và PostgREST native. Riêng kiểm chuyển món khởi tạo ở DB32 hoặc DB33 rồi chạy migration còn thiếu trên chính DB thử đã yên lặng. Chỉ mở qua loopback; Mailpit riêng không chuyển ra SMTP ngoài.
2. Chốt ba ván live, hai ván qua recorder tại lane phục hồi và các thao tác Shop có giới hạn như trên. Chỉ dùng tài khoản độc lập mới, giao diện thường và giữ nguyên ID do sản phẩm tạo; đối chiếu ví/sổ/kho và ván từ phiên đọc độc lập. Tách thử mất phản hồi trước và sau ghi. Không dùng số lượt giả để thay ván Socket.IO thực tế.
3. Giữ checkpoint/luồng chứng cứ theo từng nhóm tại [logs](logs/) và [images](images/). Ảnh cung cấp khi có giá trị và chỉ giữ vùng nội dung không định danh; APP-01/02/06 có log/JSON và không có ảnh ca ứng dụng. Không công bố HAR, payload đăng nhập, raw gateway log hoặc email. Chạy `sha256sum -c SHA256SUMS` từ cùng thư mục.
4. [Xác minh dọn](logs/cleanup.json): không còn container, network hoặc volume do lượt QA này tạo theo danh sách đã kiểm; runner riêng tự kiểm cổng loopback đã đóng. PostgreSQL staging hiện có vẫn healthy. Không sửa candidate, mã hoặc nhánh sản phẩm, không tạo DB35, không merge/deploy/production/Render. Không chuyển W05/W06/PR2/P04. Hoàn tất sớm và dừng, không tiếp tục để lấp thời gian tối đa.
