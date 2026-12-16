# Gate 01 · P01-R1 · Đối soát lịch sử migration và điều kiện phát hành

**Chỉ chuẩn bị trước phát hành. Không chạy migration, sửa ledger phiên bản, thay đổi cấu hình hay đọc dữ liệu từ môi trường đích trong đợt này.** DB kiểm thử là PostgreSQL cục bộ mới, với dữ liệu giả.

## Hai cặp cần xác minh

Mốc trước đổi tên: `7a20aef11eb19e6deef02442a30b0ce3ead82fd6`. Mốc đã tách tên: `55e2d75e9cab29e7200fc1beeba1027b312736ea`. Git xác nhận blob của cả bốn tệp không đổi.

| Phiên bản cũ | Tệp giữ nguyên | Tệp chuyển version | Dấu vết cần đối chiếu |
|---|---|---|---|
| `20261211000000` | `20261211000000_create_wpoint_shop.sql` · `45bd9eabc09bd282ae34d9bba8e3a282cc80168a` | `20261211000001_harden_learning_progress.sql` · `1f226c7048526e8bf51b3d389f1036cf26d6539e` | Shop: cấu trúc ví/sổ và RPC thu/mua. Learning: ba constraint `learning_progress_*_max_len`, định nghĩa trigger hợp nhất tiến độ, quyền của các vai trò. |
| `20261216090000` | `20261216090000_friends_chat_inbox.sql` · `9c541520b228b705c430a2fe32ed385c6c2d3dbb` | `20261216090001_tighten_learning_grants_drop_old_record_game.sql` · `b80fa5a5fcb8e1faec9bfaceab439bf3fa1d2472` | Friends: bảng bạn bè, thư và lời mời cùng RLS/RPC. Tighten: quyền learning_progress theo vai trò; chữ ký record_game 6/8 tham số không còn, chữ ký 13 còn. |

Không dựa vào tên bảng hoặc sự vắng mặt của một hàm làm bằng chứng duy nhất: migration sau và thao tác thủ công có thể tạo cùng dấu vết. [Supabase CLI](https://supabase.com/docs/reference/cli/supabase-migration-list) chỉ so sánh timestamp khi liệt kê lịch sử.

## Phương án đối soát cho người vận hành

1. Mỗi mục ghi **môi trường và thời điểm bản sao**, phiên bản cũ/mới, tên/DDL từ lịch sử hoặc log triển khai, Git blob, kết quả so với catalog (constraint, thân hàm/trigger, chữ ký, grants/RLS), và kết luận kèm người duyệt. Dùng bản sao cách ly chứ không thử lệnh ghi trên DB đích. Tránh xuất hàng dữ liệu người chơi hoặc secret.
2. Xác định riêng trạng thái hai tệp mỗi cặp:

   | Tệp giữ nguyên | Tệp đổi version | Xử lý trong bản sao |
   |---|---|---|
   | Đã áp dụng | Đã áp dụng | Thử đối soát metadata để tách đúng hai bản ghi, không chạy lại DDL. So sánh catalog/quyền/ví và sổ trước/sau. |
   | Đã áp dụng | Xác nhận chưa áp dụng | Giữ bản ghi cũ cho tệp giữ nguyên. Thử tệp đổi version đúng một lần trên bản sao nếu đủ điều kiện phụ thuộc. |
   | Xác nhận chưa áp dụng | Đã áp dụng | Tách metadata của tệp đã áp dụng; soát điều kiện và thứ tự của tệp còn thiếu. Không coi bản ghi timestamp cũ là bằng chứng tệp giữ nguyên đã chạy. |
   | Cả hai xác nhận chưa áp dụng | | Thử thứ tự chuẩn trên bản sao với toàn bộ phụ thuộc; không tự suy ra được phép chạy trên DB đang phục vụ. |
   | Một trong hai không rõ, có sai khác, hoặc áp dụng một phần | | **Dừng.** Xác minh qua log/backup hoặc xin thiết kế migration tiến riêng. Không đánh dấu đã áp dụng, không chạy lại, không hạ grant/schema. |

3. Trên bản sao đã duyệt, so sánh trước/sau danh mục hàm, chữ ký, quyền và chính sách; đối chiếu các tổng hợp ván/Elo/ví/sổ. Kiểm tra có thể phát lại từ DB trống và tiêu chí rollback bản sao. Mọi chỉnh repair/triển khai thật là một quyết định độc lập, không nằm trong batch này.

## Storage và Stockfish

- `render.yaml` tại hai mốc khai báo `free`, không có khai báo ổ bền vững hay cấu hình đường dẫn cho hai thành phần. Theo [Render Free](https://render.com/docs/free#other-limitations), loại web service Free không gắn được persistent disk. Theo [Render Persistent Disks](https://render.com/docs/disks), chỉ dữ liệu dưới đường dẫn mount được giữ. Điều này nói về Blueprint trong Git, **không khẳng định đã đọc cấu hình thực tế của tài khoản Render**.
- Việc gán `GAME_OUTBOX_DIR` hoặc thấy một file sau khi restart trên cùng máy không đủ. Khi có kiểm tra đích được phê duyệt: ghi nhận mount ID/path và chính sách thay thế instance; kiểm tra thư mục cha có sẵn, owner/quyền riêng, cùng filesystem khi rename, quota và cảnh báo backlog. Thử một ván tổng hợp và thay tiến trình/instance theo đúng mô hình đích, đối chiếu cùng ID, không trả hai lần. Không dùng chung một thư mục giữa các tiến trình. On-disk `.held-*` không tự trả, phải phân loại và đối chiếu ID với DB bằng người vận hành.
- Stockfish 19 lite WASM đã chấm đủ 14 vị trí ở depth 18 trên fixture local, xuất phát từ Socket.IO rồi qua cơ sở dữ liệu, không chỉ chạy UCI handshake. Cần xác minh riêng executable/version trên môi trường đích, quyền chạy, UCI ready, queue lease, một ván tổng hợp cập nhật Elo/ví/sổ và kết quả phục hồi khi không chấm được. Thư mục test tạm và executable local không phải mount/engine đã triển khai. Hợp đồng HTTP dùng adapter cục bộ, chưa xác minh hosted PostgREST.

**Dừng phát hành** khi một mục chưa có bằng chứng. Nếu phải quay lui sau một đợt triển khai được duyệt về sau, dừng nhận ván xếp hạng mới, bảo toàn spool, pending/review và cả hai ledger, đối soát trước khi chọn bản server/schema tương thích. Không khôi phục snapshot cũ đè giao dịch mới. Trước phát hành (tình trạng hiện nay), có thể bỏ nhánh thử nghiệm mà không cần rollback dữ liệu đích.
