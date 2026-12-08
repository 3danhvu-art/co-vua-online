# Chặng 2b: Đăng nhập và màn hình online — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Hai người đăng nhập trên trình duyệt, tìm trận và chơi với nhau.

**Spec:** `docs/superpowers/specs/2026-12-08-co-vua-online-design.md`

## Global Constraints

- Giao diện tiếng Việt, dùng được ở 360px.
- Chỉ dùng publishable key; chặng này không cần secret key.
- Không có cấu hình Supabase thì web vẫn chơi chung máy được.

## Review Focus

- Mất kết nối rồi quay lại khi ván đã kết thúc: báo rõ, không treo bàn cờ cũ.
- Server từ chối nước đã hiện trước trên client: bàn cờ trở về trạng thái server.
- Token sai hoặc thiếu hồ sơ: bị từ chối.
- Mở tab thứ hai: tab cũ báo đã bị thay.
- Đang tìm trận mà mất kết nối: kết nối lại thì tự tìm tiếp.

## Tasks

1. `supabase/migrations/`: bảng `profiles` + RLS + trigger.
2. `server/src/auth.ts`, `server/src/main.ts`; thêm sự kiện `session:ready(hasGame)`.
3. `web/src/GameBoard.tsx` (tách từ ván chung máy), `LocalGame.tsx`, `AuthForm.tsx`, `online/state.ts`, `online/useOnline.ts`, `online/OnlineGame.tsx`, `App.tsx`.
