# Đầu vào và phạm vi bàn giao

- Mốc điều phối và đầu nhánh đọc khi nhận việc: [eddfee297aee32e79d60e2bf51281bf4c0272c05](https://github.com/3danhvu-art/co-vua-online/blob/eddfee297aee32e79d60e2bf51281bf4c0272c05/reports/r32/coordinator/db30-independent-review.md), cây nhánh báo cáo `568f18ffaf5716a71b8df148781255d2c6394cca`.
- Nền patch web: [#112](https://github.com/3danhvu-art/co-vua-online/tree/19967977a38fafa9b2faffea4bf867ac34eb0462), Git tree toàn repo `e0eeb2c09c0898e105c814933f465fcff9acd799`, Git tree riêng `web/` `060654942cf018b14f83d7f9cbd3b33e3b411215`.
- Nền patch SQL: [ảnh DB30 đã ghim](https://github.com/3danhvu-art/co-vua-online/blob/b73a2dccb136ed398f52a5c290b5c1c13ed77b9e/reports/r32/coordinator/wallet-db30-review.md), Git tree compose riêng `48fdd2ff4c8f5f39ec7cc9c6d68189a0ba02d6ca`, 30 migration gốc giữ nguyên. Không áp SQL mới lên DB hiện hữu ngoài DB thử dùng một lần.
- [Đề xuất H01–H06 và Q01–Q04](../20261217T130517Z-web-wallet-review/shop-ui-proposal.md). Chỉ triển khai thử H01–H06; không đổi báo giá, nhánh sản phẩm hoặc candidate R3.2. Bằng chứng A1/A2 và lỗi W04 đã ghi không được nâng cấp trạng thái dựa vào kết quả này.

## Đối chiếu độc lập trước khi đăng

- [Patch Web](web/chest-receipt-web.patch) SHA-256 `5f7539eca8aa40ca63da09a845ec90e99e7154236b1e5c7c5d8f8019e854a15a`; dựng lại từ archive Git #112, `git apply --check --index` và kiểm whitespace trên thay đổi đều đạt, subtree web `e4e757baaea2552c65643cf2f3687754ab32252b` khớp cây toàn repo `79b36a6d4847283786434a05d2cd00b4de270fe9`.
- [Patch SQL](sql/db31-chest-receipts-sql.patch) SHA-256 `376d1226342a459b4a62cf15e5da03a6e8bdc776e3ddb73c7832e6e004ebfe`; dựng lại DB30, apply-check và kiểm whitespace trên thay đổi đều đạt; tree DB31 `a80884fcc54f50c2f287c798fd8a094976ca805b`. Chỉ thêm SQL thứ 31.
