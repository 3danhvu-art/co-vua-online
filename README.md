# Cờ Vua Online

Game cờ vua trên web; app Android làm sau.

Đã có: chơi hai người trên cùng máy; đăng nhập, ghép trận online, điểm Elo và lịch sử ván. Muốn lưu ván phải điền `SUPABASE_SECRET_KEY` vào `server/.env`. Chơi với máy (Stockfish.js, GPLv3).

Cấu hình: sao chép `server/.env.example` thành `server/.env`, `web/.env.example` thành `web/.env.local`. Chạy online cần hai cửa sổ: `npm run dev:server` và `npm run dev`.

```
npm install
npm run dev
npm test
npm run build
```

Thiết kế và kế hoạch: `docs/superpowers/`.

Đưa lên mạng: `docs/trien-khai.md`.
