import type { Locale } from '../i18n/locale';

const keys = [
 'event','earning','upcoming','spend','closed','signIn','earnEnd','spendEnd','opens','activity','guarantee','earned','noCash','owned',
 'ready','received','retry','failed','sendSolve','earnOnly','eventLimit','onlineInfo','noGames','game','claimGame','ranked','playRanked',
 'drawAction','drawOdds','accountWallet','rankedTab','drawTab','shopItems','buy','inventory','open','noItems','starsSpent','reward','duplicate','wrong','confirmed','earnNote','previousBalance',
] as const;
type Word=(typeof keys)[number];
const vi = [
 'Sự kiện thật','Đang kiếm thưởng','Sắp mở','Chỉ tiêu phần đã tích','Đã kết thúc','Đăng nhập để lưu và nhận thưởng','Hết giờ kiếm thưởng','Hết giờ tiêu','Mở lúc',
 'Mốc hoạt động','Khung Nhật Nguyệt','Đã nhận khung','Ấn và Sao chỉ kiếm trong sự kiện. Không dùng Wpoint hay tiền thật.','Khung đã nhận',
 'Có thể nhận','Đã nhận thưởng','Gửi lại yêu cầu cũ','Chưa thể thực hiện','Gửi kết quả giải đố','Chỉ nhận trong giai đoạn kiếm thưởng','Đã đạt giới hạn',
 'Chỉ ván xếp hạng đủ điều kiện do máy chủ ghi mới được tính. Một đối thủ mỗi ngày; nhận về tuyến đang chọn.',
 'Chưa có ván đủ điều kiện cần nhận hôm nay.','Ván đã xác nhận','Nhận Ấn cho ván này','Ván xếp hạng đã nhận','Đến sảnh xếp hạng',
 'Quay 1 Sao','Tỷ lệ ở đây áp dụng cho lượt kế tiếp. Sau 59 lượt trượt, tỷ lệ giải lớn tăng; lượt 70 bảo đảm giải lớn.','Ví sự kiện','Đấu online','Vòng quay','Quà đổi bằng Ấn','Đổi quà','Túi đồ sự kiện','Mở hòm','Chưa có vật phẩm', 'Ấn và Sao chưa dùng đã hết hạn.',
 'Đã nhận','Đồ trùng','Nước đi hợp lệ, nhưng chưa khớp lời giải.','Đã xác nhận','Giải đố hoặc chơi online đều tính vào cùng mốc. Không cần quay trúng để có khung.',
 'Thưởng chỉ được ghi sau khi máy chủ xác nhận.',
];
const en = [
 'Live event','Earn rewards','Upcoming','Spend only','Ended','Sign in to save progress and claim','Earning ends','Spending ends','Opens',
 'Activity milestone','Sun & Moon frame','Frame awarded','Earn Seals and Stars in the event. No Wpoint or real-money purchases.','Earned frames',
 'Available','Reward claimed','Retry the same request','Could not complete that action','Submit puzzle result','Only while earning is open','Limit reached',
 'Only eligible ranked games recorded by the server count. One claim per opponent per day, credited to the selected path.',
 'No eligible games left to claim today.','Verified game','Claim game Seals','Ranked games claimed','Open ranked lobby',
 'Draw for 1 Star','Odds apply to the next draw. The grand prize chance rises after 59 misses; draw 70 guarantees it.','Event wallet','Online','Prize draw','Redeem with Seals','Redeem','Event inventory','Open chest','No items yet','Unspent Seals and Stars have expired.',
 'Received','Duplicate','Legal move, but it does not match the puzzle solution.','Confirmed',
 'Solo puzzles and online games count toward the same milestone. No draws needed to earn the frame.','Rewards appear after server confirmation.',
];
const de = [
 'Live-Event','Belohnungen verdienen','Demnächst','Nur ausgeben','Beendet','Anmelden zum Speichern und Abholen','Ende der Sammelphase','Ende der Tauschphase','Start',
 'Aktivitätsziel','Sonne-und-Mond-Rahmen','Rahmen erhalten','Siegel und Sterne gibt es nur im Event. Keine Wpoint oder Echtgeldkäufe.','Erhaltene Rahmen',
 'Verfügbar','Belohnung erhalten','Dieselbe Anfrage wiederholen','Aktion nicht abgeschlossen','Rätsellösung senden','Nur in der Sammelphase','Limit erreicht',
 'Nur vom Server erfasste, berechtigte Ranglistenspiele zählen. Ein Anspruch je Gegner und Tag für den gewählten Pfad.',
 'Heute keine berechtigten Spiele mehr.','Bestätigte Partie','Siegel abholen','Ranglistenspiele abgeholt','Zur Ranglisten-Lobby',
 'Für 1 Stern ziehen','Die Chancen gelten für den nächsten Zug. Nach 59 Fehlschlägen steigt die Hauptgewinnchance; Zug 70 garantiert den Hauptgewinn.','Event-Guthaben','Online','Ziehung','Für Siegel eintauschen','Eintauschen','Event-Inventar','Truhe öffnen','Noch keine Gegenstände','Nicht ausgegebene Siegel und Sterne sind verfallen.',
 'Erhalten','Duplikat','Legal, entspricht aber nicht der Rätsellösung.','Bestätigt',
 'Solo-Rätsel und Online-Partien zählen für dasselbe Ziel. Der Rahmen erfordert keine Ziehung.','Belohnungen nach Serverbestätigung.',
];
const cn = [
 '正式活动','赚取奖励','即将开始','仅可消耗','已结束','登录后保存进度并领取奖励','赚取截止','消耗截止','开启时间',
 '活跃里程碑','日月头像框','已获得头像框','印与星只能在活动中获取。不使用 Wpoint 或现金购买。','已获得的头像框',
 '可领取','已领奖','重试同一个请求','未能完成操作','提交解题结果','仅在赚取阶段领取','已达上限',
 '只统计服务器记录的合格排位对局。每天同一对手只计一次，奖励归当前路线。','今天没有剩余可领取的对局。','已验证对局','领取这局的印','已领取排位对局','前往排位大厅',
 '消耗 1 颗星','显示下一抽的概率。连续 59 次未中后大奖概率上升，第 70 抽保底。','活动钱包','在线对战','抽奖','用印兑换','兑换','活动背包','打开宝箱','暂无物品','未使用的印和星已过期。','已获得','重复物品','这步棋合法，但不符合本题解法。','已确认',
 '单人谜题与在线对局共享进度。获得头像框不需要抽奖。','服务器确认后发放奖励。',
];
const tw = [
 '正式活動','賺取獎勵','即將開始','僅可消耗','已結束','登入後儲存進度並領取獎勵','賺取截止','消耗截止','開啟時間',
 '活躍里程碑','日月頭像框','已獲得頭像框','印與星只能在活動中取得。不使用 Wpoint 或現金購買。','已獲得的頭像框',
 '可領取','已領獎','重試同一個請求','未能完成操作','提交解題結果','僅在賺取階段領取','已達上限',
 '只統計伺服器記錄的合格排位對局。每天同一對手只計一次，獎勵歸目前路線。','今天沒有剩餘可領取的對局。','已驗證對局','領取此局的印','已領取排位對局','前往排位大廳',
 '消耗 1 顆星','顯示下一抽機率。連續 59 次未中後大獎機率上升，第 70 抽保底。','活動錢包','線上對戰','抽獎','用印兌換','兌換','活動背包','打開寶箱','尚無物品','未使用的印和星已過期。','已獲得','重複物品','這步棋合法，但不符合本題解法。','已確認',
 '單人謎題與線上對局共用進度。獲得頭像框不需要抽獎。','伺服器確認後發放獎勵。',
];

const texts: Record<Locale,string[]> = {vi,'en-US':en,'en-GB':en,de,'zh-CN':cn,'zh-TW':tw};
export const liveCopy = (lang:Locale) => Object.fromEntries(keys.map((key,i)=>[key,texts[lang][i]??en[i]])) as Record<Word,string>;
