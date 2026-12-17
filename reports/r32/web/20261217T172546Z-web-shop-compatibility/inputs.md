# Đầu vào đã xác minh

- [Quyết định điều phối](https://github.com/3danhvu-art/co-vua-online/blob/11e08326ec4d1300abac4052861753917640d561/reports/r32/coordinator/shop-pending-review.md), đầu nhánh khi nhận: `11e08326ec4d1300abac4052861753917640d561`, cây `61b8409cb07de95a65caca6292bda8ade8d36ea1`.
- [Dựng hai bản sao](reproduce-bases.sh) kiểm cả sáu patch từ byte Git theo thứ tự DB31, DB32, DB33. Cây SQL DB33 `218ef2242474880f7d103273df74ffc765018d69`, Web `8662ad67e54cbf1b47d6d451021e391722724014`, subtree web `1772308688df7ee5ad4c52e6d9601fd41086134f`. Toàn bộ 33 SQL và gói 43 checksum DB33 đã đối chiếu.
- Các bản sao và dữ liệu QA tách khỏi phần DB33 App đang kiểm. Không tích hợp R3.2 hoặc main, không thay sáu patch đã ghim.
