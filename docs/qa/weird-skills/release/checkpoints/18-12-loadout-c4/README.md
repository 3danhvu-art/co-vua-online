# Cửa kiểm tra phát hành: Khiên từ khai cuộc và cách giải chiếu bằng bài (C4)

**18/12/2026 · Build kiểm: [7033b55](https://github.com/3danhvu-art/co-vua-online/tree/7033b55d910241110c26567e7fc1e34aa8a5b473). Chưa duyệt phát hành.** Nhánh này là bản thử C12/C13, không phải bản tích hợp toàn spec. Tại thời điểm rà, `main` ở `6079986`, nhánh runtime ở `e66b78f`; chưa thấy PR/nhánh luật mới hơn để kiểm. Không chạy lại ca Khiên trên main, không sửa engine, không sửa production. Không tính lại con số 10.000 ván cũ hay coi các nhánh thử dưới đây là ván tự đấu mới.

## G1a: phân biệt kỹ năng người chơi lắp được và trạng thái thử nghiệm

Dùng 2 màu phòng thủ × 2 quân mang Khiên (Xe, Mã) × 2 Tượng tấn công (có/không Break) × 3 seed (7, 29, 145) = **24 đường khai cuộc**, cùng bộ bài mặc định Cân bằng hai phía. Mỗi loadout thật đều vượt bộ kiểm trang bị chính thức; không nạp FEN, thẻ bài hay trạng thái quân. Khởi tạo qua `newWeirdGame`, đi bằng `playAction`, sau đó khởi tạo lại và phát lại bằng `replayWeird`: khớp hash toàn trạng thái **24/24**.

| Đường chạy | Kỳ vọng theo luật mới | Quan sát |
|---|---|---|
| Trang bị thật, Tượng không Break, 12 ca | Khiên vỡ, đúng quân được đi một ô trống dấu +; quân khác không bị khóa | **0/12 đúng giới hạn di chuyển mới.** Quân sống, Khiên đã tiêu, nhưng `wait=1` và không có đích đi; nước đi của quân khác vẫn được chấp nhận. Đây là hành vi cũ trên *nhánh bàn giao*, không phải lỗi được quy kết cho một bản dev chưa xuất hiện. |
| Trang bị thật, Tượng mang Break, 12 ca | Xuyên Khiên, quân phòng thủ mất | **12/12** xuyên và tiêu Break. Không phải thử Phản Chấn: trong trang bị thật chưa có loại ấy. |
| Cùng trạng thái ngay trước nước ăn, thay Khiên cũ bằng đúng `labWard:shield` | Đi dấu + khi bị chặn; Break vẫn xuyên | **12/12** đi được toàn bộ ô dấu + mong đợi; **12/12** Break xuyên. Mọi diễn biến trước lúc thay đều giống đường thật. |
| Cùng vị trí, thay bằng `labWard:rebound` | Không Break: đòn bị chặn. Có Break: ăn xuyên. Cả hai trường hợp, đúng quân tấn công bị choáng lượt sau của phe nó | **24/24** có đúng kết quả ăn/chặn; Tượng không có nước ở lượt riêng kế tiếp, quân khác đi được; tới lượt riêng sau đó Tượng đi lại. **Chỉ là fixture**; thao tác trang bị Phản Chấn trong game thường chưa được chứng minh và danh mục gốc không có mã ấy. |

Tái hiện ngắn, seed **7** (29 và 145 cùng kết quả, chi tiết loadout, thứ tự tất cả nước, bàn lúc tiếp xúc, sự kiện và digest có trong JSON):

| Khiên | Chuỗi tọa độ từ khai cuộc trắng đi trước; nước cuối là thử ăn | Các đích mong đợi khi Tượng không có Break |
|---|---|---|
| Xe Trắng | a2a4 e7e5 a1a3 f8a3 | a2, b3 |
| Xe Đen | h2h3 a7a5 e2e4 a8a6 f1a6 | a7, b6 |
| Mã Trắng | b1c3 e7e6 a2a3 f8b4 h2h3 b4c3 | b3, c4, d3 |
| Mã Đen | h2h3 b8c6 e2e3 a7a6 f1b5 h7h6 b5c6 | b6, c5, d6 |

Ví dụ: sau ...Tượng f8×a3 bị đỡ, Xe Trắng ở a3 phải được phép lùi a2 hoặc đi ngang b3; a4 có Tốt mình. Loadout thật chỉ cho Xe đứng yên, trong khi fixture nhận cả hai nước. Vì vậy không dùng kết quả fixture C11/C12 để chứng nhận Khiên từ màn trang bị. Chưa thử UI, đồng bộ online, game dài, tỉ lệ thắng hoặc mọi quân ở lượt này.

## G2: C4 cho lá miễn lượt cứu vua

**40 ca dựng thế có kiểm soát, seed 7, cả hai màu** (34 kiểm trạng thái kết thúc/đánh lá + 6 đối chứng cùng sơ đồ). Tất cả nước chiếu, lá giải chiếu và nước tiếp đi qua API hành động thật; FEN và tay bài là fixture. Không phải lỗi hệ số sức mạnh của quân hay kết luận về xác suất tự chơi.

| Tay bài / tình huống | Số ca | Kết quả |
|---|---:|---|
| Chỉ Hạ Nhiệt, hoặc Hạ Nhiệt + Lộ Diện không cứu được | 12 | **Sai 12**: nước của Xe/Hậu/Tượng bị công nhận chiếu hết ngay (ký hiệu # thay vì +), không cho dùng Hạ Nhiệt để rút ngắn tầm chiếu. |
| Hạ Nhiệt + Trợ Quân có thể chặn chiếu | 6 | **Sai 6**: ván chưa kết thúc và Trợ Quân cứu được, nhưng riêng Hạ Nhiệt bị từ chối với `noTarget` dù danh sách mục tiêu có quân chiếu. Chỉ thêm một lá khác đã làm thay đổi phán quyết về cùng đường chiếu. |
| Có sẵn một nước đi bàn để chặn; thử sử dụng Hạ Nhiệt thay thế | 6 | **Đúng 6**: đánh được Hạ Nhiệt, hết chiếu, đi Tốt tiếp được. |
| Không có lá cứu; hoặc Hậu kề Vua được bảo vệ, giảm tầm không giải được | 10 | **Đúng 10**: vẫn là chiếu hết; không mở cứu giả. |
| Cùng các quân, cùng sơ đồ sau nước chiếu, áp lạnh từ trước | 6 | **Đúng 6**: quân chiếu đã lạnh không thể chiếu từ khoảng cách đó; chơi tiếp được. Đây là đối chứng cho cơ chế giảm tầm, không phải phép thay nước trái lượt. |

Ví dụ Xe: FEN `6k1/8/8/8/8/5P2/4r2r/K7 b - - 0 1`. Đen e2e1; theo C4 đây là chiếu, Trắng phải được đánh Hạ Nhiệt lên e1, hết chiếu rồi f3f4. Thực tế tay chỉ có Hạ Nhiệt: engine kết thúc ngay ở e2e1. Sáu đối chứng cùng sơ đồ cho thấy tầm chiếu thật sự mất khi quân đã lạnh. Tổng **18 ca sai, 22 đối chứng đạt**; các biến thể không phải 18 lỗi độc lập.

## Tái chạy và cửa duyệt tiếp

Từ checkout sạch đúng SHA, đã cài dependencies:

```sh
node --import tsx /duong-dan/bao-cao/loadout-probe.mjs > loadout-rerun.json
node /duong-dan/bao-cao/c4-replay.cjs "$PWD" > c4-rerun.json
node /duong-dan/bao-cao/c4-position-control.cjs "$PWD" > c4-control-rerun.json
```

- [Đầu vào + runner Khiên](loadout-probe.mjs) · [24 bản ghi và các nhánh đối chứng](loadout-results.json).
- [Runner C4 chính](c4-replay.cjs) · [34 ca kỳ vọng/thực tế](c4-results.json) · [runner 6 đối chứng cùng bàn](c4-position-control.cjs) · [kết quả](c4-position-control.json).
- Khi dev đưa SHA tích hợp: phát lại **đường trang bị thật trước**, kiểm Phản Chấn qua mã kỹ năng chính thức, chạy lại C4 rồi mới chuyển sang tự đấu 5.000 ván mỗi gói. Hai cửa trên chưa đủ lên web. Không cần người dùng duyệt lại luật.
