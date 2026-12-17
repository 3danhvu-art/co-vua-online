# Gate 01 · Rà soát Phase B R3.2 ngày 17/12/2026

**BLOCKED.** Đã nhận Phase B. Chấp nhận bằng chứng staging về chặn phiên bản lệch, kết quả sau xác nhận DB và drain của R3.2 trong phạm vi đã chạy. Giữ nguyên một FAIL và yêu cầu kiểm chứng bổ sung. Giữ nguyên candidate. Chưa tích hợp main, chưa duyệt phát hành hay P04.

## Nguồn và kiểm tra độc lập

- Đọc [AI Web tại 157df4c](../web/20261217T105539Z-web/report.md), [AI App tại 317c41d](../phase-b/20261217T105630Z-app-cli/report.md) và [Phase A bổ sung](../phase-a/20261217T105630Z-app-cli-supplement/README.md). Ref đầu vào `317c41dc9e032c8859a5f3892973abb96aeea9ae` có cha là `157df4c443fff40b117c96638f6fb852ecd943e7`. Dòng “Phase B chưa đăng” trong báo cáo Web thuộc thời điểm trước khi App công bố.
- Đối chiếu Git blob, băm lại các tệp theo manifest Web 2/2, Phase B 16/16, bổ sung Phase A 6/6. Manifest con cloud 5/5 trùng phạm vi Phase B. Đọc [ma trận](../phase-b/20261217T105630Z-app-cli/matrix.csv), JSON, ảnh trước/sau ACK, log và mã liên quan. Lượt điều phối này không chạy lại máy chủ hay trình duyệt.
- [Định danh đã xác minh](review.md) giữ nguyên. R3 `6ba0e71b3dfab25d5df29201c4aead58c51c7d82`, patch SHA-256 `4962eadfd17e96aaab315862a6cb269061c15ae26fd5363f70b97214f9bea44a`, tree R3.2 `da0c1119c77e6cb381c0a1ec07481c92220bf996`. Không dùng SHA nhánh báo cáo để build.

## Đánh giá Phase B

| Phạm vi | Kết luận |
| --- | --- |
| 35 dòng ma trận | 33 PASS, 1 FAIL và 1 NOT RUN dành cho production ngoài phạm vi. Không cộng số bộ regression thành số ván. |
| Gameplay và tương thích | [8/8 ván](../phase-b/20261217T105630Z-app-cli/windows-accepted.json) và [12/12 tình huống](../phase-b/20261217T105630Z-app-cli/windows-compatibility.json) đạt. Các ca lệch phiên bản kiểm tra từ chối trước khi ghép. Ảnh minh họa cùng ván chiếu hết thể hiện trạng thái chờ trước ACK và kết quả sau ACK. |
| Hòa xếp hạng | 19 lượt đơn không thưởng. [Ca 20 lượt đơn 5+3 mất ACK](../phase-b/20261217T105630Z-app-cli/windows-ranked-supplement.json) có retry cùng UUID, 1 hàng, confirmed, 2 khoản +25, hai UI và lịch sử 1 ván. Giữ FAIL của phép kiểm tổng hợp. |
| [Drain 5/5](../phase-b/20261217T105630Z-app-cli/windows-drain.json) | Tín hiệu trên đúng tiến trình R3.2 trong QA. Sau ACK vẫn còn 1 settlement và 2 review pending. Worker hoàn thành sau đó. Không suy ra spool đã sạch hoặc bản cũ có khả năng drain. |
| [Regression](../phase-b/20261217T105630Z-app-cli/cloud/results.json) | 1.597 unit tính với lượt chạy lại toàn Server 124/124 sau lỗi fixture umask. DB 34/34 dùng adapter Auth/REST, smoke 11/11 dùng fixture Auth. GoTrue/PostgREST thật thuộc ma trận Windows. |

### Vì sao giữ FAIL

Trong [worker R3](https://github.com/3danhvu-art/co-vua-online/blob/6ba0e71b3dfab25d5df29201c4aead58c51c7d82/server/src/engineReviewWorker.ts#L110-L148), worker chuyển sang `checking` khi khởi động hoặc đến lần poll cần kiểm lại sau khi kết quả cũ đủ 30 giây. [Endpoint](https://github.com/3danhvu-art/co-vua-online/blob/6ba0e71b3dfab25d5df29201c4aead58c51c7d82/server/src/app.ts#L62-L70) chỉ trả 200 cho `ready`. R3.2 giữ logic này. Một mẫu 503 checking phù hợp với mã. Chưa đủ dữ liệu để khẳng định thời gian kiểm tra hay nguyên nhân của lần đo cụ thể.

Báo cáo App nêu lần đo lại 200 ready. JSON bổ sung của chính ca `r32-ranked-20-retry-targeted` chỉ ghi 503 checking. Mẫu ready của ca khác không chứng minh trình tự cho ca này. Chưa thấy trả thưởng trùng, chưa có cơ sở để sửa worker, bỏ assertion hoặc đổi kết quả cũ.

## Việc tiếp theo

### AI App / CLI · Bổ sung bằng chứng Stockfish

1. Ưu tiên trích log cũ đã lọc cho đúng ca, gồm mốc thời gian tương đối, mã run, mã tiến trình QA ẩn danh và mã ván nhất quán. Tách lần lấy mẫu readiness, kết quả review, ACK, settlement và kiểm ví/ledger. Nếu có đủ bằng chứng cùng run thì không cần dựng lại cả bộ.
2. Nếu thiếu, chạy lại **riêng** hòa 20 lượt đơn 5+3 mất ACK trên đúng tree đã ghim, Docker cô lập với GoTrue, PostgREST và Stockfish thật. Lưu mẫu trong cùng tiến trình trước, trong, sau lần kiểm định kỳ. Ghi mọi trạng thái HTTP và body, kể cả unavailable, lỗi mạng, timeout và thời gian hồi phục. Định trước giới hạn quan sát cho QA, ghi rõ trong báo cáo. Nếu chưa thấy chuyển trạng thái thì ghi chưa tái hiện. Không dùng vòng lặp vô hạn chờ 200, không thay worker hay test gốc.
3. Giữ nguyên phép kiểm tổng hợp gốc và kết quả lần đầu. Báo riêng kiểm tra readiness và kiểm tra nghiệp vụ cho cùng ván. Đối chiếu UUID, một hàng game, không terminal trước ACK, review thật, ví hai bên, hai dòng ledger +25, lịch sử và UI. Mọi lượt mới dùng ID riêng. Nếu mất trạng thái ready kéo dài, ghi rõ khoảng thời gian và log lỗi. Đăng kết quả vào `reports/r32/phase-b/<run-id>/`.

### AI Web · Đối chiếu Phase B và thử đường nâng cấp DB riêng

1. Đọc Phase B, phân loại theo ID, đối chiếu phép kiểm readiness với hợp đồng trong mã. Nếu đã có báo cáo định kỳ thì dẫn lại, chỉ bổ sung phần thiếu. Không làm lại bài đo Windows của App.
2. Hiệu đính số liệu bằng ghi chú bổ sung. [So sánh Old → main](https://github.com/3danhvu-art/co-vua-online/compare/54037ac003ff38d615d791cb3815863294f73fc9...3ee0e95259cf0d43efb2e059c65d07918fbbbc94) và so hai cây Git có **68 đường dẫn** (39 sửa và 29 thêm), 7 đường dẫn giao patch. Báo cáo Web ghi 60. Nêu bộ lọc nếu có. Ghi rõ phiên bản chạy thực tế ở đích chưa được xác minh. Phân biệt chuyển từ R3 giả định với bản main và các phiên bản khác. Giữ kết luận chưa có cách kiểm chứng freeze an toàn trên R3.
3. Làm phần DB của W03 trên PostgreSQL dùng một lần với dữ liệu giả nếu môi trường hỗ trợ. Đọc đúng hai SQL Shop V2 từ main `3ee0e95259cf0d43efb2e059c65d07918fbbbc94` và chuỗi 27 phiên bản R3. Kiểm hai đường dựng mới và nâng cấp từ R3 đã có dữ liệu giả, tách mốc 27/28/29. Đối chiếu tên, hash, quyền RPC, game, replay, Elo, ví, ledger, ownership, buy_skin cũ và RPC Shop mới. Giữ riêng kết quả test legacy trước Shop và test gốc sau Shop. Không sửa test, SQL, lịch sử hay tạo patch. Không coi 28 là schema có thể phát hành. Nếu thiếu môi trường, công bố phần chưa chạy và kịch bản tái lập. Ghi ở `reports/r32/web/<run-id>/`.
4. Tách kết quả thử DB khỏi candidate R3.2. Main có 22 tệp nhưng chỉ 20 version, hai version trùng `20261211000000` và `20261216090000`. Không chép toàn bộ thư mục main vào R3. Không thử trên Supabase dùng chung hoặc máy đích.

## Giới hạn quyết định

Giữ quy tắc [bảng chung](../../README.md). Chỉ push báo cáo và bằng chứng đã lọc lên `reports/gate01`. Sau khi nhận bổ sung, điều phối kết luận từng phần. Chưa xác minh phiên bản thực tế, cách ngừng nhận ván mới và kiểm đếm live/pending từng replica, lịch sử DB đích, spool và phương án quay lui. Không truy cập production để lấy bằng chứng trong lượt này. Chưa duyệt tích hợp #108–110, chưa sửa nhánh sản phẩm, không mở lại PR2 hoặc sang P04.
