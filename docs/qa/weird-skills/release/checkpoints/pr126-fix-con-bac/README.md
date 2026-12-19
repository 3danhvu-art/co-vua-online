# PR #126 · Sửa hai mốc lộ Con Bạc

**Kết luận: đủ điều kiện kỹ thuật để Vũ merge mã giai đoạn 1 trên đúng cặp head/main này, với v4 vẫn tắt.** Hai lệch mốc lộ Con Bạc đã hết trên các ca tái hiện. Không phải phê duyệt mở v4 cho người chơi.

- **Đối tượng:** [commit sửa `808dd8a`](https://github.com/3danhvu-art/co-vua-online/commit/808dd8a78626f91d1ddb26a28927601ac2a179b9), con trực tiếp của [bản bị giữ `f04c9cb`](../pr126-f04c9cb/README.md). Main `fc43ee2e955e5f53f9833c9bbf2b18e75b444c4d`; GitHub tạo test-merge `f0885356a92667b706541dc97e95f0987046339f`, tree `b94d87390134bc433a42d914f866d25f960b9f74` khớp tree head. Chỉ 3 tệp thay đổi kể từ lần kiểm trước: `moves.ts`, `gambler.test.ts` và bàn giao v4. Đã so blob của cả ba tệp local với GitHub.
- **Phạm vi:** đánh giá giai đoạn 1 dưới cổng `ruleset: 4`. Bản sửa không đổi đường tạo ván ở web hoặc server. Không merge, không triển khai và không chứng nhận sẵn sàng bật v4 trên web.

## Kết quả đúng luật
1. **Bị Khiên/Phản Chấn đỡ:** quân đứng nguyên ô, kết quả xúc xắc đầu hàng vẫn tiêu, không phát sự kiện lộ, đối thủ không thấy kỹ năng hay hàng chờ; kỹ năng thụ động không bị tiêu. Có Break xuyên và thực sự ăn ngoài tầm thì mới lộ, đúng một lần. Ví dụ Xe Con Bạc d4→f6 bị đỡ, đối xứng d5→f3. 48 ca có đối xứng hai màu ( gồm đã lộ/chưa lộ, đường thường/chéo, Break/có bảo hộ/không bảo hộ): **44/48 trước → 48/48 sau**. [Trước](evidence/baseline-protection.json) • [sau](evidence/fixed-protection.json).
2. **Tốt có buff Tự Tin:** `7k/8/5p2/8/2pP4/8/8/K1R5 w - - 0 1`; c1xc4, h8–g8, d4xf6. Vì nước ăn chéo hai ô vượt tầm của **loại quân thực tại thời điểm đi**, Con Bạc phải lộ cho đối thủ dù đang có thêm buff. Tái hiện cả hai màu: **2/2 ca có buff đã sửa**, 2/2 đối chứng không buff vẫn đúng (4/4). [Kết quả](evidence/lane-boost.json).
3. **Chiếu và tương thích:** ma trận [36 ca](evidence/lane-gambler.json) còn **34/36** như trước. Hai ca còn lại là hạn chế đã công bố của giao diện v4 **có bài**: danh sách có thể bỏ sót ô né chiếu duy nhất mặc dù luật thực nhận nước. Cả hai màu của đối chứng **không bài** vẫn hiển thị ô. Không tính hai ca chờ này là pass, cũng không suy ra toàn bộ phối hợp đã được chứng nhận. Trước khi mở v4 còn cần kiểm replay/save v4, phần thẻ/năng lượng và các cửa phát hành đã nêu. Hồi quy 18 ván lưu Chromium, 24 Bot và 8 ca sương là bằng chứng tại `f04c9cb` ở [vòng trước](../pr126-f04c9cb/README.md), không cộng như đã chạy lại hôm nay.
4. Sáu regression chính (hai màu cho Khiên, Phản Chấn và Tự Tin) **đều đỏ trước, xanh sau**. `tsc` và bộ native + prototype: **1.049/1.049**, không bỏ qua; nhóm chuyên biệt 49/49 nằm trong kết quả, không cộng chồng.

## Tự chạy
Checkout PR SHA ở trên; cài dependencies theo lockfile rồi chép 3 runner tại [evidence](evidence/) vào gốc checkout (đường import tương đối). Chạy `node --import tsx independent-protection.ts`, `node --import tsx lane-boost.ts`, `node --import tsx lane-gambler.ts`. Các JSON lưu màu, FEN, hành động, kỳ vọng và kết quả. Đây là ca định hướng, không phải phép đo tỷ lệ xảy ra trong ván chơi tự nhiên.

## CI và giới hạn phát hành

[GitHub CI 50465802568, job 155715563817](https://github.com/3danhvu-art/co-vua-online/actions/runs/50465802568/job/155715563817) **success**, log xác nhận checkout `f0885356a92667b706541dc97e95f0987046339f`. Build shared/server/web đạt; 923 shared + 92 server + 1.123 web = **2.138 Vitest**; **11/11** Chromium PR smoke. Không cộng các bài local trùng với CI. PR mở, không draft, mergeable tại lần kiểm cuối; nếu head/main đổi, kiểm lại cây ghép và CI. Đừng coi merge là lệnh mở luật 4.
