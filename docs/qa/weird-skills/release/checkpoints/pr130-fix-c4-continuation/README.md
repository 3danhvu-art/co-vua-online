# PR #130: kiểm lại Ban Phước → Tự phá Khiên

**Phán định:** hai lỗi đối chiếu đã được giải trên cây ghép được nêu bên dưới. Có thể xét merge riêng mã dọn giai đoạn 1, vẫn tắt luật 4; không phải xác nhận mọi luật v4 đã sẵn sàng đưa vào ván mới.

| Phiên bản | Git SHA |
| --- | --- |
| [Đầu PR chứa bản sửa](https://github.com/3danhvu-art/co-vua-online/commit/cb922e3359ec5fff4fb82b7f92930a1621c661c0) | `cb922e3359ec5fff4fb82b7f92930a1621c661c0` (con trực tiếp của `0e1cc9c`; chỉ thay `moves.ts`, `game.ts`, `bot/v4.test.ts`) |
| main lúc ghép | `2a7cff7d09b60d00bad03ed77c11b30c0ffb2dca` |
| Test merge của GitHub | `2db413da5752584966ddd072e200148ff0e24237`, tree `ea4c0bdb9b2f379c91c6f11984cf9a340bd84ade` |

Cả ba blob được kiểm thử cục bộ khớp từng byte với đầu PR và cây ghép. Suite độc lập dùng checkout đầu nhánh với ba file bản sửa; CI chạy trên checkout của cây ghép (bao gồm cập nhật main). Các chỉ số trước/sau là các lần chạy khác nhau, không phải tổng ván tự đấu.
[CI của chính cây ghép](https://github.com/3danhvu-art/co-vua-online/actions/runs/50480204572) đã xanh: build; 937 shared + 92 server + 1.136 web = **2.165 Vitest**; **13/13 Chromium smoke**. [Trích log đúng SHA](regressions/ci.txt). [1.065/1.065 shared + prototypes](regressions/shared-prototype.log) chạy riêng; [156/156 ca tập trung](regressions/focused-native.txt). Không cộng các con số vì có test trùng. [6/6 replay qua component/validator](regressions/web-merge-replay.log) cũng chạy riêng trên chính checkout của test merge. Không phát hiện lỗi mới trong những ca trên.

## Điều đã sửa

Trong luật 4, nếu hết nước thường nhưng một hành động miễn phí mở **nước tự phá Khiên thực sự hợp lệ**, ván chưa kết thúc. Bộ xét tiếp diễn nay kiểm đường đi trên bàn thật, không dùng một ô chỉ có vẻ đi được từ góc nhìn bị che. Hành động không tiêu lượt vẫn giữ lượt; việc sửa không mặc định bật v4 cho ván mới.

- Trắng: `r5nk/5K2/5NP1/8/8/8/8/4rr2 w - - 0 1`: Mã f6 có Ban Phước, Tốt g6 có Khiên và 2 Sợ Hãi. Ban Phước f6 → tự phá Khiên g6–g7#.
- Đen: `4RR2/8/8/8/8/5np1/5k2/R5NK b - - 0 1`; Ban Phước f3 → g3–g2#. Đây là thế dựng, không dùng seed ngẫu nhiên, không phải tự đấu 5.000 ván.

## Bằng chứng độc lập

| Ca | Mốc trước | Mốc sau |
| --- | --- | --- |
| Quyết định kết thúc ván, public `playAction`, hai màu | [10/12](engine/before.json), hai thế trên hòa bí sai | [12/12](engine/after.json); vị trí không có khả năng giải vẫn hòa/chiếu hết. Đầu vào không bị sửa bởi hành động bị bác. |
| Ghim xuống Vua bởi Con Bạc ẩn | [Bản sửa thử chưa đẩy](hidden-pin/initial.ndjson) nhận nhầm 6 đường thoát | [18/18](hidden-pin/final.ndjson): 6 quân ẩn và 6 đã lộ bác đúng, 6 ca không có Con Bạc vẫn đi tiếp. Không quy 6 sai này cho head PR cũ. |
| Bot qua hook React trong jsdom | [12/18](bot/before.json) | [18/18](bot/after.json). Hai màu × thế chính/đã giải Sợ Hãi/hết Ban Phước × mã worker thật trong VM/worker trả kế hoạch rỗng/worker không sẵn. [44/44 bộ hook Bot](bot/hook-suite.txt). Không phải trình duyệt thật, không chứng nhận cảm ứng. |
| Replay và các ca cận biên | So với bản lưu/ca QA đã ghim | [4/4 replay v4](regressions/v4-replay.json) seed 7, Xe/Mã hai màu; [12/12 ván lưu luật cũ](regressions/legacy-comparison.json) khớp main; [22/22 ca Hố Sụt hoặc tự phá Khiên](regressions/rest-selfbreak.json); [6/6 kiểm giao diện và phiên bản replay](regressions/web-replay.log) trong jsdom. |

Không cộng các bộ trên với nhau hay với CI do có ca trùng. Mã sản phẩm được kiểm qua [dấu vân tay ba tệp](regressions/exact-files.txt). [Báo cáo gốc](../pr130-p1-cleanup/README.md) lưu đối chứng nền và lệnh riêng cho các bộ cũ.

## Tái hiện

Cài dependencies theo lockfile trên checkout đã ghim. Chạy `node engine/core.cjs <checkout>` (đường dẫn tới runner trong báo cáo này) với esbuild đã cài. Để chạy [ca ghim](hidden-pin/pin.cjs), đứng ở gốc checkout, chạy `TSX_DISABLE_CACHE=1 node --require tsx/cjs /path/to/pin.cjs`. Với [runner Bot](bot/bot-bless-runner.tsx), đưa runner TSX vào `web/bot-bless-runner.tsx`, đưa [run-jsdom.cjs](bot/run-jsdom.cjs) vào gốc checkout và chạy `node run-jsdom.cjs`.

**Phạm vi duyệt:** chỉ vá hành động miễn phí kết hợp kỹ năng giai đoạn 1. Không kết luận tất cả chuỗi lá miễn phí của giai đoạn 3 đã đúng, không đánh dấu xong Đá Đè/thời tiết giai đoạn 2. Giai đoạn 2 có thể chuẩn bị trên nhánh riêng. Không merge, đánh dấu ready, triển khai hoặc kích hoạt v4 trong lượt QA này.
