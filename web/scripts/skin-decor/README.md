# Họa tiết nền trang của skin

Vẽ pixel art cho nền trang (cây anh đào, cờ huy hiệu, nền gấm...) bằng Python + Pillow, rồi phóng to bằng nearest neighbour.

```
cd web/scripts/skin-decor
python3 sakura.py    # -> web/public/art/skins/sakura-blossom/bg-*.png, fx-petal-*.png, fx-blossom.png, fx-grass.png
python3 crimson.py   # -> web/public/art/skins/royal-crimson/bg-*.png, fx-glint.png
python3 pet.py       # -> web/public/art/skins/pet-board/bg-*.png (phòng chơi: giấy dán tường, ván gỗ, cửa sổ, tranh, tháp mèo, góc chơi, thảm), ui-tag.png, fx-paw.png
python3 pet_sprites.py # -> web/public/art/skins/pet-board/fx-pet-*.png (thú cưng có thân: mèo trắng, mèo xám, shiba, hamster, ếch, thỏ)
python3 scroll_knobs.py # -> web/public/art/skins/*/ui-scroll-knob.png (núm 14x14 của thanh cuộn pixel, token --sb-knob)
python3 horrorfic.py   # -> bg-scene-{day,night}.png (Ngày: thánh đường sụp đổ, horrorfic_day.py; Đêm: nghĩa địa dưới trăng, horrorfic_night.py; dùng scene_px.py, horrorfic_nave.py), ui-scroll-knob-{day,night}.png
python3 sun_moon_board.py # -> web/public/art/skins/sun-moon-goddess/ (12 quân v6 từ sun_moon_v6.py, bàn Song Giới, 12 props, khung 360px, preview, skin.json)
node sun_moon_vfx.mjs     # -> web/public/art/skins/sun-moon-goddess/fx/ (8 strip move/capture bằng pixelfx + piece-vfx.json)
python3 sun_moon_scene_vfx.py # -> web/public/art/skins/sun-moon-goddess/fx/ (frame-vfx, frame-win-sun/moon, idle-ground, win-white/black + ground-vfx.json)
python3 shop_bg_thumbs.py # -> web/public/art/skins/<id>/shop-bg-{light,dark}.webp (ảnh nhỏ 192px của món Nền web trong shop, dựng từ chính các lớp nền trang; cần cairosvg)
```

Ảnh được gắn qua token `--page-decor` (lớp cố định theo khung nhìn, chỉ trên `body`) và `--page-art` (lớp lặp, cũng dùng ở sân khấu thẻ shop) trong `web/src/ui/skins/<id>.css`.

Các ảnh `fx-*` dùng cho hoạt ảnh nền (`web/src/ui/ambience`): cánh hoa, bông hoa và ngọn cỏ cho cơn gió của Anh đào, tia lấp lánh cho các món vàng của Royal Crimson, thú cưng ngồi và đi dạo trong phòng chơi của Pet Board (mặt lấy từ bộ quân, thân vẽ trong pet_sprites.py; pet.py cũng dùng pet_sprites.py để vẽ chim trên bậu cửa sổ). Hoạt ảnh tắt hẳn khi bật giảm chuyển động; riêng thú cưng Pet Board vẫn ngồi yên ở chỗ của chúng.
python3 scroll_knobs.py # -> web/public/art/skins/*/ui-scroll-knob.png (núm 14x14 của thanh cuộn pixel, token --sb-knob)
