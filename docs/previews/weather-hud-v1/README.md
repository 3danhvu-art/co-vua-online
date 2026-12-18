# WeirdChess · UI thời tiết dùng chung V1

Mẫu cục bộ, không sửa luật, lịch thời tiết, hiệu ứng trên ô hoặc tài sản đã duyệt. Nền so sánh `c9d07df9b75cfbaa0d79078bb0fb9f1888b61dfe`.

- Bảng thời tiết dùng một ô UI cho mỗi kỹ năng, gắn trạng thái dự báo / kích hoạt / đang tác động / hết hiệu lực với ô đó. Có thể vừa đang tác động vừa có đợt đã dự báo; nhịp cảnh báo giữ nguyên thời tiết thật.
- Thanh viền `Vừa kích hoạt` chỉ đọc sự kiện kỹ năng thực sự chấp nhận, không đọc lịch sử lúc tải lại. Cùng kỹ năng trên nhiều ô không phát nhiều tín hiệu. Viền không đè lên lưới hoặc thanh lượt/chiếu và không chặn thao tác. Giảm chuyển động vẫn giữ chữ và icon.
- Số nước đang tác động lấy từ các ô tồn tại thật. Đá Lửa không tự nhận đồng hồ. Mẫu cho thấy Thảm Lửa tới lượt hết tự nhiên. Với Phá Ô trên ô cuối, không nhầm mất do lá bài thành tự hết hiệu lực.
- Bản này nối vào Bàn Weird chung máy/đấu máy của ba thời tiết hiện có. Hư Không, Dịch Bệnh và kỹ năng thời tiết mới không được bật, vì chưa có luật/các sự kiện tương ứng ở nhánh này. Không lấy các GIF mẫu làm nguồn trạng thái gameplay.

## Kiểm tra

```sh
npm ci
npm run build -w web
npm run test -w web -- src/weird/weatherPresentation.test.ts src/weird/WeatherBox.test.tsx src/weird/WeirdLocal.test.tsx src/weird/WeirdLocal.cards.test.tsx src/weird/WeirdBot.test.tsx
npm run test:e2e -w web -- weather-hud.spec.ts
```

Xuất GIF đánh giá từ trình duyệt đã cài Chromium, tại độ rộng 360 px. Bản GIF ghép đúng hai vùng bàn và bảng thời tiết của trình duyệt, giữ Trắng hướng dưới bằng tùy chọn Ngồi đối diện. Quân Đen quay về người ngồi phía Đen. Các cảnh là các mốc cắt để xem, không kéo dài hay rút ngắn một nước trong game. Bản thử xác thực không phải bản phát hành.

```sh
WEATHER_HUD_CAPTURE=/tmp/weather-hud-v1/capture npm run test:e2e -w web -- weather-hud.spec.ts -g 'optional evidence'
python docs/previews/weather-hud-v1/compose.py /tmp/weather-hud-v1/capture
```
