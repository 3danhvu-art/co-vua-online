# WeirdChess: Hoàn thiện UI và VFX thời tiết V1

Ba phần đã duyệt ngày 18/12/2026, bổ sung cho [gói kỹ năng và thời tiết](weirdchess-vfx-approved-skills-weather.md). Không đổi luật, không merge vào `main` và không triển khai web.

| Phần | GIF đã duyệt | Nguồn và phạm vi |
|---|---|---|
| UI thời tiết dùng chung V1 | [GIF 360 px, 25 FPS](media/WeirdChess-UI-Thoi-Tiet-V1.gif) | [Cách chạy và dựng bản xem thử](previews/weather-hud-v1/README.md). Chạy trong bàn Weird chung máy và đấu máy với **ba thời tiết cũ**. Bảng phân biệt dự báo, vừa kích hoạt, đang tác động, hết hiệu lực; tín hiệu trên khung không chắn ô bàn cờ. Đá Lửa không có đồng hồ duy trì. Không phát lại tín hiệu cũ khi tải lại. |
| Khung cảnh báo thời tiết mới | [GIF bản phục dựng, 25 FPS](media/WeirdChess-Khung-Canh-Bao-Nguon-Phuc-Dung.gif) | [Nguồn JS độc lập và bài kiểm](previews/weather-warning-source-v1/source/README.md). Sáu kiểu, ba mức cảnh báo, chỉ đúng các ô đã công bố; nhịp Vết Rách sắp nở 2 → 1. [GIF V2 đã duyệt trước đây](media/WeirdChess-Khung-O-Canh-Bao-6-Ky-Nang-Thoi-Tiet-V2.gif) vẫn nguyên trạng. Nguồn dựng lại không phải mã ban đầu và chưa nối vào gameplay. |
| Quân Bóng Tối sinh từ Vết Rách V1 | [GIF 360 px, 25 FPS](media/WeirdChess-Hu-Khong-Bong-Toi-Tu-Vet-Rach-V1.gif) | [Nguồn dựng và fixture](previews/rift-shadow-v1/source/README.md). Phân biệt sinh định kỳ với xung tím xuất hiện sau khi Vết Rách nuốt quân, rồi Bóng trung lập chờ 4 lượt. Không báo trước ô sinh. Chỉ là mẫu VFX, chưa nối luật. |

**Phạm vi:** Không bật thời tiết mới hoặc thay đổi bộ thẻ. Không kết luận các mẫu độc lập đã được thử phối hợp trong ván.
