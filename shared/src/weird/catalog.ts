import type { AbilityCode } from './board';

/** Thứ tự cố định của 11 ability. */
export const ABILITY_CODES: readonly AbilityCode[] = [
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

export type AbilityCategory = 'buff' | 'turn' | 'attack' | 'range';

export const ABILITY_INFO: Record<AbilityCode, { name: string; category: AbilityCategory; text: string }> = {
  shield: { name: 'Shield', category: 'turn', text: 'Chặn một lần bị ăn: quân ăn đứng yên và người ăn mất lượt.' },
  recoil: { name: 'Phản Chấn', category: 'turn', text: 'Chặn lần bị ăn đầu và làm quân ăn không đi được ở lượt kế. Break vẫn xuyên nhưng chịu Phản Chấn.' },
  bless: { name: 'Ban Phước', category: 'buff', text: 'Kích hoạt hoặc khi chết: gỡ bất lợi cho đồng minh kề; quân chưa có bất lợi nhận một lần bảo hộ.' },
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
};

/** Vua chỉ được lắp ability thuộc các nhóm này. */
export const KING_CATEGORIES: readonly AbilityCategory[] = ['buff', 'range'];
