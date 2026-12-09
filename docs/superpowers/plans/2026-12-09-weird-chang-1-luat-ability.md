# Weird chặng 1: Bộ luật và 4 ability — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Chơi thử chế độ Weird hai người chung máy, với Range, Block, Làm chậm, Kéo theo.

**Architecture:** Bộ luật thuần TypeScript trong `shared/src/weird/`, không dùng `chess.js` (để làm được ability), chạy được cả web và server sau này. Trạng thái bất biến: `playWeird` trả trạng thái mới và nhật ký sự kiện. Web chỉ hiển thị.

**Spec:** `docs/superpowers/specs/2026-12-08-weirdchess-design.md` mục 2, 3, 8.

## Global Constraints

- Cờ vua được ưu tiên: phép không bao giờ ăn Vua; nước đi chỉ hợp lệ nếu sau mọi hiệu ứng Vua của người đi không bị chiếu; Block không tác dụng khi người ăn đang bị chiếu.
- Mỗi quân tối đa 2 ability khác nhau; tối đa 10 quân có ability, ít nhất 4 tốt; Vua chỉ lắp Range.
- Không có ability nào thì kết quả phải trùng `chess.js` (nước hợp lệ, chiếu hết, hoà).
- Mã ability dùng chung với giao diện: `range block slow drag`. Giao diện dùng thành phần của AI 1 trong `web/src/ui/weird.tsx`.

## Quyết định của dev (spec chưa nói)

- Quân được nhận diện bằng ô xuất phát (`e2`, `g8`…), giữ nguyên khi đi, khi phong cấp.
- Làm chậm: đếm 4 lần đi tiếp theo của quân ăn, không tính nước vừa ăn.
- Vua có Range đi 2 ô ngang trùng ô nhập thành: nếu nhập thành hợp lệ thì là nhập thành.
- Ăn bị chặn (Block): bàn cờ giữ nguyên, Block dùng hết, đổi lượt, không reset luật 50 nước. Ăn tốt qua đường hay ăn kèm phong cấp bị chặn cũng vậy.
- Quân bị Kéo theo loại đi cũng reset luật 50 nước và có thể làm mất quyền nhập thành.
- Không đủ quân chiếu hết chỉ xét khi không quân nào còn Range.

## Review Focus

- Kéo theo loại quân của người ăn làm lộ Vua: nước đó không hợp lệ.
- Quân đang bị chậm: không được đi đủ tầm, và cũng không chiếu được bằng tầm đã mất.
- Ô ăn thêm của Range tính là chiếu (Vua không được đứng vào ô đó).
- Phong cấp giữ ability và đổi kiểu Range theo quân mới.
- Dữ liệu lưu hỏng hoặc bộ trang bị sai luật: về màn chọn, không trắng trang.

## Tasks

1. `shared/src/weird/board.ts`, `moves.ts`, `game.ts`: luật chuẩn; test đối chiếu `chess.js` bằng ván ngẫu nhiên và perft.
2. `shared/src/weird/abilities.ts`, `loadout.ts`: 4 ability, luật trang bị, 3 bộ mẫu; test từng ability.
3. `web/src/weird/`: chọn bộ mẫu cho hai bên, bàn cờ có dấu ability, nhật ký sự kiện, đi lại, lưu ván.
