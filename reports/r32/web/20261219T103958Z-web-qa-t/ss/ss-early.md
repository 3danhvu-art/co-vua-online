# WeirdChess · QA T · Bàn giao sớm SS (AI Web)

**SS đủ để điều phối xét riêng trên nền #128**. Kiểm bổ sung trên đúng #129 không phát hiện hồi quy ở những ca đã chạy; chưa phải nghiệm thu mọi tính năng của #129. **Đây không phải quyết định phát hành. Gate 01 vẫn BLOCKED, 72/100.** Không có FLIP, SF2 hoặc thay đổi luật trong ứng viên này.

| Mốc | Nội dung |
|---|---|
| Phiếu T | `aa5de4f998555fc191435f2ac7bfc9a5a2b55e15` (sau `f0892e8`, đúng một commit điều phối) |
| Nền T | `f34b017eda8ad651703d5a5a2c2df3ad43c02df0` / `a2fcfc84062c98353e0669508ad8ef332b2de164` |
| SLIDE → SS → SS + test | `c309ec5e5873cc4c65efc5407e2539d76a95873d` → `cc32fa3257e783564de0983840dbebf1fd4d6a3f` → `92046d1cbf5bbfe3ed0c439ae350d6faedbb50ab` (tree, không phải commit) |
| Chênh main | #129 = `2a7cff7d09b60d00bad03ed77c11b30c0ffb2dca`, thêm 1 commit/77 tệp gồm WeirdBoard/Local/Bot, art, Dung Nham V5 và Guide. Áp riêng đúng 3 patch SS vào bản sao #129: `f25e00d4ff7d50f9e0d28e162a15e6ecf1fc35d0`. |
| Cuối phần Web SS | main `2a7cff7d09b60d00bad03ed77c11b30c0ffb2dca`; reports `aa5de4f998555fc191435f2ac7bfc9a5a2b55e15` trước bàn giao. |

**Nguyên spec.** Bản gốc ở 1280/375 ghi thừa lượt trượt và không đạt. SS bước 2: PASS ở 1280; giữ **FAIL** ở 375 vì spec tìm “Đi lại” trước khi mở Nhật ký. Bước 3 chỉ thêm đường mở Nhật ký khi bị ẩn; spec chạy đích danh đạt cả hai cỡ. Không giảm assertion, không tăng timeout. Không có thay đổi runtime ở bước 3.

**Xoay khi đang trượt.** Trên SS bước 3, Chromium ghi click chuột thật ở +8.5 ms (1280) và +31.2 ms (375), trước hủy/kết thúc và trong 180 ms. Đúng ba bắt đầu ở e4/d5/d5 cho ba ply. Bản bước 1 vẫn lặp khi xoay; gốc cũng lặp. Khi xoay liên tục, click đầu +8.5/+64 ms. Lưu hướng ở sự kiện và các lần sau khi ổn định, danh tính quân, không suy ra FPS. Sau tải lại Tốt trắng d5 không phát lại; qua Nhật ký hoàn tác còn 2 ply, Tốt đen d5; ăn lại đúng một trượt. Luồng riêng tải lại rồi h7–h6 ghi ply thứ 4. Giảm → Đầy đủ, lớp ăn của Horrorfic và kéo/hủy với Minimalist có kiểm riêng. Phép đi hai ply nhanh dùng kích hoạt DOM, **không** dùng làm chứng cứ click xoay tin cậy. Xem [motion.tsv](motion.tsv), [sự kiện đã lọc](evidence/motion-observations.json) và [bundle](evidence/bundles.json).

**Ván cũ và UI kỹ năng.** V2 không thẻ; v3 có hạt thời tiết không thẻ; v3 có thẻ với cardRules 2 và 3 được kiểm bằng UI ở 1280/375. Di chuyển e2–e4, bàn có thẻ chuyển qua màn chuyền lượt, không thẻ đi trực tiếp; tải lại, chọn ô, vị trí nút Undo và phục hồi bản lưu nguyên vẹn được đối chiếu. V2 không có trường thẻ theo thiết kế, không chế một fixture giả rồi báo PASS. Giữ hai FAIL trong probe ban đầu dùng v3 có bộ bài nhưng thiếu cardRules, bị từ chối mở như hợp đồng. Probe hợp đồng sau kiểm đúng cardRules 3 và xác nhận bản không rõ luật vẫn nguyên nội dung, không tự chuyển đổi. Không bật ruleset 4 trong luồng người chơi. Fixture riêng của giao diện thử kỹ năng xử lý Ban Phước, nghỉ/đi về, tự phá Khiên v.v. Ca #128 Vua a8–a7 có/không thẻ trong shared kiểm theo luật engine, **không phải** thao tác browser đối với thế đó.

**Hồi quy.** Build Web ghim và build shared đạt. SS: Web 1124 passed (1124); shared 925 passed (925); prototypes/weird-skills 128 passed (128). Focused WeirdBoard.v4 + WeirdLocal.cards: 46 passed (46); gambler.test: 51 passed (51). Board reorientation 1 ca trên gốc/SLIDE1 giữ FAIL; trên SS đạt. Không cộng lẫn bộ đếm giữa các bản. #129 có bản build, chạy spec chuyển động và click tin cậy ở hai chiều rộng; bộ lava-warning-frame chạy riêng (chính spec tự đặt 360 px trong hai ca đầu). Xem tình trạng đủ từng phép kiểm trong ma trận. Không tuyên bố full suite trên #129 khi chỉ có targeted smoke.

**Giới hạn.** Browser Linux 375 px mô phỏng, không phải thiết bị thật, không đo FPS. Không dùng kết quả App điền vào Web. Chỉ mô phỏng hồ sơ QA và kiểm luật/ván cục bộ; không Auth/DB thật, hạ tầng, phát hành hoặc PR. Cần chủ dự án và điều phối đối chiếu AI App trên đúng nền trước quyết định. Không tự bật luật, không chuyển Gate.

[Tái lập](ss-reproduce.md) · [13 đầu vào gốc](evidence/inputs.tsv) · [Thông tin lượt chạy](evidence/run.json) · [SHA-256](SHA256SUMS).

**Hướng ổn định:** [Lấy mẫu ngay trước nước kế](evidence/settled.json), sau 650 ms mỗi ply; xem cả một và hai lần xoay. Không suy ra hướng ổn định từ thời điểm click.
Ở cả hai cỡ và cả hai ca bấm (một/hai lần), ô đầu trước khi đi là a8; sau khi ổn định qua ba ply là h1 → a8 → h1. Xoay đôi vẫn 3 lần trượt/3 ply là kết quả hoạt ảnh, không chứng minh bàn sẽ giữ hướng Trắng hoặc FLIP đã được sửa.
