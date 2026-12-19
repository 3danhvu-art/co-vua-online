# PR #126 · Kiểm trước merge, WeirdChess giai đoạn 1
**Kết luận: GIỮ PR; chưa duyệt merge, chưa bật ruleset 4.** Có chênh lệch tái hiện trong cơ chế giai đoạn 1 và một quyết định làm đổi kết quả ván cần chủ game chốt. Đây là duyệt một gói kỹ năng có cổng phiên bản, **không** đòi giai đoạn 1 phải giao nốt giai đoạn 2–3.

## Mẫu được kiểm

- [PR #126](https://github.com/3danhvu-art/co-vua-online/pull/126), mở, không draft, GitHub tính được phép gộp không xung đột. Head `4497584ce94ebe0954eb307bae6d5a4451f1ab7d`, base `777c8206bc09137f6c22d2112b8a502cb50460fc`, merge base `6079986e564e3c475c0de917c79f7b83322b1673`. Nhánh hơn 38, sau 11 commit.
- Commit ghép **kiểm tra** `2deb8b894a43a7fcd33804f07d6d18b42c7f6232`, tree `b8fffdfd96931db1e919a7182e4974316a7ebcb3`. [CI](https://github.com/3danhvu-art/co-vua-online/actions/runs/50456368311) checkout đúng commit này: build chung; Vitest **904 shared + 92 server + 1.124 web**; **11** ca Chromium `@pr-smoke` đạt. Khác với số do dev tự chạy trên head; không phải toàn bộ E2E hay cổng duyệt cân bằng. Native QA độc lập bên dưới chạy trên **head**, không phải trên server/web sản xuất.
- So với base: 103 tệp thay đổi (+7.220/−215), không xóa tệp, không có schema/server/workflow trong danh sách đổi. Cả **43 đường dẫn** của diff lịch sử QA `3ee0e95..7033b55` đều xuất hiện trong 103 tệp; không chỉ tài liệu/mẫu HTML, mà còn engine, nước đi, lá, thời tiết. Không hàm ý 43 tệp nguyên nội dung cũ. [Kiểm tra PR](https://github.com/3danhvu-art/co-vua-online/blob/2deb8b894a43a7fcd33804f07d6d18b42c7f6232/.github/workflows/pr-checks.yml) và [workflow đẩy web](https://github.com/3danhvu-art/co-vua-online/blob/2deb8b894a43a7fcd33804f07d6d18b42c7f6232/.github/workflows/deploy-web.yml) khác nhau: merge vào main có `shared/**`, `web/**` sẽ kích hoạt luồng deploy web. Cổng v4 tắt không làm cho merge trở thành staging.

**Cập nhật ngay trước khi lưu:** `main` thực tế vừa tiến lên `fc43ee2e955e5f53f9833c9bbf2b18e75b444c4d` qua [#122 – hình đại diện/khung Shop](https://github.com/3danhvu-art/co-vua-online/pull/122). So với main này nhánh hiện hơn 38, sau 12 commit. #122 không có tệp trùng diff ròng của PR #126; tuy nhiên run xanh được trích dẫn và browser QA trên cây ghép **vẫn dùng base `777c820`**, không phải `fc43ee2`. Phải tính lại cây ghép và chạy CI sau khi sửa.

## Kiểm thử độc lập

| Phần | Kết quả trên head |
|---|---|
| Loadout thật Khiên → Phản Chấn → Break | **48/48 đạt** cả hai màu: bước hồi chữ +, cấm ăn/chiếu khi hồi, quân khác được đi, Break xuyên và Phản Chấn làm choáng. |
| C8–C10 × độc / bảo hộ / Xe góc | **5.000/5.000** chuyển trạng thái đầu đúng, 2.500 cặp màu với seed `194003 + floor(id/2)`; 140.928 hành động, 1.666 ca Xe góc chết độc tại nước đầu. Không xử hòa sai ở nước đầu; không phát hiện sai quyền nhập thành hoặc đồng hồ ở các bước được giám sát. 642 ván kết thúc, 4.358 chạm trần 32 hành động, không lần nào dừng vì không đi được. Thế stress có chủ đích; các nhãn oldShield/shield dùng cùng kỹ năng thực v4 trong lô này, không được xem là bảy cơ chế độc lập hay ước lượng cân bằng. |
| Lạnh cũ/mới × nhập thành, đóng băng, en passant | **112/120 đạt**. Cả 12 ca trước kia Xe góc chết lạnh còn giữ quyền nhập thành nay đạt. 8 ca còn lại: Tốt sống trên Tường Băng bị ăn qua đường. Lỗi cũng đã có trong [đối chứng trên main cũ](../19-12-mixed-old-new/README.md); không gán nhầm là lỗi mới của PR. |
| C4 × Khiên × Xe/nhập thành/Force Castle | **60/100 đạt**, 40 chênh với đặc tả kết hợp; 10 đối chứng hạ nhiệt từ nước trước đúng. Thẻ miễn phí là lối cứu đơn độc nhưng engine có thể khóa nước chiếu hợp lệ hoặc xử mat sớm. Đây là cổng tích hợp *khi bật bài*, không phải yêu cầu đưa tất cả C1–C6 vào giai đoạn 1. |
| Save cũ | **12/12 fixture lịch sử** khớp main và head ở các trường được so (bàn, lá, lượt, quyền nhập thành, EP, bộ đếm, thời tiết). Bao gồm ba Ice 7/8/9, ba mốc Force Castle v2 và sáu save Sương Mù có cardRules 2/3; không khẳng định mọi save cũ. Trên **cây ghép** so với main: Chromium 138 **18/18** (9 Local, 9 Bot), Ice 7/8/9 và v2/v3 dạng không nước, sau 1 hoặc 3 hành động. Bản lưu không bị sửa khi mở; đi thêm và tải lại thành công. Kiểm riêng, không quy kết đã test physical phone. |
| Replay v4 | **4/4** chuỗi v4 có bước hồi Khiên hợp lệ khi chơi nhưng replay hiện không nhận đúng phiên bản và từ chối bước đó. Nằm trong tồn đọng dev đã nêu trước khi bật v4; không phải lỗi save v3. |

## Vấn đề cần xử lý

1. **Nghỉ Cái Đã × Hố Sụt đang mở: quân thoát chết.** Ca độc lập cho hai màu + đối chứng thường/hết hố. Seed 7, trắng `7k/p7/8/8/8/8/1P6/K7 w - - 12 24`, Xe dự bị tới hạn, Hố Sụt ở e2. `{returnId:"h1",to:"e2"}`, sau đó `e2→f2` trong chính lượt ấy: engine cho Xe thoát khỏi hố; Xe đi đường thường vào cùng ô thì nhận `fell`. Đen đảo màu: tương tự tại e7. [Bàn giao](https://github.com/3danhvu-art/co-vua-online/blob/4497584ce94ebe0954eb307bae6d5a4451f1ab7d/docs/qa/weird-skills/v4-p1-handoff.md) quy định được đặt vào ô nguy hiểm nhưng phải xử hiệu ứng như bước thường; [playReturn](https://github.com/3danhvu-art/co-vua-online/blob/4497584ce94ebe0954eb307bae6d5a4451f1ab7d/shared/src/weird/game.ts#L956-L966) chỉ gọi cùng-lượt. Cần xử **hiệu ứng vào ô**, không tăng đồng hồ thời tiết hay đổi lượt vì thao tác miễn lượt. Kiểm cả hiệu ứng thực sự trên ô, bảo hộ, bên thua/thắng và khi hành động giải chiếu có còn hợp lệ không.
2. **Tự phá Khiên trong ván có seed/thời tiết:** [factory](https://github.com/3danhvu-art/co-vua-online/blob/4497584ce94ebe0954eb307bae6d5a4451f1ab7d/shared/src/weird/game.ts#L118-L133) mặc định tạo thời tiết khi có seed; [bộ sinh nước](https://github.com/3danhvu-art/co-vua-online/blob/4497584ce94ebe0954eb307bae6d5a4451f1ab7d/shared/src/weird/game.ts#L702-L709) tắt hoàn toàn Tự phá nếu có thời tiết, lá, Dịch Bệnh, cổng hoặc dở nước phụ. Trắng: `r5nk/5K2/5NP1/8/8/8/8/4rr2 w - - 0 1`; Tốt g6 mang Khiên. Không thời tiết: chỉ còn Tự phá g6→g7#, thắng. Cùng bàn, `initWeather(7)`, chưa có ô hiệu ứng: engine báo **hòa hết nước**, bác chính nước ấy. Đen phản chiếu `4RR2/8/8/8/8/5np1/5k2/R5NK b - - 0 1`, g3→g2#: tương tự. Đối chứng Hậu riêng: không thời tiết 2/2 hợp lệ; thêm thời tiết/bài/both thì 6/6 bị bác. Đây là quyết định kế thừa từ lab, không phải câu chữ rõ của C12. Đề xuất bỏ chặn toàn chế độ; kiểm hành động cụ thể theo luật hiện có. Nếu chủ game *muốn* cấm, ghi rõ ngoại lệ và duyệt cả hệ quả hòa ở thế này trước khi ký.
3. **Điểm cần chủ game quyết, không gộp chung thành “đã duyệt”.** Dịch Chuyển: PR tiêu kỹ năng sau **một lần/ván**, khác với ý “mỗi lần tốn một lượt” nếu không định giới hạn số lần. Con Bạc: công khai kỹ năng, bộ đếm và hàng xúc xắc từ đầu; đặc tả nêu rõ công khai Trinh Thám nhưng quy tắc hiển thị của Con Bạc cần xác nhận. Nếu giữ công khai, xác nhận riêng việc đối thủ thấy cả hàng chờ; nếu ẩn, sửa mô hình góc nhìn để không dự đoán sai chiếu. [Các quyết định còn lại](https://github.com/3danhvu-art/co-vua-online/blob/4497584ce94ebe0954eb307bae6d5a4451f1ab7d/docs/qa/weird-skills/v4-p1-handoff.md) như điều kiện đổi quân khống chế, nhóm kỹ năng loại trừ, cách tương tác Phản Chấn khi giải chiếu là quy tắc gameplay, không phải kết quả CI.
4. **Hoãn đúng phạm vi:** không có nút tạo ván v4 công khai là *chủ ý*. Chưa chứng nhận C7 với lá Chống Đỡ, Khiên × Đá Đè, T1–T3, C1–C6/N1–N9, replay có dùng v4, bot khi worker không có nước cứu, giao diện hai góc nhìn/quân nghỉ hoặc việc dịch các ngôn ngữ còn thiếu. Không gán “đạt staging/live” cho những phần này. Legacy normalization của en passant dùng chung cho hai version, nên không suy rộng “mọi nước cũ y nguyên” từ một kiểm tra ví dụ.

**Bot trình duyệt, lỗi riêng của giai đoạn 1.** Trên cây ghép `2deb8b8`, Chromium với hook React `useWeirdBot`: khi chỉ có Ban Phước hoặc đặt quân nghỉ về mới tiếp tục được, worker thật chạy được 4/4. Cùng bốn ca (hai màu mỗi cơ chế), ép worker trả kế hoạch rỗng: **4/4 kẹt**, bàn còn sống nhưng không có hành động nào được áp và console báo lỗi. 4 ca đối chứng còn nước thường đều tiếp tục. Đây là lỗi nhánh dự phòng, không phải bot kẹt mọi ván. Cần cho fallback thử các kỹ năng miễn lượt hợp lệ rồi đi tiếp; kiểm cả mất worker và trả kế hoạch không dùng được.

**Điều kiện xét lại:** nhận SHA mới; giải quyết Hố Sụt và bot dự phòng; quyết định hoặc sửa Tự phá Khiên, Dịch Chuyển và thông tin công khai của Con Bạc. Chạy lại các ca lỗi + đối chứng và save cũ trên cây ghép với main mới nhất. PR không được sửa/merge, không mở game hay deploy bởi QA.

## Reproduce

Dùng checkout head như trên và Node 22, cài phụ thuộc khóa theo repo (`npm ci`). Chỉ chạy runner nội bộ trên checkout dùng cho QA. Chép các file trong `runners/` vào thư mục gốc của checkout (để import `./shared` đúng). Ví dụ:

```sh
mkdir -p out
node --import tsx loadout-v4.mjs > out/loadout.json
node cross-v4.cjs "$PWD" 4497584ce94ebe0954eb307bae6d5a4451f1ab7d > out/cross.json
node --import tsx weather-v4.ts > out/weather.json
node --import tsx selfbreak-v4.ts > out/selfbreak.json
node --import tsx rest-hole-v4.ts > out/rest-hole.json
node --import tsx mixed-v4.ts "$PWD" out 5000 qa
```

Kết quả chi tiết trong `evidence/`: dữ liệu CSV từng ván gồm id, seed, màu, quân được bảo hộ, quyền/đồng hồ và trạng thái đầu, số bước, lý do dừng và dấu kiểm quỹ đạo; `.gz` là gzip, không cần gửi file cho chủ game. Với `replay.cjs`, cung cấp ba thư mục `main/`, `candidate/`, `qa/` và phụ thuộc ở ROOT; lấy fixture cũ [native.json](../legacy/native.json) đã ghim ở nhánh bằng chứng.

[Cách chạy và thế cờ của nhánh trình duyệt/worker](browser-howto.md).
