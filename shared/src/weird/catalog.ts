import type { AbilityCode } from './board';

/** 11 ability của luật cũ, thứ tự cố định: những gì người chơi được chọn cho tới khi luật mới (ruleset 4) mở. */
export const LEGACY_ABILITY_CODES: readonly AbilityCode[] = [
  'shield',
  'break',
  'jump',
  'boom',
  'confident',
  'zombie',
  'castle',
  'struggle',
  'quick',
  'fear',
  'bash',
];

/** Toàn bộ 17 mã: 11 mã cũ đứng đầu, 6 mã của luật mới theo sau. */
export const ABILITY_CODES: readonly AbilityCode[] = [
  ...LEGACY_ABILITY_CODES,
  'rebound',
  'swap',
  'bless',
  'rest',
  'scout',
  'gambler',
];

export type AbilityCategory = 'buff' | 'turn' | 'attack' | 'range';

export const ABILITY_INFO: Record<AbilityCode, { name: string; category: AbilityCategory; text: string }> = {
  shield: { name: 'Shield', category: 'turn', text: 'Chặn một lần bị ăn: quân ăn đứng yên và người ăn mất lượt.' },
  break: { name: 'Break', category: 'attack', text: 'Lần ăn đầu có hiệu ứng: bỏ qua mọi hiệu ứng của quân bị ăn.' },
  jump: { name: 'Jump', category: 'range', text: 'Một lần, trượt qua đúng 1 quân chắn đường (không phải Vua) rồi đi tiếp.' },
  boom: { name: 'Pawn Boom', category: 'attack', text: 'Khi bị ăn: loại quân địch ở 2 ô chéo phía trước.' },
  confident: { name: 'Pushing Confident', category: 'buff', text: 'Khi ăn: quân mình quanh ô đến được +1 ô tầm cho một lần đi (3 lượt).' },
  zombie: { name: 'Zombie', category: 'attack', text: 'Khi bị ăn: hiện lại thành Zombie ở ô trống kề, đi 1 ô thẳng hoặc ngang.' },
  castle: { name: 'Force Castle', category: 'turn', text: 'Xe: một lần nhập thành dù ô Vua qua bị khống chế, rồi Xe đi thêm 1 nước.' },
  struggle: { name: 'Struggle Round', category: 'turn', text: 'Vua bị chiếu hết lần đầu: quân này lên làm Vua mới nếu không bị tấn công.' },
  quick: { name: 'Quick Feet', category: 'range', text: 'Một lần, đi hoặc ăn sang 1 trong 8 ô xung quanh.' },
  fear: { name: 'Fear Sacrifice', category: 'buff', text: 'Khi bị ăn: quân địch quanh đó bị giảm tầm trong 2 nước kế tiếp.' },
  bash: { name: 'Bash Push', category: 'attack', text: 'Một lần, bước lên 1 trong 3 ô phía trước, đẩy lùi quân địch ở ô đó.' },
  rebound: { name: 'Phản Chấn', category: 'turn', text: 'Đỡ 1 lần và làm choáng đúng quân vừa tấn công trong lượt kế của phe nó. Break ăn xuyên Phản Chấn nhưng quân ăn vẫn bị choáng.' },
  swap: { name: 'Dịch Chuyển', category: 'range', text: 'Đổi chỗ với quân mình trong phạm vi 2 ô, tốn 1 lượt; được tạo chiếu nếu Vua mình an toàn; không tính là ăn. Không đổi với Vua và quân đang đóng băng. Xe bị đổi mất quyền nhập thành cánh đó. Tốt không được đổi vào hàng cuối. Quân đến ô thời tiết chịu hiệu ứng như đi vào ô đó.' },
  bless: { name: 'Ban Phước', category: 'buff', text: 'Dùng chủ động không tốn lượt, mỗi ván 1 lần; chưa dùng thì tự kích hoạt khi quân mang nó chết. Quân mình trong vòng 1 ô đang dính hiệu ứng xấu được gỡ hết; quân chưa cần gỡ nhận 1 lượt tự thanh tẩy, bảo lưu tới khi dính hiệu ứng xấu hoặc được đánh lá Thanh Tẩy.' },
  rest: { name: 'Nghỉ Cái Đã', category: 'turn', text: 'Bị ăn thì quân tạm rời bàn rồi trở lại sau số lượt phe mình: Tốt 2, Mã 5, Tượng 5, Xe 10, Hậu 20; chọn ô trống trong 2 hàng sân nhà. Không lắp chung với Zombie.' },
  scout: { name: 'Trinh Thám', category: 'range', text: 'Đi như Hậu trên đường trống, không xuyên quân; chỉ ăn hoặc chiếu ở 1 ô liền kề hình dấu cộng. Công khai cho cả hai bên từ đầu ván. Không lắp lên Vua, không lắp chung với Con Bạc, Nhảy, Nhanh, Húc.' },
  gambler: { name: 'Con Bạc', category: 'range', text: 'Cơ bản đi/ăn như Vua 1 ô. Mỗi 5 lượt phe mình tung xúc xắc 1 lần; mỗi kết quả N là 1 quyền đi tối đa N ô theo 8 hướng, dùng theo thứ tự đã tung. Tối đa 4 kết quả chờ; đủ 4 thì lần tung mới bị bỏ. Ẩn với đối thủ tới khi đi một nước vượt tầm thường của loại quân. Không lắp lên Vua, không lắp chung với Trinh Thám, Nhảy, Nhanh, Húc.' },
};

/** Mô tả Khiên theo luật mới (ruleset 4); ván cũ giữ ABILITY_INFO.shield.text. */
export const SHIELD_TEXT_V4 = 'Đỡ 1 lần bị ăn, và 1 lần chết vì cháy hoặc Đá Đè (đỡ xong chỉ số đó về 0). Không đỡ ngưỡng chết vì độc 100 hay Cấp Tốc 3. Đỡ xong, lượt kế quân được đi 1 ô trống theo hình dấu cộng, không ăn, không chiếu.';

/** Vua chỉ được lắp ability thuộc các nhóm này. */
export const KING_CATEGORIES: readonly AbilityCategory[] = ['buff', 'range'];

/** Cặp kỹ năng không lắp chung một quân (ruleset 4). */
export const EXCLUSIVE: readonly (readonly [AbilityCode, AbilityCode])[] = [
  ['rest', 'zombie'],
  ['scout', 'gambler'],
];

/** Trinh Thám thay hẳn cách đi nên không lắp chung với các kỹ năng cho nước ăn xa / chéo / đẩy (ruleset 4). */
export const SCOUT_EXCLUSIVE: readonly (readonly [AbilityCode, AbilityCode])[] = [
  ['scout', 'jump'],
  ['scout', 'quick'],
  ['scout', 'bash'],
];

/** Con Bạc cũng thay hẳn cách đi: cùng loại trừ như Trinh Thám (ruleset 4). */
export const GAMBLER_EXCLUSIVE: readonly (readonly [AbilityCode, AbilityCode])[] = [
  ['gambler', 'jump'],
  ['gambler', 'quick'],
  ['gambler', 'bash'],
];

/** Kỹ năng Vua không lắp được (ruleset 4), ngoài luật nhóm Buff và Range. */
export const NOT_ON_KING: readonly AbilityCode[] = ['scout', 'gambler', 'swap'];
