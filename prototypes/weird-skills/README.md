# Phòng thử luật WeirdChess

Prototype độc lập từ `3ee0e95`. **Không có DB, tài khoản, matchmaking hoặc website chính.** Bàn thử có 39 tình huống, đổi màu để chạy lại; giao diện gọi cùng engine native như test. S01–B02 dùng mẫu QA, thêm một Tốt ở S04/B01/B02 để bàn vẫn chạy sau khi ăn (nếu chỉ còn hai Vua và Mã thì engine kết thúc do thiếu quân).

- Khiên thử: đỡ một đòn ăn. Lượt hồi chỉ cho bước tới một ô trống theo dấu +, không ăn, không trực tiếp chiếu. Khi tầm sắp hồi, bên bị dọa phải né, chắn hoặc loại nguồn nếu hợp lệ.
- Phản Chấn: đỡ một đòn ăn và làm choáng đúng quân chủ động đánh trong lượt kế của nó. Break cho phép ăn qua nhưng không gỡ choáng.
- Ca chồng với thẻ, thời tiết, luật đang mở và cân bằng nhiều ván không phải phạm vi prototype này. Không Break thì không dùng được đòn ăn Khiên để giải chiếu (S04). Break không được bỏ qua các kiểm tra an toàn của Vua (S08/S09). Trạng thái thử không được tạo bởi loadout trò chơi thường (chỉ dựng trong `lab.ts`).

## Chạy riêng từ checkout

Tại thư mục gốc (`npm ci` nếu chưa có node_modules):

```sh
npm exec -- esbuild prototypes/weird-skills/lab.ts --bundle --platform=browser --format=iife --outfile=prototypes/weird-skills/engine.js
npm exec -- vitest run prototypes/weird-skills/lab.test.ts
```

Mở `prototypes/weird-skills/index.html` bằng trình duyệt. Giữ `engine.js` cạnh `index.html`. Màu phản chiếu theo hạng. Chỉ dùng nước cờ và trạng thái mô phỏng; không nhập dữ liệu tài khoản.

## Dịch Bệnh · vòng thử tiếp theo

Ca D01–D07 giữ engine và các ca P0 cũ. D01/D02 là hai ca đối chứng cùng FEN và nước d4×e4, chỉ đổi ô Vắc-xin. D03/D07 bao phủ Vua tại ngưỡng 100 và hồi kỹ năng sau khi được giải độc. D04 đo trần axit/hồi theo lượt chủ, D05 kiểm +4 của khói và mất quân, D06 cho ảnh chụp cùng seed 417 tại mốc 120. Giữ các đợt thử **độc lập với** thẻ và thời tiết cũ. Bộ thử chỉ tick ở cuối nước chung đã chấp nhận; đây là đồng hồ của bản thử, không tự mở đợt mới. Vùng phát sinh trong bài seed là ảnh chụp QA, chưa là luật phân bố cho ván thật. Chưa kiểm định cân bằng, timing phối hợp nhiều hiệu ứng, Khiên/Chống Đỡ chặn ngưỡng độc, mạng hoặc dữ liệu thật.

Chạy: `npm exec -- vitest run prototypes/weird-skills/lab.test.ts prototypes/weird-skills/disease.test.ts`.

## Hư Không: Lỗ Sâu | W01–W09

Nhóm W gồm 9 thế chỉ thử Lỗ Sâu (bản cục bộ không thẻ, không Vết Rách/Bóng). Hai đầu có cùng chữ là một cặp. Ở các ca chờ mở, cổng xuất hiện sau một nước hợp lệ rồi tồn tại thêm 10 nước chung. Cổng đang hoạt động vẫn áp dụng ở nước hiệu lực cuối, sau đó bị gỡ. Mốc 45/80 quyết định số đầu khi đợt dựng sẵn mở; chưa xếp lịch đợt mới tự động. Cùng seed, trạng thái, màu và chuỗi nước sẽ phát lại cùng ô đáp. Đảo màu phản chiếu luôn hệ tọa độ bốc ô cho QA. Cách bốc ô ở đây là stream RNG của phòng thử, không phải thông số lobby.

Các lần mở có nhiều quân cùng bị kéo hoặc hai Vua cùng bị chiếu chưa có thứ tự duyệt: phòng thử dừng thay vì tự xử. Phong cấp từ cú đáp, tương tác với thẻ/thời tiết khác, lịch sinh đợt, Vết Rách, Bóng, xếp hạng & online nằm ngoài phạm vi. Không dùng Stockfish cờ chuẩn để phân xử một nước qua cổng.

- HTML offline: `node prototypes/weird-skills/package-offline.mjs /tmp/WeirdChess-Phong-Thu-Lo-Sau.html`.
- Luật: `npm exec -- vitest run prototypes/weird-skills/lab.test.ts prototypes/weird-skills/disease.test.ts prototypes/weird-skills/portal.test.ts`.
- Mô phỏng đối chứng: `npm exec -- esbuild prototypes/weird-skills/portal-series.ts --bundle --platform=node --outfile=/tmp/portal-series.cjs && node /tmp/portal-series.cjs > /tmp/portal-series.json`. Kèm toàn bộ FEN, seed, cặp và chuỗi nước; bộ chọn nước ưu tiên ăn, chọn hòa điểm bằng seed. Không phải phép đo Elo/cân bằng.
- Script Playwright cho dev có Chromium riêng: `node prototypes/weird-skills/portal-browser.mjs /tmp/WeirdChess-Phong-Thu-Lo-Sau.html` (đặt CHROME_BIN nếu cần). Trong môi trường QA này, Chrome quản lý mở chính tệp HTML qua preview loopback nội bộ thay vì đường dẫn file://.

## Điều chỉnh Khiên: cảnh báo và lượt giải chiếu (17/12/2026)

- S02 đối chứng ô trống kề được đi và ô có quân kề không được ăn sau cú đỡ. Lệnh cấm ăn thay cho quy tắc đi/ăn cùng tầm ở commit thử trước.
- S03 dùng đúng thế từ ảnh bạn gửi: sau Nc3×d5 bị chặn, Xe d5→d4. Vua a4 chưa bị chiếu; chỉ có cảnh báo ở lượt này, vì Xe sẽ hồi tầm sau nước đáp. S07 có cách chắn b3→b4, S10 có cách loại nguồn đã tiêu Khiên e2×d4. Nước để nguyên mối đe dọa bị từ chối, không đổi bàn hay đồng hồ. Có thể replay từ trạng thái JSON, cả hai màu.
- S04 dùng đúng thế từ ảnh thứ hai: cố ăn Mã d3 đang chiếu khi nó còn Khiên không phải nước giải chiếu. Vua e1 né e2. S08 thêm Break để cùng nước b4×d3 được phép; Vua mình vẫn phải an toàn. S05/S06 so sánh Hậu còn Khiên, không Khiên với cùng nước chiếu hết; S09 cho phép chiếu có nước thoát duy nhất nhờ Break.
- Chỉ kiểm chiếu hết trực tiếp tự gây bởi quân còn Khiên trong thế không thẻ/không thời tiết chồng. Chiếu hết do hiệu ứng tự động, nguồn chiếu đồng thời, cách tính lá cứu chiếu và chồng hạn nhiều hiệu ứng chưa chốt; không suy rộng để triển khai.
- HTML offline: `node prototypes/weird-skills/package-offline.mjs /tmp/WeirdChess-Phong-Thu-Khien.html`.

## Khiên vỡ theo dấu + và tự phá Khiên

- S02 và X01–X06/X10 kiểm bước **đúng một ô ngang hoặc dọc, trên ô trống**, thay nước đi thường của mọi loại quân trong đúng lượt hồi. Vua vẫn không vào ô bị khống chế. Tốt có thể bước ngang hoặc lùi, không nhảy hai ô. Mã không nhảy chữ L và Tượng không đi chéo ở lượt đó. X01 dựng lại bàn cờ trong ảnh; X10 tái hiện cả cú đỡ trong engine.
- Sau lượt hồi, cảnh báo chiếu trước phục hồi tầm vẫn áp dụng. Không biến cảnh báo thành chiếu hiện tại. Bên bị đe dọa phải có nước hợp lệ chặn, né, hoặc loại nguồn đã tiêu Khiên.
- X07–X09: chọn quân **còn Khiên**, chọn **Tự phá Khiên để chiếu**, rồi chọn ô được đánh dấu. Chỉ khi chính quân đó đi một nước chiếu hợp lệ, Khiên mới mất trong cùng thao tác. Bật/tắt, hủy, ô sai, nước bị ghim, hoặc nước không chiếu không tiêu Khiên hay tính thêm lượt. Tự phá không kích hoạt nhịp hồi của cú đỡ, nên nước ăn chiếu hợp lệ và chiếu hết sau khi bỏ Khiên vẫn được phép. Không đánh đồng với kỹ năng Break: Break xuyên Khiên của đối thủ.
- X07–X09 chỉ kiểm chiếu trực tiếp của chính quân được chọn; chưa đưa chiếu mở, chiếu đôi, thẻ, thời tiết ghép, hay online vào hành động tự phá. Mẫu Vua hồi Khiên X04 là thế dựng để kiểm an toàn Vua, không là cơ chế vào trạng thái mới.
- Chạy luật mới: `npm exec -- vitest run prototypes/weird-skills/shield-cross.test.ts`. File tải về: `node prototypes/weird-skills/package-offline.mjs /tmp/WeirdChess-Phong-Thu-Khien-V2.html`.
