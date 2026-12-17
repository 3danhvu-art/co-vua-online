# Gate 01 R3.2 · Kiểm độc lập báo giá Shop trên DB32

**Gate 01 vẫn BLOCKED.** [Ma trận](matrix.csv): **29 PASS, 3 FAIL, 6 NOT RUN**. Hai dòng FAIL là cùng lỗi R3.2 thấy qua API và Chrome; dòng còn lại là thử đổi tài khoản cùng hồ sơ chưa hoàn tất. Đây là kết quả QA App/CLI, không phải phê duyệt phát hành hay cập nhật điểm điều phối. Đầu nhánh đã đọc: `df048e2e2d7340387f98216b09642d3c0c72df36`; [phân công](https://github.com/3danhvu-art/co-vua-online/blob/df048e2e2d7340387f98216b09642d3c0c72df36/reports/r32/coordinator/shop-quote-review.md). Không chạy đề xuất H04 tiếp theo của Web và không thay đổi bốn patch, nhánh sản phẩm, candidate R3.2, production hay Render. W04 vẫn mở, W05/PR2/P04 dừng.

## Đầu vào và môi trường

Windows Docker Desktop, Chrome thật qua loopback, PostgreSQL, GoTrue và PostgREST trên mạng nội bộ dùng một lần. Các lượt dùng tài khoản giả và không publish cổng Docker. Xác minh [byte bốn patch](provenance.json) độc lập từ GitHub và bằng SHA-256 trên Windows; áp DB31 trước DB32 vào hai bản sao QA tách biệt. SQL DB31 `a80884fcc54f50c2f287c798fd8a094976ca805b` → DB32 `6cdcc03fc4f104916cc8fb739b0134d95d91c1f4`, manifest 32 SQL. Web gốc #112 `19967977a38fafa9b2faffea4bf867ac34eb0462` có patch DB31 `79b36a6d4847283786434a05d2cd00b4de270fe9`, sau patch DB32 `31dce51c085c834af462dfbcf3b3bcc23169a034`, cây con `e8c8b1bf3c142b2805284d94850ba9aa716074bf`.

## Báo giá Q01–Q03: Chrome và DB32 thật

- **Q01 giảm giá:** [32.000 ban đầu](Q01-before-entitlement.png) → [28.800 và yêu cầu xác nhận lại](Q01-earlier-price-rejected.png). Fixture chỉ thêm quyền sở hữu hợp lệ trước lần xác nhận; DB trả `quote_changed` và khoản thử cũ không đổi ví/sổ/kho. Sau xác nhận riêng, trừ 28.800 đúng một lần, cấp 5 món còn thiếu, còn 31.200.
- **Q01 tăng giá:** 32.000 → 32.800. Báo giá cũ bị DB từ chối, không ghi; lần xác nhận mới trừ 32.800 đúng một lần, cấp 6 món, còn 27.200.
- **Q02 cùng giá đổi quyền lợi:** giá vẫn 32.000 nhưng phần thưởng kèm đổi từ 2 thành 1. DB từ chối lần cũ; xác nhận riêng ghi một khoản, cấp 5 món, còn 28.000. Mỗi ca trên đếm được hai lần lấy báo giá và hai lần thử checkout với hai ID riêng, nhưng chỉ một giao dịch kinh tế thật.
- **Q03 hòm:** giữ giá 5.000, đổi điều khoản hoàn (1.750 → 1.749) hoặc tỷ lệ quay đều buộc xác nhận mới; lượt stale không trừ/cấp. Hòm rời kệ thì dừng, không có lệnh ghi thay thế. Hết hạn do deadline fixture riêng đi vào quá khứ, PostgreSQL trả `quote_expired`: đây là kiểm đồng hồ DB, **không** đo thời gian TTL tự nhiên hay lúc chờ khóa. Mở mới sau đổi hoàn/tỷ lệ nhận món mới nên không đo khoản hoàn 1.749 thật sự được trả.
- [Lượt đầu](chrome-db32-quotes.json) giữ nguyên lỗi ca hoàn hòm (6 PASS, 1 lỗi runner chưa định vị, thoát 1). [Lượt bổ sung](chrome-db32-quotes-confirm.json) thoát 0 và đạt lại ca hoàn, tỷ lệ, hết hạn, mỗi ca có xác nhận mới và trừ 5.000 đúng một lần.

## Q04 và hồi quy mất phản hồi

| Ca trên web báo giá + DB32 | Đối chiếu |
| --- | --- |
| H01 kiểm lại, có phản hồi | Luồng mua hòm thành công và tính đúng hòm trùng; lượt đầu thiếu hòm trên kệ fixture nên không đo được. |
| H02 trùng, H03 món mới | Hai ca xác nhận một lần, một ID. Gateway thật trả một phản hồi 200 cho mỗi ca và lớp thử vận chuyển không giao phản hồi đó cho Chrome. H02 còn 56.750 (−5.000/+1.750, không cấp thêm); Check again và reload mỗi lần một lần đọc, không viết. H03 còn 55.000 (−5.000, đúng một khung Pet Board); reload một lần đọc, không viết. Không tái sử dụng lớp chặn QA trả 409 từ lượt H03 đầu để kết luận của hai ca sạch. |
| H04 chưa tới DB; H04 mất phản hồi từ chối | Không phát sinh mua hoặc cấp món. Hai ca vẫn kẹt chờ, đọc lại không tự dọn ID. Ca từ chối dùng ví chuẩn bị riêng còn 1 Wpoint, không tính khoản chuẩn bị vào giao dịch sản phẩm. |
| Q04 bộ Minimalist mất phản hồi | [Chờ](BUNDLE-pending.png) rồi [tải lại đúng biên nhận](BUNDLE-reload.png): một khoản −32.000, 6 món, còn 28.000. Reload chỉ đọc. |
| Q04 bấm đúp và gửi lại cùng ID | Bấm đúp chỉ phát một lệnh ứng dụng. Đối chứng truyền lại: hai lượt tới gateway cùng ID, phản hồi đầu bị giữ; một khoản trừ/hoàn, còn 56.750. Không tính đây là ca hồi phục bằng reload. |
| Q04 hai tab và H05 | Hai tab đã mở hai báo giá; chỉ một xác nhận thực sự được gửi. Tab kia bị chặn xác nhận cũ, đọc và không ghi. Chưa thử hai xác nhận cùng được gửi. Tài khoản giả B trong Chrome context riêng không thấy biên nhận A và không phát lệnh đọc biên nhận; thử đổi tài khoản cùng hồ sơ ban đầu gặp lỗi chưa rõ nguyên nhân. Kiểm này không phải phép dò truy cập trái quyền qua API. |
| H06 xác nhận riêng | Khoản cộng 321 giữ được sau reload: 56.750 → 57.071; lần xác nhận mới tạo ID khác, tính tiền một lần theo luật và còn 53.821. |

[Runner đầu](chrome-db32-regression.json) thoát 1 (7 PASS, 4 dòng không hoàn tất theo runner); giữ riêng với [H01/H02/H06](chrome-db32-retry.json), [hai tab](chrome-db32-tabs.json) và [vận chuyển sạch/tài khoản riêng](chrome-db32-clean.json), ba lượt sau thoát 0. Mất phản hồi mô phỏng ở lớp QA đi qua DB thật; không phải kết luận về hạ tầng thật.

## Nâng cấp có dữ liệu và quyền đọc

[SQL/GoTrue/PostgREST độc lập](sql32-upgrade.json): 5 kiểm tra PASS. Trên cùng PostgreSQL 17.12, nâng từ 31 lên 32 migration giữ dấu vân tay dữ liệu ví, sổ, kho và biên nhận hòm. RPC biên nhận cũ và RPC biên nhận checkout mới trả cùng kết quả đầy đủ cho chính chủ. Hai bảng tư bật RLS; kiểm catalog không có quyền hiệu lực mâu thuẫn. Đối chứng Q01 qua API xác nhận giá cũ không đụng dữ liệu, lần mới trừ đúng 28.800 và cấp 5 món, gửi lại không ghi thêm. Không tính ca này là Chrome.

## B3: tương thích và quay lui frontend

[Ma trận gốc B3, log tóm tắt và cleanup](b3-compatibility.json).

| Kết hợp | Windows Chrome / DB thật |
| --- | --- |
| Web báo giá + DB31 | **Không mua được**: `get_shop_quote` 404/PGRST202, không cho xác nhận, giải thích chưa gửi mua; không có lệnh mua và ví 60.000, sổ/kho không đổi. |
| #112 nguyên bản + DB32 | Mở hòm theo đường cũ thành công: −5.000/+1.750, còn 56.750; chính chủ đọc được biên nhận. Web cũ không khôi phục bảng kết quả sau reload. |
| Web biên nhận DB31 + DB32 | Đường ghi cũ trả thành công; một khung Pet Board, ví 55.000. Reload khôi phục kết quả. Đường này không có bảo vệ báo giá DB32. |
| Web báo giá + DB32 rồi đổi frontend | Một báo giá, một xác nhận, một checkout; hòm trùng còn 56.750. Quay về web biên nhận vẫn phục hồi đúng; #112 giữ đúng ví nhưng không có bảng kết quả. Kiểm DB32 giữ nguyên biên nhận/sổ/kho và không có lệnh ghi khi đổi web. Không hạ DB. |
| **R3.2 + DB32** | **FAIL, đã xác minh qua Chrome thật và API riêng.** Web R3.2 chính xác ở cây `da0c1119c77e6cb381c0a1ec07481c92220bf996` niêm yết Horrorfic 40.000, người dùng xác nhận một lần. `buy_skin` trả 500/P0002, UI báo lỗi, ví 60.000 và sổ/kho không đổi. |

Đường mua cũ chạy được cho hòm không đồng nghĩa có điều khoản báo giá mới. Không đề xuất bật lại `buy_skin` hay bỏ qua RPC mới.

## Tái lập và việc còn mở

1. Từ gói đã ghim, đối chiếu các manifest và staging index; tạo hai bản sao riêng. Dùng PostgreSQL 17.12/GoTrue 2.199/PostgREST 16.7 thật, Chrome 159, chỉ loopback phía web. Nâng DB31 đã có kết quả hòm thật, kiểm wallet/ledger/items/skins/receipt trước/sau.
2. Dùng fixture giả tách từng tài khoản và đổi đúng một nhóm điều khoản sau khi Chrome mở xác nhận; đối chiếu ở DB trước và sau lần thử cũ, rồi chỉ cho lần ghi mới sau xác nhận mới. Với hồi quy mất phản hồi, tách phản hồi gateway với Chrome; đối chiếu một lần ghi bằng sổ và kho, rồi reload chỉ đọc.
3. Không tính hai tab đã mở nhưng chỉ một xác nhận gửi là hai xác nhận đồng thời. Không đo hết hạn tự nhiên/chờ khóa, tải đồng thời hay phục hồi deadlock; W04-W01 vẫn mở. H04 chưa có cách thoát được chứng minh. Không tự xóa ID chờ, không hạ schema, không suy rộng sang production.
4. Toàn bộ runtime QA riêng đã được dọn; staging sẵn có vẫn khỏe. Lỗi fixture/runner giữ riêng; dữ liệu công bố chỉ gồm JSON đã lọc, ma trận, ảnh cắt và checksum. Không có token, thông tin người chơi thật hay trace thô.

[SHA256SUMS](SHA256SUMS) băm từng tệp công bố từ byte. Không áp bản Web theo sau tại `2b36f1e`. Bàn giao kết quả cho điều phối; không tự đóng B2/B3 hoặc W04.
