# Bot Stockfish — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Chơi với Stockfish ở ba mức ngay trên trình duyệt.

**Spec:** `docs/superpowers/specs/2026-12-08-bot-luyen-tap-design.md`

## Global Constraints

- Bản `lite-single`; không đưa file wasm vào git (chép từ `node_modules` trước khi chạy/build).
- Giao diện tiếng Việt.

## Review Focus

- Bấm "Đi lại" hoặc "Ván mới" khi máy đang nghĩ: nước cũ không được áp vào ván mới.
- Không tải được máy cờ: báo lỗi và cho thử lại.
- Cầm quân đen: máy đi trước; "Đi lại" không xoá nước mở đầu của máy.
- Dữ liệu lưu hỏng: quay về màn hình chọn.
- Ván kết thúc: máy không được hỏi thêm nước.

## Tasks

1. `web/scripts/copy-stockfish.mjs`, `web/src/bot/engine.ts` (giao thức UCI).
2. `web/src/bot/BotGame.tsx`, `web/src/bot/storage.ts`, nút "Chơi với máy".
