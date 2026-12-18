# C4 × C11/C12: Khiên không được cấm chiếu nếu Vua còn lá giải

**Kiểm ngày 19/12/2026 (giờ Việt Nam) trên [bản bàn giao 7033b55](https://github.com/3danhvu-art/co-vua-online/tree/7033b55d910241110c26567e7fc1e34aa8a5b473). Chưa đạt để phát hành; chưa phải kết quả của bản tích hợp mà dev đang hoàn thiện.** Nước gần nhất của [main: #119](https://github.com/3danhvu-art/co-vua-online/pull/119) gỡ bản khách #118, không cập nhật trình xử luật đang kiểm. [QA O](https://github.com/3danhvu-art/co-vua-online/commit/0e4f1ea6e33ce1dae962ddd983780578e47af341) là báo cáo web. Đã rà tên nhánh và PR hiện có, chưa xác định được SHA tích hợp luật mới hơn để gán kết quả. Không thay mã runtime, không chạy ca Khiên trên main, không triển khai.

## Phép thử và kết quả

Khi bên thủ chỉ còn một lá miễn lượt cứu được Vua, đòn Xe đúng là **chiếu, không phải chiếu hết**. Theo C11, Khiên vì thế không cấm đòn chiếu này; theo C12, quy tắc ấy áp dụng như nhau với Xe đi thường, nhập thành hoặc Force Castle rồi bỏ nước phụ. Không kiểm nước phụ thật sự đưa đến chiếu hết ở đây. [Spec chốt](https://claude.ai/artifact/889LmdyGJd7SNMf8FhuUqa) có ưu tiên cao hơn báo cáo này.

**100 ca dựng thế, 60 đạt / 40 sai; thêm 10/10 đối chứng trên cùng bố trí quân đạt.** Hai lần chạy độc lập cho đầu ra giống hệt; không nhân đôi số ca. Đây là phép thử luật, không phải ván tự đấu, tần suất lỗi của người chơi hay số lỗi độc lập.

- 5 đường: Xe đi thường; nhập thành cánh Vua/Hậu; Force Castle cánh Vua/Hậu rồi bỏ nước phụ.
- Mỗi đường × 2 màu × 2 trạng thái (không Khiên / fixture Khiên đang hoạt động `labWard:shield`) × 5 tình huống. Hai tay bài, năng lượng 4 và seed 7 có kiểm soát. Nước đi, bỏ nước phụ, Hạ Nhiệt và nước Tốt kế tiếp gọi API `playAction`.
- Ghi riêng: nước có được liệt kê hay không, có được nhận hay không, ký hiệu nước đi, kết thúc ván, trạng thái chiếu, màu tới lượt và khả năng đi tiếp sau lá. Với Force Castle, “hoàn tất” nghĩa là cả nhập thành **và** bỏ nước phụ đều hợp lệ; mở bước đầu không tự chứng minh bước sau hợp lệ.

| Tình huống của bên thủ | Kỳ vọng và quan sát | Số ca |
|---|---|---:|
| Chỉ Hạ Nhiệt, không nước bàn | **Sai cả 20**. Có Khiên: 6/6 nước Xe thường/nhập thành bị từ chối ngay, 4/4 Force Castle cho mở nhưng bỏ nước phụ bị từ chối. Không Khiên: 10/10 nhận nước đi rồi xử chiếu hết sớm. Đúng ra cả hai phải cho đánh Hạ Nhiệt, vẫn tới lượt bên thủ và Tốt đi tiếp. | 0/20 đạt |
| Không có lá, hoặc chỉ có Lộ Diện không giúp giải chiếu | Đúng cả 40: Khiên không hoàn tất nước chiếu hết thực sự; không Khiên thì chiếu hết hợp lệ. Không được sửa bằng cách xem mọi lá miễn lượt đều là cách cứu. | 40/40 đạt |
| Có Hạ Nhiệt và Trợ Quân, không nước bàn | Sai cả 20 đường sử dụng **Hạ Nhiệt**. 4/4 Xe đi thường mở được lượt thủ nhưng lá không đánh được. 16/16 đường nhập thành/Force Castle không đến được lượt đánh lá này: 8 không Khiên xử hết, 8 có Khiên không hoàn tất. Trợ Quân ở đây là biến thể thay đổi tay bài; không lấy các dòng này làm bằng chứng rằng Trợ Quân cứu được ở mọi thế nhập thành. | 0/20 đạt |
| Có Hạ Nhiệt **và** một quân bàn đủ sức giải vây | Cả 20 cho chọn Hạ Nhiệt trước, hết chiếu, giữ lượt rồi đi Tốt. | 20/20 đạt |

**10 đối chứng độc lập:** trên mỗi đường và mỗi màu, không Khiên, cho phe thủ đánh Hạ Nhiệt lên Xe **từ lượt trước** rồi đẩy Tốt tới cùng ô và để đối thủ thực hiện đúng đường chiếu. 10/10 hoàn thành qua API; sau khi Xe đến nơi, màu/loại/vị trí của mọi quân giống hệt bàn đối chứng chưa lạnh, nhưng không còn chiếu và Tốt đi tiếp. Chỉ chứng minh hình học làm lạnh; đây không phải phép cho chơi bài trái lượt hay chứng nhận mọi đồng hồ/trạng thái giống nhau.

## Hai đường tái hiện ngắn

1. **Xe đen thường:** FEN `6k1/8/8/8/8/5P2/4r2r/K7 b - - 0 1`, trắng cầm duy nhất Hạ Nhiệt, gắn Khiên lab cho Xe e2. Mong đợi: **e2–e1+**, Hạ Nhiệt → e1, f3–f4. Thực tế: e2–e1 vắng khỏi danh sách và bị từ chối. Nếu bỏ Khiên, vẫn đúng sơ đồ và lá, engine lại cho nước đó nhưng xử **#**.
2. **Force Castle trắng cánh Hậu:** FEN `8/8/8/8/2p5/8/R7/R3K2k w Q - 0 1`, Xe a1 mang Force Castle và Khiên lab; đen cầm duy nhất Hạ Nhiệt. Mong đợi: **e1–c1** (Force Castle), bỏ nước phụ ở d1, đen dùng Hạ Nhiệt → d1 rồi c4–c3. Thực tế: bước đầu được nhận với ký hiệu `O-O-O+ [Force Castle]`, nhưng **không liệt kê và không cho bỏ nước phụ**. Không có Khiên thì lại cho bỏ và xử hết. JSON có thế đối màu và cả hai cánh.

## Tệp và cửa chạy lại

- [Runner độc lập](cross.cjs) · [100 kết quả cùng 10 đối chứng, gồm seed/FEN/chuỗi nước/kỳ vọng/thực tế](results.json).
- Checkout đúng `7033b55d910241110c26567e7fc1e34aa8a5b473`, có Node và esbuild; chạy `node cross.cjs /path/to/checkout 7033b55d910241110c26567e7fc1e34aa8a5b473 > results-rerun.json`. Runner không sửa checkout. Có thể truyền SHA khác sau khi đã kiểm API và ánh xạ Khiên thật của build.
- Khi có SHA/PR dev: chạy lại Khiên từ **trang bị thật** ở [checkpoint trước](../18-12-loadout-c4/README.md), rồi mới chạy cả giao giữa C4 và C11/C12 trên đúng cách mang Khiên của bản tích hợp. Hai màu phải giống nhau. Giữ các tay bài không cứu được làm đối chứng; chỉ tính lá miễn lượt là cách cứu nếu chuỗi hành động hợp lệ thực sự hết chiếu. Không coi sửa nhãn “#” riêng ở UI là đạt. Chưa duyệt web hay cân bằng từ ca này.
