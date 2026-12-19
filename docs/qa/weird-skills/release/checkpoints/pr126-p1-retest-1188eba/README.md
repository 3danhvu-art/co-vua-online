# PR #126 · kiểm lại ba sửa đổi giai đoạn 1

**Phán quyết QA:** Ba lỗi đã báo trên `4497584` không còn tái hiện. Đủ điều kiện kỹ thuật để Vũ **merge mã giai đoạn 1 với ruleset 4 vẫn tắt** trên đúng cây bên dưới. Đây **không phải** duyệt bật luật 4 cho người chơi, hay đồng ý ngầm ba quyết định gameplay. Nếu yêu cầu merge đồng nghĩa bật v4, hoặc muốn mọi luật phải được chốt trước khi vào main, **chưa merge**. Dot không sửa mã sản phẩm, không merge, không deploy.

## Đúng phiên bản và đúng phạm vi

- [PR #126](https://github.com/3danhvu-art/co-vua-online/pull/126): mở, không draft, `feat/weird-luat-moi@1188ebad138c208ddb0ef6e385004c3effddb34c` vào `main@fc43ee2e955e5f53f9833c9bbf2b18e75b444c4d`. Sửa gameplay ở [0db523c](https://github.com/3danhvu-art/co-vua-online/commit/0db523cbd4195a4af00aee9033a757cd8cb1f7fe); sau đó cập nhật main.
- [Merge tạm GitHub đã test](https://github.com/3danhvu-art/co-vua-online/commit/f7d7b7fa868ecdea6a1caccb5f7b351ba321fc56) và đầu PR cùng Git tree `0a21b866956ae203f00ab9ff8762e3a164d19a00`. 105 tệp +7.396/−218, tính cả mã QA kế thừa từ bản đầu. Không dùng kết quả CI trên nền cũ `777c820`.
- [CI đã hoàn tất, thành công](https://github.com/3danhvu-art/co-vua-online/actions/runs/50460548815/job/155698890947). Log checkout đúng `f7d7b7f`; build/typecheck, 911 shared + 92 server + 1.123 web = 2.126 Vitest, và 11 Chromium **smoke**. Đây không phải toàn bộ E2E.
- Dev nói 11 test hết giờ hoặc vượt ngưỡng trong các lần chạy nặng trên máy, không liệt kê đủ danh tính 11 ca. Không nhầm với 11 smoke trong CI. Dot chạy riêng **shared + prototypes/weird-skills: 1.037/1.037, 64 tệp**, `--maxWorkers=2`, không fail/skip. 911 test shared trùng CI; **không cộng hai tổng**. Không chứng minh máy nào cũng đạt ngưỡng thời gian hay không thể flake.
- Mã tạo ván [Local](https://github.com/3danhvu-art/co-vua-online/blob/1188ebad138c208ddb0ef6e385004c3effddb34c/web/src/weird/WeirdLocal.tsx#L183), [Bot](https://github.com/3danhvu-art/co-vua-online/blob/1188ebad138c208ddb0ef6e385004c3effddb34c/web/src/weird/WeirdBot.tsx#L215) và phần dựng lại bàn chung không truyền `ruleset:4`; không thấy đường server công khai bật v4 trong bản này. Tuy vậy [workflow deploy trên push main](https://github.com/3danhvu-art/co-vua-online/blob/fc43ee2e955e5f53f9833c9bbf2b18e75b444c4d/.github/workflows/deploy-web.yml#L3-L13) khớp các tệp web/shared, nên merge có thể triển khai **ứng dụng v4 vẫn tắt**, không đồng nghĩa không triển khai gì.

## Kiểm lại độc lập trên cây trên

| Điều kiện | Kết quả quan sát |
|---|---|
| Nghỉ Cái Đã × Hố Sụt | 12/12 ca mới hai màu (an toàn/hố/được Khiên bảo hộ, đang hoặc không bị chiếu). Đặt vào hố khi không chiếu: chết ngay một lần, đồng hồ 99→0; không đổi bên, không tăng lượt thời tiết. Đặt quân không được bảo hộ để chặn chiếu vào đúng ô hố: danh sách đích, engine và Bot đều không cho làm; input không đổi. Khiên bảo hộ hoặc ô an toàn chặn chiếu hợp lệ. Chạy lại 8/8 ca đi thường/đặt về của báo cáo cũ. |
| Tự phá Khiên xét từng nước | 10/10 ca mới. Chỉ một nước phá Khiên chiếu hết: cả hai màu đi được khi có/không có thời tiết hoặc bài hoặc cả hai; hố thật ở **đúng ô đích** loại nước phá không còn tạo chiếu. Chạy lại 8/8 đối chứng Hậu/hai màu. Tổng cộng 38 ca native ở hai dòng đầu, một số thế trùng nhau, **không** phải 38 ván độc lập hoặc 38 thế độc nhất. |
| Bot Chromium dùng kỹ năng | 12/12 khi Worker thật hoặc trả kế hoạch rỗng: hai màu × chỉ Ban Phước/đặt quân nghỉ để thoát/đối chứng có nước thường. Cả 4/4 ca trước đây bị kẹt khi kế hoạch rỗng nay đi tiếp được. Thêm 12/12 ở hai tình huống Worker không khởi tạo hoặc không trả lời tới watchdog. Cả 24/24 luồng đều kết thúc lượt đúng; 16 cứu bằng kỹ năng, 8 đối chứng. Thử hook thật trong Chromium, không phải v4 đã mở trên web. |
| Giữ ván cũ | 12/12 checkpoint native khớp main và 18/18 luồng Chromium (9 Local, 9 Bot): Ice seed 7/8/9, ván thẻ Sương Mù có cardRules 2/3; dữ liệu không bị tự ghi lại khi mở, đi thêm và tải lại giữ được nước. Có đối chứng native Force Castle. Không dùng kết quả này để chứng nhận save/replay v4. |

Ví dụ interposition: `k3r3/8/8/8/8/8/P7/4K3 w - - 99 24`, Tượng đang nghỉ sẵn sàng đặt ở e2, kiểm ô an toàn/hố/hố có Khiên, sau đó đảo màu. Ví dụ self-break: `r5nk/5K2/5NP1/8/8/8/8/4rr2 w - - 0 1`, Tốt Khiên g6→g7# khi hợp lệ; đảo màu g3→g2#. [Kết quả engine](evidence/core-v2.json) và [runner](evidence/combined-core-v2.ts) lưu FEN, seed, trạng thái thật/mong đợi. [Worker bình thường/rỗng](evidence/bot-results.json) · [mất Worker/watchdog](evidence/bot-outage.json) · [18 luồng save](evidence/browser-results.json). Đợt này kiểm định hướng bản sửa; không trình bày 5.000 ván của đầu PR trước như số liệu chạy lại trên SHA này.

## Không gộp ba quyết định vào việc duyệt mã

| Cần Vũ quyết trước khi bật v4 | Mã thử hiện dùng |
|---|---|
| Dịch Chuyển tiêu kỹ năng sau một lần/ván hay được dùng lại? | Một lần/ván, ngoài việc nước đổi chỗ tốn một lượt. |
| Kỹ năng Con Bạc **và cả hàng xúc xắc sắp tới** có cho đối thủ thấy từ đầu không? | Có. Không suy ra từ việc Trinh Thám công khai. |
| Đã chọn Tự phá Khiên nhưng đường bị quân ẩn chặn thì tính ra sao? | Theo mô tả dev: va quân ẩn sẽ mất lượt **và mất Khiên**; phân biệt với thao tác không hợp lệ bị bác trước khi thực hiện. Chưa là luật đã duyệt. |

[Các quyết định và các phần còn hoãn](https://github.com/3danhvu-art/co-vua-online/blob/1188ebad138c208ddb0ef6e385004c3effddb34c/docs/qa/weird-skills/v4-p1-handoff.md). Trước khi bật v4: cần replay v4, hành vi C4/thẻ-năng lượng, đường thật có bài/ẩn quân, và các gói thời tiết/giao diện về sau theo phạm vi. Đợt này không kiểm toàn bộ ba lựa chọn chưa chốt, không tuyên bố đủ phát hành v4 hay cân bằng. Nếu đổi head/base hoặc chính sách làm đổi mã, chạy lại gate liên quan trên cây ghép mới.

## Tái chạy

Dùng Node 22+, dependencies theo lockfile. Chạy `npm exec -- vitest run shared/src prototypes/weird-skills --maxWorkers=2` (xem [danh sách kết quả theo tệp](evidence/vitest-summary.json)). Chép `evidence/combined-core-v2.ts` vào thư mục gốc checkout và chạy `node --import tsx combined-core-v2.ts`. Hai runner lịch sử và cách dựng địa chỉ dùng [checkpoint trước](../pr126-p1/README.md). Với Chromium và native replay, xem [hướng dẫn runner](../pr126-p1/browser-howto.md), cung cấp đúng thư mục main/candidate/merge và seed fixture cũ thay vì dùng repo production. Các file trong `evidence/` là script và kết quả đã lọc trên dữ liệu tổng hợp, không cần tài khoản thật.
