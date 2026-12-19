# PR #126 · kiểm tra ba quyết định trên f04c9cb

**Kết luận: GIỮ PR, chưa khuyến nghị merge theo câu luật đã gửi. Không bật luật 4.** CI và hồi quy đường người chơi cũ đều đạt, nhưng điều kiện lộ Con Bạc còn có phản ví dụ. Đây là kiểm tra giai đoạn 1, không xác nhận toàn bộ spec hay cân bằng. Không chỉnh mã hoặc bình luận PR, không merge/deploy.

## Định danh và phạm vi

- [PR #126](https://github.com/3danhvu-art/co-vua-online/pull/126), head `f04c9cbf37cf056b7125dc5746e40bcaf343ca71`; main `fc43ee2e955e5f53f9833c9bbf2b18e75b444c4d`; PR test-merge `dfac33be772c21dc4b0a48c12d3b7dee75406f55`, tree `e71f79b2357e3f5217873fcf6a6e3fcda69229c0`. Mở, không draft, GitHub báo không xung đột ở lúc kiểm.
- Một commit, 8 file (+116/−56) so với `1188eba`, gồm mô tả/kiểm thử, Con Bạc, danh sách nước, Tự phá Khiên và fallback Bot. Web Local/Bot vẫn không truyền ruleset 4 khi tạo ván; không thấy đường khởi tạo v4 trên server. Merge nguyên PR có thể kích hoạt deploy-web thông thường (web/shared thay đổi), **không đồng nghĩa mở chế độ v4**. Nhánh cuối của fallback được xét khi không có bài, không riêng v4; đã kiểm đối chứng ván cũ.
- [CI 50464553968](https://github.com/3danhvu-art/co-vua-online/actions/runs/50464553968/job/155711532658) đã thực chạy chính `dfac33b`, success: build cả 3 workspace; 917 shared, 92 server, 1.123 web = **2.132 Vitest** và **11 Chromium PR smoke**. Độc lập trên cùng cây: `vitest run shared/src prototypes/weird-skills --maxWorkers=2` **1.043/1.043**, không fail/skip, kể cả 50 seed tự đấu; bộ Bot/fog riêng 44/44. Không cộng chồng các bộ trùng. Các lỗi dev báo khi chạy ở máy riêng không làm fail các bộ đã chạy lại. Không khẳng định biết chính xác ca local tốn thời gian nếu chưa cung cấp log.

## Con Bạc: sửa mốc lộ hoặc xin phán quyết ngoại lệ

| Tình huống | Mong đợi theo “đi hoặc ăn tới ô mà loại quân thường không tới được” | Thực tế |
|---|---|---|
| Xe d4 mang Con Bạc, chờ [3,2], thử ăn chéo f6 có Khiên; dựng đối xứng d5xf3 | Nếu **phải thực sự tới ô/ăn thành công** mới lộ thì vẫn ẩn: không quân nào rời ô, không quân nào bị ăn | **2/2 lộ** cho đối thủ dù quân đứng tại chỗ. Khiên đã đỡ và lượt kết thúc; không nhầm đây là nước bị bác hoàn toàn. Bỏ Khiên: ăn ngoài tầm thành công và lộ đúng. |
| Tốt được buff Tự Tin: FEN `7k/8/5p2/8/2pP4/8/8/K1R5 w - - 0 1`; Xe c1xc4, Vua h8-g8, Tốt d4xf6 bằng lượt xúc xắc. Cả hai màu | Nếu “loại quân thường” nghĩa là tầm **quân gốc**, Tốt thực sự ăn chéo hai ô phải lộ. Nếu ý định là tính cả tầm do buff Tự Tin cấp thì đây là một ngoại lệ hợp lệ, cần ghi rõ | **2/2 vẫn ẩn** và đã tiêu kết quả chờ. Bỏ buff: **2/2 lộ** với cùng nước ăn. Phép so sánh hiện giữ các hiệu ứng khác sau khi bỏ riêng Con Bạc. |

- 36 ca định hướng Con Bạc/Dịch Chuyển: **34 đúng, 2 lệch ở cổng ván có bài đã công bố**, không tính các ca Khiên/buff ở bảng vào 36. Đã quan sát tay đối thủ không thấy skill, hàng chờ hay roll trước mốc lộ; góc nhìn chủ và nhật ký kiểm riêng; chiếu ngoài tầm vẫn được báo mà chưa lộ kỹ năng. Dịch Chuyển sau khi dùng bị tiêu; hai kỹ năng thụ động không bị tiêu như kỹ năng dùng một lần. Không suy rằng mọi khả năng tương tác của 17 kỹ năng đã được thử.
- Cổng có bài: FEN `k7/2K5/8/R7/8/8/8/8 b - - 0 1`, Xe a5 có Con Bạc đang ẩn, quân thường chỉ có Ka8–a7 để đi. Không bài: UI cho chọn; thêm bài: **cả hai màu không tô nước thật**, dù gửi trực tiếp tới engine được chấp nhận. Đây là việc tồn trước bật v4 đã công bố, không phải lỗi mới được CI tìm ra.
- Có bảng và runner: [ledger chính](evidence/lane-gambler.json), [runner](evidence/lane-gambler.ts), [đối chứng Tự Tin](evidence/lane-boost.json).

## Khiên, Hố Sụt, Bot và lưu ván

- **16/16** kiểm tra mới đối xứng (Tự phá Khiên, blocker trên **đường đi**, cạnh không bị chặn, đối chứng nước thường): khi nước bị quân ẩn chặn, bị bác, trạng thái gốc không đổi và không mất lượt/Khiên. **22/22** hồi quy Hố Sụt + Khiên, bao gồm không thể trả quân vào ô hố để thoát chiếu. [Chi tiết](evidence/shield-hidden-r3.json).
- Tách riêng, không chấm fail: nếu quân ẩn chỉ chắn **đường chiếu sau khi Xe đã đến đích**, không chắn đường đi, tự phá có thể đi được và mất Khiên nhưng không thực sự chiếu (2 ca soi màu, kèm 2 đối chứng thường). Handoff dùng góc nhìn ở ván có bài. Không gọi đây là trường hợp đã duyệt “quân ẩn chặn nước”. Xác nhận yêu cầu về chiếu thật trước khi bật.
- Chromium 138: **24/24** luồng Bot gồm Worker thành công, trả rỗng, không khởi tạo hoặc hết hạn; **8/8** ca sương so v3/v4 (được bỏ lượt và đối chứng cấm); **18/18** luồng ván cũ Local/Bot giữ nguyên dữ liệu khi mở, đi thêm và reload, **12/12** đối chứng replay native so với main. Ván dựng trong trình duyệt không phải v4 mở chính thức. [Kết quả Bot](evidence/bot-outage.json), [Sương](evidence/fog-results.json), [save](evidence/browser-results.json).
- Có thể dùng runner Browser từ [checkpoint lần trước](../pr126-p1-retest-1188eba/README.md), thay checkout ứng viên bằng exact merge SHA nói trên và giữ main đối chứng. Runner `*.ts` ở đây chạy từ checkout đã cài dependencies với `node --import tsx <runner>.ts`. Xem FEN, màu, thứ tự hành động, expected/actual trong các JSON; giữ riêng ca synthetic và smoke, không là tỷ lệ xảy ra trong tự đấu.
- Trước khi xét lại: phản hồi hai tình huống Con Bạc, thêm test đối xứng cho ngưỡng lộ ở cả view/event/queue; dùng lại đúng CI, fog, save và 3 điều kiện duyệt. Nếu vẫn chọn merge như mã ngủ thì chỉ do chủ động chấp nhận/hoãn mốc lộ, **không dùng kết luận cũ của `1188eba`**. Trước khi bật v4 phải xử lý đường thoát ở ván có bài và danh mục bàn giao, bao gồm replay v4 thật.
