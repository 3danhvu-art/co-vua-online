# WeirdChess · Đối chiếu QA Q trên nền fc43ee2

**19/12/2026 (UTC+7) · Gate 01 BLOCKED · 72/100 · Chưa duyệt merge hoặc phát hành**

| Hạng mục | Kết luận điều phối | Việc còn thiếu |
| --- | --- | --- |
| F1/F1a · Tiến độ học | **BLOCKED** | Xác nhận dịch vụ chặn ghi từ bản cũ, kiểm phản hồi khi đổi chủ và chứng minh quay lui giữ được phần chưa đồng bộ. |
| FLIP · Xoay sớm | **Đủ để trình xét riêng** | Kiểm lại hai lượt rất sớm trên bản đóng gói, chạy CI đúng mã rồi xin duyệt trước khi merge. |
| SLIDE · Quân Weird trượt lại | **Giữ lại bản đã giao** | App/CLI cần kiểm độc lập bản bổ sung bằng thao tác trong lúc đang trượt. |

## Phạm vi đối chiếu

- [Phân công Q](https://github.com/3danhvu-art/co-vua-online/blob/8b9c65c14632fc9618f662df2ba77974f438f159/reports/r32/coordinator/qa-q-main-handoff.md) · [8 đầu vào](qa-q-inputs.tsv) · [Web 6299e53](https://github.com/3danhvu-art/co-vua-online/blob/6299e5323a5b6efc4351472dd39ef5355f6eb477/reports/r32/web/20261219T071211Z-web-qa-q/report.md) · [App/CLI 975aaef](https://github.com/3danhvu-art/co-vua-online/blob/975aaef97dc4c80f20506bcb6056108f4219cd50/reports/r32/phase-b/20261219T071130Z-app-cli-qa-q/report.md).
- [main](https://github.com/3danhvu-art/co-vua-online/commit/fc43ee2e955e5f53f9833c9bbf2b18e75b444c4d) ở `fc43ee2e955e5f53f9833c9bbf2b18e75b444c4d`, đã có D2 #121 và #122. Mốc đọc `reports/gate01` là `975aaef97dc4c80f20506bcb6056108f4219cd50`. Từ lúc giao Q tới mốc đọc có đúng hai commit báo cáo với 13 tệp Web và 35 tệp App. Đã tính lại 12/12 và 34/34 SHA-256, cộng hai tệp danh sách là 48 tệp. Đã so tên, thứ tự, Git blob, SHA-256 và mã cây sau từng bước của 8/8 đầu vào. Đã dựng lại cả [hai bản bổ sung](https://github.com/3danhvu-art/co-vua-online/blob/6299e5323a5b6efc4351472dd39ef5355f6eb477/reports/r32/web/20261219T071211Z-web-qa-q/proposals.tsv).
- Điều phối chạy cục bộ trên từng cây tách biệt, Node 22.24.0, cùng lockfile. Dùng `npm run build -w web` và `npm test -w web -- --maxWorkers=2`. Không cộng bộ tập trung vào toàn bộ Vitest. Các số liệu Chrome/Chromium và dịch vụ QA bên dưới lấy từ hồ sơ của hai nhóm. Điều phối không chạy lại trình duyệt, Docker DB34, máy thật hoặc production trong lượt này.

## F1/F1a · Vấn đề nằm ở giai đoạn dùng chung hai phiên bản

- [Web](https://github.com/3danhvu-art/co-vua-online/blob/6299e5323a5b6efc4351472dd39ef5355f6eb477/reports/r32/web/20261219T071211Z-web-qa-q/learning-ui.tsv) đạt 85/85 ca tập trung. Đổi A → khách → B và phản hồi ghi của A về sau khi chuyển B đã được thử trong mô phỏng. [App/CLI](https://github.com/3danhvu-art/co-vua-online/blob/975aaef97dc4c80f20506bcb6056108f4219cd50/reports/r32/phase-b/20261219T071130Z-app-cli-qa-q/learning-db.tsv) ghi 37 PASS, 2 FAIL, 3 BLOCKED, 4 NOT RUN. Có bằng chứng DB34 cho lưu đúng chủ và giữ phản hồi **cùng chủ** sau khi DB ghi. Ca trả lời sau khi đổi **sang chủ khác** chưa chạy trên dịch vụ QA.
- [Mở bản cũ trước](https://github.com/3danhvu-art/co-vua-online/blob/975aaef97dc4c80f20506bcb6056108f4219cd50/reports/r32/phase-b/20261219T071130Z-app-cli-qa-q/q-old-first.json) còn lỗi quan sát ở tab F. [Sửa offline, mở bản cũ rồi về F](https://github.com/3danhvu-art/co-vua-online/blob/975aaef97dc4c80f20506bcb6056108f4219cd50/reports/r32/phase-b/20261219T071130Z-app-cli-qa-q/q-offline-old-read.json) trên một tài khoản giả phát sinh 1 yêu cầu ghi. Bộ kiểm chặn trước dịch vụ, 0 chuyển tiếp, DB 0 → 0, bản cục bộ còn. Chưa đủ căn cứ xác định tab phát lệnh, khẳng định ghi sai chủ hay kết luận máy chủ đã từ chối.
- [Cảnh báo lưu tạm](https://github.com/3danhvu-art/co-vua-online/blob/6299e5323a5b6efc4351472dd39ef5355f6eb477/reports/r32/web/20261219T071211Z-web-qa-q/learning-durability-warning.patch) áp trên F `7b652216e29368468ef7864929f3128c4e92f6df` cho cây `88f80f6a150e9db2a9229462c1206642aa84dcf7`. Điều phối tái hiện ca mới thất bại khi hết chỗ lưu, rồi đạt với bản bổ sung. Build đạt. Toàn bộ Vitest Web trên F kèm cảnh báo đạt 1.109/1.109 trong 116 tệp. Cờ dựa trên dữ liệu còn ở RAM, chưa xác định được phần nào máy chủ đã xác nhận. Tải lại vẫn có thể mất thay đổi.
- **Trước khi xét lại**, Web cần tách trạng thái lưu trên máy và xác nhận từ máy chủ. App/CLI cần ghi phiên bản, tab và thời điểm gửi, thử riêng phản hồi đọc, ghi chờ gửi và phản hồi sau khi đổi chủ. Cần chứng minh chặn được bản cũ tại dịch vụ, xử lý lệnh đã phát và quay lui giữ tiến độ theo chủ và môi trường. Giữ [giới hạn Web](https://github.com/3danhvu-art/co-vua-online/blob/6299e5323a5b6efc4351472dd39ef5355f6eb477/reports/r32/web/20261219T071211Z-web-qa-q/rollback.md) và [giới hạn App](https://github.com/3danhvu-art/co-vua-online/blob/975aaef97dc4c80f20506bcb6056108f4219cd50/reports/r32/phase-b/20261219T071130Z-app-cli-qa-q/rollback.md). Không mở lại đường ghi cũ, tự gửi lại yêu cầu, gán hay xóa dữ liệu chưa rõ chủ. Mọi thay đổi quyền, schema hoặc dịch vụ cần xét riêng.

## FLIP · Chỉ xét bản sửa hủy hẹn giờ xoay

- Chỉ dùng [early-flip-proposal.patch](https://github.com/3danhvu-art/co-vua-online/blob/d9d8917862646ffb3981ca9ef0eafcf189aab6f6/reports/r32/web/20261218T193346Z-web-qa-p/early-flip-proposal.patch). SHA-256 `e1cecbdc4b58bb7f674c266d145b14ef193c8cfa900752b8eea4224ba51363a4`. Cây `fc023e0c3bbee298163870bbbb131b17b33bd8a0` chỉ đổi `web/src/game/useTurnOrientation.ts` và `web/src/game/useTurnOrientation.test.ts`. Bấm tay hủy hẹn giờ còn chờ, lượt mới vẫn thiết lập đúng hướng.
- [Web](https://github.com/3danhvu-art/co-vua-online/blob/6299e5323a5b6efc4351472dd39ef5355f6eb477/reports/r32/web/20261219T071211Z-web-qa-q/motion.tsv) đạt 205/205 ca tập trung. Bản gốc bật lại Trắng khi bấm ở 76/182 ms, FLIP giữ Đen ở 162/269 ms. [App đo lại](https://github.com/3danhvu-art/co-vua-online/blob/975aaef97dc4c80f20506bcb6056108f4219cd50/reports/r32/phase-b/20261219T071130Z-app-cli-qa-q/classic-corrected.json) ghi FLIP giữ Đen ở 369/289 ms, lưu e4. [Lượt kiểm hiển thị](https://github.com/3danhvu-art/co-vua-online/blob/975aaef97dc4c80f20506bcb6056108f4219cd50/reports/r32/phase-b/20261219T071130Z-app-cli-qa-q/classic-presentation.json) ở 375 px đạt tại 175 ms, có e4/e5 và tải lại. Mốc 692 ms trên desktop nằm ngoài cửa sổ sớm. Kích thước 375 px là mô phỏng.
- **Còn hai kết quả cần làm rõ.** [Lượt đầu App](https://github.com/3danhvu-art/co-vua-online/blob/975aaef97dc4c80f20506bcb6056108f4219cd50/reports/r32/phase-b/20261219T071130Z-app-cli-qa-q/flip-trusted.json) ghi hướng cuối Trắng trên FLIP sau bấm 129 ms ở 1280 px và 118 ms ở 375 px. [Sai khóa đọc kho khách](https://github.com/3danhvu-art/co-vua-online/blob/975aaef97dc4c80f20506bcb6056108f4219cd50/reports/r32/phase-b/20261219T071130Z-app-cli-qa-q/reproduction.md) làm số nước lần đầu thiếu tin cậy, chưa giải thích riêng được hướng Trắng. Cần phân biệt hẹn giờ theo lượt 450 ms với [thời gian hiển thị hướng mới](https://github.com/3danhvu-art/co-vua-online/blob/fc43ee2e955e5f53f9833c9bbf2b18e75b444c4d/web/src/game/GameBoard.tsx#L109-L124) có thể thêm 300 ms. Giữ nguyên hai FAIL đầu.
- **Điều phối kiểm lại** build đạt, 1.091/1.091 Vitest Web, 112 tệp. Bài kiểm riêng ở cuối trang đạt 4/16 trên gốc và 16/16 trên FLIP. Cả sáu mốc bấm đơn trước 450 ms đều tái hiện lỗi trên gốc ở hai chế độ chuyển động. Kết quả ở 118 và 129 ms ủng hộ bản sửa trong mô phỏng. Vẫn cần xác nhận bằng trình duyệt.
- **Điều kiện trước merge.** Kiểm bản đóng gói gốc và FLIP trên 1280/375 px. Ghi thời điểm bấm thực tế trong khoảng 100–150 ms tính từ lúc bàn gắn vào trang, kèm hướng trước bấm, sau 450 ms và khi hiển thị ổn định khoảng 950 ms trước khi đi quân. Từ hướng Trắng, bấm đơn phải giữ Đen. Bấm đôi phải về Trắng. Kiểm tự xoay bật/tắt, e4/e5, tải lại kho khách và kiểm nhanh Weird có/không thẻ vì dùng chung hook. Lượt ngoài cửa sổ ghi NOT RUN. Nếu còn bật lại Trắng sau một lần bấm, dừng phát hành.
- Đối chiếu main, hai tệp, mã cây, CI và kết quả trên chính bản dự kiến phát hành. Nếu nền thay đổi, dựng lại và kiểm lại. [Workflow Cloudflare](https://github.com/3danhvu-art/co-vua-online/blob/fc43ee2e955e5f53f9833c9bbf2b18e75b444c4d/.github/workflows/deploy-web.yml) được kích hoạt khi thay đổi Web vào main. Cần chủ dự án duyệt trước khi merge. Không gộp F, SLIDE hoặc áp lại D2.

## SLIDE · Một nước vẫn có thể khởi động hoạt ảnh hai lần

- [Web](https://github.com/3danhvu-art/co-vua-online/blob/6299e5323a5b6efc4351472dd39ef5355f6eb477/reports/r32/web/20261219T071211Z-web-qa-q/animation-events.tsv) thấy 6 → 3 lần bắt đầu cho 3 nước thường, vẫn 4/3 khi xoay lúc đang trượt. [App tại +26 ms](https://github.com/3danhvu-art/co-vua-online/blob/975aaef97dc4c80f20506bcb6056108f4219cd50/reports/r32/phase-b/20261219T071130Z-app-cli-qa-q/motion-scheduled-interrupt.json) ghi bắt đầu → hủy → bắt đầu lại cùng quân e4, chỉ lưu 1 nước. Đây là click DOM theo lịch. Chuột tự động bấm ở +374/+512 ms, muộn hơn khoảng trượt 180 ms, chưa kiểm được thao tác chuột trong cửa sổ.
- Áp [slide-start-proposal.patch](https://github.com/3danhvu-art/co-vua-online/blob/6299e5323a5b6efc4351472dd39ef5355f6eb477/reports/r32/web/20261219T071211Z-web-qa-q/slide-start-proposal.patch) **sau** SLIDE `042e35cf688f55b63cfc856e01318512f18b2316`, ra `f28455a4eddc4bcd9808c8177f3fe1d60ff0d6d7`. Web báo 90/90 ca tập trung và các ca Chromium chọn lọc đạt. Điều phối kiểm riêng ca xoay sau khi nhận sự kiện bắt đầu. Ca này thất bại trên SLIDE rồi đạt sau bản bổ sung. Build đạt. Toàn bộ Vitest Web trên SLIDE kèm bản bổ sung đạt 1.091/1.091 trong 113 tệp.
- **Cần kiểm độc lập** trên gốc, SLIDE và SLIDE kèm bản bổ sung, tách khỏi FLIP. Giữ spec ban đầu, ghi thao tác chuột thực sự trong 180 ms cùng sự kiện bắt đầu, hủy, kết thúc, ô, hướng và số nước. Kiểm e4, d5, exd5, hoàn tác, tải lại và đi tiếp. Mỗi nước thường bắt đầu trượt đúng một lần, giảm chuyển động bằng 0. Kiểm hiệu ứng ăn quân Horrorfic và Minimalist. Ghi riêng hạn chế nút Đi lại ở 375 px. Chưa xác nhận tổ hợp sau khi đổi nền.

Giữ D1 0/2, REC-09 FAIL, APP-N2 thật BLOCKED và W04-W01 còn mở. W05/W06, PR2 #107, P04 và thử Cloud vẫn tạm dừng. Không thay điểm Gate.

## Tái lập 16 ca FLIP của điều phối

Trong mỗi bản sao tạm của gốc và FLIP, đặt đoạn dưới ở `web/src/game/probe-q.test.tsx` rồi chạy `npm test -w web -- --maxWorkers=1 src/game/probe-q.test.tsx`. Không đưa tệp này vào bản phát hành. Dùng LocalGame và GameBoard, giả lập thành phần react-chessboard, đồng hồ và sự kiện trong JSDOM. Mở lại bằng cách tháo và gắn lại thành phần trong cùng phiên. Hai mốc bấm đôi tính từ lúc gắn bàn.

```tsx
// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { StrictMode } from 'react';
import { MemoryRouter } from 'react-router';
import type { ChessboardOptions } from 'react-chessboard';
import LocalGame from './LocalGame';
let board: ChessboardOptions;
vi.mock('react-chessboard', () => ({Chessboard: ({options}: {options:ChessboardOptions})=>{board=options;return null;}}));
afterEach(()=>{cleanup();vi.useRealTimers();delete document.documentElement.dataset.motion;});
for (const mode of ['full','reduce']) for(const ms of [[60],[118],[129],[289],[369],[449],[950],[103,199]]){
 it(mode+' manual flip '+ms.join('+')+' then e4, e5 and guest reload',()=>{
  vi.useFakeTimers(); localStorage.clear(); sessionStorage.clear();
  document.documentElement.dataset.motion=mode;
  const mount=()=>render(<StrictMode><MemoryRouter><LocalGame guest /></MemoryRouter></StrictMode>);
  const view=mount();
  const side=()=>document.querySelector('[data-orientation]')?.getAttribute('data-orientation');
  const wait=(ms:number)=>act(()=>{vi.advanceTimersByTime(ms)});
  const click=(sq:string)=>act(()=>{board.onSquareClick!({square:sq,piece:null})});
  expect(side()).toBe('white');
  let last=0;
  for(const time of ms){wait(time-last);last=time;fireEvent.click(screen.getByRole('button',{name:/Xoay bàn|Flip board/i}))}
  wait(320);wait(500);wait(320);
  expect(side()).toBe(ms.length%2?'black':'white');
  click('e2');click('e4');wait(460);wait(310);expect(side()).toBe('black');
  click('e7');click('e5');wait(460);wait(310);expect(side()).toBe('white');
  view.unmount(); mount();wait(460);wait(310);
  expect(side()).toBe('white');
  expect(JSON.parse(JSON.parse(sessionStorage.getItem('co-vua:van-khach')!).value)).toEqual(['e4','e5']);
 });
}
```
