# Sau merge #130 · 19/12/2026

**Kết quả:** mã dọn giai đoạn 1 đã vào main và web công khai đáp ứng trong phép thử Chrome. Các ca luật 4 chạy riêng trên checkout của commit đã merge, không phải bằng chứng đang mở tạo ván v4 trên web.

## Bản phát hành đối chiếu

- [PR #130](https://github.com/3danhvu-art/co-vua-online/pull/130) ghi nhận merge lúc 18:22:32 ICT. So với head đã duyệt `cb922e3`, [head cuối `4550160`](https://github.com/3danhvu-art/co-vua-online/compare/cb922e3359ec5fff4fb82b7f92930a1621c661c0...4550160a0a05627a13f5872594592962aa6b0b92) chỉ sửa một dòng bàn giao (không đổi mã).
- GitHub [CI](https://github.com/3danhvu-art/co-vua-online/actions/runs/50480804029) checkout `b6be195b286b26fe0050ddd3cccbc17e77160f26`, cha `2a7cff7` + `4550160`; đạt 937 shared + 92 server + 1.136 web = 2.165 Vitest và 13 ca Chromium. CI không thay thế kiểm tra production.
- [Squash commit main](https://github.com/3danhvu-art/co-vua-online/commit/24af0b7d18ab79362ca4868a75f8fec43a3ad657) và commit ghép của CI có cùng Git tree `974ad2f3f39151116107498d376b230b2bab7e24`. [Cloudflare run](https://github.com/3danhvu-art/co-vua-online/actions/runs/50481287802) checkout đúng SHA; Wrangler in URL [web chính](https://co-vua-online.3danhvu.workers.dev/) và Worker version `a5678326-e8d8-4208-8a2d-358f1f37cfa0` lúc 18:23:07 ICT. Run thành công.

## Web thật sau Cloudflare

Chrome desktop, chưa đăng nhập: / → /guest → /local → /local/classic. Lối vào Weird phía khách và chung máy đều yêu cầu đăng nhập. Chơi e4 e5 Nf3, tải lại vẫn đúng quân, lịch sử và lượt Đen; đi tiếp Nc6 được. Đây là kiểm tra **ván thường**, không phải chơi v4 hoặc chạy online. Không xác minh điện thoại thật, phiên đăng nhập hay cơ sở dữ liệu sản xuất. Quy nguồn SHA dựa vào deploy log, không phải nhãn SHA trên giao diện.

## Rerun luật cục bộ sau merge

| Phạm vi | Kết quả | Bằng chứng |
| --- | --- | --- |
| Ban Phước → tự phá Khiên và thế kết thúc thật, hai màu | 12/12 đúng | [core.json](core.json) |
| Con Bạc ghim quân, có/không có ghim, ẩn/hiện, hai màu | 18/18 đúng | [hidden-pin.ndjson](hidden-pin.ndjson) |
| Replay v4 của loadout thật + tiếp diễn, so với mặc định bỏ ruleset | 4/4 đúng | [v4-replay.json](v4-replay.json) |
| Ván lưu legacy so với main trước merge (`2a7cff7`) | 12/12 khớp | [legacy.json](legacy.json) |

[Checkout](checkout.txt) và [lệnh/runner trong đợt kiểm sửa](../pr130-fix-c4-continuation/README.md). Không bật v4 hoặc mở rộng phạm vi sang các giai đoạn thẻ/thời tiết; không tuyên bố toàn bộ luật 4 đã đạt chỉ dựa trên mẫu này.
