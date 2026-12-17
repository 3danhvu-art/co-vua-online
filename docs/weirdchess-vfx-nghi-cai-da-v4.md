# WeirdChess: Nghỉ Cái Đã V4

Bản lưu đã duyệt về hình ảnh, không bật trên web chính. Quân bị ăn lùi, nứt rồi chạy xuống viền dưới có sẵn của bàn. Trên viền, quân thu nhỏ, có số lượt chờ cạnh bên. Dấu cộng xanh hiện khi sẵn sàng; quân chạy từ viền về ô được chọn. Không có khay UI riêng.

## Chạy bản thử

```sh
npm ci
npm run dev --workspace web -- --host 127.0.0.1 --port 4182
```

Mở `http://127.0.0.1:4182/qa/rest/`. Bản thử dùng đúng thế cờ với Mã Đen b6 ăn Tốt Trắng c4. Tốt chờ 3 lượt Trắng đã hoàn thành rồi trở lại b2; Mã vẫn ở c4. Luật thử chỉ bật qua `restRules: 1`, không đưa vào bộ kỹ năng mặc định. Việc tốn lượt khi trở về, số lần dùng và phạm vi nguyên nhân chết là quyết định riêng, không chốt qua bản duyệt VFX.

```sh
npm test --workspace shared -- src/weird/abilities/rest-v1.test.ts
npm run build --workspace web
```
