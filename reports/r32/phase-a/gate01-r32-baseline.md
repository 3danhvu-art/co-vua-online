# WeirdChess · Gate 01 R3.2 · Phase A

**Gate 01 vẫn BLOCKED. Không chuyển P04.** Trạng thái candidate: **WAITING FOR R3.2 CANDIDATE**. Không có patch R3.2 trong 3 tệp đã nhận, nên không có SHA-256 candidate và không áp patch. Phase B: **NOT RUN**.

## Đầu vào và cách ly

- Old `54037ac003ff38d615d791cb3815863294f73fc9` (tree `bbbee2286bad5f9b37e65c7558a371ac2c7eed0f`); R3 `6ba0e71b3dfab25d5df29201c4aead58c51c7d82` (tree `490357e7dd05c1a23489ae17b627cb2bed5b096b`). Hai revision cùng Git blob lockfile `5686e134eefbafc8da68de7d7e3afe1e96314cc2`. Không checkout đè, chỉ `git archive` và dùng image R3 trước đó đã đối chiếu.
- Các tệp Markdown gửi lại cùng nội dung báo cáo local R3 (59 dòng, 12.216 byte). ZIP `gate01-r31-evidence.zip`: SHA-256 `1d89787f9fb035f1ce1bc04072547b51b6641a2757d26314e4d1f120fa78e77c`, 19/19 checksum trong manifest khớp. R3.1 sử dụng frontend con, bốn biến thể frontend trên backend R3 và một ca xếp hạng 20 lượt đơn, PostgreSQL/PostgREST thật với JWT thử, không GoTrue. Không nhập nhằng với kết quả Windows hoặc tính là candidate.
- Windows Docker context `desktop-linux`, engine 29.10.2; thấy 8 vCPU, khoảng 7,68 GiB RAM Docker. Ổ C còn khoảng 4,04 GiB trước setup. Kiểm tra nhãn đúng trên Supabase hiện có; firewall `WeirdChess-Staging-Block` vẫn bật, inbound block TCP 54321–54324, không sửa. Worktree sạch trước chạy.
- Hai stack disposable riêng dùng image PostgreSQL 17.12.0.006, GoTrue 2.199.0, PostgREST 16.7 đã có trên máy. Old chạy 20 file migration theo thứ tự tên (chứa version trùng lịch sử; không phải chứng minh CLI áp tự động), R3 chạy 27. Cả hai khởi đầu 0 người dùng. Không publish cổng DB/Auth/REST. Gateway app/browsers chỉ publish host `127.0.0.1:55182`, mạng Docker riêng `wc-r32-qa-net`. Mọi test dùng tài khoản mới; không ghi hoặc đọc dữ liệu người dùng của Supabase hiện có.
- Không méo đường nghiệp vụ: trình duyệt vào giao diện sản phẩm build nguyên bản; login gửi đến GoTrue; socket đến app thật; chỉ trì hoãn RPC ghi kết quả trên gateway QA trước DB và/hoặc giữ response sau khi PostgREST thực thi. Kiểm DB row tách khỏi việc đưa ACK cho app. Không dùng adapter Auth/JWT giả cho lượt Windows; JWT nội bộ ký bởi key ephemeral của các stack này, đăng nhập người chơi do GoTrue thật phát token.

## Kết quả chạy

**Tổng: 12 ca đầu-cuối, 7 PASS và 5 FAIL theo hợp đồng ranh giới ACK; không có ca Phase B.**

### Chiếu hết: kiểm tra 6 cách ghép

| Trắng / Đen | Backend | Trạng thái | Khi PostgreSQL đã commit nhưng app chưa nhận ACK |
|---|---|---|---|
| Old / Old | Old | FAIL | Cả hai đã hiện thắng/thua, phát tiếng kết thúc và bật tìm trận mới. Backend Old vốn phát kết quả trước ghi, không đáp ứng hợp đồng R3. |
| R3 / R3 | Old | FAIL | Cả hai đã hiện thắng/thua, âm thanh và nút tìm trận mới: web mới không thể tự phục hồi ranh giới khi backend cũ đã gửi kết quả cuối. |
| Old / Old | R3 | FAIL | Cả hai có hiệu ứng chiếu hết/thắng thua trước ACK và đồng hồ còn hoạt động. Không quan sát thấy tiếng kết thúc/nút tìm trận mới sớm ở cặp này. |
| R3 / R3 | R3 | PASS | Cả hai báo chờ lưu, đồng hồ đứng, không có hiệu ứng hoặc tiếng kết thúc, không mở nút tìm trận mới. Sau ACK mới mở kết quả và Review. |
| Old / R3 | R3 | FAIL | Phía Old có hiệu ứng thua sớm, phía R3 tiếp tục chờ và không báo kết quả. |
| R3 / Old | R3 | FAIL | Phía Old có hiệu ứng thắng sớm, phía R3 tiếp tục chờ và không báo kết quả. |

Cả sáu ca đều đã đi tới kết quả chính thức sau khi cho response đi qua. Kiểm record trước ghi = 0, sau commit = 1, UUID giữ nguyên, lịch sử PostgREST 200 và Review mở được. Không coi 5 FAIL là lỗi mới của R3.2: đây là **baseline R3/Old** tạo điều kiện để kiểm rằng candidate thực sự xử lý ghép lệch phiên bản.

### Tình huống khác

- **R3/R3 hòa thỏa thuận, đầu hàng: PASS.** Kết quả và nút tìm trận mới chỉ xuất hiện sau ACK; DB giữ đúng lý do, lịch sử nhận bản ghi.
- **Mất kết nối rồi reload trước ACK: PASS.** Trong cùng tiến trình R3, client quay lại đúng ván 4 lượt đơn, tiếp tục chờ lưu, không hiện kết quả sớm. Sau ACK về kết quả; replay mở được. Không tuyên bố khôi phục ván online sau restart hoặc kiểm mọi vòng lặp reconnect.
- **Hết giờ thật sau khi đã đi 4 lượt đơn: PASS.** Phòng 1+0, không dùng đồng hồ giả; trạng thái chờ giữ trước ACK rồi kết quả timeout chính thức xuất hiện.
- **Xếp hạng 19 và 20 lượt đơn: PASS.** Hòa 19 không đổi Elo, ledger rỗng. Hòa 20 được Stockfish xét, settlement xác nhận một bản ghi, ledger đúng hai khoản +25 Wpoint và cả hai giao diện hiện thưởng. Bằng chứng Elo theo ván hòa có hai Elo khởi điểm bằng nhau; không suy rộng sang độ lớn Elo delta mọi trường hợp. Phép thử tương tranh/retry trùng, crash và rollback đầy đủ vẫn nằm ở Phase B (R3.1 có bằng chứng riêng).


## Tái lập, bằng chứng và giới hạn

1. Trong scratch `%USERPROFILE%\WeirdChess-Docker-R32`, nguồn Old dùng `git archive --prefix=old/`; trích migration của mỗi pin vào `sources\{old,r3}\supabase\migrations`. Không dùng project thật. Dùng Docker Desktop Linux và Chrome Windows đã cài cùng Playwright của staging.
2. Chạy `harness\start-stack.ps1 r3` rồi `harness\start-stack.ps1 old`; không dùng tên container bên ngoài QA. Chạy `start-app.ps1 old,r3`, app mới build trong container. `run-windows.ps1` chạy toàn bộ, hoặc truyền ID ca. Các cặp dùng cookie QA chỉ chọn phiên bản, không can thiệp trạng thái ván. Server app không được thay đổi; gateway là script ngoài repo.
3. JSON và CSV ghi ca thực tế, kết quả trước ghi, commit có row nhưng chưa forward ACK và sau ACK. Screenshot chỉ sau login trên ván giả, che tên; không dùng video trace có thông tin đăng nhập. Audio là lời gọi phát đã quan sát được, không phải nghe trên thiết bị. `NOT RUN` và `BLOCKED` không được tính đạt.
4. Lần dựng disposable đầu gặp lỗi thiết lập role qua pipe PowerShell; chuyển sang script psql trong container, không thay SQL sản phẩm. Các lượt harness đầu bị onboarding che nút, trùng tên fixture, và lỗi tham số tiền trạm của runner ranked; đã xử lý ở harness ngoài repo, giữ log thử, không tính vào PASS/FAIL sản phẩm của lượt chính. Socket.IO qua gateway kiểm riêng polling và WebSocket với session local thật, cả hai nhận session:ready. Build Old/R3 đạt. Readiness Stockfish R3 trả 200 ready; Old không có endpoint đó (404). Việc kết luận rollout cần candidate đúng patch, chạy lại ma trận trên đúng SHA, và bằng chứng phase B gồm smoke/full unit, R3.1 regression, ranked/economy, phục hồi và hạn chế reconnect.
5. Không commit, push, merge, deploy, reset DB đang dùng, xóa volume có sẵn, đụng production hoặc triển khai SEC-020. Cleanup chỉ nhắm bảy container QA có nhãn gate01-r32 và mạng QA rỗng; không gọi prune. Giữ nguồn archive ngoài ZIP, cùng harness và bằng chứng đã lọc. Các lần lỗi vẫn giữ riêng ở thư mục kết quả Windows.

## Khuyến nghị cho candidate R3.2

Chặn triển khai cuốn chiếu khi chưa re-run thành công **hai chiều mixed** trên cùng backend. Tách kết luận trước INSERT, sau commit nhưng trước ACK, và sau ACK; trên web cũ không được chỉ dựa vào việc không thấy tiếng/không thấy nút để kết luận không có hiệu ứng sớm. Giữ đường phát kết quả/lịch sử/ledger chính thức của R3. Khi có patch và digest, mới đối chiếu đúng SHA-256, kiểm diff, git apply --check trên bản sao mới và thực hiện Phase B theo yêu cầu. Không tự duyệt Gate 01.
