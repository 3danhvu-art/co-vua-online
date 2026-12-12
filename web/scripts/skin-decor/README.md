# Họa tiết nền trang của skin

Vẽ pixel art cho nền trang (cây anh đào, cờ huy hiệu, nền gấm...) bằng Python + Pillow, rồi phóng to bằng nearest neighbour.

```
cd web/scripts/skin-decor
python3 sakura.py    # -> web/public/art/skins/sakura-blossom/bg-*.png, fx-petal-*.png, fx-blossom.png, fx-grass.png
python3 crimson.py   # -> web/public/art/skins/royal-crimson/bg-*.png, fx-glint.png
python3 pet.py       # -> web/public/art/skins/pet-board/bg-*.png (phòng chơi: giấy dán tường, ván gỗ, cửa sổ, tranh, tháp mèo, góc chơi, thảm), ui-tag.png, fx-paw.png
```

Ảnh được gắn qua token `--page-decor` (lớp cố định theo khung nhìn, chỉ trên `body`) và `--page-art` (lớp lặp, cũng dùng ở sân khấu thẻ shop) trong `web/src/ui/skins/<id>.css`.

Các ảnh `fx-*` dùng cho hoạt ảnh nền (`web/src/ui/ambience`): cánh hoa, bông hoa và ngọn cỏ cho cơn gió của Anh đào, tia lấp lánh cho các món vàng của Royal Crimson. Hoạt ảnh tắt hẳn khi bật giảm chuyển động.
