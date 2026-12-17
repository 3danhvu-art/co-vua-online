# Bàn giao thử nghiệm: thứ tự tương thích và quay lui

**Đề xuất rà soát, không phải chỉ dẫn phát hành.** Gate 01 vẫn BLOCKED.

1. Chuẩn bị hai bản sao đã ghim riêng: DB30 cho SQL, #112 cho web. Áp riêng patch SQL, sau đó chạy bộ kiểm SQL và xác minh hai RPC. Chỉ sau đó mới bật web đề xuất trong bản thử. Không bao giờ dùng RPC cũ làm fallback ghi chỉ vì RPC mới trả lỗi hay chưa được nạp.
2. Trước khi quay lui ứng dụng, dừng nhận **lần mở mới** trên giao diện đề xuất và dành đường đọc cho các lần đang đối soát. Việc không thấy biên nhận chưa phải xác nhận hủy. Không cấp vật phẩm, hoàn tiền hoặc mở lại thủ công.
3. Quay lui code web trước, giữ schema, quyền chỉ-chủ-tài-khoản và RPC đọc; giữ cả bản ghi đã commit. Web cũ không hiển thị biên nhận, nên nếu vẫn có ý định chưa đối soát thì phải giữ đầu đọc ở client tương thích thử nghiệm hoặc hoãn chuyển. Không tái sử dụng UUID của lần cũ cho lần mới.
4. Chỉ quay lui cấu trúc DB bằng cách hủy DB **dùng một lần** khi không cần bằng chứng. Không DOWN xóa biên nhận chứa dữ liệu đã chốt, không đảo giao dịch và không lập lại prize từ ledger. Mất máy không nằm trong phép thử nếu không có chứng cứ riêng.

Các bước cần điều phối xem xét sau bàn giao: app/DB đã ghim, khớp byte và quyền, chạy độc lập sau khi cho phép, tương thích PostgREST/GoTrue, dễ khôi phục kết quả cho tab còn mở. W04-W01 lịch sử, Q01–Q04, môi trường release, W05/P04 không đổi.

Biên nhận đề xuất chưa có chính sách lưu trữ, xóa tài khoản hoặc di trú dữ liệu cá nhân được duyệt. Trước release cần quyết định riêng về vòng đời mà vẫn cho chủ tài khoản đối soát và giữ chống ghi lặp theo chính sách sổ. Không nên xóa tự động theo một TTL tùy ý.
