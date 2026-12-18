# WeirdChess · Thẻ Mù V2

Mẫu xem riêng 360 × 622, 25 FPS, dùng bàn và sprite nguyên bản; thay mặt lá bằng icon mới trên khung **Khống Chế** và giữ biểu tượng miễn lượt. Có icon 32 px cho thẻ và bản 16 px vẽ riêng cho trạng thái. Không chỉnh engine, thực thi thuật toán chọn ô lệch, đổi thời hạn, hoặc bật lá trong game.

- **Chọn và đánh:** Xe Đen D7 là đích duy nhất. Lá bật khỏi tay, lật và thu nhỏ theo đường cong đến đúng quân; mắt chớp rồi khép ở đầu Xe. Không có sương toàn bàn. Dải mắt khép bám theo quân. Bộ đếm 7 × 8 px ở góc dưới phải ô, tách hoàn toàn khỏi dải mắt. Khi hiệu ứng thi triển, Xe đang trượt hoặc đang hiện HỤT/DỪNG, số lượt giữ trong bảng dưới bàn rồi trở lại mép ô khi quân đứng yên. Cast không đổi bên; đồng hồ Mù chỉ giảm theo lượt của phe bị áp.
- **Vẫn đi:** Xe đi D7 đến D6 bình thường, dấu bám đúng sprite, số 4 còn 3. Khi Xe D6 chọn thử ăn Tốt D3, đường ngắm nét đứt là ý định chứ không phải kết quả. Xe lướt vào cột D rồi lệch sang C3. Đây là điểm đáp ví dụ của lá, không giả làm nước đi Xe hợp lệ thông thường. Quân D3 giữ nguyên từng pixel sau khi tắt chỉ báo chọn; không phát hiệu ứng trúng/chiếu hoặc nhận điểm ăn.
- **Phanh:** Thế riêng có hai quân ở C3 và E3; Xe nhắm D3 nhưng dừng ở D4, là ô thông thường đi được của Xe, không ăn ai. Giữ cả ba quân hàng 3. Không tự đặt thứ tự chọn ô lệch hoặc luật khi không còn cả ô phanh.
- **Hết hiệu lực:** Hai lượt bổ sung minh họa bằng các nước hợp lệ của Tốt Đen để dấu Mù trên Xe hết ở lượt phe Đen thứ tư. Không biến thời lượng video thành thời gian thật mỗi lượt. GIF không có tiếng. V2 giữ nguyên bộ màu V1 và khung hình; chỉ đổi vị trí/cách trình bày số lượt.

Dựng offline bằng python render.py [thư mục đích] với Pillow. Source gồm asset gốc và Noto Sans có giấy phép. verify.json ghi kiểm tra 336 biểu mẫu (40 ms), đối chiếu GIF giải mã và chữ ký. proof.png / sequence-proof.png là bảng duyệt. check-fixture.cjs cần chess.js; tùy chọn CHESS_JS=/path/to/chess.js. Kiểm 7 nước thường, đích ăn đáng lẽ hợp lệ nếu không Mù và không có chiếu sau khi chuyển quân. Không làm bằng chứng gameplay của luật Mù mới.

Đối chiếu GIF V1/V2: `python verify-revision.py <GIF V1> <GIF V2>`. Tất cả 336 mẫu đã giải mã chỉ khác tại hai vùng bộ đếm trên bàn hoặc câu giải thích vị trí, với 63 mẫu khớp nguyên trạng. Bộ icon và mặt lá khớp theo byte. `counter-comparison.png` so sánh trực tiếp các mốc 4/3/2/1 và các pha HỤT/DỪNG.
