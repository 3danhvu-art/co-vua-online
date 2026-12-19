# Dung Nham V5: khung báo trước Đá Lửa

Khung bazan là một lớp canvas trong suốt của bàn Weird chung máy và đấu máy,
không phải GIF đè lên trận. Không có quân, ô màu hoặc dữ liệu ván nào trong
atlas. Tên thời tiết dùng bản dịch hiện tại và biểu tượng Dung Nham gốc.
Các ô cảnh báo cũ, âm thanh, hiệu ứng Đá Lửa gốc và toàn bộ luật vẫn giữ nguyên.

- Chỉ bật khi ván đang chạy vừa đi tới dự báo công khai Đá Lửa còn đúng một
  nước chung. Đọc kế hoạch kỹ năng đầu và kỹ năng sau từ chính nguồn dự báo
  đang dùng; không tạo lịch riêng và không coi mọi ô là mục tiêu.
- Khung bừng lên 0,44 giây, giữ 0,48 giây, sau đó lắng ở một trạng thái thấp
  nếu người chơi chưa đi tiếp. Không nhấp nháy lặp. Khi sự kiện Đá Lửa thật
  tới, khung nguội trong 0,48 giây tính từ thời điểm hoạt ảnh đá rơi sẵn có,
  không trì hoãn cú rơi hay nước đi. Nếu đánh nhanh, không giữ ván để ép
  người chơi xem đủ nhịp.
- Không phát lại dự báo khi tải ván ngay ở mốc còn một nước, khi xem lại,
  khi đi lại hoặc khi rời ván. Trong chế độ chuyền máy, màn che không hiện
  khung; cảnh báo mới có thể hiện khi người tiếp theo mở bàn để đi. Không
  mang khung đang nguội sang qua màn che.
- Giảm chuyển động: khung hiện tĩnh trong nhịp dự báo. Tắt hiệu ứng nước đi:
  ẩn khung; cảnh báo ô có sẵn vẫn dùng như trước. Hai mép khung co theo chiều
  rộng điện thoại, còn ô cờ không đổi kích thước trong lúc phát. Khoảng trống
  của khung giữ cố định trong ván Dung Nham để không che thanh lượt hoặc tab.
- Không bật cho Cổ Điển, hai họ thời tiết khác hay chế độ online chưa dùng
  bàn Weird này. Không thay đổi nội dung Hướng dẫn.

Dựng lại 35 mẫu khung trong suốt, 25 fps (cần Python + Pillow):

```sh
python docs/design/vfx/dung-nham-atlas.py
npm run build -w web
npm run test -w web -- src/weird/lavaWarning.test.ts src/weird/WeatherBox.test.tsx src/weird/WeirdLocal.test.tsx src/weird/WeirdBot.test.tsx
npm run test:e2e -w web -- lava-warning-frame.spec.ts
```

Nguồn đồ họa là mẫu V5 đã duyệt: bazan có mặt cắt, mạch nham nằm trong khe,
tên gắn giữa khung trên. Atlas chỉ dùng phần hình khung, với alpha bằng 0
trên toàn bộ hình vuông chơi cờ ở từng mẫu.
