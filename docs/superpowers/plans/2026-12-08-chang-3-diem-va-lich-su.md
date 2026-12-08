# Chặng 3: Điểm Elo và lịch sử — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Ván online được lưu, điểm thay đổi, xem lại được từng nước.

**Spec:** `docs/superpowers/specs/2026-12-08-co-vua-online-design.md`

## Global Constraints

- Elo khởi đầu 1200, K = 32. Lưu ván và cập nhật điểm trong cùng một giao dịch.
- Chỉ server được ghi (secret key trong `server/.env`, không đưa lên git). Lưu lỗi thì thử lại.
- Ván bị huỷ không lưu, không tính điểm.
- Khác spec: nước đi lưu dạng mảng SAN thay vì một chuỗi PGN, cho dễ đọc lại.

## Review Focus

- Thử lưu lại sau lỗi mạng: không cộng điểm hai lần.
- Chưa có secret key: server vẫn chạy, báo rõ là không lưu ván.
- Người chơi tìm trận mới ngay: điểm mới được dùng khi đã lưu xong.
- Đối thủ đã xoá tài khoản: lịch sử vẫn hiện.
- Ván chưa có trong lịch sử hoặc tải lỗi: hiện thông báo, không trắng trang.

## Tasks

1. `supabase/migrations/…_create_games.sql`: bảng `games`, hàm `record_game`.
2. `server/src/recorder.ts`; `onFinished` trả điểm mới; sự kiện `rating:update`.
3. `web/src/history/`: danh sách và xem lại.
