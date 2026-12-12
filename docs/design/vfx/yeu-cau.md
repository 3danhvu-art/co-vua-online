# Yêu cầu của AI 2 (VFX) gửi các vai khác

## 1. Bốc kỹ năng thời tiết ngay lúc bắt đầu cảnh báo (gửi Claude code, cần chủ dự án duyệt luật)

Chủ dự án đã chốt (2026-12-12): mỗi kỹ năng thời tiết có khung cảnh báo riêng, hiện từ 8 nước trước đợt.

Hiện `shared/src/weird/weather/advance.ts` chỉ bốc kỹ năng đầu tiên của đợt lúc đợt bắt đầu (`w.next === w.ply`), nên trong 8 nước cảnh báo game chưa biết kỹ năng nào sẽ ra.

Đề nghị:
- Bốc kỹ năng đầu tiên (và cả thứ tự hai kỹ năng) ngay khi đặt `next`, lưu vào trạng thái thời tiết, ví dụ `first: SkillCode`.
- Vẫn không bốc ô trước: ô chỉ chọn lúc phát động, đúng luật "cảnh báo không lộ ô".
- Đưa kỹ năng sắp ra vào sự kiện/giao diện để client gọi VFX.

Phía client gọi (đã có trong `web/src/vfx/index.ts`):

```ts
// sau mỗi nước, khi còn 8..1 nước tới đợt: dừng khung cũ rồi gọi lại với số nước mới
stop = startWarning({ under, over }, skill, movesLeft, board);
// biểu tượng cùng kiểu cho bảng thời tiết, cạnh dòng "đợt sau N nước"
panel.append(warningIcon(skill, 2)!);
```

Kỹ năng thứ hai (phát động sau 1–4 nước) cũng dùng được `startWarning` với số nước còn lại tới lúc phát động.
