# Nguồn đầu vào · kiểm DB29

- Đọc chỉ định trên `reports/gate01` tại `a8312c7743e88d3420069f54035f0fb58e2dc009` và [bảng thứ tự](../../coordinator/db30-order.tsv).
- Kiểm độc lập bằng Git objects lấy từ repo công khai, không dùng tên phiên bản làm định danh duy nhất. So toàn bộ danh sách migration của từng commit với bảng, Git blob và SHA-256 raw. R3 `6ba0e71b3dfab25d5df29201c4aead58c51c7d82`: 27/27; #106 `54037ac003ff38d615d791cb3815863294f73fc9`: 20/20; #110 `3ee0e95259cf0d43efb2e059c65d07918fbbbc94`: 22/22. Manifest chuẩn DB29: 29/29 byte khớp.
- Cả hai main có hai cặp timestamp trùng. Hai tệp liên quan trong DB29 chuyển timestamp nhưng byte/Git blob không đổi; giữ cả hai tệp trong mỗi cặp theo snapshot lịch sử. Không loại tệp theo timestamp. DB30 không nằm trong lượt kiểm.
- #106: snapshot 1–19, 23; bổ sung 20–22, 24–29. #110: snapshot 1–19, 23, 28–29; bổ sung 20–22, 24–27. Các số là `clean_step` trong bảng điều phối, không phải lịch sử production. Chạy SQL fixture không kiểm chứng ledger của Supabase CLI trên máy đích và không chứng minh khả năng chạy hot rollout.

- Lượt tích hợp dùng Windows Docker, PostgreSQL Supabase native tag `17.12.0.006` (server_version_num `170012`), network none và DB tạm riêng từng đường. SQL thực từ hai archive Git chính xác được kiểm lại bằng hash trước khi nạp. Dùng role ứng dụng/worker của schema với fixture giả; không giả lập kết quả chốt lịch sử bằng chèn thẳng ledger. Kiểm lại bằng phiên psql mới, không tuyên bố đã thử restart container. Không gọi worker Stockfish hay UI trong bài thử migration.
- Các container QA đã được gỡ sau thử nghiệm. Không có cổng container công khai. Hai lần chạy và lần sai kỳ vọng được giữ ở vùng scratch riêng; số liệu công bố đã lọc.
