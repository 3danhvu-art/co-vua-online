# Gate 01 R3.2 · Kiểm độc lập kết thúc chờ Shop trên DB33

**Gate 01 vẫn BLOCKED.** [Ma trận cuối](matrix.csv): **26 PASS, 0 FAIL, 6 NOT RUN**. Các lần lỗi cấu hình và assertion ban đầu được lưu riêng, không tính lại thành ca độc lập hoặc xóa khỏi bằng chứng. Đây là lượt QA App/CLI trên staging, không phải duyệt phát hành hay đổi điểm điều phối. [Phân công tại 11e0832](https://github.com/3danhvu-art/co-vua-online/blob/11e08326ec4d1300abac4052861753917640d561/reports/r32/coordinator/shop-pending-review.md). Không sửa candidate, nhánh sản phẩm, production hoặc Render; không merge, deploy, chuyển W05/PR2/P04 hay áp bản thử tiếp theo của Web.

## Đầu vào và môi trường

Đã đối chiếu [6/6 patch gốc](provenance.json) với ba manifest bằng SHA-256 từ byte Git và trên Windows. Dùng bản sao SQL và web riêng, áp DB31 → DB32 → DB33; web gốc #112 `19967977a38fafa9b2faffea4bf867ac34eb0462`. SQL DB32 `6cdcc03fc4f104916cc8fb739b0134d95d91c1f4` → DB33 `218ef2242474880f7d103273df74ffc765018d69`; migration 33 SHA-256 `bc106aa65ef3d20c975562ec029d84b374d0aa10250682a92b482bffe967e570`. Web DB33 `8662ad67e54cbf1b47d6d451021e391722724014`, riêng `web/` `1772308688df7ee5ad4c52e6d9601fd41086134f`.

Windows Docker Desktop với PostgreSQL 17.12, GoTrue và PostgREST thật; Chrome 159 vào web qua loopback, Docker network dùng một lần. Đếm riêng thao tác người dùng, lượt ứng dụng/gateway và giao dịch bền vững. Test vận chuyển là các lỗi mô phỏng trên đường tới Chrome trong sandbox, không phải lỗi production. Các thao tác làm thay đổi dữ liệu fixture được tách khỏi khoản do sản phẩm ghi.

## H04: khi người chơi kết thúc chờ trước khi giao dịch ghi

[Chrome 4/4 ca đạt](chrome-db33-cancel.json). Mỗi ca có một lệnh mua ở lớp ứng dụng và một ID. Trước xác nhận kết thúc chờ, tải lại **chỉ đọc một lần**, không gửi lệnh mua hay hủy. Hai thao tác chủ động **Kết thúc chờ → Xác nhận** gửi một lệnh resolver. Kết quả thật từ PostgREST là HTTP 200 `cancelled`; [UI xác nhận không trừ Wpoint](H04-cancel-visible.png).

| Ca | Kết quả đã đối chiếu với PostgreSQL |
| --- | --- |
| Hòm và bộ chưa tới DB | Sau khi hủy, giao yêu cầu gốc đang giữ trong QA bằng **cùng chủ, cùng ID**, theo thứ tự tuần tự. Cả hai trả `cancelled`, ví vẫn 60.000, không trừ, không hoàn, không cấp món. |
| Hòm và bộ bị từ chối, phản hồi bị mất | Phản hồi PostgREST gốc là HTTP 400/P0001 do ví fixture còn 1. Chủ động kết thúc chờ được, ví vẫn 1, không sinh hàng sổ hoặc món từ ca thử. |
| Bộ: mất luôn phản hồi hủy | DB đã trả `cancelled`; reload khôi phục bằng 1 lượt đọc, không gửi lại lệnh mua hoặc resolver. Lệnh gốc đến sau vẫn bị chặn. Mua mới sau xác nhận riêng dùng ID mới, đúng một khoản trừ 32.000 và 6 món, ví còn 28.000. |

Thử lặp resolver cùng ID cho bốn ca giữ nguyên kết quả và hạch toán. [Lượt đầu](chrome-db33-cancel-initial.json) chưa chạy được resolver vì allowlist của gateway QA chưa có RPC mới; giữ nguyên dấu vết đó, sửa **chỉ cấu hình harness** rồi chạy lại. Không đo tranh chấp khóa hay cố tạo giao dịch song song.

## H04: khi giao dịch đã ghi trước

[Chrome lượt chính sau sửa harness](chrome-db33-commit-retry.json) và [lượt bổ sung](chrome-db33-commit-supplement.json) trên DB33 thật: browser không nhận phản hồi checkout thành công. Bấm **Kết thúc chờ** rồi [xác nhận](H04-committed-confirm.png) trả **`committed`** và đúng biên nhận gốc, không phát lệnh mua, khoản trừ/hoàn, quyền mới hay dấu hủy.

| Ca | Kết quả đúng một giao dịch |
| --- | --- |
| Hòm trùng | Trừ 5.000, hoàn 1.750, còn 56.750, không cấp thêm. [Biên nhận phục hồi](H04-committed-duplicate-receipt.png). |
| Hòm mới | Trừ 5.000, còn 55.000, đúng một khung Pet Board. |
| Bộ Minimalist | Trừ 32.000, còn 28.000, cấp đúng 6 món. Với phản hồi của lệnh kết thúc chờ cũng bị mất, tải lại chỉ đọc và vẫn tìm được kết quả. Đối chứng riêng chủ động xác nhận kết thúc chờ lại đúng ID trả biên nhận gốc; không ghi thêm. |

[Lượt đầu](chrome-db33-commit.json) được giữ nguyên: 3 ca chưa tới resolver vì allowlist của gateway QA chưa có RPC mới, một lỗi runner hai tab chưa định vị; lượt sau sửa **chỉ harness**, không sửa patch, 5/5 đạt. Lượt bổ sung 2/2 đạt, một dòng là kiểm lại hai tab.

## Nâng cấp, quyền đọc và restart

[SQL/API trên Windows Docker](sql33-upgrade-restart.json): **6/6 đạt**. Trên cùng DB thử, migration 32→33 không đổi hàng ví, sổ, kho, báo giá hay hai biên nhận đã có; không sinh dấu hủy giả. Một hòm 5.000 còn 55.000 và một bộ 32.000 còn 28.000: tra cứu và kết thúc chờ trên DB33 trả đúng biên nhận cho chính chủ. Kiểm thấy phiên và cấu hình mặc định dùng `READ COMMITTED`, RLS bật, không có quyền hiệu lực sai trong các role đã đối chiếu. Đây là kiểm quyền/cấu hình và luồng chính chủ, không phải phép truy cập trái quyền.

Một ý định chưa ghi chuyển `unknown` → `cancelled` và gọi lại không đổi sổ. Sau khi **khởi động lại PostgreSQL, GoTrue và PostgREST** trong Docker riêng, hai biên nhận và một dấu hủy vẫn nguyên, **lượt đọc đầu tiên** đã thấy hủy, không cần gửi lại resolver. Đây là restart an toàn, không phải thử crash hoặc mất điện. DB32 chưa có resolver trả HTTP 404/PGRST202, không đổi dữ liệu kinh tế.

## H05 và Q04

Đổi **A → B → A cùng hồ sơ Chrome** bằng đăng xuất/đăng nhập thật đạt. B không hiện hoặc hỏi biên nhận A, ví B 60.000; khi quay lại A, chỉ đọc và hiện đúng biên nhận. Hai tab đã mở báo giá: A gửi một lần xác nhận, tới lượt thao tác ở B nút đã khóa nên **không bấm, không phát lệnh**, chỉ đọc một lần. Thử lại cho cùng kết quả. Không coi đây là bằng chứng cho hai lệnh cùng được gửi, giao dịch chồng nhau, hay bảo vệ mọi client cũ.

## Hồi quy báo giá B2 trên DB33

[Chrome 8 tình huống riêng biệt đạt](matrix.csv) trên đúng cây DB33. [Lượt đầu](chrome-db33-Q01-drop.json) 6/8, giữ hai lỗi kiểm giao diện hoàn/tỷ lệ khi phần hiển thị mới chưa cập nhật. [Lượt bổ sung](chrome-db33-Q03-refund.json) 2/2 sau khi harness đợi đúng phần hiển thị, không sửa sản phẩm.

- **Q01, 32.000 → 28.800:** [giá ban đầu](Q01-initial.png), [giá mới hiển thị nhưng nút mua khóa](Q01-new-preview-blocked.png). DB trả `quote_changed`, không đụng ví/sổ/kho. Người dùng phải **đóng hộp báo giá → kết thúc chờ → xác nhận kết thúc chờ → mở lại và xác nhận mua**. Sau đó một lần trừ 28.800 và cấp 5 món, còn 31.200. Ca tăng 32.000 → 32.800 và ca giữ 32.000 nhưng giảm món kèm xác nhận lại tương tự, lần lượt còn 27.200 và 28.000. Mỗi ca đếm 3 lượt cấp báo giá, 2 lượt checkout, 1 resolver, không cần lượt tra cứu riêng; hai ID nhưng chỉ một giao dịch.
- **Hòm đổi hoàn/tỷ lệ hoặc rời kệ:** báo giá cũ bị từ chối và không ghi. Hai ca đổi điều khoản phải chốt mã cũ rồi xác nhận mới; mỗi ca trừ đúng 5.000 và cấp một món. Hoàn 1.749 chỉ được kiểm ở điều khoản hiển thị, lượt mới không trùng nên không đo khoản hoàn đó thực trả. Hòm rời kệ hiện không còn bán, kết thúc mã cũ nhưng không mua thay thế.
- **Hết hạn:** chờ TTL tự nhiên (~119 giây từ lúc bắt đầu đo) thì Chrome khóa xác nhận cũ, không gửi checkout cũ hoặc resolver; báo giá mới mua sau xác nhận mới, một lần trừ 5.000. Đối chứng riêng rút hạn trên DB thử để kiểm PostgreSQL từ chối `quote_expired` khi UI còn cho thử, không ghi; phải kết thúc mã cũ trước xác nhận mới. Không đo hết hạn trong lúc chờ khóa.

## Web DB33 gặp DB32 thiếu resolver

[Chrome thật + DB32 thật](chrome-db33-on32.json): trong ca lệnh mua chưa được chuyển đi, người chơi chủ động kết thúc chờ nhưng resolver thật trả 404/PGRST202. Tải lại đúng ID cũ, một lượt đọc trả `unknown`, 0 lượt ghi, không tự chuyển RPC cũ; vẫn có nút kết thúc chờ và số dư 60.000, sổ/kho giữ nguyên. Đây là đạt về **không trừ tiền và không tự dọn trạng thái**, không phải tương thích để kết thúc chờ trên DB32. [Lượt fixture đầu](chrome-db33-on32-fixture-first.json) và [lượt route đầu](chrome-db33-on32-route-first.json) dừng tại bước tạo/đăng nhập tài khoản thử do cấu hình QA chưa đúng cho DB32; không phải kết quả luồng sản phẩm.

## Tái lập và bàn giao

1. Từ #112 và các gốc SQL ghim, đối chiếu byte sáu patch, dùng `git apply --check --index` và kiểm cây/manifest trước khi dựng Windows Docker; không dùng cây sản phẩm kế thừa trên nhánh báo cáo. Giữ đúng DB32 cho đối chứng thiếu RPC.
2. Dùng tài khoản giả riêng, kết nối Chrome chỉ qua loopback. Chạy checkout bình thường với dữ liệu chuẩn bị tách sổ, giữ/không giao phản hồi ở lớp thử khi cần. Đếm số xác nhận, số ID, số lệnh đọc/kết thúc chờ, số lần gửi tới PostgREST và số giao dịch; lấy sổ, kho và dấu hủy ở các checkpoint. Khi kiểm lệnh đến muộn chỉ chuyển tiếp yêu cầu thật đã bị giữ **sau** khi nhận kết quả hủy, không ép chồng lệnh.
3. Duy trì kiểm hai thứ tự, lỗi mất phản hồi resolver, tải lại chỉ đọc và hai xác nhận rõ ràng cho lệnh kết thúc chờ. Đo hết hạn Chrome và PostgreSQL riêng. Không thử QA hạ DB, ép khóa, phục hồi deadlock W04 hay truy cập chéo chủ qua API. Chưa đo DB33 trả `unknown` do thiếu ví, và chưa quan sát hai xác nhận cùng tới DB. Đường ghi cũ thiếu UUID và chính sách B3 thuộc lượt Web, không kết luận an toàn từ các ca App.
4. Dọn tài nguyên QA đã tạo; staging sẵn có vẫn khỏe. Chỉ công bố log JSON đã lọc, ảnh cắt, [ma trận](matrix.csv), [mã băm](SHA256SUMS). Không đưa trace thô, thông tin người chơi thật hoặc khóa. Bàn giao cho điều phối; không tự đóng H04/B3/W04.
