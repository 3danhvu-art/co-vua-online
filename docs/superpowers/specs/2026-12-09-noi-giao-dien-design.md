# Nối giao diện AI 1 vào app (thiết kế ngắn)

Ngày: 2026-12-09. Nguồn: `docs/design/ui/yeu-cau.md` (mục 1, 5), `docs/design/ui/huong-di.md`.

## Mục đích

Người chơi thấy đúng giao diện WeirdChess mà AI 1 đã thiết kế (trang chủ, đăng nhập, menu, cài đặt, theme Tối/Sáng), thay cho các nút trơn hiện tại. Luật chơi và các màn chơi không đổi.

## Không làm lần này

- `MatchScreen` của AI 1 (cần năng lượng, thẻ, thời tiết: chặng 2 Weird).
- `PixelBoard` cho cờ thường (cờ thường vẫn dùng `react-chessboard`).
- Weird online, Elo Weird, Grimoire.

## Cách làm đã chọn

- **Điều hướng: React Router** (chủ dự án chọn, 2026-12-09). Đã cân nhắc: router tự viết theo `#/…` (không thêm thư viện, khớp sẵn link của AI 1) và React Router (địa chỉ đẹp `/menu`, nút Back, dễ mở rộng). Chọn React Router. Cloudflare đã bật `not_found_handling: single-page-application` trong `wrangler.jsonc`, Vite dev cũng tự trả `index.html`, nên **không cần cấu hình thêm**.
- **Menu, nút Weird (A):** nút chuyển Weird/Cổ điển giữ nguyên, Weird bị khoá kèm chữ "Sắp có"; Elo Weird hiện "—".

## Địa chỉ

| Địa chỉ | Trang | Cần đăng nhập |
|---|---|---|
| `/` | `Landing` (đã đăng nhập thì chuyển sang `/menu`) | không |
| `/login` | `Login` (thay `AuthForm`, giữ bảng lỗi tiếng Việt và kiểm tra tên trùng) | không |
| `/menu` | `Menu` | có |
| `/settings` | `SettingsPage` | không (mục tài khoản chỉ hiện khi đã đăng nhập) |
| `/local` | Cờ thường chung máy (`LocalGame`) | không |
| `/weird` | Weird chung máy (`WeirdLocal`) | không |
| `/bot` | Chơi với máy (`BotGame`) | không |
| `/history` | Lịch sử (`History`) | có |
| `/play` | Ván online đang chơi (`OnlineGame`) | có |

Trang cần đăng nhập mà chưa đăng nhập thì chuyển về `/login`, đăng nhập xong quay lại trang định vào (mặc định `/menu`). Địa chỉ lạ chuyển về `/`.

## Các phần

- **Kết nối online** (`useOnline`) chuyển lên trên các trang, nên khi đang tìm trận vẫn giữ kết nối dù đổi trang. Ghép được trận thì tự sang `/play`; ván kết thúc ở lại `/play` cho tới khi người chơi bấm về menu.
- **Theme và cài đặt:** gọi `useTheme()` một lần ở gốc; cài đặt lưu `localStorage['wc-settings']` như bản xem thử (đưa `useSettings` từ `preview.tsx` sang file dùng chung). "Hỏi lại trước khi đầu hàng" dùng `PixelDialog` thay `confirm()` trong ván online.
- **Khung chung:** các màn chơi cũ nằm trong khung `wc-shell` + `TopBar` (logo, nút cài đặt, nút theme, nút về menu), bọc trong `.wc-route` để có hiệu ứng chuyển trang.
- **`index.html`:** `<body class="wc">`, script đặt theme trước khi vẽ (chép từ `preview.html`), tiêu đề WeirdChess. `<h1>Cờ Vua</h1>` cũ bỏ đi, logo nằm trên `TopBar`.
- **Sửa nhỏ trong file của AI 1** (sẽ báo AI 1): link `#/…` đổi sang `<Link to="/…">`; ô "Chơi chung máy" tách thành hai ô Cờ thường và Weird; ô "Chơi với máy", "Lịch sử" trỏ đúng trang; nút Weird khoá "Sắp có"; `ratingWeird` nhận `null` để hiện "—". Link cuộn trong trang chủ (`#khac`, `#che-do`) giữ nguyên.

## Kiểm tra

- Test điều hướng bằng `MemoryRouter`: chưa đăng nhập vào `/menu` bị chuyển sang `/login`; `/local`, `/weird` mở được không cần tài khoản; Weird trong Menu bị khoá.
- Các test hiện có (137) vẫn qua; `npm run build` qua.
- Thử trên trình duyệt: đi qua từng trang, nút Back, đổi theme, tải lại trang ở `/menu`.

## Để người làm tự quyết

Cách chia file cho phần gốc (`App.tsx`, layout chung, bảo vệ trang), tên component phụ, cách viết test cụ thể.
