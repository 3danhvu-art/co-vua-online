# WeirdChess: Luật thiết kế và kế hoạch VFX đợt tiếp theo

**Mốc thiết kế: 17/12/2026.** Đây là checkpoint để tiếp tục công việc khi đổi phiên. Nhánh này chỉ lưu tài liệu; không thay mã chạy, không có tài sản VFX mới và không xác nhận kết quả thử ván.

- **Đã chốt về thiết kế:** luật lõi của sáu kỹ năng quân mới (kèm chỉnh Khiên), Hư Không và Dịch Bệnh; thẻ miễn lượt có thể nối tiếp, thẻ tốn lượt kết thúc lượt ngay; hai nhánh May Rủi đã làm rõ: 3–6 áp Fear ở hàng 3 và 4, 12 đặt Tốt/Mã/Tượng trong ba hàng sân nhà.
- **Chưa chốt toàn bộ:** chín lá là bộ đề xuất làm mẫu; phần còn mở bên dưới không phải luật cuối. Các mô tả thị giác ở mục 4 cũng là hướng thử, chưa duyệt hình.
- **Phân việc:** một nhánh công việc kiểm thử độc lập phụ trách ván hoàn chỉnh, combo và cân bằng. Dot phụ trách logic cơ bản, tích hợp thẻ vào bản thử, VFX và hoạt ảnh UI. Merge/lên web là bước riêng sau duyệt.

## Mở lại công việc từ đây

**Mốc khôi phục: 18/12/2026 (giờ Việt Nam).** Các nhánh dưới đây lưu mẫu VFX đã duyệt, không phải bản chơi thử hay bản đã lên web.

**Đã gom lên GitHub:** [22 bộ VFX kỹ năng và thời tiết](https://github.com/3danhvu-art/co-vua-online/blob/review/dot-ky-nang-thoi-tiet-vfx/docs/weirdchess-vfx-approved-skills-weather.md) trên nhánh `review/dot-ky-nang-thoi-tiet-vfx`. Commit Choáng chung `673baab` là thay đổi duy nhất chạy trong game của gói; các bộ còn lại là VFX/nguồn dựng đã duyệt hoặc lab chạy riêng. Chưa merge hay deploy.

- **Kỹ năng quân:** [Khiên/Phản Chấn V2.2](https://github.com/3danhvu-art/co-vua-online/tree/archive/vfx-khien-phan-chan-moi-v2-2) · [Khiên/Break cũ](https://github.com/3danhvu-art/co-vua-online/tree/archive/vfx-khien-break-cu) · [Tự phá khiên V1](https://github.com/3danhvu-art/co-vua-online/tree/archive/vfx-tu-pha-khien-moi-v1) · [Dịch Chuyển V1](https://github.com/3danhvu-art/co-vua-online/tree/archive/vfx-dich-chuyen-moi-v1) · [Ban Phước V3](https://github.com/3danhvu-art/co-vua-online/tree/archive/vfx-ban-phuoc-moi-v3) · [Nghỉ Cái Đã V4](https://github.com/3danhvu-art/co-vua-online/tree/archive/vfx-nghi-cai-da-moi-v4) · [Trinh Thám V1](https://github.com/3danhvu-art/co-vua-online/tree/archive/vfx-trinh-tham-moi-v1) · [Con Bạc V3](https://github.com/3danhvu-art/co-vua-online/tree/archive/vfx-con-bac-moi-v3).
- **Hư Không:** [Lỗ Sâu V3](https://github.com/3danhvu-art/co-vua-online/tree/archive/vfx-lo-sau-moi-v3) · [Vết Rách V4](https://github.com/3danhvu-art/co-vua-online/tree/archive/vfx-vet-rach-moi-v4) · [Quân Bóng Tối V1](https://github.com/3danhvu-art/co-vua-online/tree/archive/vfx-quan-bong-toi-moi-v1).
- **Dịch Bệnh:** [Mưa Axit V2](https://github.com/3danhvu-art/co-vua-online/tree/archive/vfx-mua-axit-moi-v2) · [Ăn Mòn V4](https://github.com/3danhvu-art/co-vua-online/tree/archive/vfx-an-mon-moi-v4) · [Vắc-xin V2](https://github.com/3danhvu-art/co-vua-online/tree/archive/vfx-vac-xin-moi-v2).
- **Thời tiết cũ:** [Tường Băng V1](https://github.com/3danhvu-art/co-vua-online/tree/archive/vfx-tuong-bang-moi-v1).

**Đã duyệt:** [Khung cảnh báo thời tiết mới V2](https://github.com/3danhvu-art/co-vua-online/tree/95cda4a238734e9e27d5d8c79d1fe07953fbcbb3/docs/previews/khung-o-thoi-tiet-moi-v2) cho sáu hiệu ứng Hư Không/Dịch Bệnh. Ba mức cảnh báo rõ dần, không thêm lượt; Vết Rách giữ nhịp nở 2 → 1.

**Đã duyệt:** [Khung cảnh báo thời tiết cũ V3](https://github.com/3danhvu-art/co-vua-online/tree/4a608ea5e75f458bc650e4b3fa44fb8ae7c17e63/docs/previews/khung-o-thoi-tiet-cu-v3) cho sáu kỹ năng. Khung bám đúng cạnh ô; Sụp Đổ dùng mép đất sứt với tông của hố thật. Mốc lượt giữ nguyên.

**Đã duyệt:** [Động Đất V2](https://github.com/3danhvu-art/co-vua-online/tree/2c1a49f91a71ce43aef30f5a361f0fc5c313e6fd/docs/previews/dong-dat-v2) thêm rung nhẹ khi ô đang hoạt động giữa lượt, giữ cú giật mạnh khi qua lượt. [Băng Lạnh V2](https://github.com/3danhvu-art/co-vua-online/tree/b2a3a09fe850daf1ff5ea873e0d8211093c4189a/docs/previews/bang-lanh-v2) có tinh thể níu chân, gãy tại ô gốc khi rời ô. Cả hai chỉ lưu mẫu, chưa tích hợp.

**Đã duyệt:** [Mưa Tuyết V3](https://github.com/3danhvu-art/co-vua-online/tree/9d226f0417d2e4cf9fbf2d442d9e783dbc805f18/docs/previews/mua-tuyet-v3) giữ mây, tuyết nặng và ụ tuyết dưới chân; tại Thiếu Nhiệt 5 tạo Tường Băng trên ô. Nhánh chỉ lưu GIF và nguồn dựng.

**Đã duyệt:** [Icon Mưa Tuyết 32/16 px và cảnh báo viền Kỷ Băng Hà](https://github.com/3danhvu-art/co-vua-online/tree/a81e955d76a7c49a03b0c6bc42eaf37e2cbb3322/docs/previews/ky-bang-ha-khung-icon-v1). Hiệu ứng viền gọn, chuyển tiếp khi hiệu ứng ô đã xuất hiện; phần ô giữ nguyên.

**Đã duyệt:** [Cột Lửa V3](https://github.com/3danhvu-art/co-vua-online/tree/a30d24f51c01111ee9189830c5b9c0600aecafaf/docs/previews/cot-lua-v3) giữ thanh Cháy dọc gốc, đồng hồ riêng ở góc và quầng âm ỉ cho Bỏng Suy Giảm. Đã lưu GIF và nguồn dựng, chưa tích hợp.

**Đã duyệt:** [Đá Lở V2](https://github.com/3danhvu-art/co-vua-online/tree/d42036c1425fd3f20fd9d803f84eee6eb9d62b0a/docs/previews/da-lo-v2), có GIF 25 FPS, icon và nguồn dựng ở nhánh lưu riêng. Chưa tích hợp game.

**Bản chạy kiểm thử luật:** Chưa có ref chạy được xác minh trong repo cho báo cáo mới nhất. [Nhánh QA chỉ lưu báo cáo và fixture](https://github.com/3danhvu-art/co-vua-online/blob/qa/dot-weird-skills/docs/qa/weird-skills/README.md). Khi có bản chạy, chạy lại hai ca trong [báo cáo 37c53c0](https://github.com/3danhvu-art/co-vua-online/blob/qa/dot-weird-skills/docs/qa/weird-skills/evidence/draws-phases-37c53c0/README.md): quân thực sự chết vì Dịch Bệnh nhưng đồng hồ 50 nước không đặt lại, và Xe vào Lỗ Sâu ở pha đầu Force Castle nhưng không dịch chuyển khi bỏ nước phụ. Đây là kết quả phía kiểm thử báo trên bản riêng, không phải lỗi đã xác nhận trên web.

# 1. Kỹ năng quân

- **Khiên (sửa kỹ năng hiện có) / Phản Chấn (kỹ năng mới):** Khiên cơ bản đỡ một lần; trong lượt kế của quân mang Khiên, quân đó đi tối đa 1 ô, không ăn và không chiếu. Phản Chấn đỡ một lần và làm choáng đúng quân vừa tấn công trong lượt kế của phe nó; quân khác vẫn đi bình thường. Break ăn xuyên Phản Chấn nhưng quân ăn vẫn chịu choáng. Không dùng hiệu ứng chờ chung để vô tình khóa luôn bước 1 ô của Khiên.

- **Dịch Chuyển:** Đổi chỗ với quân đồng minh trong phạm vi 2 ô xung quanh, tốn một lượt; đổi xong được tạo thế chiếu nếu Vua phe mình an toàn. Không coi swap là ăn quân. Chưa tự chốt ngoại lệ Vua, nhập thành, phong cấp hay tương tác với ô thời tiết trong swap.

- **Ban Phước:** Có thể kích hoạt chủ động hoặc khi quân mang kỹ năng chết. Quân đồng minh trong vòng 1 ô đang dính hiệu ứng xấu được gỡ hết; quân chưa cần gỡ nhận một lần tự thanh tẩy một hiệu ứng xấu. Đây là cơ chế riêng, không phải lá Thanh Tẩy. Chờ chốt phí/lượt kích hoạt và thời hạn bảo lưu.

- **Nghỉ Cái Đã:** Quân tạm rời bàn rồi trở lại sau lượt phe mình: Tốt 3, Mã 5, Xe 10, Hậu 20; chọn một ô hợp lệ trong hai hàng sân nhà. Không gắn chung với Zombie hoặc Phục Sinh. Chưa có mốc cho Tượng; kiểm tra tình huống một thẻ Phục Sinh tác động sau khi đã gắn kỹ năng và ván chỉ còn quân dự bị.

- **Trinh Thám:** Đi như Hậu trên đường trống, không xuyên quân; chỉ ăn hoặc chiếu ở 1 ô liền kề theo hình dấu cộng. Ví dụ từ d4: d5 có thể ăn/chiếu, f4 có thể đi khi đường trống nhưng không thể ăn/chiếu, e5 không thể ăn/chiếu.

- **Con Bạc:** Cơ bản đi/ăn như Vua 1 ô. Mỗi 5 lượt phe mình roll một lần; mỗi kết quả là một quyền đi riêng, giới hạn tầm đi/ăn/chiếu theo số đã roll. Roll 3 rồi 2 mà chưa dùng thì hai nước thực sự tiếp theo của quân phải dùng 3 rồi 2; không cộng thành 5, không ghi đè. Theo dõi mức tích lũy cuối ván thay vì tự đặt trần hàng chờ.

# 2. Thời tiết

## Kỷ Băng Hà · Mưa Tuyết (kỹ năng 3)

**Luật cho bản thử, 18/12/2026:**

- Chọn ngẫu nhiên 3 vùng **1×1** không chồng nhau, tồn tại **10 lượt chung**. Quân đứng trên tuyết chịu Băng Lạnh. Mỗi lượt của phe sở hữu quân: trong tuyết **+1 Thiếu Nhiệt**, ngoài tuyết **−1** (đáy 0).
- Đủ 5 Thiếu Nhiệt: xóa Thiếu Nhiệt, tạo **Tường Băng thật trên ô quân đang đứng**, khóa di chuyển đúng 1 lượt của phe quân và đặt **Hạ Nhiệt Cấp Tốc = 1**. Đây là tường trên ô, không phải lớp băng bám riêng vào quân; không lấy thời hạn 8 lượt chung của kỹ năng Tường Băng thông thường. Không tính cú đóng băng chuyển hóa thêm một stack. Vua không bị đóng băng hay tử trận vì chuỗi này.
- Khi đã có Cấp Tốc, lần **nhiễm lạnh mới** cộng 1, tối đa một lần mỗi lượt chung. Giữ nguyên nếu chỉ còn hiệu ứng cũ đang duy trì. Cấp Tốc không tự giảm; đạt 3 thì quân chết vì lạnh, mất quân.
- Lá **Hạ Nhiệt** giữ tác dụng cũ. Chỉ nhánh thật sự áp lạnh được đẩy Cấp Tốc 1 → 2, không tự mở ở 0 và không đẩy 2 → 3. Nhánh chỉ giảm cháy không tính là một lần nhiễm lạnh.
- Mỗi đợt Kỷ Băng Hà vẫn phát **hai trong ba** kỹ năng. Không tự thêm một lần phát động thứ ba.

**VFX:** Dự báo ba ô bằng vệt gió trắng và gờ tuyết ở mép → mây xám, tuyết dày và ụ tuyết chèn chân → Tường Băng trên ô tại ngưỡng 5, tan tại chỗ sau một lượt phe quân → vết rạn xanh trắng và chỉ báo 1/2 → vỡ lạnh tại sự kiện chết thật. Mưa Tuyết không dùng viền tinh thể của Băng Lạnh hoặc aura thẻ Hạ Nhiệt. Bản xem thử không phải mã chơi.

**Kiểm thử cần chốt:** thứ tự đếm nhịp cuối với hết hạn vùng, xử lý Vua ở ngưỡng 5, nguồn nào được tính là nhiễm lạnh mới và tương tác Thanh Tẩy, Ban Phước, Chống Đỡ/Khiên. Không suy ra rằng một đợt 10 lượt tự chạy đủ cả chuỗi tới tử trận.

## Dung Nham · Cột Lửa (kỹ năng 3, bản thử)

- Bốn ô 1×1 ngẫu nhiên khác nhau. Cột lửa bùng từ mặt ô rồi tắt ngay, không để lại ô thời tiết duy trì. Quân trúng nhận ngay +4 Cháy, kèm **Bỏng Suy Giảm** trong 10 lượt của phe quân đó. Thay vì tự −1 Cháy mỗi lượt, giảm −1 mỗi 3 lượt. Không tự thêm Choáng hay suy giảm tầm đi.
- **Đã chốt: giữ +4 và cho phép nhắm vào ô Thảm Lửa.** Mã hiện có xử tử trận ở 5 Cháy; quân có sẵn 1 Cháy chạm ngưỡng ngay khi trúng. Quân phe sắp đi chưa cháy nhưng đứng trên Thảm Lửa còn hiệu lực có thể lên 5 cùng nhịp (+4 từ Cột Lửa rồi +1 nền). Dựng ca đối chứng: quân trên ô thường sống ở 4; Cột Lửa biến mất ngay, không làm mất Thảm Lửa đang có sẵn. Chưa tự chốt luật chọn ô có Vua, mốc công bố riêng, thứ tự với Thanh Tẩy/Khiên, làm mới thời hạn hoặc cách tính khi hết hạn. Mô phỏng giảm tự nhiên ở lượt phe quân thứ 3/6/9; Hạ Nhiệt vẫn giảm trực tiếp theo hướng đã nêu.
- VFX đã duyệt V3: miệng phun từ nền và cột lửa bật thẳng một lần, không tạo Thảm Lửa giả. Stack dùng thanh Cháy dọc gốc ở mép trái; góc trên phải dùng đồng hồ riêng cho Bỏng Suy Giảm, có quầng âm ỉ. Khi hết Bỏng Suy Giảm, đồng hồ và quầng biến mất nhưng thanh Cháy hiển thị tiếp nếu còn Cháy.

## Thiên Tai (Thảm Hoạ trong UI hiện tại) · Đá Lở (kỹ năng 3)

- Khởi đầu ngẫu nhiên 1 hàng ngang hoặc 1 cột dọc; đá tảng lăn hết dải. Các dải trong cùng lần có thể khác hướng và giao nhau; không ép cùng trục.
- Quân trúng mà chưa Choáng nhận Choáng 3. Quân đã Choáng trúng Đá Lở chịu Đá Đè và mất quân; Đá Đè không giết Vua. Ở giao điểm, quân thường ban đầu chưa Choáng chịu lượt trúng thứ nhất (Choáng), rồi lượt trúng thứ hai (Đá Đè) trong cùng đợt. Không gộp hai dải thành tập hợp ô độc nhất khi xử lý trúng.
- Mỗi 2 quân chết thực sự do Hố Sụt hoặc Đá Đè làm tăng thêm 1 dải. Không tính quân chỉ choáng, Vua sống hoặc quân được cứu. Thời điểm chụp bộ đếm, giới hạn dải, Vua có nhận Choáng hay không, và thứ tự với Khiên/Chống Đỡ cần chốt trước khi triển khai.
- VFX V2 đã duyệt: 3 mức cảnh báo toàn dải, viền khít cạnh ô và chỉ hướng lăn. Sau tảng đá là vệt chuyển động rõ và dải bụi cùng tông đá, bám các ô đã đi qua rồi tan. Choáng cũ và mới dùng cùng vòng sao gốc; quân bị đè ép bẹp sát sàn, hòa vào đất rồi biến mất, không vỡ thành mảnh. Hai dải ở mẫu phát nối tiếp trong cùng đợt để nhìn rõ hai lần va. Mẫu minh họa số dải tăng ở lần phát động sau, không sinh thêm dải giữa hoạt ảnh.
- Rủi ro cân bằng: 3 lượt Choáng làm giao điểm và Động Đất dễ dồn thành chuỗi mất quân. Đề xuất thử trần 3 dải và cố định các dải từ khi cảnh báo, không phải thay đổi luật đã duyệt.

## Hư Không

- **Lỗ Sâu:** 10 lượt chung. Có 2 đầu cổng lúc đầu, 4 từ nước 45, 6 từ nước 80; ghép cặp cố định. Vua không đi cổng. Quân đã đứng trên ô khi cổng mở hoặc đi vào ô cổng sẽ kích hoạt dịch chuyển. Quân đáp ngẫu nhiên trong 8 ô kề đầu ra: loại ô có quân và ô có cổng khác, không lọc ô nguy hiểm. Không có ô đáp thì mất quân. Nếu cú đáp tạo chiếu thì chuyển ngay cho phe bị chiếu; chiếu hết vẫn xử thua. Một lần bàn giao không được đếm thêm một nước chung hay làm già trạng thái nhầm phe.

- **Vết Rách:** 8 lượt chung, 1 vết lúc đầu, 2 từ nước 50, 3 từ nước 100. Quân trên vết bị nuốt; Vua bị nuốt thì thua. Mỗi quân chết tăng một nấc 1×1 → 1×2 → 2×2 → 2×3 → 3×3, làm mới kích thước ở đợt sau. Khi bắt đầu nở, báo đúng ô và chờ 2 lượt chung; các quân chết thêm trong cửa sổ đó tăng kích thước chờ nhưng không đặt lại đồng hồ. Nếu ô bị thêm sát hạn khiến phe bị đe dọa không có nước né, ghi riêng như một vấn đề cân bằng; không tự đổi mốc. Cảnh báo vị trí vết ban đầu vẫn là đề xuất, khác với cảnh báo ô nở đã chốt. Cần chốt trường hợp hai Vua chết cùng nhịp và lúc nở trùng hết hạn.

- **Quân Bóng Tối:** Quân trung lập xuất hiện ở ô trống ngẫu nhiên trên hai hàng giữa, mỗi 20 nước chung và thêm một quân cho mỗi quân bị Vết Rách nuốt, tối đa 4 quân đang sống. Bắt đầu chờ 4 lượt chung từ lúc sinh và chỉ đi mỗi 4 lượt; không tự biến mất, chịu trạng thái và có thể bị ăn. Đi/ăn như Vua, ưu tiên quân gần nhất, nhưng không ăn hay chiếu Vua. Chỉ còn hai Vua và Bóng thì hòa. Kiểm tra lúc không còn ô trống, chạm trần 4, nhiều Bóng đến nhịp cùng lúc và tương tác với quân dự bị; không tự ghi thêm luật chọn mục tiêu nếu hòa khoảng cách.

## Dịch Bệnh

- **Mưa Axit:** Vùng 2×2, 12 lượt chung; 1 vùng lúc đầu, 2 từ 60, 3 từ 120. Mỗi nhịp quân đứng trong mưa nhận +1 axit, tối đa 6. Cứ 2 lượt của phe quân đó ở ngoài mưa giảm 1. Giảm tầm đi/ăn/chiếu của Xe, Tượng, Hậu xuống tối thiểu 1 ô; không làm đổi bước đơn của Tốt, Vua hay nước nhảy chữ L của Mã.

- **Ăn Mòn:** Ô khói duy trì 10 lượt chung, 2 ô lúc đầu, 3 từ 30, 4 từ 70, 5 từ 100. Mỗi nhịp +4 độc; độc không tự giảm và tách riêng với stack axit. Khi ăn, quân ăn nhận toàn bộ độc đang có trên quân bị ăn; đạt 100 thì mất quân. Vua không chết, chỉ mất kỹ năng trong lúc còn ở ngưỡng; vẫn đi, ăn và giải chiếu bình thường. Không tự cho Khiên cũ chặn ngưỡng chết: đánh dấu tương tác này nếu chưa có luật.

- **Vắc-xin:** 4 ô trong 6 lượt chung, 2 ô mỗi nửa bàn, không chồng mưa hay khói. Đứng trên ô được giải cả axit lẫn độc. Cú ăn chuyển độc rồi xét Vắc-xin ở ô đáp trước khi xét ngưỡng chết. Bài đối chứng: quân 64 ăn quân 40 trên ô thường thì quân ăn cũng mất; cùng cú ăn trên Vắc-xin thì quân ăn sống với 0 độc. Quân bị ăn mất trong cả hai trường hợp.

# 3. Chín thẻ đề xuất và luật lượt

**Luật chung:** Thẻ không tốn lượt được dùng liên tiếp. Thẻ tốn lượt kết thúc lượt ngay khi dùng hợp lệ, trừ khi có ngoại lệ được Vũ chốt. Thao tác hủy hoặc bị từ chối không tiêu tài nguyên, không chạy VFX thành công và không tăng bộ đếm. Phân biệt nước chung, lượt chủ quân, quyền đánh thẻ và điểm rút bài. Ở [bản mã đối chiếu](https://github.com/3danhvu-art/co-vua-online/blob/3ee0e95259cf0d43efb2e059c65d07918fbbbc94/shared/src/weird/cards/play.ts#L84-L107), cờ `turnCard` còn chặn lá thứ hai và vẫn có giới hạn số lá đã đánh cả ván. [Năng lượng](https://github.com/3danhvu-art/co-vua-online/blob/3ee0e95259cf0d43efb2e059c65d07918fbbbc94/shared/src/weird/cards/catalog.ts#L24-L32) là điểm đổi lá (3 điểm hiển thị = 1 lá), không phải phí đánh thẻ. Đừng dùng hàng đợi hoạt ảnh để quyết định quyền đánh. Chốt riêng việc lá miễn lượt có thể giải chiếu hay không trước khi đổi luật chiếu hết.

- **Mù:** Chỉ định một quân địch; không tốn lượt, bản đề xuất là 4 lượt địch. Quân vẫn đi bình thường, không chiếu và không ăn thành công. Nút ăn vẫn hiện; khi thử ăn thì đi lệch sang ô kề, nếu bị chặn thì dừng trước mục tiêu. Kiểm tra nước lệch không ăn nhầm, không để Vua mình bị chiếu, không kích hoạt thưởng ăn. Đề xuất giảm còn 2 lượt nếu miễn lượt chưa được duyệt; cần chốt ô lệch nào, cách xử khi hết ô hợp lệ và với quân khác kiểu di chuyển.

- **Tăng Cường:** Một vùng 3×3 trong 4 lượt phe dùng, không tốn lượt; +1 vào thời lượng, stack hoặc tầm của buff trên quân trong vùng, kể cả địch và quái. Kiểm tra đứng sẵn, ra/vào và vùng chồng nhau. Quy tắc cộng một lần cho mỗi buff và danh sách buff đủ điều kiện cần chốt; không mặc định cộng vô hạn.

- **Đánh Cắp:** Không tốn lượt, chọn một lá úp của đối thủ và rút; không cho nhìn loại lá trước khi chọn. Kiểm tra tay địch rỗng, tay mình đủ 5 lá, hàng chờ, thẻ cùng tên và dữ liệu từ cả hai phía. Giới hạn dùng ngay lá vừa cướp vẫn là đề xuất.

- **Cấm Chiếu:** Toàn bàn 6 lượt chung; quân chiếu chịu Choáng 2 lượt phe của quân đó. Cần chốt ưu tiên khi đang chiếu, chiếu hết, mở đường chiếu hoặc chiếu đôi. Phương án đang xét: giữ nước chiếu hợp lệ và phạt sau, không tự tắt bản đồ chiếu. Chưa chốt phí lượt.

- **Thẻ Đôi:** Không tốn lượt; cấp thêm một lượt dùng thẻ cho lần dùng thẻ tốn lượt tiếp theo. Làm rõ có cho giữ lượt sau lá thứ nhất để dùng lá thứ hai hay không; nếu có, kiểm tra mỗi lá chỉ bị trừ khỏi tay một lần và cả chuỗi chỉ kết thúc lượt một lần. Không tự thêm phí năng lượng. Giới hạn cộng dồn chưa chốt.

- **May Rủi:** Hai xúc xắc. Tổng 2: phe mình mất lượt kế tiếp. Tổng 3–6: hàng 3 và 4 nhận Fear; còn phải chốt hướng tính hàng, phe chịu và thời lượng. Tổng 7–9: thêm một lượt dùng thẻ và +2 năng lượng. Tổng 10–11: thêm một lượt đi quân ngay. Tổng 12: chọn Tốt, Mã hoặc Tượng, đặt vào một ô trống hợp lệ trong ba hàng sân nhà. Kiểm tra khi đang bị chiếu, nước đầu tạo chiếu, ô đặt bị chặn và tải lại không được roll lại. Chưa tự chốt thẻ có tốn lượt hay nước đi thêm bị hạn chế không. Với hai xúc xắc sáu mặt công bằng, nhóm 3–6 có 14/36 kết quả; 7–9 có 15/36; 10–11 có 5/36; 2 và 12 mỗi nhóm 1/36.

- **Thẻ Ma:** Chọn giả đánh một lá loại buff hoặc thêm thẻ, không dùng mẫu khống chế, dời ô hay nhóm khác; +2 năng lượng thật. Phần giả không tạo buff/thẻ thật. Kiểm tra hoạt ảnh, nhật ký và quyền xem của hai phía không lộ tay hoặc dựng trạng thái giả tồn tại ngoài hiệu ứng.

- **Cấm:** Phe địch không thể dùng thẻ trong 3 lượt của họ. Việc lá này tốn lượt và không cho làm mới thời hạn là đề xuất, chưa chốt. Kiểm tra không khóa nhầm đi quân và thống nhất hành vi rút/nhận/xếp thẻ.

- **Chống Đỡ:** Chọn một quân để chặn một lần tác động thời tiết, hiệu ứng hoặc khống chế; không chặn bị ăn hoặc chết trực tiếp do chiêu. Kiểm tra tiêu đúng một lần; đừng tự coi nó là Khiên hoặc Thanh Tẩy. Cần chốt từng nguồn hợp lệ, thứ tự với Ban Phước/Khiên và phí đánh nếu chưa có.

# 4. Thứ tự làm VFX và UI

**Thứ tự đã chốt: 1. Kỹ năng quân → 2. Thời tiết → 3. Thẻ bài.** Làm từng mẫu một để duyệt trước khi ráp cả nhóm. Chống Đỡ nằm ở phần 3.

## Phần 1: Kỹ năng của quân

**Hạng mục cho mỗi kỹ năng:** icon chính dùng trong giao diện giới thiệu/chọn kỹ năng; icon nhỏ dùng trên quân hoặc dải trạng thái; VFX và phản hồi tương tác trực tiếp trên quân. Thể hiện các trạng thái thật sự có theo luật, như kích hoạt, đang duy trì, bị kích hoạt phản ứng và hết hiệu lực. Icon nhỏ và dấu trên quân phải đọc được ở kích thước chơi, không che quân.

- **Khiên / Phản Chấn:** Hai cảnh đối chiếu. Khiên vỡ và có chỉ báo tạm hạn chế bước; Phản Chấn bật xung ngược và đặt dấu Choáng trên kẻ tấn công, cả khi Break xuyên được.
- **Dịch Chuyển:** Hai dấu đầu/cuối và hai quỹ đạo hoán đổi có thể đọc trong một nhịp; không dùng tín hiệu ăn quân.
- **Ban Phước:** Vòng ban phước quanh thân các quân hợp lệ; phân biệt gỡ ngay với dấu bảo lưu một lần.
- **Nghỉ Cái Đã:** Khi bị ăn, quân lùi và nứt rồi thu nhỏ, đứng chờ ngay trên khung bàn cờ hiện có. Hiện số lượt phe sở hữu còn lại cạnh quân, không dựng khay UI riêng. Đến hạn, hiện aura dấu cộng xanh; sau khi chọn ô về hợp lệ, quân đi từ khung về ô đó.
- **Trinh Thám:** Kỹ năng hiện công khai cho cả hai phe ngay từ đầu ván, không chờ kích hoạt. Khi chọn quân, tách đường đi khỏi dấu cộng cận thân dùng để ăn/chiếu; không biến các đường đi thành ô tấn công.
- **Con Bạc:** Xúc xắc trên quân và hàng chờ đọc theo thứ tự, ví dụ 3 → 2. Nước dùng hết hạn mức làm mất đúng mục đầu; không nhầm với hai xúc xắc của May Rủi.

## Phần 2: Thời tiết

**Hạng mục cho mỗi thời tiết:** icon chính và icon nhỏ; VFX môi trường và VFX của từng kỹ năng; ô UI cho từng kỹ năng thời tiết; VFX và UI cảnh báo trước tác động; UI báo kỹ năng xuất hiện ở cấp **toàn bàn cờ**, tách với dấu cục bộ trên ô hoặc quân bị ảnh hưởng. Ô kỹ năng cho biết trạng thái/chờ/hết hiệu lực khi luật có các giai đoạn này. Cảnh báo phân biệt ô sắp tác động với ô đang chịu tác động; lớp toàn bàn không chặn tương tác hoặc che chỉ báo chiếu. Áp dụng bộ hạng mục này cho **cả thời tiết mới lẫn toàn bộ thời tiết cũ**; kiểm kê từng thời tiết đang có và bổ sung phần còn thiếu, không tự thay luật.

- **Hư Không:** Cổng ghép cặp có ký hiệu riêng ngoài màu; một cảnh đáp thường và một cảnh kẹt/mất quân. Vết Rách tách rõ mặt vết đang hoạt động, đúng ô sẽ nở và nhịp đếm 2; không che dấu chiếu. Bóng có dấu trung lập và nhịp 4 lượt; phân biệt sinh định kỳ với sinh từ Vết Rách mà không cần nhìn nhật ký.
- **Dịch Bệnh:** Mưa có cạnh vùng 2×2; axit báo giới hạn tầm, khói độc báo stack hướng tới 100 bằng ký hiệu khác. Vắc-xin có trạng thái ô riêng; làm hai cảnh cùng pha ăn 64 + 40 để thấy chết ở ô thường và hồi sạch ở ô cứu. Vua đạt 100 hiện khóa kỹ năng, không phát hoạt ảnh tử trận.

**Mốc bàn giao:** [UI thời tiết V1, nguồn phục dựng sáu khung và Bóng Tối từ Vết Rách](https://github.com/3danhvu-art/co-vua-online/blob/90ecc8857f85066c6d1b5505cffd92a255bf055a/docs/weirdchess-vfx-weather-ui-v1.md) đã được duyệt, lưu trên nhánh `review/dot-weather-ui-v1`. UI chạy với thời tiết cũ; hai mẫu còn lại chưa nối luật mới. GIF cảnh báo V2 gốc giữ nguyên. Không merge hay deploy.

## Phần 3: Thẻ và phản hồi trên quân

**Chuẩn bộ đếm lượt đã duyệt:** [Thẻ Mù V2](https://github.com/3danhvu-art/co-vua-online/blob/ee1b1a70e0c9b3dce242907bee0e5117a87aef7e/docs/previews/the-mu-v2/README.md). Khi quân đứng yên, số nhỏ nằm sát góc dưới phải của ô, tách khỏi VFX nhận diện và không đè hình quân. Khi quân di chuyển hoặc VFX chiếm vùng đó, giữ số và nhãn trạng thái ở bảng dưới bàn; đưa số trở lại khi quân đứng yên ở ô mới. Hết hiệu lực thì dọn dấu. Chỉ hiển thị dữ liệu công khai theo góc nhìn hiện tại. Đây là chuẩn trình bày, không đổi số lượt hay nhịp trừ của từng hiệu ứng.

**Việc sau khi hoàn tất bộ thẻ mới:** quay lại rà và đồng bộ toàn bộ UI/VFX của các bộ đếm hiện có, gồm số lượt trạng thái trên quân, lượt chờ kỹ năng/thẻ và dự báo/hiệu lực thời tiết. Dùng mẫu Mù V2 làm chuẩn về tách số khỏi hiệu ứng; bộ đếm cấp bàn/bảng vẫn đặt ở vùng liên quan, không đưa mọi số lên ô. Chỉ bắt đầu đợt này sau khi làm xong bộ thẻ; chưa sửa bộ đếm cũ.


**Hạng mục cho mỗi thẻ:** icon của lá; VFX khi đánh bài (lá rời tay, chuyển tới vị trí liên quan nếu có); VFX hiệu ứng sau khi lá được xử lý; UI/VFX phát sinh khi chơi, như chọn mục tiêu, cảnh báo, dấu trạng thái, bộ đếm hoặc phản hồi hết hiệu lực nếu có. Tách rõ hoạt ảnh đánh bài với VFX áp hiệu ứng để người chơi biết lá nào đã được đánh và việc gì vừa xảy ra.

- **Chống Đỡ V2 (VFX đã duyệt):** Giáp gốm trắng ngà viền đồng khép về phía tác động rồi nứt và rơi, không phản chấn. Nhãn 1 lần đỡ không phải số lượt. Ví dụ Băng Lạnh lần đầu bị chặn, lần sau bám chân; một ca riêng cho thấy nước ăn thường bỏ qua bảo hộ. [GIF, icon và nguồn](https://github.com/3danhvu-art/co-vua-online/blob/8215d564b28f81d11ded77144aa188de71547c1e/docs/previews/the-chong-do-v2/README.md). Chưa tích hợp game.

**Mốc duyệt VFX: 9/9 thẻ mới.** Các mẫu đã lưu riêng, chưa tích hợp luật hoặc triển khai lên web. Hạng mục kế tiếp theo kế hoạch: đồng bộ UI/VFX các bộ đếm theo chuẩn Mù V2, giữ nguyên cách tính của từng loại.
- **Mù:** Dấu mắt bị che; cú ăn hụt có chuyển động chệch hướng, đi theo ô đáp hợp lệ. Không phát VFX trúng đòn, âm ăn quân hay dấu cộng năng lượng.
- **Tăng Cường V2 đã duyệt:** [GIF, icon và nguồn dựng](https://github.com/3danhvu-art/co-vua-online/blob/d167fe8600cd24c5718e4a048ef238192a12bf8e/docs/previews/the-tang-cuong-v2/README.md). Viền đồng hai lớp, họa tiết hướng lên khắc dưới quân trong vùng 3×3; một bộ đếm ở góc dưới vùng. Dấu +1 chỉ xuất hiện khi nhận buff hợp lệ. Đây là mẫu VFX; không tự chốt thứ tự cộng, chồng vùng hoặc luật giữ buff.
- **Cấm Chiếu V3 đã duyệt:** [GIF, icon và nguồn dựng](https://github.com/3danhvu-art/co-vua-online/blob/14250023cd393a2bcb8926786a9846c0f4dfdf0f/docs/previews/the-cam-chieu-v3/README.md). Bảng luật và số lượt chung tách khỏi khung skin; vệt chiếu mảnh rồi xung dội về quân chiếu, tiếp tục bằng sao Choáng gốc. Chỉ báo Vua bị chiếu vẫn giữ. Đây là mẫu cho ca chiếu trực tiếp; chưa chốt thứ tự kiểm luật, phí lượt hay ca chiếu đôi/chiếu hết.
- **Thẻ Cấm V1 (VFX đã duyệt):** Niêm phong chỉ nằm ở cụm bài phe bị khóa; lá bị từ chối bật về tay. Bộ đếm 3→2→1 chỉ giảm khi phe bị cấm hoàn tất lượt, mở lại sau lượt thứ ba. Không khóa đi quân hoặc che khung; người đánh không thấy mặt bài đối thủ. [GIF, icon và nguồn](https://github.com/3danhvu-art/co-vua-online/blob/d3452623734d4dec80118daebc90c1923f5bd6ea/docs/previews/the-cam-v1/README.md). Chưa tích hợp game.
- **Đánh Cắp V2 đã duyệt:** [GIF, icon và nguồn dựng](https://github.com/3danhvu-art/co-vua-online/blob/95e9d6ebd839f519923e3cd9387e18d66cc28300/docs/previews/the-danh-cap-v2/README.md). Khi được xác nhận, đúng một lá úp ẩn danh lướt theo đường cong và giảm tốc khi đến tay; chỉ người nhận thấy mặt sau khi đã nhận. Bản mẫu có chỗ trống trong tay, chưa chốt đích tay/hàng chờ khi đầy, rút bù từ hàng chờ, hay quy tắc dùng lá vừa lấy.
- **Thẻ Đôi V1 đã duyệt:** [GIF, icon và nguồn dựng](https://github.com/3danhvu-art/co-vua-online/blob/72652706dda8877efe1e1363b5d281b314127d5d/docs/previews/the-doi-v1/README.md). Hai dấu vé nhập vào nhãn +1 quyền dùng thẻ ở cạnh tay; không biến thành lượt đi quân hay năng lượng. Mẫu chỉ xem trước lá đủ điều kiện, không chốt cách nối hai lá hoặc giới hạn cộng dồn.
- **May Rủi V2 (VFX đã duyệt):** Hai viên đổ từ phía người đánh, nảy và lăn thẳng vào giữa bàn, không có khay; cả hai góc Trắng/Đen thấy cùng mặt, cùng tổng sau khi dừng. Giữ năm nhánh minh họa độc lập; không thay luật. [GIF, nguồn và đối chiếu](https://github.com/3danhvu-art/co-vua-online/blob/0a46d913aac9ce2e1f11f99bef883764f778ba85/docs/previews/the-may-rui-v2/README.md). Chưa tích hợp game.
- **Thẻ Ma V1 (VFX đã duyệt):** Lá rời tay hiện mặt ngụy trang hợp lệ; đối thủ chỉ thấy lá ngụy trang, còn phe đánh có dấu GIẢ và phản hồi +2 năng lượng thật. Không tạo buff hay lá thật từ phần giả; mẫu 0→2 chưa chạm ngưỡng rút, rút theo luật năng lượng hiện có vẫn là nhánh riêng. [GIF, icon và nguồn](https://github.com/3danhvu-art/co-vua-online/blob/c4273ec652fe7c02b01936fd6e85391aa89def9d/docs/previews/the-ma-v1/README.md). Chưa tích hợp game.

## Chuẩn duyệt mỗi mẫu

1. Dựng trên bàn WeirdChess thật; xem toàn bàn và cận cảnh 360 px, ở tốc độ thường, clip/GIF tối thiểu 24 fps. Chừa mặt quân và mép bàn; trạng thái trên quân ôm thân hoặc gắn đúng vị trí, không vươn qua hai ô. Có tín hiệu tĩnh khi giảm/tắt chuyển động.
2. Tách 4 thời điểm: **chọn/hủy → chấp nhận → tác động → trạng thái còn lại/hết hạn**. Không phát hoạt ảnh thành công cho yêu cầu lỗi. Cập nhật logic và lưu trước, không đợi hoạt ảnh kết thúc mới ghi nước; dùng thứ tự hiển thị đủ rõ khi đánh nhiều lá miễn lượt.
3. So hai góc nhìn nếu có bí mật. Chỉ đọc dữ liệu bên được phép thấy, đặc biệt với tay úp, Sương Mù, Trợ Quân và hiệu ứng đánh hụt. Không cho dấu, âm, VFX hay nhật ký làm lộ kiểu quân/thẻ.
4. Mỗi mẫu ghi phiên bản luật, cảnh, kết quả mong đợi và trạng thái duyệt; bổ sung link GitHub tới nguồn/tài sản sau khi có bản được duyệt. Không phụ thuộc đường dẫn chat hay tệp riêng.

# 5. Điểm phối hợp với kiểm thử độc lập

Ưu tiên báo lại các ca thay đổi lượt/chiếu, cộng dồn kinh tế, ngưỡng độc khi ăn, hồi sinh kép, hiệu ứng hết hạn và rò thông tin; thử riêng Dời Ô/Phá Ô/Rút Ngắn với cặp cổng hoặc vùng thời tiết để không sinh hiệu ứng mồ côi. Ghi commit, seed, trạng thái ban đầu, chuỗi bước, hai góc nhìn và mong đợi/thực tế. Quyết định chưa chốt là câu hỏi thiết kế, không phải kết quả đã đạt. Không dùng nhánh tài liệu này để chạy test ván hay phát hành ngay.
