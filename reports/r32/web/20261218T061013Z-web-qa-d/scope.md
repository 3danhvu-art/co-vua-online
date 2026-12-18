# Phạm vi QA D · AI Web

- Repository: `3danhvu-art/co-vua-online`. Mốc phân công và đầu nhánh quan sát khi bắt đầu: `54fef24bcf173fa02bab236599884f5af7e8fbb1`, tree `35f008b2818f7f28f4e130988dd0e2025c73c653`. [QA 18-12-2026 D](https://github.com/3danhvu-art/co-vua-online/blob/54fef24bcf173fa02bab236599884f5af7e8fbb1/reports/public-progress.md#qa-18-12-2026-d).
- WEB-D1 là đề xuất riêng trên `9488e6029a32b4801474292bf529146c6e0e7b11`; không ghép với patch lịch sử hoặc Shop của QA C.
- WEB-D2 đối chứng hai cặp QA C độc lập: Shop `5fa26051bea76e0beaf4a5b9929801f3e0f9a8d7` / `ee62e09515a504e26c1ea681a9da364629c75223`; lịch sử `9488e6029a32b4801474292bf529146c6e0e7b11` / `b585522f97591b86e1d5612f963bd899bdcdefb6`.
- APP-D1 và APP-D2 không thuộc lượt AI Web, không dùng kết quả Web thay kiểm của AI App trên DB34 thật. Không thay điểm 70/100, không duyệt Gate.
- Mọi FAIL và NOT RUN đã đăng vẫn giữ nguyên. Đặc biệt các kết quả QA C, W04-W01 lịch sử và lỗi mua Horrorfic của frontend R3.2 không bị thay bằng kết quả lượt này.
- Không sửa sản phẩm, quyền DB hay migration, không tạo DB35, không merge/deploy/đổi Render/chạm production. W05, W06, PR2 và P04 vẫn dừng. Chỉ thêm tệp đã lọc trong thư mục báo cáo này.
