# Gate 01 · Stockfish readiness bổ sung · App/CLI

**Gate 01 vẫn BLOCKED. Không duyệt phát hành, không sang P04.** Chỉ chạy ván thử và đăng bằng chứng đã lọc. Giữ nguyên candidate, test gốc, nhánh sản phẩm và kết quả FAIL cũ.

## Kết luận

**Lượt mới SF-01/G-01: nghiệp vụ PASS, phép kiểm tổng hợp gốc PASS tại điểm đo mới** (200 ready ngay sau ACK). Quan sát đúng một tiến trình, trên cùng timeline, thấy **hai đợt 200 ready → 503 checking → 200 ready** phù hợp với lần probe lại định kỳ. Không thấy unavailable, lỗi mạng hoặc timeout trong cửa sổ. Đây là bằng chứng của lượt mới, **không đổi FAIL của ca gốc** và không xác định được nguyên nhân của mẫu gốc.

- [Ca gốc và giới hạn của log cũ](original-evidence.md): chỉ có một mẫu 503 checking không kèm thời gian/tiến trình; chưa chứng minh khoảng kéo dài hoặc recovery cho ca cũ. Không dùng mẫu mới để sửa lịch sử.
- [Chuỗi mẫu đầy đủ](readiness-samples.csv) · [Thống kê readiness](readiness-summary.json) · [Chuỗi sự kiện và kiểm tra nghiệp vụ](run-summary.json) · [Kịch bản cố định](qaplan.md).

## Chuỗi thời gian của lượt mới

Run ID 20261217T113831Z, game G-01, alias tiến trình 74b24be560c0. Mốc gateway là thời gian đơn điệu từ khi gateway QA bắt đầu; tất cả mẫu readiness và mốc RPC/DB liên kết với cùng tiến trình. Mốc runner dùng đồng hồ đơn điệu riêng. Đọc nhánh báo cáo tại df795b2784b58cbf5d92563139e1f207a9e9c2ce. Xác minh lại SHA patch đã lưu, HEAD R3 sạch, index tree candidate đúng da0c1119c77e6cb381c0a1ec07481c92220bf996, không thay đổi tracked worktree. Dựng candidate từ index, build và chạy trên Docker Windows; Chrome, GoTrue, PostgREST và PostgreSQL thực trong stack thử.

**Readiness:** 84,007 giây của runner, 776 mẫu định kỳ + 1 điểm tổng hợp. 771 mẫu 200 ready; 6 mẫu 503 checking; 0 unavailable/network error/timeout được quan sát. Khoảng giữa hai mẫu định kỳ lớn nhất 512 ms, phản hồi dài nhất 75 ms. Giới hạn định trước: cửa sổ 84 giây, khoảng danh nghĩa 100 ms, tối đa 850 mẫu định kỳ, timeout yêu cầu 600 ms.

| Đợt | Ready cuối trước đó | Checking đầu → cuối | Ready trở lại được thấy | Cận theo mẫu |
| --- | ---: | ---: | ---: | ---: |
| 1 | 31.986 ms | 32.089 → 32.305 ms | 32.411 ms | 216–425 ms |
| 2 | 62.314 ms | 62.423 → 62.636 ms | 62.742 ms | 213–428 ms |

Cột thời gian dùng **ms trên đồng hồ gateway**. Cận dưới là khoảng từ mẫu checking đầu đến cuối; cận trên là từ ready liền trước tới ready liền sau. Không gán chính xác độ dài recheck hoặc thời điểm chuyển giữa hai lần hỏi. Tại ACK của ván, mẫu tổng hợp riêng ở 18.605 ms là HTTP 200 ready, không trùng hai đợt checking.

**Luồng ván và thưởng:**

| Mốc gateway | Quan sát |
| ---: | --- |
| 12.862–12.998 ms | RPC đầu đang chờ; DB có 0 hàng. Hai UI chờ lưu, không hiệu ứng/tiếng kết thúc, Review, thưởng hay nút ván mới; đồng hồ đóng băng. |
| 13.020–13.152 ms | Commit thật: 1 hàng; review và settlement pending. Ví 0/0, ledger rỗng. Hai UI vẫn chờ, không hiện kết quả. |
| 13.396 ms | Làm rơi receipt đầu tại gateway QA. |
| 18.456–18.467 ms | RPC gửi lại đúng UUID, không thêm hàng. Receipt mới được chuyển tới app. |
| 18.596–18.605 ms | Hai UI nhận hòa và mở nút tìm ván mới; DB vẫn ghi pending ở lần đọc này. Chụp riêng 200 ready tại điểm tổng hợp. |
| 26.157 ms | Lần đầu quan sát review reviewed, 14 vị trí, settlement confirmed. Read-only SQL kiểm lại game duy nhất: engine không flagged; đúng 20 lượt đơn, 5+3, ví 25/25 và ledger đúng hai dòng game_result +25; Elo thay đổi 0/0 vì hai fixture xuất phát cùng Elo. |

Sau khi chốt, cả hai UI hiện thưởng; History qua GoTrue/PostgREST thật trả 200 và đúng một ván trên mỗi tài khoản. Không tuyên bố review bắt đầu hay kết thúc chính xác giữa hai mốc polling. [Đọc DB độc lập](independent-db-check.json).

## Diễn giải và giới hạn

- **Nhận ACK, engine review, settlement, wallet và ledger là các tín hiệu khác nhau.** Trạng thái checking không tự nó là timeout hay unavailable; mẫu 200 ready không tự chứng minh engine đã chấm ván. Tách số dòng/UUID, review, payout và các điều kiện UI trong JSON.
- Các khoảng trên là **cận theo mẫu**, không phải thời gian chuyển chính xác. Nếu một trạng thái ngắn hơn cadence, lượt đo có thể bỏ lỡ. Không áp kết luận của QA này lên host đích, tải production, R3 drain, DB lineage hoặc rollback. Không có phép thử ép lỗi engine hay failover trong lượt này.
- Môi trường có lỗi dựng Auth riêng: PostgreSQL container đã có socket nội bộ nhưng chưa lắng nghe TCP khi GoTrue khởi chạy; restart **chỉ GoTrue QA vừa tạo** sau khi DB healthy, rồi áp 27 migration R3 vào DB disposable. Lỗi diễn ra trước ván và không được tính là lỗi Stockfish/candidate.
- Đã gỡ container/mạng chỉ thuộc lượt QA; Supabase Local hiện có vẫn healthy và worktree sản phẩm vẫn sạch.
- Điều phối nhận báo cáo bổ sung. Không đổi báo cáo Phase B cũ, không hạ yêu cầu khi phát hành; tiếp tục giữ Gate BLOCKED.
