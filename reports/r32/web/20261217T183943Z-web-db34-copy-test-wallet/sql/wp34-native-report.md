# DB34 · WP08–10: mua có báo giá và chốt ván cùng ví

**Kết quả SQL độc lập: 6/6 đạt, mã thoát 0.** [Phân công ffad9e0](https://github.com/3danhvu-art/co-vua-online/blob/ffad9e0ea333c63c04ae8dfa49c8cd80aea2756d/reports/r32/coordinator/db34-handoff-review.md). Không đổi trạng thái W04-W01 lịch sử, không thêm điểm, không duyệt Gate hay đưa DB34 vào sản phẩm.

## Đã kiểm trên đầu vào nào

- Cây SQL DB34 `80a38eae8251ca3435fd6af0d0e383e0adc9836c`; [34/34 migration](db34.sha256), 30 tệp đầu khớp từng byte theo [manifest DB30](db30.sha256), [8/8 patch công bố](prior-patches.sha256) và đầu vào [đối chiếu](provenance.txt). Không sửa SQL, không chạy DB29, không tạo DB35.
- PostgreSQL native **17.12** (`server_version_num=170012`), Node **22.24.0**, Linux cô lập chỉ loopback, không có route IPv4 ngoài; `fsync`, `synchronous_commit`, `full_page_writes` bật. Dùng phiên PostgreSQL giả vai trò Auth và phiên service riêng. Không có Chrome, GoTrue, PostgREST hay engine thật trong lượt này.
- [Kế hoạch cố định](wp34-plan.tsv) trước lượt chạy, SHA-256 `82a5b25d007a1f67a975a97b5b69cbb2c91849ac1981cbb968710659752b7fd4`: một đối chứng tuần tự và một lượt gọi hai phiên trong cùng nhịp cho mỗi nghiệp vụ (**tổng 6 DB fixture độc lập**). Không điều chỉnh khóa/thời gian lease, không bơm tải, không thêm phép thử để tìm thêm chồng lấn. Cấu hình riêng kệ giả để sản phẩm lên kệ; không sửa giá, tỷ lệ hoặc mức thưởng.

## Kết quả đo

Đúng cửa `checkout_shop_quote_v2` với báo giá mới ở `quoted_only`, hợp đồng đã xác nhận thuộc A. Ván hòa xếp hạng đủ 20 lượt đơn, đồng hồ 5+3, A/B ban đầu Elo 1200 và ví 60.000/0. Xác nhận `record_game_durable` và lease trước khi chạy cặp nghiệp vụ, chưa trả thưởng. Điểm chấm dùng **payload SQL fixture**, không phải phân tích Stockfish. Giữ lượt chốt đúng UUID và đúng lease.

| Nghiệp vụ | Khoản trừ, hoàn và cấp | Ví A/B sau chốt | Chồng client direct RPC | Chồng khoảng câu lệnh SQL |
| --- | --- | --- | --- | --- |
| WP08-N · Bộ Minimalist | −32.000, hoàn 0; 6 món + 1 skin | 28.025 / 25 | 8,190 ms | 7,562 ms |
| WP09-N · Avatar lẻ | −4.000, hoàn 0; 1 món | 56.025 / 25 | 11,229 ms | 9,684 ms |
| WP10-N · Hòm thường | −5.000, hoàn 0; 1 món | 55.025 / 25 | 12,665 ms | 11,987 ms |

Ba đối chứng WP08/09/10-S đều có hai vùng thời gian không chồng và cùng số dư và số món được cấp như trên (mỗi hòm nhận một món; không quan sát nhánh hoàn dương). Cả 12 giao dịch nghiệp vụ nhận ACK COMMIT và được đọc lại từ phiên DB độc lập. Các khoảng gửi/nhận **COMMIT** ở client không chồng trong lượt này. Không đo thời điểm ghi commit nội bộ/WAL của từng transaction hoặc thời điểm API/browser nhận dữ liệu. Không suy luận rằng hai đoạn đang giữ khóa chạy song song.

[JSON](wp34-results.json), [ma trận micro giây](wp34-matrix.tsv) và [TAP](wp34-native.tap) ghi từng mốc. Đồng hồ Node monotonic cho lúc gửi/nhận câu SQL và gửi/nhận COMMIT. CTE đặt hai `clock_timestamp()` trên server quanh lời gọi nghiệp vụ, bao gồm thời gian chờ bình thường; chỉ gọi là **chồng khoảng câu lệnh**, không phải chồng đoạn xử lý đang giữ khóa hay đồ thị chờ. Hai đồng hồ có mốc 0 riêng, không trừ trực tiếp giữa hai hệ. Cờ chồng là quan sát, không phải điều kiện phải đạt của lượt tự nhiên.

**Đối soát.** Cả sáu ca giữ đúng chủ và một ván từ pending chưa trả đến confirmed; SAN/5+3 và Elo 1200/1200 giữ nguyên theo ván hòa. Một dòng mua/đúng số tiền, đúng quyền sở hữu và biên nhận, một dòng thưởng +25 cho mỗi người. So từng `balance_after` với tổng sổ tuần tự, và số dư hiện tại với sổ. Tất cả lượt này có dòng mua trước dòng thưởng ở A, nên biên nhận lịch sử 28.000 / 56.000 / 55.000 khác số dư mới thêm 25. Phiên chính chủ đọc đúng biên nhận; phiên B/C không thấy. Gửi lại checkout đúng UUID trả biên nhận cũ; gửi lại recorder đúng UUID giữ ván; gửi lại kết quả với lease đã hoàn tất trả false. Mở thêm phiên khác kiểm không có dòng, ván, cấp hoặc thay đổi Elo sau lặp.

## Thứ tự khóa theo nguồn, không phải trace của lượt đo

- [DB34 v2](https://github.com/3danhvu-art/co-vua-online/blob/ffad9e0ea333c63c04ae8dfa49c8cd80aea2756d/reports/r32/web/20261217T172546Z-web-shop-compatibility/sql/db34-shop-admission-sql.patch) giữ policy row `FOR SHARE` trước khi gọi thân checkout riêng; tiếp theo ví của chủ `FOR UPDATE`, kiểm quote/biên nhận, rồi khóa danh mục `SHARE` và bảng quyền sở hữu `SHARE ROW EXCLUSIVE`. Khóa cấp bảng vẫn là giới hạn về chờ/hiệu năng; không đổi nó.
- Đường [complete_engine_review](https://github.com/3danhvu-art/co-vua-online/blob/6ba0e71b3dfab25d5df29201c4aead58c51c7d82/supabase/migrations/20261211020000_engine_review_queue.sql#L37-L78) cập nhật đúng game còn pending theo lease. Trigger [DB30 còn hiệu lực](https://github.com/3danhvu-art/co-vua-online/blob/ffad9e0ea333c63c04ae8dfa49c8cd80aea2756d/reports/r32/web/20261217T140800Z-web-wallet-upgrade/wallet-lock-proposal.patch) lấy hai hồ sơ theo thứ tự UUID bằng `FOR NO KEY UPDATE`, ghi rating rồi thưởng ví trắng và đen. Không nói ví trắng/đen tự sắp UUID. Game settlement không lấy policy Shop.
- [Bảng xung đột khóa PostgreSQL 17](https://www.postgresql.org/docs/17/explicit-locking.html#LOCKING-ROWS) xác nhận chế độ `FOR NO KEY UPDATE` vẫn chặn writer tương xung nhưng không chặn `KEY SHARE` trên cùng dòng. Bản thử xác minh trigger đang có hiệu lực, không đo khóa hàng hay suy mọi writer trên hệ thống đều an toàn. Không có lỗi `40P01` quan sát trong sáu ca, **phục hồi từ lỗi lịch sử chưa kiểm**. Không tái hiện lỗi, không đo tải/độ trễ vận hành hoặc nghẽn writer quản trị. Cần bằng chứng riêng App qua worker thật; đây không phải tuyên bố xử lý xong W04.

## Tái lập trên bản sao

Dựng cây DB34 theo quyết định, đặt dưới `db34/` cạnh runner và manifest, kiểm `(cd db34 && sha256sum -c ../db34.sha256)`. Ghim Node 22.24.0, `embedded-postgres@17.12.0-beta.19` và `@embedded-postgres/linux-x64@17.12.0-beta.19` riêng. Đặt `EVENT_TEST_POSTGRES_DEPS` về prefix tuyệt đối của bản cài thử. Linux cần network/user namespace và Python 3; chỉ dùng bản sao dữ liệu giả. Không cần URL, tài khoản hay secret thật.

```sh
unshare --user --map-root-user --net python3 loopback-only.py node --test verify-db34-wp08-10.qa.cjs
```
