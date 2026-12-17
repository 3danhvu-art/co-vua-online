# Gốc đã ghim cho H04

- [Quyết định điều phối](https://github.com/3danhvu-art/co-vua-online/blob/df048e2e2d7340387f98216b09642d3c0c72df36/reports/r32/coordinator/shop-quote-review.md), đầu nhánh khi nhận `df048e2e2d7340387f98216b09642d3c0c72df36`, cây `8a2cc6be52031f7236f7c54f1a5b107936c17fea`.
- Đã đối chiếu byte Git theo hai manifest DB31/DB32 của điều phối (4/4). [Dựng hai bản sao](reproduce-bases.sh): audit 37/37 gói DB32, nạp đúng bộ 32 SQL, gốc SQL `6cdcc03fc4f104916cc8fb739b0134d95d91c1f4`; Web `31dce51c085c834af462dfbcf3b3bcc23169a034`, riêng web/ `e8c8b1bf3c142b2805284d94850ba9aa716074bf`.
- Không dùng bản sao mà App đang kiểm DB32 và không thay bất kỳ byte nào trong bốn patch đã chốt. Mọi tác vụ DB được chạy với dữ liệu giả trên môi trường dùng một lần.
