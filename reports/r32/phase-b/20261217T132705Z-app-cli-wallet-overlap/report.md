# Gate 01 · Đối chứng Shop và chốt thưởng trên hai ví độc lập

**Gate 01 vẫn BLOCKED.** Đối chứng ví khác nhau **2/2 PASS** trên DB29 nguyên bản; **không có bằng chứng hai RPC ghi chồng nhau**. Phần kiểm cùng ví không chạy, vì vậy không hoàn tất toàn bộ phép kiểm trong biên bản điều phối. Không ghi nhận kết quả mới về lỗi deadlock W04 hoặc khả năng phục hồi từ `40P01`.

| Đo trên hai lượt | Kết quả |
|---|---|
| Shop, ví riêng | 60.000 → 28.000. Một lần trừ 32.000, đủ một bộ Minimalist (skin, 4 phần, 2 vật phẩm kèm), không hoàn tiền và không có thưởng ranked trên ví Shop. |
| Ranked, cặp ví tách riêng | Mỗi ván được worker thật nhận và hoàn tất một lần; Stockfish chấm 14 vị trí. Hai ví 60.000/0 → 60.025/25. Đúng hai dòng thưởng +25 gắn với cùng ván; không có debit Shop trên ví ranked. |
| Kiểm lại sau 10 giây | Cả hai lượt ổn định: không nhân đôi thưởng, debit hay quyền sở hữu. Lịch sử đọc qua REST xác nhận một ván ranked mỗi fixture. |
| Khoảng RPC do gateway quan sát | Có đủ cặp khoảng ở 2/2 lượt. Mua và `complete_engine_review` **0/2 chồng nhau**; không đo khoảng transaction trong PostgreSQL. Khởi động hai luồng độc lập không đồng nghĩa các lần ghi chạy đồng thời. |

Lượt này dùng đúng worker R3.2 và 29 migration gốc, không sửa candidate, không thêm lỗi giả, không lặp lại kiểm HTTP 503 hay audit catalog. Không kiểm trình duyệt. Bằng chứng lịch sử [W04-W01 FAIL](../20261217T121628Z-app-cli-w04/report.md) và [phục hồi 503 trước commit](../20261217T131234Z-app-cli-wallet-recovery/report.md) vẫn giữ riêng: không dùng đối chứng này để hạ mức lỗi hoặc duyệt phát hành.

**Ma trận:** 2 PASS, 0 FAIL, 0 BLOCKED, 4 NOT RUN. [Kết quả đã lọc](results.json) · [Ma trận](matrix.csv) · [Nguồn và môi trường](provenance.md) · [SHA-256](SHA256SUMS). Có thể kiểm lại đối chứng chức năng với DB dùng một lần, tài khoản giả tách ví và worker nguyên bản; đo thụ động, sau đó đối soát Shop/ledger/lịch sử theo từng tài khoản. Không công bố trace thô.

Bàn giao AI điều phối. Không tích hợp, merge, deploy, truy cập production hay thay đổi Render; W05 và P04 vẫn tạm dừng.
