# Nguồn đầu vào · DB30 độc lập

- Chỉ định điều phối tại `b73a2dccb136ed398f52a5c290b5c1c13ed77b9e`; gói Web được ghim tại `e5b2e69e70f711cce5d00ea3f8ba964720e84547`. Xác minh trực tiếp qua Git: **24/24** SHA-256 của gói báo cáo, Git blob SQL30 và **30/30** tệp migration. Không sửa 29 SQL cũ.
- Gốc cây SQL được dựng độc lập từ toàn bộ `supabase/` ở R3 `6ba0e71b3dfab25d5df29201c4aead58c51c7d82`, thêm 2 SQL Shop và test Shop từ main #110 `3ee0e95259cf0d43efb2e059c65d07918fbbbc94`. Bước đầu dùng archive Windows sai byte line ending bị dừng trước khi áp patch; dùng blob Git raw rồi kiểm lại.
- `git apply --check --index` đạt cho từng patch riêng và khi nối tiếp; `git diff --cached --check` đạt. Ba cây scratch khớp `8d52f57c4cbf12544d05133ce9c9e765b29b46d9`, `a3071df28f64d4872b6010f31ce6ca1bd755ef8f`, `48fdd2ff4c8f5f39ec7cc9c6d68189a0ba02d6ca`. Chỉ sửa test dựng lịch sử, thêm manifest JSON và thêm đúng migration số 30 trong cây thử.
- Định nghĩa apply_match_settlement của patch chỉ thu hẹp khóa hồ sơ so với SQL gốc. Bản quay lui thử khớp định nghĩa cũ. Điều này không phải bằng chứng không còn deadlock trên mọi đường ghi. Không tái diễn lỗi DB29 cũ.
- Số liệu công bố là fixture giả và đã lọc; không đăng tài khoản, key, dữ liệu người chơi, mã thao tác gây gián đoạn hay trace thô.

- Cleanup verified: nhánh native Windows còn 0 container/volume của lượt; worker Windows đã gỡ đúng 4 container + 1 mạng riêng và giữ host report; lane native Linux đã đóng cluster tạm. Không gỡ tài nguyên của staging/production.
