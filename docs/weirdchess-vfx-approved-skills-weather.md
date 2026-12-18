# WeirdChess: VFX kỹ năng và thời tiết đã duyệt

Gói này gom **7 bộ kỹ năng quân và 15 bộ thời tiết**, giữ nguyên byte, tên tệp và phiên bản đã duyệt. Các GIF và nguồn dựng được lưu dưới `docs/media/` và `docs/previews/`. Nội dung không bao gồm bộ thẻ mới.

## Phần chạy trong nhánh này

- **Choáng chung:** Thẻ Choáng, Đá Lửa và Động Đất dùng chung vòng ba sao vàng theo trạng thái đã hiển thị trên bàn. Suy Giảm vẫn chỉ kéo dài Choáng; không sinh vòng thứ hai. Giữ nguyên cú sét, đá va, rung đất, cơ chế đếm lượt và dấu trạng thái khi tắt VFX.
- Chỉ phần Choáng chung có thay đổi runtime trong nhánh này. Các mục trong bảng là nguồn VFX đã duyệt, không được tự kích hoạt trong game. Nhánh này không bật luật thử, không merge hay deploy.

## Bộ đã duyệt và dữ liệu để tái sử dụng

| Bộ | Tệp trên nhánh này | Nguồn gốc đã ghim |
|---|---|---|
| Khiên/Phản Chấn V2.2 | [Icon/mô-đun VFX](previews/skill-vfx-source/khien-phan-chan-moi-v2-2) · [Hướng dẫn](weirdchess-vfx-khien-phan-chan-v2-2.md) | [`6ee887e`](https://github.com/3danhvu-art/co-vua-online/tree/6ee887e1b0c70ef768ddf2f42d4225b6a8c0e3fa) |
| Tự phá khiên V1 | [GIF](media/WeirdChess-Khien-PhanChan-TuPha-v1.gif) · [Icon/mô-đun VFX](previews/skill-vfx-source/tu-pha-khien-moi-v1) · [Hướng dẫn](weirdchess-vfx-tu-pha-khien-v1.md) | [`9b72f59`](https://github.com/3danhvu-art/co-vua-online/tree/9b72f599c08028fbefa0ebdf133ec4e3b5ed2189) |
| Dịch Chuyển V1 | [Icon/mô-đun VFX](previews/skill-vfx-source/dich-chuyen-moi-v1) · [Hướng dẫn](weirdchess-vfx-dich-chuyen-v1.md) | [`0a72799`](https://github.com/3danhvu-art/co-vua-online/tree/0a7279992aca7dac0f5e053e13613606282d194f) |
| Ban Phước V3 | [Icon/mô-đun VFX](previews/skill-vfx-source/ban-phuoc-moi-v3) · [Hướng dẫn](weirdchess-vfx-ban-phuoc-v3.md) | [`ed08c56`](https://github.com/3danhvu-art/co-vua-online/tree/ed08c56a47536d52cbc56deed7a9ada5a5d7afcc) |
| Nghỉ Cái Đã V4 | [Icon/mô-đun VFX](previews/skill-vfx-source/nghi-cai-da-moi-v4) · [Hướng dẫn](weirdchess-vfx-nghi-cai-da-v4.md) | [`ba07492`](https://github.com/3danhvu-art/co-vua-online/tree/ba07492e1660dce97bf283b442f0cdf5fc15b722) |
| Trinh Thám V1 | [GIF](media/WeirdChess-Trinh-Tham-V1.gif) · [Icon/mô-đun VFX](previews/skill-vfx-source/trinh-tham-moi-v1) · [Hướng dẫn](weirdchess-vfx-trinh-tham-v1.md) | [`cc4e1b2`](https://github.com/3danhvu-art/co-vua-online/tree/cc4e1b2a6d114417d309f110ccf558c74672c59f) |
| Con Bạc V3 | [GIF](media/WeirdChess-Con-Bac-V3.gif) · [Nguồn dựng](previews/con-bac-v3) | [`d94ba0c`](https://github.com/3danhvu-art/co-vua-online/tree/d94ba0cfb08ba9149a012edddb1c7b87b9b7b27a) |
| Lỗ Sâu V3 | [GIF](media/WeirdChess-Hu-Khong-Lo-Sau-V3.gif) · [Nguồn dựng](previews/lo-sau-v3) | [`5464e15`](https://github.com/3danhvu-art/co-vua-online/tree/5464e154b34892d98942670c82cef6dc2fb24043) |
| Vết Rách V4 | [GIF](media/WeirdChess-Hu-Khong-Vet-Rach-V4.gif) · [Nguồn dựng](previews/vet-rach-v4) | [`0c6dc21`](https://github.com/3danhvu-art/co-vua-online/tree/0c6dc216693a789cdb1df9e9685d18abc35010e5) |
| Quân Bóng Tối V1 | [GIF](media/WeirdChess-Hu-Khong-Quan-Bong-Toi-V1.gif) · [Nguồn dựng](previews/quan-bong-toi-v1) | [`507883d`](https://github.com/3danhvu-art/co-vua-online/tree/507883d9b8eeef98bd05db1b0b93491132fe7e9e) |
| Mưa Axit V2 | [GIF](media/WeirdChess-Dich-Benh-Mua-Axit-V2.gif) · [Nguồn dựng](previews/mua-axit-v2) | [`2166870`](https://github.com/3danhvu-art/co-vua-online/tree/216687017858ebba2ef49b4dd24b2f67754d1a79) |
| Ăn Mòn V4 | [GIF](media/WeirdChess-Dich-Benh-An-Mon-V4.gif) · [Nguồn dựng](previews/an-mon-v4) | [`e0a5d61`](https://github.com/3danhvu-art/co-vua-online/tree/e0a5d61e7fe4573e0557fb8d2c6cdc3e2c0a014d) |
| Vắc-xin V2 | [GIF](media/WeirdChess-Dich-Benh-Vac-xin-V2.gif) · [Nguồn dựng](previews/vac-xin-v2) | [`996c755`](https://github.com/3danhvu-art/co-vua-online/tree/996c75569a78304aee302ae5a1cf5908c6a37980) |
| Tường Băng V1 | [GIF](media/WeirdChess-Ky-Bang-Ha-Tuong-Bang-V1.gif) · [Nguồn dựng](previews/tuong-bang-v1) | [`68dc814`](https://github.com/3danhvu-art/co-vua-online/tree/68dc814f90b9617826625f40d574d0f8fff25a24) |
| Khung cảnh báo thời tiết mới V2 | [GIF](media/WeirdChess-Khung-O-Canh-Bao-6-Ky-Nang-Thoi-Tiet-V2.gif) · [Nguồn dựng](previews/khung-o-thoi-tiet-moi-v2) | [`95cda4a`](https://github.com/3danhvu-art/co-vua-online/tree/95cda4a238734e9e27d5d8c79d1fe07953fbcbb3) |
| Khung cảnh báo thời tiết cũ V3 | [GIF](media/WeirdChess-Khung-Canh-Bao-Sup-Do-V3.gif) · [GIF 2](media/WeirdChess-Khung-Canh-Bao-Thoi-Tiet-Cu-V3.gif) · [Nguồn dựng](previews/khung-o-thoi-tiet-cu-v3) | [`4a608ea`](https://github.com/3danhvu-art/co-vua-online/tree/4a608ea5e75f458bc650e4b3fa44fb8ae7c17e63) |
| Động Đất V2 | [GIF](media/WeirdChess-Dong-Dat-V2.gif) · [Nguồn dựng](previews/dong-dat-v2) | [`2c1a49f`](https://github.com/3danhvu-art/co-vua-online/tree/2c1a49f91a71ce43aef30f5a361f0fc5c313e6fd) |
| Băng Lạnh V2 | [GIF](media/WeirdChess-Ky-Bang-Ha-Bang-Lanh-V2.gif) · [Nguồn dựng](previews/bang-lanh-v2) | [`b2a3a09`](https://github.com/3danhvu-art/co-vua-online/tree/b2a3a09fe850daf1ff5ea873e0d8211093c4189a) |
| Mưa Tuyết V3 | [GIF](media/WeirdChess-Ky-Bang-Ha-Mua-Tuyet-V3.gif) · [Nguồn dựng](previews/mua-tuyet-v3) | [`9d226f0`](https://github.com/3danhvu-art/co-vua-online/tree/9d226f0417d2e4cf9fbf2d442d9e783dbc805f18) |
| Icon Mưa Tuyết 32/16 px và cảnh báo viền Kỷ Băng Hà | [GIF](media/WeirdChess-Ky-Bang-Ha-Khung-Mua-Tuyet-Icon-V1.gif) · [Nguồn dựng](previews/ky-bang-ha-khung-icon-v1) | [`a81e955`](https://github.com/3danhvu-art/co-vua-online/tree/a81e955d76a7c49a03b0c6bc42eaf37e2cbb3322) |
| Cột Lửa V3 | [GIF](media/WeirdChess-Cot-Lua-V3.gif) · [Nguồn dựng](previews/cot-lua-v3) | [`a30d24f`](https://github.com/3danhvu-art/co-vua-online/tree/a30d24f51c01111ee9189830c5b9c0600aecafaf) |
| Đá Lở V2 | [GIF](media/WeirdChess-Da-Lo-V2.gif) · [Nguồn dựng](previews/da-lo-v2) | [`d42036c`](https://github.com/3danhvu-art/co-vua-online/tree/d42036c1425fd3f20fd9d803f84eee6eb9d62b0a) |

Giữ [Khiên/Break cũ](https://github.com/3danhvu-art/co-vua-online/tree/3ee0e95259cf0d43efb2e059c65d07918fbbbc94) làm mốc đối chiếu riêng. Không lấy bản cũ thay thế bộ mới.
Các bản sao dưới `previews/skill-vfx-source/` giữ đường dẫn tương đối của kho cũ để dễ so sánh; chúng không tự đăng ký với trình vẽ của web. Khung cảnh báo thời tiết mới V2 lưu GIF và ghi chú, không có bộ dựng riêng.

## Cách chạy các lab luật thử tách riêng

Checkout **đúng commit gốc** của bộ trong bảng. Chạy `npm ci`, rồi chạy lệnh phía dưới từ gốc kho. Không chép gộp các file luật từ từng lab: chúng khác nhánh, chỉnh chung các điểm xử lý nước đi và còn ngoại lệ chưa duyệt.

| Lab | `npm run dev --workspace web -- --host 127.0.0.1 --port ...` | Kiểm thử logic (`npm test --workspace shared -- ...`) |
|---|---|---|
| Khiên/Phản Chấn V2.2 | `4179`, mở `/qa/guard/` | `src/weird/abilities/guard-v2.test.ts` |
| Dịch Chuyển V1 | `4180`, mở `/qa/transpose/` | `src/weird/abilities/transpose.test.ts` |
| Ban Phước V3 | `4181`, mở `/qa/bless/` | `src/weird/abilities/bless-v1.test.ts` |
| Nghỉ Cái Đã V4 | `4182`, mở `/qa/rest/` | `src/weird/abilities/rest-v1.test.ts` |

Các lab trên không phải thử nghiệm kết hợp. Hư Không, Dịch Bệnh, Mưa Tuyết, Cột Lửa và Đá Lở mới gom VFX trong gói này, không tự bật luật. Giữ các câu hỏi thiết kế và giới hạn thử nghiệm trong [đặc tả](https://github.com/3danhvu-art/co-vua-online/blob/85d314d025282a6d4cb12894736e452911343897/docs/weirdchess-vfx-next-plan.md).

Kiểm kê: 612 tệp từ 22 archive; từng blob được đối chiếu nguyên trạng với commit nguồn.
