# WeirdChess – Hư Không / Lỗ Sâu V3

Bản mẫu VFX/UI khổ 360 px, 25 FPS, dùng quân và bàn cờ thật. Chưa tích hợp luật. Bốn icon Hư Không/Lỗ Sâu, cặp cổng A, ô kỹ năng, dịch chuyển, đóng cổng và cảnh Xe mắc kẹt giữ theo V2.

- **Cảnh báo toàn bàn mới:** thẻ Hư Không khảm trên thanh viền, góc nứt có mạch sáng, vạch khắc quỹ đạo và vệt sao chảy dưới quân về đúng hai ô đích. Giữ rõ tới khi cả hai cổng mở hoàn chỉnh ở mẫu 39, rồi mờ một lần từ mẫu 44 đến 58.
- **Cảnh báo hai ô mới:** dấu ấn sức ép tối ở C4/F6, mạch rune chia khúc và ấn giữa gấp vào lõi tím lúc mở. Không có dấu nguy hiểm kéo dài ở các ô khác. Các mốc là thời gian hình ảnh, không phải lượt game.
- **Nhánh thoát:** Xe Trắng C2–C4, hiện ra qua F6, đáp ngẫu nhiên ở G6. Cổng thu lại khi hết 10 lượt chung mà Xe giữ nguyên. **Nhánh kẹt:** 8 ô quanh F6 đều kín; Xe nhô lên, nứt, tách bốn mảnh rồi bị hút vào. Hai cổng A và quân chặn không bị mất.
- Dấu A trên hai đầu dùng để nhận cặp, không vẽ dây nối trên bàn khi cổng nghỉ.

Dựng lại offline bằng Python 3 + Pillow:

```sh
python render.py ../
```

`warning_v3.py` là lớp cảnh báo mới; `wormhole.py` và `death.py` giữ cổng và cảnh Xe kẹt. Renderer đối chiếu toàn bộ mẫu GIF giải mã. Tùy chọn `python compare_v2.py <đường dẫn render.py của V2>` xác nhận phần bàn cờ của toàn bộ mẫu sau cảnh báo và toàn bộ nhánh kẹt đúng từng pixel so với V2.

## Bản lưu đã duyệt

[Xem GIF Lỗ Sâu V3](../../media/WeirdChess-Hu-Khong-Lo-Sau-V3.gif). Đặt bản tĩnh của NotoSans-Regular.ttf và NotoSans-Bold.ttf trong assets/fonts/ trước khi dựng lại. Bản lưu này chỉ gồm VFX/UI, không thay đổi engine và không phải ứng viên để chạy kiểm thử luật hoặc combo.
