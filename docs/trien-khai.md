# Đưa game lên mạng

Thứ tự: Render (server) → Cloudflare (web) → khai báo địa chỉ web cho Render và Supabase.

## 1. Server trên Render

1. Đăng ký tại https://dashboard.render.com/register bằng GitHub.
2. **New → Blueprint**, chọn kho `co-vua-online` (Render đọc file `render.yaml`).
3. Điền `SUPABASE_SECRET_KEY` (Supabase → Project Settings → API Keys → Secret keys).
   `WEB_ORIGIN` tạm điền `http://localhost:5173`, sửa ở bước 3.
4. Đợi triển khai xong, ghi lại địa chỉ server, ví dụ `https://co-vua-online-server.onrender.com`.
   Mở `<địa chỉ>/health`: trang trống, không báo lỗi là được.

## 2. Web trên Cloudflare

1. Đăng ký tại https://dash.cloudflare.com/sign-up.
2. **Workers & Pages → Create → Import a repository**, chọn `co-vua-online`.
3. Tên project: `co-vua-online`. Build command: `npm run build --workspace web`. Deploy command: `npx wrangler deploy`.
4. Thêm **build variables** (không phải biến chạy):
   - `VITE_SUPABASE_URL` = `https://xvxswivvjfdcovpeuwfk.supabase.co`
   - `VITE_SUPABASE_PUBLISHABLE_KEY` = giá trị trong `web/.env.example`
   - `VITE_SERVER_URL` = địa chỉ server ở bước 1
5. Triển khai, ghi lại địa chỉ web (`https://co-vua-online.<tên>.workers.dev`).

## 3. Nối hai bên

- Render → Environment: sửa `WEB_ORIGIN` thành địa chỉ web.
- Supabase → Authentication → URL Configuration: **Site URL** = địa chỉ web.

## Trước khi mở cho người lạ

- Bật lại **Confirm email** và cấu hình SMTP riêng (cần tên miền).
- Cân nhắc nghĩa vụ GPLv3 của Stockfish.
