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
  rebound: { name: 'Phản Chấn', category: 'turn', text: 'Luật mới: quân bị ăn bật lại kẻ ăn (chi tiết cài ở các bước sau).' },
  swap: { name: 'Dịch Chuyển', category: 'range', text: 'Luật mới: đổi chỗ với quân mình (chi tiết cài ở các bước sau).' },
  bless: { name: 'Ban Phước', category: 'buff', text: 'Luật mới: một lần, thanh tẩy hiệu ứng xấu quanh quân này (bán kính 1 ô).' },
  rest: { name: 'Nghỉ Cái Đã', category: 'turn', text: 'Luật mới: bị ăn thì nghỉ vài lượt rồi quay về sân nhà.' },
  scout: { name: 'Trinh Thám', category: 'range', text: 'Luật mới: quân đi theo cách thám hiểm (chi tiết cài ở các bước sau).' },
  gambler: { name: 'Con Bạc', category: 'range', text: 'Luật mới: cứ 5 lượt roll xúc xắc, kết quả cho tầm đi (chi tiết cài ở các bước sau).' },
};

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
