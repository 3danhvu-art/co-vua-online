# Gate 01 · Nghiệm thu B3 trên DB34 và phân công kiểm W04 · 18/12/2026

**B3 đạt trong phạm vi tương thích đã giao. Cộng 1 điểm, toàn lộ trình 70/100. Gate 01 BLOCKED.** [Nhóm Shop](../../public-progress.md) đạt 5/5 điểm kiểm chứng trên các bản thử. Giữ FAIL mua Horrorfic của R3.2, hai lỗi kiểm câu chữ trên đề xuất riêng và lỗi W04-W01 trong lịch sử. Chưa duyệt bản tích hợp hay phát hành.

## Căn cứ quyết định

Theo [hai nhóm ưu tiên đã chốt](db34-independent-review.md), web cũ phải dừng ghi an toàn và người chơi phải đối soát được sau cập nhật trong giới hạn mã giao dịch mà từng bản giữ được. Đã có bằng chứng cho cả hai. Dùng lại kết quả mua v2 và quay lui kỳ trước. Không cộng lại A1, A2, B1 hoặc B2.

Từ [46460d4](https://github.com/3danhvu-art/co-vua-online/commit/46460d42f9280e3cb5c497abc96f62cf12f7a9d7) đến [7b5315f](https://github.com/3danhvu-art/co-vua-online/commit/7b5315fad07b1830e68e3f5344a899764c63d94c) rồi [7341df7](https://github.com/3danhvu-art/co-vua-online/commit/7341df794aadc9b64022856e4978d05a39ada47f), chỉ thêm 40 tệp trong hai thư mục báo cáo. Điều phối đã kiểm các blob Git, [10/10 SHA-256 App](../phase-b/20261217T181921Z-app-cli-db34-legacy-handoff/SHA256SUMS), [28/28 SHA-256 Web](../web/20261217T181920Z-web-db34-copy-handoff/SHA256SUMS), [8/8 patch đầu vào](../phase-b/20261217T181921Z-app-cli-db34-legacy-handoff/provenance.json), ma trận, JSON, ảnh và diff. Đây là rà soát bằng chứng và dựng cây Git thử. Điều phối không chạy lại trình duyệt, worker hoặc migration.

### App · Chrome, GoTrue, PostgREST và PostgreSQL thật

[Ma trận cuối](../phase-b/20261217T181921Z-app-cli-db34-legacy-handoff/matrix.csv) có **16 PASS, 0 FAIL, 6 NOT RUN**. Chỉ tính các ca của lượt này. [Báo cáo và cách tái lập](../phase-b/20261217T181921Z-app-cli-db34-legacy-handoff/report.md).

| Ca | Kết quả đã đối chiếu |
| --- | --- |
| [8/8 mua bộ và món cũ](../phase-b/20261217T181921Z-app-cli-db34-legacy-handoff/legacy-bundle-item.json) | #112 và DB31 × bộ và món × hai chế độ. Mỗi ca gửi đúng một RPC sau xác nhận, nhận `500/P0B30`, không xin báo giá hay đổi đường ghi. Từng ví giữ 60.000, sổ giữ một dòng nạp, không cấp món hoặc skin. UI cũ chỉ báo lỗi chung. |
| [DB31](../phase-b/20261217T181921Z-app-cli-db34-legacy-handoff/db34-handoff.json) và [DB32–33](../phase-b/20261217T181921Z-app-cli-db34-legacy-handoff/db34-handoff-retry.json) → web DB34 | 3/3 **hòm** giữ cùng chủ, địa chỉ, hồ sơ và mã. Sau cập nhật và sau tải lại, mỗi lần chỉ đọc một lần. Không tự mua hoặc tự hủy. Trong lúc dừng, mở hộp chưa tạo dấu hủy. [Xác nhận kết thúc chờ](../phase-b/20261217T181921Z-app-cli-db34-legacy-handoff/db34-handoff-paused-cancel.png) tạo đúng một dấu. Sau mở lại, yêu cầu gốc gửi muộn trả `cancelled` đúng mã. Ví còn 60.000, sổ và kho giữ nguyên. |
| [Đã trả tiền](../phase-b/20261217T181921Z-app-cli-db34-legacy-handoff/paid-handoff.json) | Hòm DB31 đã trừ 5.000 trên DB33. Khi DB đã xử lý xong các yêu cầu, nâng bản sao lên DB34 và cộng 321 riêng. Web mới đọc một lần đúng mã, giữ ví hiện tại **55.321**, ba dòng lịch sử và một món. |
| [Không còn mã trên trình duyệt](../phase-b/20261217T181921Z-app-cli-db34-legacy-handoff/paid-handoff.json) | #112 sinh UUID khi mở hòm nhưng không giữ trong vùng lưu đã kiểm. Sau cập nhật thấy 55.000, hai dòng lịch sử và một món. R3.2 mua skin không gửi UUID, còn 60.000, một dòng nạp. Cả hai tra được ví, sổ và kho, không tự tạo biên nhận hay gọi hủy. [Hướng dẫn đối soát](../web/20261217T181920Z-web-db34-copy-handoff/handoff/legacy-update-handoff.md) phù hợp với giới hạn này. |
| [Hộp mở suốt hai lần đổi chế độ](../phase-b/20261217T181921Z-app-cli-db34-legacy-handoff/chrome-db34-primary-B3-no-reload-focus.json) | Khi dừng ở phiên 2 rồi mở ở phiên 3, nút xác nhận cũ đều khóa sau lần đọc chế độ, không phải tải lại. Có hai báo giá và một lần xác nhận v2 hợp lệ, trừ 5.000, còn 55.000. Không ghi nhận sự kiện focus hay đổi trạng thái hiển thị của tab. |

Lượt đầu DB32/33 chưa đối chiếu được ID do công cụ kiểm đọc nhầm vùng lưu. Giữ nguyên hai dòng lỗi ban đầu và dẫn riêng lượt kiểm lại. Mã nguồn có hai vùng theo chủ, một cho hòm và một cho bộ/món. Kết quả hòm chưa bao phủ vùng thứ hai.

**Sáu giới hạn** gồm tác nhân focus, chuyển mã chờ v1 của bộ/món, hàng chờ gateway đích, nâng schema khi DB33 còn đang ghi, hai giao dịch chạy chồng ở DB34 và phục hồi worker từ `40P01`. Không ép nâng DB đang bận. Không suy diễn các ca này đã đạt từ số PASS của B3.

### Web · Đề xuất thông báo chưa sẵn sàng ghép riêng

[Patch câu chữ](../web/20261217T181920Z-web-db34-copy-handoff/copy/db34-mode-unknown-copy.patch) có SHA-256 `6ce38e2625b790fd3815f9d2044a30fc5384698536805baeeb95220dbd0c074f`. Trên bản sao của cây web DB34, điều phối kiểm `git apply --check --index` và dựng lại cây `f020bb3376b4ba57ae4f26dbdf2d5847630b8d26`, riêng web `d79426a7b120eb6654f7d357ca937e1af5232b10`. Mỗi tệp trong [năm bản dịch](../web/20261217T181920Z-web-db34-copy-handoff/copy/locale-inventory.tsv) chỉ đổi một giá trị `shopv2.modeUnknown`. [Câu mới](../web/20261217T181920Z-web-db34-copy-handoff/browser/network-vi.png) mô tả đúng việc tạm khóa mua mới khi chính chủ vẫn có thể yêu cầu kết thúc chờ.

- [Build và test](../web/20261217T181920Z-web-db34-copy-handoff/copy/copy-verification.txt) đạt build, TypeScript và 8/8 ca bổ sung. Cùng bộ `ShopPage.test.tsx` trên gốc DB34 đạt 47/47. Sau khi đổi câu, 45/47 và mã thoát 1. Hai ca phản hồi sai định dạng và mất mạng dùng chung [hằng unknownText cũ](../web/20261217T172546Z-web-shop-compatibility/web/shop-b3-web.patch#L100) trong [bảng kiểm](../web/20261217T172546Z-web-shop-compatibility/web/shop-b3-web.patch#L284-L298). Cần kiểm đủ các assertion sau bước tìm thông báo.
- [Chromium với RPC giả lập](../web/20261217T181920Z-web-db34-copy-handoff/browser/copy-browser-matrix.tsv) đạt 10/10 gồm en-GB kế thừa en-US. Tổng cộng 6 lần đọc biên nhận, 2 lần xác nhận kết thúc chờ, 0 lần xin báo giá hoặc mua. App đã kiểm trên web DB34 gốc, chưa áp đề xuất này.

## Việc tiếp theo · Hai bên chạy song song

Giữ R3.2 và 8 patch gốc. Đọc [quy tắc công bố](../../README.md), [cách dựng DB30](wallet-db30-review.md), rồi kiểm [DB31](db31-patches.sha256), [DB32](db32-patches.sha256), [DB33](db33-patches.sha256), [DB34](db34-patches.sha256). Cây SQL chỉ chứa `supabase/` là `80a38eae8251ca3435fd6af0d0e383e0adc9836c`. Cây toàn repo dùng thử web DB34 là `9488e6029a32b4801474292bf529146c6e0e7b11`. Dùng các bản sao riêng. Chỉ kiểm trên loopback cô lập với tài khoản giả.

**Vì sao trở lại W04.** [Lỗi gốc trên DB29](../phase-b/20261217T121628Z-app-cli-w04/wallet-concurrency.json) xảy ra khi mua và xét thưởng cùng ví. [Các ca DB30](db30-independent-review.md) có bằng chứng SQL, worker thật khi đó chạy tuần tự. DB34 giữ [thay đổi khóa hồ sơ DB30](../web/20261217T140800Z-web-wallet-upgrade/wallet-lock-proposal.patch#L54), nhưng mua mới nay qua [checkout v2](../web/20261217T172546Z-web-shop-compatibility/sql/db34-shop-admission-sql.patch#L319-L343) và [khóa ví](../web/20261217T172546Z-web-shop-compatibility/sql/db34-shop-admission-sql.patch#L191-L220). Cần kiểm đúng đường này. Không mở lại đường mua cũ để thử.

### AI Web · Sửa kỳ vọng bằng patch riêng và kiểm SQL DB34

1. **Tách riêng test khỏi năm bản dịch.** Giữ tệp patch câu chữ như đã công bố. Từ cây đề xuất `f020bb3376b4ba57ae4f26dbdf2d5847630b8d26`, tạo thêm một tệp patch chỉ đổi **một dòng** khai báo `unknownText` ở `web/src/shop/ShopPage.test.tsx` thành câu Việt mới. Giữ so sánh chính xác, hai tình huống, kiểm biên nhận đúng mã, nút mua khóa, số RPC và không xin báo giá. Không lấy kỳ vọng từ chính từ điển chạy thật, nới so khớp, bỏ test hoặc sửa hành vi. Kiểm áp lần lượt hai patch, ghi SHA-256 và cây sau cùng. Chạy trọn 47 ca, bộ web và build trên cây mới. Giữ nguyên log 45/47, lưu mọi lần thử.
2. **Kiểm W04 ở mức SQL, tách khỏi phần câu chữ.** Trên PostgreSQL 17.12 dùng một lần nếu có, kiểm lại ba nghiệp vụ WP08–10 qua báo giá mới và `checkout_shop_quote_v2` ở `quoted_only` cùng chốt ván trên cùng ví. Dùng giao dịch hợp lệ, ghi rõ nếu kết quả chấm là fixture. Ghi khoảng thời gian từng câu lệnh nếu đo được, kết quả commit, chủ, Elo, ví, sổ, kho, biên nhận và gửi lại cùng ID. Đối chiếu thứ tự khóa của đường v2 với đường chốt hiện hành và giới hạn quan sát. Không thay SQL, không tạo DB35. Báo riêng nếu không có môi trường phù hợp.

Đăng hai phần tách biệt tại `reports/r32/web/<run-id>-db34-copy-test-wallet/`. App không phụ thuộc patch test.

### AI App / CLI · Worker thật và giao dịch v2 trên DB34

1. **Ưu tiên W04.** Dùng [R3.2](../web/gate01-r32.patch) trên `6ba0e71b3dfab25d5df29201c4aead58c51c7d82` với cây `da0c1119c77e6cb381c0a1ec07481c92220bf996` cho worker, web DB34 gốc riêng cho Shop. Windows Docker, GoTrue, PostgREST, PostgreSQL và Stockfish thật. Kiểm luồng mua bộ v2 trên cùng ví với ván ranked hợp lệ 20 lượt đơn. Làm đối chứng tuần tự và một lượt hai hoạt động cùng ví trong điều kiện bình thường. Nếu có thể, bổ sung món lẻ và hòm. Mỗi ca dùng dữ liệu độc lập, chốt trước số lượt. Không dùng DB29 để dựng lại lỗi.
2. **Cho thấy điều thực sự diễn ra.** Ghi riêng giờ bắt đầu và kết thúc RPC, mốc DB quan sát được, thời điểm nhận phản hồi và nguồn đồng hồ. Phân biệt tuần tự, chồng RPC, chồng SQL và chưa đo. Đối soát lại sau khi ổn định bằng phiên khác. Với hai Elo 1200, ví 60.000/0, bộ 32.000 và hòa được +25 mỗi bên, kỳ vọng **28.025/25**. Đối chiếu theo giá, phần hoàn và kết quả thực của từng ca. Kiểm một ván, thưởng đúng người đúng một lần, một lần trừ cho lần mua, đúng vật phẩm và không ghi thêm khi gửi lại cùng mã.
3. **Phần bổ sung độc lập nếu còn điều kiện.** Kiểm chuyển mã chờ của bộ hoặc món từ web DB32/33 sang DB34 trên cùng trình duyệt và tài khoản, chú ý vùng lưu riêng của bộ/món. Không lặp các ca hòm đã đạt. B3 đã được tính theo phạm vi đã giao. Nếu thấy hồi quy, báo riêng để đánh giá lại.

Đăng tại `reports/r32/phase-b/<run-id>-db34-v2-worker/`. Nếu thao tác Shop dùng API thay cho Chrome, nêu rõ phạm vi.

### Giới hạn và quyết định sau lượt này

Không ép khóa, tạo deadlock, gây tải, đổi lease hay lặp đến khi có kết quả mong muốn. Nếu có lỗi tự nhiên, giữ bằng chứng theo cùng mã ván, quan sát tự nhận lại và đối soát sau khi ổn định, không chốt tay hoặc bù điểm. Khi có sai chủ, trả dở, trừ sai hoặc ghi trùng, dừng ca liên quan và lưu dữ liệu đã lọc.

Xét riêng hồi quy DB34 và rủi ro còn lại của [W04-W01](w02-w04-review.md). Không bắt buộc tái tạo sự cố cũ để đánh giá lượt mới. Nếu không thấy `40P01`, ghi chưa quan sát và phục hồi từ lỗi đó vẫn chưa kiểm. Không cộng lại điểm A hoặc B. W05, PR2 và P04 vẫn tạm dừng. SEC-020 chờ quyết định riêng.

Chỉ đưa báo cáo đã lọc, checksum và patch đề xuất dạng tệp lên `reports/gate01`. Không tích hợp main, sửa nhánh sản phẩm, mở PR, merge, deploy, thay gói Render, chạm production hoặc chạy migration ngoài DB thử dùng một lần.
