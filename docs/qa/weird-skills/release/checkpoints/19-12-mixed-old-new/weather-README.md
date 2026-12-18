# Thời tiết cũ × Mưa Tuyết × quyền nhập thành/bắt qua đường

**Runtime QA:** `7033b55d910241110c26567e7fc1e34aa8a5b473`. **Đối chứng cũ:** `71365da0051abb8813c9983d6a8e5791b2f1182e`. Tất cả là ca dựng có kiểm soát dùng seed 7, hai màu, hành động public `playAction`; chỉ khởi tạo bàn, trạng thái và lịch phát để cô lập nguyên nhân. Không phải ván tự chơi, tỷ lệ lỗi thực tế, kết quả UI hay xác nhận build tích hợp của dev.

| Giao điểm | Đúng / tổng (QA) | Kết luận |
|---|---:|---|
| Tường Băng theo ô × tự đóng băng của Mưa Tuyết × Rút Ngắn | 28/28 | Xóa sớm tường bằng lá không giải đóng băng cá nhân; khi khóa cá nhân kết thúc, tường còn vẫn chặn Xe. Kiểm cả ô gợi ý và thực đi. |
| C10, Xe góc chết lạnh × quyền nhập thành | 20/32 | Cả 12 cái chết có thật (2 màu × 2 cánh × 3 tác nhân) đều để lại cờ quyền nhập thành sai. Không có nhập thành trái luật trong ca này: engine từ chối do không còn Xe, cánh kia vẫn nhập thành được. 20 đối chứng không chết giữ đúng quyền. |
| C9 và luật Tường Băng × bắt tốt qua đường | 52/60 | 16/16 Tốt chết sau đi hai ô: xóa `ep`, không có bắt ma. Ngược lại, cả 8 Tốt **còn sống trên ô Tường Băng** thực sự bị bắt qua đường dù đáng lẽ không được ăn. Lặp cả hai phía bắt, hai màu, có/không Cấp Tốc. |
| Đối chứng riêng trên main, không nạp dữ liệu mới | 8/12 | Cùng 4/4 ca Tường Băng không stack đã bắt được Tốt qua đường ngay trên lịch sử main. 8/8 đối chứng ô khô/Băng Lạnh chấp nhận nước bình thường. Đây là lỗi cũ tái hiện trong luật phối hợp, không quy cho thay đổi Mưa Tuyết. |

**Tái hiện nhanh:**

- Xe h1 (Trắng), Cấp Tốc 2, FEN `r3k2r/pp4pp/8/8/8/8/PP4PP/R3K2R b KQkq - 17 9`. Ở ply 10 đặt Mưa Tuyết h1 (hoặc cho Tường Băng / Băng Lạnh phát vào h1 tại ply 11). Đi `b7→b6`: h1 chết, đúng 1 sự kiện chết lạnh, nhưng `castling.wk` thực tế vẫn true thay vì false. Trắng `e1→g1` bị từ chối, `e1→c1` hợp lệ. Kiểm lại cả bốn góc.
- FEN `7k/p7/8/8/3p4/8/4P3/K7 w - - 12 4`. Báo phát Tường Băng tại e4, g5, c3 ở ply 11. Trắng `e2→e4` ở ply 10; Tốt e4 sống, đứng trong tường. Đen `d4→e3 e.p.`: UI-query của engine trả `enpassant`, engine nhận nước và xóa Tốt trắng e4. Mong đợi từ chối: [luật cũ Đóng băng, bảng trạng thái](https://github.com/3danhvu-art/co-vua-online/blob/7033b55d910241110c26567e7fc1e34aa8a5b473/docs/superpowers/specs/2026-12-11-thoi-tiet-design.md#L51). Tái hiện cả không có Cấp Tốc trên hai commit. Không chạy trên website production.

**Chạy lại:** Checkout đúng SHA, cài dev dependencies với esbuild và chess.js. Từ root checkout, dùng `esbuild --bundle --platform=node --format=cjs --loader=ts --outfile=/tmp/weather-qa.cjs < /path/to/weather-combos.ts`, rồi `node /tmp/weather-qa.cjs`. Riêng đối chứng trên SHA main nêu trên, bundle lại từ root checkout đó, chạy `QA_LEGACY=1 node /tmp/weather-qa.cjs`. Đối chiếu [kết quả QA](weather-results.json) và [kết quả đối chứng](weather-legacy.json). Mỗi hàng lưu FEN, hành động, tác nhân, thông số của fixture, mong đợi và thực tế.
