# PR #130: kiểm trước merge, giai đoạn 1 v4

**Kết luận: giữ draft, sửa C4 × Ban Phước × Tự phá Khiên.** Không sửa code, không merge hoặc triển khai trong lần rà này. Nhánh thời tiết giai đoạn 2 có thể làm độc lập theo spec (đặc biệt ma trận/seed); khi #130 sửa xong cập nhật nền, không ghép thay đổi thời tiết vào PR này. Cửa bật v4 vẫn riêng.

- [PR #130](https://github.com/3danhvu-art/co-vua-online/pull/130): `feat/weird-cards@0e1cc9c6ab26a318ca2adcfe9c5d62e91d43f3b3` vào `main@f34b017eda8ad651703d5a5a2c2df3ad43c02df0`. Bản ghép thử `9e941296a2e245be3cd4aa00ef958f51dd004e30`, tree `61f2ad52388bcb35dfcf35b64ec575d0d13409d1`.
- [CI](https://github.com/3danhvu-art/co-vua-online/actions/runs/50476802497) checkout đúng bản ghép: build đạt; 933 shared + 92 server + 1.132 web = 2.157 Vitest, 11 Chromium smoke đạt. Không cộng các ca dưới vào CI hay gọi là ván ngẫu nhiên.
- PR truyền ruleset của bản lưu; không đặt v4 làm mặc định cho ván mới. Không kiểm chứng/không mở v4 trên production ở đây.

## Lỗi kết thúc ván sớm (hai màu, không bài/thời tiết)

| Phe | FEN | Trình tự đúng |
|---|---|---|
| Trắng | `r5nk/5K2/5NP1/8/8/8/8/4rr2 w - - 0 1` | Mã f6 Ban Phước gỡ Sợ Hãi cho Tốt g6; Tốt g6–g7 tự phá Khiên chiếu hết |
| Đen | `4RR2/8/8/8/8/5np1/5k2/R5NK b - - 0 1` | Mã f3 Ban Phước; Tốt g3–g2 tự phá Khiên chiếu hết |

Ruleset 4; quân Mã mang `bless`, Tốt mang `shield` và bị `fear`. Đây là thế dựng xác định, không dùng RNG. **Thực tế 2/2:** trạng thái ban đầu báo hòa bí, `blessCanAct` trả false, API từ chối ban phước. Đối chứng trạng thái sau khi giải Ban Phước bằng hàm engine: 0 nước thường nhưng đúng 1 nước tự phá Khiên; đi bằng API và chiếu hết. Trong thế thêm một Tốt để tránh dán nhãn hoà sớm, Ban Phước qua API thật rồi Tự phá Khiên qua API thật cũng thành công (hai màu); không còn Ban Phước thì hòa bí có cơ sở. Đây là cửa C4 của **kỹ năng giai đoạn 1** chưa đạt, không phải lý do hoãn xử do thẻ giai đoạn 3. Không quy kết lỗi mới do PR tạo.

[Ca chính](bless-shield.cjs) · [Kết quả hai màu](bless-shield.jsonl) · [8 ca Bot/đối chứng độc lập](c4-controls.json) · [Runner](c4-controls.ts). Chép runner vào **gốc** checkout cây ghép, dùng `node -r tsx/cjs bless-shield.cjs` hoặc `npx tsx c4-controls.ts` sau khi cài dependency theo lockfile.

[Điểm sửa](https://github.com/3danhvu-art/co-vua-online/blob/0e1cc9c6ab26a318ca2adcfe9c5d62e91d43f3b3/shared/src/weird/moves.ts#L970-L1016): truy vấn sau hành động miễn phí xét nước thường, lá tốn lượt và các hành động miễn phí, nhưng thiếu nước Tự phá Khiên hợp lệ. Dùng cùng phép xác định có nước đi cho status, hành động và Bot, tránh gọi vòng; thêm test đỏ→xanh hai màu và giữ đối chứng không thể gỡ. Chạy lại CI trên head/base mới.

## Những phần đạt hoặc ngoài phạm vi

- **Replay**: [4/4 ván luật 4](v4-replay-results.json) có seed 7 và bộ bài; các quân mang Khiên Xe/Mã, hai màu; replay toàn state và đi tiếp từ prefix khớp, không truyền luật 4 thì bị bác như đối chứng. [12/12 checkpoint cũ](legacy-results.json) so với main: Ice 7/8/9, Force Castle và Sương Mù cardRules 2/3; so chín nhóm trạng thái và lựa chọn nước kế. [Runner v4](v4-replay-lane.ts), [runner cũ](legacy-run.cjs). Dữ liệu đầu vào lấy ở nhánh QA mốc 8bd5ab2 (checkpoint legacy/native.json; trích pr126-p1/evidence/loadout.json.gz).
- **Dịch Chuyển / thông tin ẩn**: 44/44 test native hiện có; [16/16 ca đối xứng](swap-mirrors.json) hai màu × có/không Sương × có/không kỹ năng × legacy/v4. Đổi chỗ hợp lệ vượt qua quân ẩn ở giữa; đổi chỗ không thật không biến thành bump, không tiêu lượt. [Runner](swap-mirrors.ts).
- **Giao diện và ngôn ngữ**: danh sách quân đang nghỉ dùng góc nhìn; 5/5 test dịch và [90/90 đối chiếu khóa + tham số](locale-placeholders.json) trên 5 locale ngoài vi. Đây là kiểm tra catalog, không phải biên tập viên bản ngữ xác nhận. Các tooltip trong trận luật cũ và lời hứa đỡ Đá Đè trong tooltip v4 cần kiểm lại trước bật tính năng (Đá Đè thuộc giai đoạn 2).
- **Không gọi là đã hoàn tất toàn bộ C4**: thử lại [matrix thẻ](cross-v4.cjs) với `node cross-v4.cjs <checkout> 9e941296a2e245be3cd4aa00ef958f51dd004e30`: 60/100 khớp, 40 lệch khi lá miễn phí Hạ Nhiệt là cách duy nhất tránh chiếu hết, 10/10 đối chứng áp lạnh trước đúng. Không mới so với checkpoint #126, để cửa thẻ/nguồn năng lượng ở giai đoạn sau; không trộn với lỗi cần sửa ở trên.

### Cập nhật cuối lượt

- [Bài kiểm replay qua 2 component web](web-replay.md): 6/6 Vitest gồm 4 kiểm tra phiên bản và 2 luồng thực trong jsdom (chọn a3–a2 sau Khiên ở cả Bot và Local, ghi lại và khôi phục). Không phải test Chrome thật. [Log](web.log) · [runner](pr130.replay.diagnostic.test.tsx).
- Trong khi rà PR, `main` đã nhận #129 → `2a7cff7d09b60d00bad03ed77c11b30c0ffb2dca`. CI/fixtures trên ghi cho base `f34b017`; sau bản sửa cần chạy lại đúng head và main mới nhất.
