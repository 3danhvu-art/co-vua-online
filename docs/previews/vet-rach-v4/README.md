# WeirdChess – Hư Không / Vết Rách V4

Mẫu VFX/UI cho bàn 8×8, 360 px, 25 FPS. Không tích hợp gameplay; không minh họa Quân Bóng Tối. Giữ hình dáng khe nở V2 và tín hiệu Hư Không toàn bàn. Chỉ đổi màu vết nứt báo nở và thêm dấu ! nhỏ cạnh vết. Nhịp nứt trước mở và việc bỏ viền bo góc trên từng ô giữ theo V3.

- **Nứt trước khi mở:** từ một điểm nhỏ ngay trong ô F5, hai đầu vết nứt lan theo đúng trục của khe sẽ mở. Hai mép hé dần và lộ lõi xanh đen. Không có một dấu nứt riêng tắt rồi thay bằng hình khe khác. Đợt kích hoạt minh họa tiếp theo cũng cùng nhịp này.
- **Cảnh báo nở:** các ô F4/G4/G5 chỉ có đường nứt xanh tím/xanh trắng nhạt đồng tông khe chính, đi kèm dấu ! nhỏ. Không ô bo góc, không có lõi đen/miệng khe riêng trước hạn. Đếm báo vẫn 2 → 1, giữ một hạn nở cũ.
- **Khe hoạt động:** hai đầu nhọn, mép xanh trắng, một miệng duy nhất vốn có dài và rộng ra. Không mọc thêm nhánh. Khi hết hạn hai đầu co và miệng khép; lần kích hoạt khác đặt lại 1×1.
- Nhịp mẫu không đổi: F5 hút Tốt Trắng F4→F5 rồi Tốt Đen F6→F5; A2→A3 hoàn tất lượt chung 3, mở vùng 2×2; lượt chung 8 khép hết. Các mốc là tình huống mô phỏng, không thay đổi luật hay cảnh báo toàn bàn.

Bàn mẫu: `7k/8/5p2/8/5P2/8/P7/K7 w - - 0 1`. Dựng offline bằng Python 3 + Pillow:

```sh
python render.py ../
```

`rift.py` dựng ảnh, không xử lý luật. Renderer đối chiếu 333 mẫu GIF sau giải mã, 32 mốc nứt dài dần trên cùng trục, 21 mốc nở với đúng một miệng liên thông, nhịp cảnh báo, hút quân và hết hạn. Đã đối chiếu 333 trạng thái/mẫu raster bàn với V3: bên ngoài đúng các ô đang báo nở mọi pixel giữ nguyên. Không có ảnh tham khảo trong bộ nguồn.

## Bản lưu đã duyệt

[Xem GIF Vết Rách V4](../../media/WeirdChess-Hu-Khong-Vet-Rach-V4.gif). Đặt bản tĩnh của NotoSans-Regular.ttf và NotoSans-Bold.ttf trong assets/fonts/ trước khi dựng lại. Bản lưu này chỉ gồm VFX/UI, không thay đổi engine và không phải ứng viên kiểm thử luật hoặc combo.
