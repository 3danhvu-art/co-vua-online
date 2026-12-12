# Yêu cầu của AI 2 (VFX) gửi các vai khác

## 1. Chọn sẵn kỹ năng và ô ngay lúc bắt đầu cảnh báo (gửi Claude code; đây là thay đổi luật, chủ dự án đã yêu cầu)

Chủ dự án đã chốt (2026-12-12): từ 8 nước trước khi kỹ năng thời tiết phát động, **mỗi ô sắp dính hiệu ứng hiện khung cảnh báo riêng theo kỹ năng**.

Điều này khác spec hiện tại (`docs/superpowers/specs/2026-12-11-thoi-tiet-design.md`, mục 3: "Cảnh báo không lộ ô", "Ô bị chọn chỉ hiện lúc kỹ năng phát động"). Hiện `shared/src/weird/weather/advance.ts` chỉ bốc kỹ năng lúc đợt bắt đầu và chọn ô lúc phát động, nên client chưa biết ô để cảnh báo.

Đề nghị:
- Khi đặt lịch đợt (`next`), bốc luôn kỹ năng đầu và chọn sẵn ô cho nó, lưu vào trạng thái thời tiết. Kỹ năng thứ hai: chọn ô lúc đợt bắt đầu (cảnh báo 1–4 nước).
- Cần chốt cách xử lý khi ô đã chọn sẵn trở thành ô Vua lúc phát động (luật cấm chọn ô Vua): bỏ ô đó, chọn lại, hay vẫn đánh.
- Đưa kỹ năng, ô và số nước còn lại vào sự kiện/giao diện để client gọi VFX.

Phía client gọi (đã có trong `web/src/vfx/index.ts`):

```ts
// sau mỗi nước, khi còn 8..1 nước tới lúc phát động: dừng khung cũ rồi gọi lại với số nước mới
stop = startWarning({ under, over }, skill, squares, movesLeft, board);
// biểu tượng kỹ năng cho bảng thời tiết
panel.append(warningIcon(skill, 2)!);
```
