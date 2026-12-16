import type { AbilityCategory, AbilityCode, CardCode, SkillCode, WeatherKind } from 'shared';
import type { MoveKind } from '../analysis/judge';
import type { PieceCode } from '../ui/game-data';

export type TocItem = {
  id: string;
  label: string;
  badge?: 'live' | 'soon';
};

export const TOC_ITEMS: readonly TocItem[] = [
  { id: 'bat-dau', label: 'Luật Weird & Ẩn thông tin', badge: 'live' },
  { id: 'ability', label: '11 Kỹ năng (Ability)', badge: 'live' },
  { id: 'the-bai', label: '11 Thẻ bài & Năng lượng', badge: 'live' },
  { id: 'thoi-tiet', label: '3 Thời tiết & 6 Kỹ năng', badge: 'live' },
  { id: 'ky-hieu', label: 'Ký hiệu UI & Đánh giá nước đi', badge: 'live' },
  { id: 'tinh-nang', label: 'Các chế độ & Tính năng web', badge: 'live' },
  { id: 'sap-ra-mat', label: 'Sắp ra mắt', badge: 'soon' },
];

export const CORE_PRINCIPLES: readonly { title: string; text: string }[] = [
  {
    title: 'Luật cờ vua + Ẩn thông tin',
    text: 'Mỗi bên chọn 8 ability khác nhau từ 11 loại và lắp bí mật lên quân cờ. Đối thủ chỉ biết tên 8 ability bạn mang, không biết quân nào mang — ability chỉ lộ khi kích hoạt hoặc bị lá Lộ Diện.',
  },
  {
    title: 'Mỗi ability dùng tối đa 1 lần/trận',
    text: 'Sau khi kích hoạt (hoặc bị Break bỏ qua), huy hiệu ability chuyển sang trạng thái mờ có gạch chéo đỏ. Tốt phong cấp vẫn giữ ability chưa dùng.',
  },
  {
    title: 'Thao tác đi bằng Ability',
    text: 'Chuột trái vào ô đích = đi nước thường (không tốn ability). Khi một ô đến được bằng cả nước thường lẫn ability, bấm chuột phải (hoặc giữ lâu trên điện thoại) vào ô đích để chọn kiểu đi bằng ability.',
  },
  {
    title: 'Điều kiện thắng & cảnh báo cấm ăn',
    text: 'Thắng bằng chiếu hết — hoặc khi Vua đối phương bị thiêu đủ 5 cháy bỏng hay rơi xuống hố Sụp Đổ. Nếu một nước ăn sẽ kích hoạt hiệu ứng làm lộ chiếu Vua của chính bạn, nước ăn đó bị cấm và hiện cảnh báo.',
  },
];

export const LOADOUT_RULES: readonly string[] = [
  'Đúng 8 ability khác nhau mỗi bên (chọn từ 11 ability), mỗi ability chỉ 1 quân mang.',
  'Ít nhất 4 Tốt có ability. Tối đa 2 ability khác nhau trên một quân thường.',
  'Vua mang tối đa 1 ability và chỉ được lắp nhóm Buff hoặc Range (Pushing Confident, Fear Sacrifice, Jump, Quick Feet).',
  'Có 3 bộ trang bị dựng sẵn (Cân bằng, Tấn công, Phòng thủ) hoặc tự kéo-thả biểu tượng kỹ năng lên từng quân.',
];

export type AbilityGuideItem = {
  code: AbilityCode;
  name: string;
  mark: string;
  category: AbilityCategory;
  groupLabel: string;
  icon: string;
  /** Câu siêu ngắn cho chế độ Đơn giản hóa (dễ quét trong 1 giây). */
  short: string;
  summary: string;
  details: string;
};

export const ABILITY_GROUPS: readonly {
  category: AbilityCategory;
  title: string;
  kingAllowed: boolean;
}[] = [
  { category: 'buff', title: 'Buff / Debuff', kingAllowed: true },
  { category: 'turn', title: 'Kiểm soát lượt (Turn control)', kingAllowed: false },
  { category: 'attack', title: 'Tấn công / Hy sinh (Attack)', kingAllowed: false },
  { category: 'range', title: 'Kiểm soát tầm (Range)', kingAllowed: true },
];

export const ABILITY_GUIDES: readonly AbilityGuideItem[] = [
  {
    code: 'confident',
    name: 'Pushing Confident',
    mark: 'P',
    category: 'buff',
    groupLabel: 'Buff',
    icon: '/art/icons/confident.png',
    short: 'Ăn quân xong: buff +1 tầm cho quân mình quanh đó',
    summary: 'Khi ăn quân: mọi quân mình trong 8 ô quanh ô vừa đến nhận buff +1 tầm cho 1 lần đi (hết hạn sau 3 lượt).',
    details: 'Tốt đi/ăn xa 2 ô; Mã nhảy (1,3); Vua đi 2 ô theo 8 hướng (ô giữa trống & an toàn). Xe, Tượng, Hậu không đổi.',
  },
  {
    code: 'fear',
    name: 'Fear Sacrifice',
    mark: 'F',
    category: 'buff',
    groupLabel: 'Buff',
    icon: '/art/icons/fear.png',
    short: 'Bị ăn: giảm tầm quân địch xung quanh 2 nước',
    summary: 'Khi bị ăn: mọi quân địch trong 8 ô xung quanh bị giảm tầm trong 2 nước đi kế tiếp của chính chúng.',
    details: 'Xe, Tượng, Hậu trượt tối đa 5 ô; Mã chỉ đi 1 ô chéo tiến; Tốt đứng yên. Vua và Zombie miễn nhiễm.',
  },
  {
    code: 'shield',
    name: 'Shield',
    mark: 'S',
    category: 'turn',
    groupLabel: 'Turn control',
    icon: '/art/icons/shield.png',
    short: 'Chặn 1 lần bị ăn hoặc đỡ 1 lần chết thời tiết',
    summary: 'Chặn 1 lần bị ăn (cả hai quân đứng yên, bên tấn công mất lượt) — hoặc đỡ 1 lần chết vì Thời tiết!',
    details: 'Không chặn khi đối thủ đang giải chiếu. Khi đỡ chết do thời tiết: tiêu Shield, đứng yên 1 lượt, xóa cháy bỏng hoặc lấp hố ở ô đó.',
  },
  {
    code: 'castle',
    name: 'Force Castle',
    mark: 'FC',
    category: 'turn',
    groupLabel: 'Turn control',
    icon: '/art/icons/castle.png',
    short: 'Xe nhập thành xuyên ô bị chiếu + đi thêm 1 nước',
    summary: 'Lắp cho Xe: cho phép nhập thành ngay cả khi ô Vua đi qua bị khống chế, rồi chính Xe đi thêm 1 nước.',
    details: 'Vua không được đang bị chiếu và không dừng ở ô bị chiếu. Nước thêm của Xe không được ăn quân, không được chiếu (có thể bỏ qua).',
  },
  {
    code: 'struggle',
    name: 'Struggle Round',
    mark: 'SR',
    category: 'turn',
    groupLabel: 'Turn control',
    icon: '/art/icons/struggle.png',
    short: 'Vua bị chiếu hết → quân này lên làm Vua mới',
    summary: 'Vua dự phòng: khi Vua mình bị chiếu hết lần đầu, quân này lên làm Vua mới nếu đang không bị tấn công.',
    details: 'Vua cũ biến mất, quân mang Struggle Round đổi thành Vua mới (mất quyền nhập thành) và ván đấu tiếp tục.',
  },
  {
    code: 'break',
    name: 'Break',
    mark: 'Br',
    category: 'attack',
    groupLabel: 'Attack',
    icon: '/art/icons/break.png',
    short: 'Ăn xuyên qua mọi hiệu ứng (Shield, Boom, Zombie...)',
    summary: 'Lần ăn đầu tiên có hiệu ứng bị bỏ qua: xuyên qua toàn bộ Shield, Pawn Boom, Zombie, Fear của mục tiêu.',
    details: 'Chỉ tiêu hao khi thật sự bỏ qua ít nhất một hiệu ứng của quân bị ăn. Không bao giờ bị cảnh báo cấm ăn.',
  },
  {
    code: 'boom',
    name: 'Pawn Boom',
    mark: 'B',
    category: 'attack',
    groupLabel: 'Attack',
    icon: '/art/icons/boom.png',
    short: 'Bị ăn: nổ diệt quân địch ở 2 ô chéo phía trước',
    summary: 'Khi bị ăn: loại luôn quân địch đang đứng ở 2 ô chéo phía trước (theo hướng tiến của chủ quân).',
    details: 'Không bao giờ loại được Vua. Quân bị loại do Pawn Boom không kích hoạt ability của chính nó.',
  },
  {
    code: 'zombie',
    name: 'Zombie',
    mark: 'Z',
    category: 'attack',
    groupLabel: 'Attack',
    icon: '/art/icons/zombie.png',
    short: 'Bị ăn: hồi sinh thành Zombie ở ô trống kề bên',
    summary: 'Khi bị ăn: tự hiện lại ở 1 ô trống kề bên thành quân Zombie (đứng yên 1 lượt sau khi hồi sinh).',
    details: 'Zombie đi hoặc ăn 1 ô thẳng phía trước, sang trái hoặc sang phải; không lùi, không phong cấp, không mang ability.',
  },
  {
    code: 'bash',
    name: 'Bash Push',
    mark: 'BP',
    category: 'attack',
    groupLabel: 'Attack',
    icon: '/art/icons/bash.png',
    short: 'Bước lên 1 ô và đẩy lùi quân địch phía trước',
    summary: 'Một lần, bước lên 1 trong 3 ô phía trước; nếu có quân địch (trừ Vua) thì đẩy lùi nó 1 ô theo đúng hướng.',
    details: 'Không đẩy được nếu ô phía sau bị chặn hoặc ngoài bàn. Đẩy không tính là ăn quân nên không kích hoạt hiệu ứng bị ăn.',
  },
  {
    code: 'jump',
    name: 'Jump',
    mark: 'J',
    category: 'range',
    groupLabel: 'Range',
    icon: '/art/icons/jump.png',
    short: 'Xe/Tượng/Hậu nhảy qua 1 quân chắn đường',
    summary: 'Cho Xe, Tượng, Hậu 1 lần trượt nhảy qua đúng 1 quân chắn đường (bất kỳ màu, không nhảy qua Vua).',
    details: 'Sau khi qua quân chắn, có thể dừng ở các ô trống phía sau hoặc ăn quân địch đầu tiên gặp trên tia đó.',
  },
  {
    code: 'quick',
    name: 'Quick Feet',
    mark: 'Q',
    category: 'range',
    groupLabel: 'Range',
    icon: '/art/icons/quick.png',
    short: 'Đi hoặc ăn sang 1 ô bất kỳ trong 8 ô xung quanh',
    summary: 'Một lần duy nhất, đi hoặc ăn sang bất kỳ ô nào trong 8 ô xung quanh vị trí hiện tại.',
    details: 'Hữu ích để Tượng đổi màu ô, Xe tránh bẫy hoặc Vua/quân chủ lực né ô thời tiết nguy hiểm.',
  },
];

/* ================= 11 Thẻ bài phép & Năng lượng (LIVE) ================= */

export const CARD_RULES: readonly string[] = [
  'Bộ bài 20 lá chọn trước trận (tối đa 3 bản mỗi loại). Vào trận rút sẵn 3 lá, cầm tối đa 5 lá trên tay.',
  'Khi rút thêm mà tay đã đủ 5 lá, lá mới vào Hàng chờ đổi bài: chọn bỏ 1 lá trên tay để lấy hoặc bỏ lá mới.',
  'Mỗi lượt chỉ được đánh tối đa 1 lá, cả trận đánh tối đa 10 lá. Từ nước thứ 100 (và mỗi 20 nước sau đó), mỗi bên được thưởng thêm 1 lá.',
  'Lá "Không tính nước": đánh trước khi đi cờ và vẫn đi cờ bình thường trong lượt. Lá "Tính nước": thay cho nước đi cờ (không được tạo chiếu Vua đối thủ; khi đang bị chiếu phải giải chiếu).',
  'Thẻ bài, kỹ năng và thời tiết có hiệu lực ngay. Thời hạn chỉ bắt đầu đếm sau lượt kích hoạt. Mỗi lần chỉ có thể có Sương Mù hoặc pha đi giả Trợ Quân trên bàn.',
];

export const CARD_ENERGY: readonly { piece: PieceCode; name: string; points: string }[] = [
  { piece: 'wp', name: 'Tốt', points: '+1' },
  { piece: 'wn', name: 'Mã', points: '+1,5' },
  { piece: 'wb', name: 'Tượng', points: '+1,5' },
  { piece: 'wr', name: 'Xe', points: '+6' },
  { piece: 'wq', name: 'Hậu', points: '+9' },
  { piece: 'wk', name: 'Vua / Zombie', points: '0' },
];

export type CardGuideItem = {
  code: CardCode;
  name: string;
  glyph: string;
  art?: string;
  costsMove: boolean;
  group: string;
  short: string;
  text: string;
  note?: string;
};

export const CARD_GUIDES: readonly CardGuideItem[] = [
  {
    code: 'cool',
    name: 'Hạ Nhiệt',
    glyph: '↘',
    costsMove: false,
    group: 'Giảm hiệu ứng',
    short: 'Giảm 2 cháy bỏng hoặc gây Băng Lạnh 3 lượt',
    text: 'Chọn 1 quân bất kỳ trên hai phe (trừ quân đóng băng): đang cháy thì giảm 2 tầng cháy bỏng; không cháy sẽ bị Băng Lạnh 3 lượt (tầm đi tối đa 2 ô).',
  },
  {
    code: 'shorten',
    name: 'Rút Ngắn',
    glyph: '⧗',
    costsMove: false,
    group: 'Giảm hiệu ứng',
    short: 'Bớt 4 nước cho 1 ô thời tiết',
    text: 'Chọn 1 ô thời tiết: toàn bộ kỹ năng thời tiết đang phủ ô đó giảm 4 nước tồn tại.',
  },
  {
    code: 'cleanse',
    name: 'Thanh Tẩy',
    glyph: '✧',
    costsMove: false,
    group: 'Gỡ hiệu ứng',
    short: 'Xóa sạch choáng, yếu, Fear, cháy, băng lạnh của 1 quân',
    text: 'Chọn 1 quân mình: xóa toàn bộ choáng, suy yếu, Fear, cháy bỏng và Băng Lạnh.',
  },
  {
    code: 'expose',
    name: 'Lộ Diện',
    glyph: '◉',
    costsMove: false,
    group: 'Kiểm soát',
    short: 'Soi ability ẩn của 2 quân địch',
    text: 'Chọn 2 quân địch: làm lộ mọi ability chưa lộ (và lộ số lượt chờ của quân Trợ Quân).',
  },
  {
    code: 'weaken',
    name: 'Suy Giảm',
    glyph: '↓',
    costsMove: true,
    group: 'Giảm hiệu ứng',
    short: 'Giảm buff địch, tăng debuff địch',
    text: 'Tác động mọi quân địch: hiệu ứng có lợi −1, hiệu ứng bất lợi +1.',
  },
  {
    code: 'breakTile',
    name: 'Phá Ô',
    glyph: '✕',
    costsMove: true,
    group: 'Gỡ thời tiết',
    short: 'Xóa hẳn 1 ô thời tiết trên bàn',
    text: 'Xóa 1 ô thời tiết ra khỏi kỹ năng thời tiết đang phủ lên nó.',
  },
  {
    code: 'shiftTile',
    name: 'Dời Ô',
    glyph: '⇄',
    costsMove: true,
    group: 'Chuyển thời tiết',
    short: 'Đẩy 1 ô thời tiết đi xa tối đa 2 ô',
    text: 'Dời 1 ô thời tiết sang một ô mới cách tối đa 2 ô.',
  },
  {
    code: 'stun',
    name: 'Choáng',
    glyph: '✱',
    art: '/art/cards/freeze.png',
    costsMove: true,
    group: 'Kiểm soát',
    short: 'Khóa 1 quân địch (trừ Vua) trong 2 lượt',
    text: 'Làm choáng 1 quân địch (không phải Vua) trong 2 lượt.',
  },
  {
    code: 'reinforce',
    name: 'Trợ Quân',
    glyph: '♟',
    costsMove: true,
    group: 'Tăng viện',
    short: 'Thả 1 quân mới (ẩn Tốt chờ) và đi nước giả toàn bàn',
    text: 'Đặt 1 quân mới vào ô trống trong 3 hàng phía mình (đối thủ thấy như Tốt đang chờ) và đi nước giả toàn bàn suốt thời gian chờ. Nếu Vua bị chiếu ở đầu lượt, pha đi giả tạm ngắt để giải chiếu; quân Trợ Quân chết sẽ kết thúc ngay pha đi giả.',
    note: 'Đi giả ngay khi đặt quân. Từ lượt sau của bạn, chờ thêm Tốt 1 · Mã 3 · Tượng 5 · Xe 5 · Hậu 8 lượt. Không đặt Tốt ở hàng cuối.',
  },
  {
    code: 'fog',
    name: 'Sương Mù',
    glyph: '≈',
    costsMove: true,
    group: 'Ẩn thông tin',
    short: 'Che 4 hàng phía mình trong 5 lượt tiếp theo',
    text: 'Sương che ngay 4 hàng phía bạn. Đối thủ không thấy quân bạn trong sương cho đến hết lượt thứ 5 của bạn sau lượt đánh lá.',
    note: 'Đánh lại Sương Mù đặt lại đủ 5 lượt của bạn. Lượt đánh lại không tính.',
  },
  {
    code: 'revive',
    name: 'Phục Sinh',
    glyph: '✦',
    costsMove: false,
    group: 'Đặc biệt',
    short: 'Gắn dấu 1 quân (2 lượt): ăn lại kẻ giết để hồi sinh',
    text: 'Chọn 1 quân mình (trừ Vua, không đóng băng) mang dấu Phục Sinh 2 lượt. Nếu quân đó bị ăn, ăn lại đúng quân địch đã giết nó trong 3 lượt sẽ chọn 1 ô trống quanh ô chết để phục sinh (mất ability), sau đó phe ta mất 1 lượt kế (trừ khi đang bị chiếu).',
  },
];

/* ================= 3 Thời tiết & 6 Kỹ năng thời tiết (LIVE) ================= */

export const WEATHER_CYCLE_RULES: readonly string[] = [
  'Mỗi ván Weird chọn ngẫu nhiên 1 trong 3 kiểu Thời tiết: Kỷ Băng Hà, Dung Nham hoặc Thảm Hoạ.',
  'Các đợt thời tiết cách nhau 14–21 nước (từ nước 60 trở đi dày hơn, chỉ còn 10–16 nước).',
  'Từ 8–10 nước trước khi đợt bắt đầu, game công khai kỹ năng đầu tiên và gắn dấu cảnh báo (!) lên chính xác các ô sắp bị đánh trúng.',
  'Khi đợt mở màn, kỹ năng đầu phát động trước, kỹ năng thứ hai của cùng loại thời tiết phát động sau đó 1–4 nước. Ô đang có Vua lúc phát động được tự động bốc lại sang ô khác.',
  'Bấm vào bất kỳ ô nào trên bàn cờ để xem bảng "Ô [tọa độ]" giải thích rõ kỹ năng đang hoạt động hoặc sắp rơi xuống ô đó.',
];

export type WeatherSkillGuide = {
  code: SkillCode;
  name: string;
  icon: string;
  duration: string;
  squares: string;
  short: string;
  effect: string;
};

export type WeatherKindGuide = {
  kind: WeatherKind;
  name: string;
  icon: string;
  summary: string;
  skills: readonly [WeatherSkillGuide, WeatherSkillGuide];
};

export const WEATHER_GUIDES: readonly WeatherKindGuide[] = [
  {
    kind: 'ice',
    name: 'Kỷ Băng Hà',
    icon: '/art/icons/weather/ice.png',
    summary: 'Khóa đường di chuyển bằng tường băng và thu hẹp tầm hoạt động của các quân trượt.',
    skills: [
      {
        code: 'wall',
        name: 'Tường Băng',
        icon: '/art/icons/weather/wall.png',
        duration: '8 nước',
        squares: '3 → 6 ô (tăng ở nước 40, 90, 140)',
        short: 'Chặn đường đi & đóng băng quân đứng trên ô',
        effect: 'Biến ô thành tường băng: không thể đi vào hay đi qua. Quân đang đứng trên đó bị Đóng băng (❄), đứng yên nhưng miễn nhiễm hiệu ứng khác.',
      },
      {
        code: 'chill',
        name: 'Băng Lạnh',
        icon: '/art/icons/weather/chill.png',
        duration: '10 nước',
        squares: '3 → 6 ô (tăng ở nước 40, 90, 140)',
        short: 'Quân đứng trên ô chỉ đi & chiếu tối đa 2 ô',
        effect: 'Quân đứng trên ô Băng Lạnh chỉ có thể đi và chiếu tối đa 2 ô (khoảng cách Vua).',
      },
    ],
  },
  {
    kind: 'lava',
    name: 'Dung Nham',
    icon: '/art/icons/weather/lava.png',
    summary: 'Tích cộng dồn Cháy bỏng (🔥) — chạm mốc 5 tầng là bị thiêu chết (Vua chết là thua ngay!).',
    skills: [
      {
        code: 'carpet',
        name: 'Thảm Lửa',
        icon: '/art/icons/weather/carpet.png',
        duration: '8 nước',
        squares: '3 → 6 ô (tăng theo số quân đã bị thiêu)',
        short: 'Đứng trên thảm +1 🔥/lượt, đủ 5 là chết cháy',
        effect: 'Quân đứng trên Thảm Lửa nhận +1 cháy bỏng mỗi lượt (rời thảm tự giảm 1/lượt). Đủ 5 tầng cháy bỏng là bị thiêu.',
      },
      {
        code: 'rock',
        name: 'Đá Lửa',
        icon: '/art/icons/weather/rock.png',
        duration: 'Tức thời',
        squares: '2 → 5 ô (tăng theo số quân đã bị thiêu)',
        short: 'Rơi trúng: choáng 2 lượt + 2 🔥 cháy bỏng',
        effect: 'Đá lửa rơi xuống ô đã báo: quân trúng bị Choáng 2 lượt (⚡) và cộng ngay +2 cháy bỏng (🔥).',
      },
    ],
  },
  {
    kind: 'disaster',
    name: 'Thảm Hoạ',
    icon: '/art/icons/weather/disaster.png',
    summary: 'Gây choáng, làm suy yếu tầm đi và mở hố tử thần trực tiếp trên mặt bàn.',
    skills: [
      {
        code: 'quake',
        name: 'Động Đất',
        icon: '/art/icons/weather/quake.png',
        duration: '5 nước',
        squares: '2 → 5 ô (tăng ở nước 40, 70, 100)',
        short: 'Choáng lượt này, lượt sau yếu còn đi 1 ô',
        effect: 'Quân đứng trên ô rung bị Choáng (⚡) lượt này, sau đó Suy yếu (↓ — tầm tối đa 1 ô) ở lượt tiếp theo.',
      },
      {
        code: 'collapse',
        name: 'Sụp Đổ',
        icon: '/art/icons/weather/collapse.png',
        duration: '6 nước',
        squares: '2 → 4 ô (tăng theo số quân rơi hố)',
        short: 'Mở hố tử thần — đứng hoặc dừng là rơi chết',
        effect: 'Mở hố sụp đổ: quân đứng hoặc dừng trên hố sẽ rơi chết ngay lập tức. Vua rơi xuống hố là thua ván!',
      },
    ],
  },
];

/* ================= Ký hiệu UI, Trạng thái & 10 mức đánh giá ================= */

export type BadgeStateGuide = {
  state: 'revealed' | 'hidden' | 'spent';
  title: string;
  desc: string;
};

export const BADGE_STATE_GUIDES: readonly BadgeStateGuide[] = [
  { state: 'revealed', title: 'Sáng đủ màu (Đã lộ)', desc: 'Ability đã lộ diện — cả hai bên đều nhìn thấy trên quân cờ.' },
  { state: 'hidden', title: 'Mờ nửa độ sáng (Chưa lộ)', desc: 'Chỉ phe bạn nhìn thấy để nhớ quân mình mang gì; đối thủ hoàn toàn không thấy.' },
  { state: 'spent', title: 'Mờ + gạch chéo đỏ (Đã dùng)', desc: 'Ability đã kích hoạt xong hoặc bị Break bỏ qua, không còn tác dụng trong trận.' },
];

export type PieceTagGuide = {
  symbol: string;
  name: string;
  desc: string;
};

export const PIECE_TAG_GUIDES: readonly PieceTagGuide[] = [
  { symbol: '!', name: 'Cảnh báo thời tiết', desc: 'Ô sắp dính kỹ năng thời tiết trong 1–10 nước tới. Bấm vào ô để xem chi tiết.' },
  { symbol: '🔥n', name: 'Cháy bỏng (1–5)', desc: 'Số tầng cháy bỏng hiện tại; chạm 5 sẽ bị thiêu chết (rời Thảm Lửa tự giảm 1/lượt).' },
  { symbol: '⚡', name: 'Choáng', desc: 'Quân bị choáng không thể di chuyển trong số lượt hiển thị.' },
  { symbol: '↓', name: 'Suy yếu', desc: 'Tầm đi của quân bị giảm xuống tối đa 1 ô.' },
  { symbol: '❄n', name: 'Băng Lạnh (1–3)', desc: 'Bị Băng Lạnh từ Hạ Nhiệt: giới hạn tầm đi/ăn trong phạm vi tối đa 2 ô.' },
  { symbol: '❄', name: 'Đóng băng', desc: 'Bị kẹt trong Tường Băng: đứng yên, không thể bị ăn và miễn nhiễm hiệu ứng khác.' },
  { symbol: '✦n', name: 'Dấu Phục Sinh', desc: 'Quân đang mang dấu Phục Sinh trong n lượt phe ta; nếu bị ăn, ăn lại kẻ giết để hồi sinh.' },
  { symbol: '⚔n', name: 'Mục tiêu Phục Sinh', desc: 'Quân địch đã ăn quân mang dấu Phục Sinh: ăn lại quân này trong n lượt để kích hoạt hồi sinh.' },
  { symbol: '+1', name: 'Buff Pushing Confident', desc: 'Đang giữ buff +1 tầm di chuyển cho một lần đi nâng cao.' },
  { symbol: '−n', name: 'Fear Sacrifice', desc: 'Bị giảm tầm di chuyển trong n nước kế tiếp của chính quân đó.' },
  { symbol: 'Z', name: 'Zombie', desc: 'Quân hồi sinh từ ability Zombie (đi/ăn 1 ô tiến, trái hoặc phải).' },
  { symbol: '⌛n', name: 'Trợ Quân đang chờ', desc: 'Quân mới đặt từ lá Trợ Quân cần chờ thêm n lượt mới đi được.' },
  { symbol: '⏸', name: 'Đang nghỉ', desc: 'Quân đứng yên 1 lượt (ví dụ sau khi Shield đỡ chết do thời tiết).' },
  { symbol: '◌', name: 'Bóng giả Trợ Quân', desc: 'Chỉ chủ Trợ Quân thấy: đánh dấu vị trí giả mà đối thủ đang nhìn thấy quân bạn.' },
];

export type SquareMarkerGuide = {
  kind: 'sel' | 'tgt' | 'cap' | 'last' | 'check' | 'fog';
  title: string;
  desc: string;
};

export const BOARD_MARKERS: readonly SquareMarkerGuide[] = [
  { kind: 'sel', title: 'Ô đang chọn', desc: 'Tô màu nổi, quân cờ nhấc lên kèm bóng pixel phía dưới.' },
  { kind: 'tgt', title: 'Nước đi hợp lệ', desc: 'Chấm vuông ở chính giữa ô trống quân đang chọn có thể đi tới.' },
  { kind: 'cap', title: 'Nước ăn quân', desc: 'Khung viền đỏ quanh quân địch ăn được (nét liền ở Giao diện Tối, nét đứt ở Giao diện Sáng).' },
  { kind: 'last', title: 'Nước vừa đi', desc: 'Hai ô sáng dịu đánh dấu điểm xuất phát và đích của nước gần nhất.' },
  { kind: 'check', title: 'Đang bị chiếu', desc: 'Ô chứa Vua nhấp nháy đỏ kèm âm báo khi Vua bị đe dọa.' },
  { kind: 'fog', title: 'Sương Mù (mỏng / dày)', desc: 'Chủ sương thấy sương mỏng trong suốt; đối thủ thấy sương dày che khuất quân bên trong.' },
];

export type MoveKindGuide = {
  kind: MoveKind;
  name: string;
  rule: string;
  desc: string;
};

export const MOVE_KIND_GUIDES: readonly MoveKindGuide[] = [
  {
    kind: 'brilliant',
    name: 'Tuyệt đỉnh',
    rule: 'Tối ưu (mất < 2%) + hy sinh quân ≥ 3đ',
    desc: 'Nước hy sinh quân thật sự ăn được nhưng vẫn giữ thế cân bằng hoặc ưu thế (từ 50% cơ hội thắng, chưa thắng áp đảo).',
  },
  {
    kind: 'great',
    name: 'Xuất sắc',
    rule: 'Tốt nhất, bỏ xa nước thứ 2 ≥ 10%',
    desc: 'Nước duy nhất mạnh vượt trội trong thế cờ còn giằng co (10%–90% cơ hội thắng).',
  },
  {
    kind: 'book',
    name: 'Sách khai cuộc',
    rule: 'Thuộc hệ thống khai cuộc chuẩn (ECO)',
    desc: 'Nước đi theo lý thuyết khai cuộc chuẩn có trong thư viện khai cuộc của game.',
  },
  {
    kind: 'best',
    name: 'Tốt nhất',
    rule: 'Trùng nước số 1 của Stockfish',
    desc: 'Khớp chính xác lựa chọn tối ưu mà engine đánh giá.',
  },
  {
    kind: 'excellent',
    name: 'Rất tốt',
    rule: 'Mất dưới 2% cơ hội thắng',
    desc: 'Gần tương đương nước tốt nhất, giữ vững lợi thế.',
  },
  {
    kind: 'good',
    name: 'Tốt',
    rule: 'Mất từ 2% đến dưới 5%',
    desc: 'Nước đi hợp lý, chỉ hụt nhẹ so với lựa chọn tối ưu.',
  },
  {
    kind: 'inaccuracy',
    name: 'Chưa chính xác',
    rule: 'Mất từ 5% đến dưới 10%',
    desc: 'Tạo kẽ hở nhỏ để đối thủ cải thiện thế trận.',
  },
  {
    kind: 'mistake',
    name: 'Sai lầm',
    rule: 'Mất từ 10% đến dưới 20%',
    desc: 'Làm giảm rõ rệt cơ hội thắng hoặc tự rơi vào thế bất lợi.',
  },
  {
    kind: 'miss',
    name: 'Bỏ lỡ',
    rule: 'Bỏ qua đòn chiếu hết hoặc ăn ≥ 3đ',
    desc: 'Không tự mất quân ngay nhưng bỏ lỡ cơ hội chiếu hết hoặc đòn chiến thuật ăn hơn quân.',
  },
  {
    kind: 'blunder',
    name: 'Sai nghiêm trọng',
    rule: 'Mất từ 20% trở lên',
    desc: 'Mất quân lớn, đảo ngược hoàn toàn cục diện hoặc để đối thủ chiếu hết.',
  },
];

/* ================= Các chế độ & Tính năng web (LIVE) ================= */

export type WebFeatureGuide = {
  id: string;
  title: string;
  route: string;
  cta: string;
  access: 'Tài khoản' | 'Khách & Tài khoản';
  piece: PieceCode;
  summary: string;
  highlights: readonly string[];
};

export const WEB_FEATURES: readonly WebFeatureGuide[] = [
  {
    id: 'bot',
    title: 'Đấu với Máy (Stockfish 13 mức Elo)',
    route: '/bot',
    cta: 'Đấu với máy',
    access: 'Khách & Tài khoản',
    piece: 'wb',
    summary: 'Luyện Cờ Cổ điển trực tiếp trên trình duyệt với Stockfish từ người mới đến Siêu Kiện Tướng.',
    highlights: [
      '13 mức sức mạnh từ 400 đến 3600 Elo (Khách chơi thử các mức cơ bản; Tài khoản mở đủ 13 mức).',
      'Hỗ trợ chọn đồng hồ cờ chớp, cờ nhanh, cờ tiêu chuẩn hoặc không giới hạn thời gian.',
    ],
  },
  {
    id: 'coach',
    title: 'Đấu cùng Huấn luyện viên (Coach Mode)',
    route: '/coach',
    cta: 'Đấu cùng HLV',
    access: 'Tài khoản',
    piece: 'wk',
    summary: 'Huấn luyện viên chạy hoàn toàn trên trình duyệt, phân tích từng nước đi và cảnh báo đòn hiểm ngay trong trận.',
    highlights: [
      '3 mức đồng hành: Tắt · Chỉ nhắc khi sai lớn · Đồng hành toàn trận.',
      'Radar cảnh báo mối đe dọa, Gợi ý 2 nấc (khoanh quân → vẽ mũi tên tối ưu), Thử nước khác ngay khi mắc sai lầm và Báo cáo cuối trận.',
    ],
  },
  {
    id: 'puzzles',
    title: 'Bài tập chiến thuật (Puzzles & Streak)',
    route: '/puzzles',
    cta: 'Giải Puzzle',
    access: 'Tài khoản',
    piece: 'wn',
    summary: 'Rèn luyện nhãn quan chiến thuật với 26+ bài tập kiểm chứng theo luật FIDE.',
    highlights: [
      'Lọc nhanh theo chủ đề chiến thuật (Đòn đôi, Ghim, Đánh lạc hướng, Chiếu hết...) và 3 dải Elo.',
      'Chế độ Puzzle Streak tăng dần độ khó, lưu kỷ lục chuỗi bất bại và đồng bộ tiến độ lên tài khoản.',
    ],
  },
  {
    id: 'courses',
    title: 'Khóa học Khai cuộc, Phòng thủ & Tàn cuộc',
    route: '/courses',
    cta: 'Mở khóa học',
    access: 'Tài khoản',
    piece: 'wq',
    summary: 'Học bài bản từng chặng có hướng dẫn trực tiếp trên bàn cờ, nối thẳng với kho khai cuộc ECO.',
    highlights: [
      'Khai cuộc Cầm Trắng (Italian, Ruy Lopez, Scotch, Queen’s Gambit, London) & Phòng thủ Cầm Đen (Sicilian, French, Caro-Kann, QGD, Slav, KID).',
      'Tàn cuộc căn bản (Vua + Xe, Đối vua, Quy tắc ô vuông, Tốt thông) có bài thực hành dứt điểm trực tiếp với Stockfish.',
    ],
  },
  {
    id: 'analysis',
    title: 'Bàn phân tích & Xem lại ván đấu',
    route: '/analysis',
    cta: 'Mở bàn phân tích',
    access: 'Tài khoản',
    piece: 'wr',
    summary: 'Mổ xẻ mọi thế cờ và tự đánh giá lại toàn bộ các ván bạn đã chơi.',
    highlights: [
      'Phân tích MultiPV bằng Stockfish, hiển thị thanh đánh giá, đồ thị cục diện và 10 mức phân loại nước đi.',
      'Nhận diện tự động tên khai cuộc + mã ECO, tính độ chính xác (%) và lưu lịch sử tại mục Lịch sử (/history).',
    ],
  },
  {
    id: 'editor',
    title: 'Xếp bàn cờ (FEN Editor)',
    route: '/editor',
    cta: 'Mở Xếp bàn cờ',
    access: 'Tài khoản',
    piece: 'wp',
    summary: 'Dựng bất kỳ thế cờ nào để tự nghiên cứu hoặc gửi sang bàn phân tích / đấu máy.',
    highlights: [
      'Kéo-thả quân tự do, chọn lượt đi và quyền nhập thành, tự động kiểm tra hợp lệ của thế cờ.',
      'Hỗ trợ dán/sao chép chuỗi FEN và chuyển thẳng sang Bàn phân tích hoặc Đấu máy chỉ với 1 bấm.',
    ],
  },
  {
    id: 'shop',
    title: 'Cửa hàng Skin, VFX & Wpoint',
    route: '/shop',
    cta: 'Ghé Cửa hàng',
    access: 'Tài khoản',
    piece: 'bq',
    summary: 'Cá nhân hóa giao diện bàn cờ, bộ quân và hiệu ứng nước đi bằng Wpoint kiếm được khi chơi.',
    highlights: [
      'Kiếm Wpoint tự động sau mỗi trận xếp hạng Online.',
      'Dùng thử trực tiếp hoặc mở khóa các bộ skin đặc biệt (Anh Đào, Royal Crimson, Pet Board, Horrorfic Chess...) kèm VFX và gói âm thanh riêng.',
    ],
  },
  {
    id: 'online',
    title: 'Sảnh Xếp hạng Online & Chơi chung máy',
    route: '/menu',
    cta: 'Vào Sảnh',
    access: 'Khách & Tài khoản',
    piece: 'bk',
    summary: 'Thi đấu trực tuyến tính điểm Elo hoặc chơi nhanh 2 người trên cùng một thiết bị.',
    highlights: [
      'Sảnh xếp hạng (/menu): ghép trận Cờ Cổ điển trực tuyến, tính Elo và ghi lịch sử ván đấu.',
      'Chế độ Khách (/guest) và Chung máy (/local): vào chơi ngay Cờ thường chung máy hoặc Đấu máy mà không cần tạo tài khoản.',
    ],
  },
];

/* ================= Bản Đơn giản hóa (Đọc 30 giây hiểu ngay) ================= */

export const SIMPLE_STEPS: readonly { num: string; icon: string; title: string; line: string }[] = [
  {
    num: '01',
    icon: '/art/icons/shield.png',
    title: 'Gắn 8 kỹ năng ẩn',
    line: 'Chọn nhanh bộ mẫu (hoặc kéo-thả). Đối thủ chỉ biết tên, không biết quân nào giữ.',
  },
  {
    num: '02',
    icon: '/art/cards/freeze.png',
    title: 'Mang 20 thẻ bài',
    line: 'Vào trận có sẵn 3 lá. Ăn quân tích năng lượng (3 điểm = rút 1 lá mới).',
  },
  {
    num: '03',
    icon: '/art/icons/weather/lava.png',
    title: 'Đi cờ & né Thời tiết',
    line: 'Chuột trái đi thường · chuột phải dùng kỹ năng · tránh ô có dấu ! sắp dính thời tiết.',
  },
];

export const SIMPLE_CONTROLS: readonly { label: string; text: string }[] = [
  { label: 'Đi cờ vs Ability', text: 'Chuột trái = đi thường · Chuột phải (hoặc giữ lâu trên điện thoại) vào ô đích = đi bằng ability.' },
  { label: 'Màu huy hiệu mình', text: 'Mờ = chưa lộ · Sáng = đã lộ · Gạch chéo đỏ = đã dùng hết (mỗi ability dùng 1 lần/trận).' },
  { label: 'Cách thắng / thua', text: 'Chiếu hết Vua — hoặc Vua cháy đủ 5 tầng 🔥 hay rơi hố Sụp Đổ là thua ngay (Shield đỡ được 1 lần!).' },
  { label: 'Xem nhanh trong trận', text: 'Bấm bất kỳ quân hoặc ô nào để xem chi tiết; bấm nút ? trên đầu bàn để tra cứu nhanh.' },
];

export const SIMPLE_SYMBOLS: readonly { symbol: string; meaning: string }[] = [
  { symbol: '!', meaning: 'Ô sắp dính thời tiết (báo trước 8–10 nước)' },
  { symbol: '🔥', meaning: 'Cháy bỏng — đủ 5 là chết cháy' },
  { symbol: '⚡', meaning: 'Choáng — không đi được lượt này' },
  { symbol: '❄', meaning: 'Đóng băng — kẹt trong Tường Băng' },
  { symbol: '↓', meaning: 'Suy yếu — chỉ đi tối đa 1 ô' },
  { symbol: '+1', meaning: 'Buff tầm đi từ Pushing Confident' },
];

/* ================= Sắp ra mắt ================= */

export const UPCOMING_FEATURES: readonly { title: string; desc: string }[] = [
  {
    title: 'Weird Xếp hạng Online (Elo riêng)',
    desc: 'Đấu chế độ Weird trực tuyến hai người qua máy chủ với hệ thống ẩn thông tin thực thụ phía server và bảng điểm Elo tách biệt với Cờ Cổ điển. Hiện bạn có thể luyện tập trước ở Weird Chung máy (/weird) và Đấu Bot Weird (/weird-bot).',
  },
  {
    title: 'Grimoire & Hệ thống mở khóa trang bị',
    desc: 'Kho phép thuật cá nhân để lưu nhiều bộ trang bị ability + bộ bài yêu thích và mở khóa vật phẩm bằng xu kiếm từ trận đấu.',
  },
];

/** Keeps the original Vietnamese guide as the source of gameplay facts. */
export const GUIDE_CONTENT = {
  TOC_ITEMS, CORE_PRINCIPLES, LOADOUT_RULES, ABILITY_GROUPS, ABILITY_GUIDES, CARD_RULES,
  CARD_ENERGY, CARD_GUIDES, WEATHER_CYCLE_RULES, WEATHER_GUIDES, BADGE_STATE_GUIDES,
  PIECE_TAG_GUIDES, BOARD_MARKERS, MOVE_KIND_GUIDES, WEB_FEATURES, SIMPLE_STEPS,
  SIMPLE_CONTROLS, SIMPLE_SYMBOLS, UPCOMING_FEATURES,
};
