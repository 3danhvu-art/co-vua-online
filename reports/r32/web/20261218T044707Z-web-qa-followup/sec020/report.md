# SEC-020 · Ma trận QA theo ngày kết thúc ván đã được duyệt

**Tài liệu đặc tả ca kiểm, chưa chạy. C3 +0; tiến độ 70/100; Gate 01 BLOCKED.** Không sửa mã, SQL, candidate, lịch sử ván hay sổ Wpoint. Không áp migration, tạo DB35, mở W05/W06/PR2/P04 hoặc làm việc trên môi trường đích.

## Quyết định có hiệu lực cho thiết kế

Theo [QA 18/12/2026 tại commit 73573318](https://github.com/3danhvu-art/co-vua-online/blob/73573318e7031da912698d596f1208331e3caf1d/reports/public-progress.md#qa-18-12-2026), hạn mức Wpoint dùng **ngày kết thúc ván do máy chủ xác định**, theo `Asia/Ho_Chi_Minh`. Ván hết giờ lấy **hạn thực của đồng hồ ván**; không lấy thời điểm bộ hẹn giờ phát hiện muộn. Không lấy giờ trình duyệt, thời điểm gửi lại hay thời điểm ACK làm nguồn thời gian ván.

Tách ba mốc: **kết thúc trên server**, **mốc giao dịch đầu tiên ghi ván thành công tại DB** và **mốc giao dịch quyết toán**. ACK là tín hiệu xác nhận ván đã được ghi bền, không phải mốc quyết toán. Ví dụ đã duyệt: ván kết thúc **18/12/2026 23:58**, DB ghi lần đầu **18/12 23:59**, bắt đầu chốt thưởng **19/12 00:03** (giờ Việt Nam). Hạn mức Wpoint vẫn thuộc **ngày 18/12**. Ghi nhận ví/sổ tại quyết toán thực tế, không lùi ngày phát sinh giao dịch; Elo vẫn theo thứ tự quyết toán, không tính lại theo giờ chơi. Giữ replay, danh tính ván và toàn bộ khoản đã chốt; không tự thu hồi, đảo sổ, đổi Elo hoặc trả bổ sung chỉ vì đổi chính sách.

**DB34 hiện hành chưa làm theo quy tắc mới.** Theo [nguồn WEB-06](https://github.com/3danhvu-art/co-vua-online/blob/73573318e7031da912698d596f1208331e3caf1d/reports/r32/web/20261218T015347Z-overnight-web/web-06/source-evidence.md), `games.finished_at DEFAULT now()` là mốc giao dịch ghi, không phải giờ kết thúc chuẩn; `wp_award_game` lấy mốc nửa đêm Việt Nam theo thời gian bắt đầu giao dịch thưởng và đếm dòng `game_result` trong sổ từ mốc đó. Vì vậy DB34 hiện dùng **ngày 19/12** trong ví dụ trên. Quyết định ngày kết thúc thay thế đề xuất giữ ngày giao dịch thưởng trong WEB-06, không thay đổi giá trị bằng chứng cũ.

## Những phần còn chờ Owner

- **Ván đến trễ:** ngưỡng trễ và cách xử lý sau ngưỡng, chính sách khi không xác minh được nguồn/độ lệch giờ server. Không chọn con số mới trong tài liệu này.
- **Hai ván đến đảo thứ tự mà chưa trả:** quy tắc xét/ưu tiên quyết định hạn mức hoặc đưa vào rà soát, đặc biệt khi chỉ còn một suất của cùng ngày. Ngày hạn mức của từng ván vẫn theo giờ kết thúc đã xác minh. Không dùng thứ tự event để tính lại Elo hay đụng ván đã quyết toán.
- **Ngày cũ đã đầy hạn mức:** chưa chốt kết quả cho ván đến muộn hoặc cách xử lý/hiển thị. Không tự chuyển ván sang hạn mức ngày mới, cấp vượt cap hay lấy suất đã trả. Tách quyết định Wpoint khỏi thứ tự Elo.
- **Ván cũ không có giờ kết thúc server đáng tin:** chưa chốt cách phân loại hoặc giải quyết phần chưa trả. Không suy ngày kết thúc từ `games.finished_at`, giờ ghi spool, ACK/worker hoặc giờ trình duyệt; không sửa các kết quả đã chốt.

[Ma trận](matrix.tsv) ghi kỳ vọng theo chính sách đã duyệt và phần còn mở, không ghi PASS runtime. Khi có bản được phép kiểm, đối chiếu một UUID, ba mốc, ngày áp hạn mức, trạng thái quyết toán, Elo/ví/sổ trước và sau; kiểm replay/SAN không đổi. Với mốc qua nửa đêm, cần dữ liệu đối chứng phân biệt hai ngày (hai ngày có trạng thái hạn mức khác nhau hoặc bằng chứng trực tiếp về bucket đã dùng). Không chỉ nhìn số dư sau. C3 chỉ được xét khi đã duyệt phần còn mở và có bằng chứng kiểm đúng bản.
