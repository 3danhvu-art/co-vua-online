# Nguyệt Nhật · VFX đã duyệt

Bộ tài sản dành cho skin Nguyệt Nhật (sun-moon-goddess), lưu nguyên gói đã duyệt để bàn giao. Đây là kho lưu nguồn trên nhánh riêng: **chưa tích hợp vào game, chưa merge và chưa triển khai website**. Không gồm hiệu ứng phong cấp.

| Gói nguồn | Phạm vi đã duyệt |
| --- | --- |
| [Đi quân V1](Nguyet-Nhat-Di-Quan-V1-Source.zip) | 36 strip PNG cho đủ 6 loại quân × 2 phe: ô xuất phát, lớp theo quân và lớp tiếp đất. Mỗi strip 21 khung 40 × 40 px, 25 fps (0,84 giây); có manifest, mã dựng và GIF xem riêng. Chỉ phát khi đi mà không bắt quân. |
| [Bắt quân V1](Nguyet-Nhat-Bat-quan-v1.zip) | 24 strip PNG, lớp dưới/trên cho 12 quân. Mỗi strip 28 khung 40 × 40 px, 25 fps (1,12 giây). Phát một lần tại ô đích sau khi bắt, không bật chung với đi quân. Có manifest và mã dựng. |
| [Idle V4](Nguyet-Nhat-Idle-V4-Source.zip) | 12 atlas cho hai phe; mỗi atlas 120 khung 40 × 40 px, xếp 20 cột × 6 hàng, vòng lặp 4,80 giây ở 25 fps. Gồm hai Hậu bản V4 và giữ nguyên các atlas quân còn lại. Có manifest, mã dựng và kiểm tra. |

Khi tích hợp sau này, ưu tiên đi/bắt và các trạng thái đặc biệt hơn idle; tôn trọng cài đặt tắt hoặc giảm chuyển động. Các gói không tự thay file game.

## Kiểm tra tệp gốc

| Tệp | Số byte | SHA-256 |
| --- | ---: | --- |
| Nguyet-Nhat-Di-Quan-V1-Source.zip | 4.576.046 | b9e738b736ee59ff258690fceb71bdc3123de489ed318ae53995980ff09ca47a |
| Nguyet-Nhat-Bat-quan-v1.zip | 291.833 | 0025ab5eb5f1b1bf80da24bdd71f7f7e9e058cf7e5895f6cb5fd63090b3e94ef |
| Nguyet-Nhat-Idle-V4-Source.zip | 735.337 | dba100834aeb3986dfb6a145547cffd44c442760d25b604fe3fcd9780bb30443 |

Đã kiểm tra CRC toàn bộ ZIP, manifest, số lượng atlas/strip và mã kiểm tra. Tệp nén giữ nguyên từng byte so với bản duyệt.
