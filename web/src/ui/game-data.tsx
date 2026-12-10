import { createElement } from 'react';
import './ability-badges.css';

/** Display data for WeirdChess codes (docs/roles/README.md). Rules live in shared/, not here. */
export type Side = 'w' | 'b';
export type PieceCode = `${Side}${'p' | 'n' | 'b' | 'r' | 'q' | 'k'}`;
export const pieceSrc = (code: PieceCode) => `${import.meta.env.BASE_URL}art/pieces/${code}.png`;
export type AbilityCode = 'range' | 'block' | 'slow' | 'drag';
export type CardCode = 'teleport' | 'shield' | 'freeze' | 'revive';
export type WeatherCode = 'ice' | 'lava' | 'portal';
export type SkillCode = 'fur' | 'boots' | 'blizzard';

export const SIDE_NAME: Record<Side, string> = { w: 'Trắng', b: 'Đen' };

const KIND: Record<string, string> = { p: 'Tốt', n: 'Mã', b: 'Tượng', r: 'Xe', q: 'Hậu', k: 'Vua' };
export const PIECE_NAME = new Proxy({} as Record<PieceCode, string>, {
  get: (_, code: string) => `${KIND[code[1]]} ${code[0] === 'w' ? 'trắng' : 'đen'}`,
});
export const pieceKind = (code: PieceCode) => KIND[code[1]];

export const ABILITY: Record<AbilityCode, { name: string; mark: string; group: string; text: string }> = {
  range: { name: 'Tầm xa', mark: 'T', group: 'Buff', text: 'Có thêm một kiểu đi hoặc ăn riêng cho loại quân này.' },
  block: { name: 'Chặn', mark: 'C', group: 'Turn control', text: 'Chặn một lần bị ăn: hai quân đứng yên, đối thủ mất lượt.' },
  slow: { name: 'Làm chậm', mark: 'L', group: 'Debuff', text: 'Quân nào ăn nó bị giảm 2 tầm trong 4 lần đi.' },
  drag: { name: 'Kéo theo', mark: 'K', group: 'Passive', text: 'Bị ăn thì loại luôn quân địch ở 4 ô chéo kề bên.' },
};

export const CARD: Record<CardCode, { name: string; text: string; glyph: string }> = {
  teleport: { name: 'Dịch Chuyển', text: 'Đưa 1 quân mình (trừ Vua) đến ô trống bên nửa bàn mình.', glyph: '⇄' },
  shield: { name: 'Khiên', text: '1 quân mình không bị ăn trong lượt kế của đối thủ.', glyph: '◆' },
  freeze: { name: 'Đóng Băng', text: '1 quân địch (trừ Vua) không đi được lượt kế.', glyph: '✱' },
  revive: { name: 'Hồi Sinh', text: 'Đưa 1 tốt đã mất về ô trống ở hàng 2 của mình.', glyph: '✚' },
};

export const WEATHER: Record<WeatherCode, { name: string; text: string }> = {
  ice: { name: 'Kỷ Băng Hà', text: 'Xe, Tượng, Hậu đi tối đa 3 ô.' },
  lava: { name: 'Dung Nham', text: 'Hai ô nứt ra; quân còn đứng đó khi hết đợt bị thiêu (trừ Vua).' },
  portal: { name: 'Cổng Không Gian', text: 'Dừng ở cổng này thì hiện ra ở cổng kia nếu trống.' },
};

export const SKILL: Record<SkillCode, { name: string; kind: string; when: string; text: string }> = {
  fur: { name: 'Áo Lông', kind: 'Giảm', when: 'Khi đang Băng', text: 'Quân trượt của bạn đi được 5 ô.' },
  boots: { name: 'Giày Chịu Lửa', kind: 'Kháng', when: 'Khi Dung Nham và bạn đã mất ≥ 2 quân', text: 'Quân bạn không bị thiêu.' },
  blizzard: { name: 'Bão Tuyết', kind: 'Tăng cường', when: 'Khi đang Băng và bạn đã ăn ≥ 3 quân', text: 'Quân trượt địch đi tối đa 2 ô.' },
};

/** AI 3 art paths (docs/design/style.md §7). */
export const artIcon = (code: AbilityCode | SkillCode) => `/art/icons/${code}.png`;

/** Energy from captures (spec §4). 3 points = 1 card. */
export const ENERGY: Record<string, number> = { p: 1, n: 1.5, b: 1.5, r: 6, q: 9, k: 0 };

/** Ability markers on a piece: shape + letter, never colour alone. */
export function AbilityBadges({ abilities, side }: { abilities: readonly AbilityCode[]; side: Side }) {
  return createElement(
    'span',
    { className: `wc-badges wc-side-${side}`, 'aria-hidden': true },
    abilities.map((a) => createElement('span', { key: a, className: `wc-badge wc-ab-${a}` }, ABILITY[a].mark)),
  );
}
