import type { MessageKey } from '../i18n/messages/vi';
import { type Translate, vietnamese } from '../i18n/locale';
import { createElement } from 'react';
import { ABILITY_INFO, type AbilityCategory, type AbilityCode, type CardCode } from 'shared';
import './ability-badges.css';
import type { SkinDef } from './skin';

/** Display data for WeirdChess codes (docs/roles/README.md). Rules live in shared/, not here. */
export type Side = 'w' | 'b';
export type PieceCode = `${Side}${'p' | 'n' | 'b' | 'r' | 'q' | 'k'}`;
export const pieceSrcFor = (skin: SkinDef) => (code: PieceCode) =>
  `${import.meta.env.BASE_URL}${skin.pieces ? `art/skins/${skin.id}/pieces` : 'art/pieces'}/${code}.png`;
export const pieceSrc = (code: PieceCode) => `${import.meta.env.BASE_URL}art/pieces/${code}.png`;
export type { AbilityCode };
export type { CardCode };
export type WeatherCode = 'ice' | 'lava' | 'portal';
export type SkillCode = 'fur' | 'boots' | 'blizzard';

export const SIDE_NAME = { w: 'white', b: 'black' } as const;

export const PIECE_KIND = {
  p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king',
} as const;

export function pieceKind(code: PieceCode, t: Translate = vietnamese) {
  return t(PIECE_KIND[code[1] as keyof typeof PIECE_KIND]);
}

export function coloredPiece(code: PieceCode, t: Translate) {
  return t('coloredPiece', pieceKind(code, t), t(code[0] === 'w' ? 'whiteColor' : 'blackColor'));
}

/** Nhóm hiển thị theo category của shared; tên và mô tả lấy từ ABILITY_INFO (test giữ hai bên khớp). */
export const CATEGORY_NAME: Record<AbilityCategory, string> = { buff: 'Buff', turn: 'Turn control', attack: 'Attack', range: 'Range' };
export const CATEGORY_ORDER: readonly AbilityCategory[] = ['buff', 'turn', 'attack', 'range'];

const entry = (code: AbilityCode, name: string, mark: string) => ({
  name, mark, group: CATEGORY_NAME[ABILITY_INFO[code].category], category: ABILITY_INFO[code].category, text: ABILITY_INFO[code].text,
});

export const ABILITY: Record<AbilityCode, { name: string; mark: string; group: string; category: AbilityCategory; text: string }> = {
  shield: entry('shield', 'Shield', 'S'),
  break: entry('break', 'Break', 'Br'),
  jump: entry('jump', 'Jump', 'J'),
  boom: entry('boom', 'Pawn Boom', 'B'),
  confident: entry('confident', 'Pushing Confident', 'P'),
  zombie: entry('zombie', 'Zombie', 'Z'),
  castle: entry('castle', 'Force Castle', 'FC'),
  struggle: entry('struggle', 'Struggle Round', 'SR'),
  quick: entry('quick', 'Quick Feet', 'Q'),
  fear: entry('fear', 'Fear Sacrifice', 'F'),
  bash: entry('bash', 'Bash Push', 'BP'),
  // Luật mới (ruleset 4): chưa chọn được trong giao diện cho tới Task 12; biểu tượng tạm.
  rebound: entry('rebound', 'Phản Chấn', 'RB'),
  swap: entry('swap', 'Dịch Chuyển', 'SW'),
  bless: entry('bless', 'Ban Phước', 'BL'),
  rest: entry('rest', 'Nghỉ Cái Đã', 'RS'),
  scout: entry('scout', 'Trinh Thám', 'SC'),
  gambler: entry('gambler', 'Con Bạc', 'GM'),
};

export type CardCategory = 'control' | 'debuff' | 'buff' | 'support' | 'tile' | 'special';
export const CARD_CATEGORIES: readonly CardCategory[] = ['control', 'debuff', 'buff', 'support', 'tile', 'special'];
export const CARD_CATEGORY_PIECE: Record<CardCategory, 'r' | 'b' | 'k' | 'p' | 'n' | 'q'> = {
  control: 'r',
  debuff: 'b',
  buff: 'k',
  support: 'p',
  tile: 'n',
  special: 'q',
};

/** 12 lá bài (spec thẻ bài mục 3): phân loại 6 nhóm, tên/mô tả qua i18n, khung 5:7 & icon logo pixel riêng. */
const card = (code: CardCode, glyph: string, category: CardCategory) =>
  ({ name: `card.${code}` as MessageKey, text: `card.${code}.text` as MessageKey, glyph, category });
export const CARD: Record<CardCode, { name: MessageKey; text: MessageKey; glyph: string; category: CardCategory }> = {
  cool: card('cool', '↘', 'buff'),
  shorten: card('shorten', '⧗', 'support'),
  weaken: card('weaken', '↓', 'debuff'),
  cleanse: card('cleanse', '✧', 'buff'),
  breakTile: card('breakTile', '✕', 'tile'),
  shiftTile: card('shiftTile', '⇄', 'tile'),
  stun: card('stun', '✱', 'control'),
  expose: card('expose', '◉', 'control'),
  reinforce: card('reinforce', '♟', 'special'),
  fog: card('fog', '≈', 'special'),
  revive: card('revive', '✦', 'special'),
};

export const cardFrame = (category: CardCategory): string =>
  `${import.meta.env.BASE_URL}art/cards/frame-${category}.png`;

export const cardBack = (category?: CardCategory): string =>
  `${import.meta.env.BASE_URL}art/cards/${category ? `back-${category}` : 'back'}.png`;

export const cardIcon = (code: CardCode): string =>
  `${import.meta.env.BASE_URL}art/icons/cards/${code}.png`;

export const cardCostIcon = (costsMove: boolean): string =>
  `${import.meta.env.BASE_URL}art/cards/${costsMove ? 'cost-move' : 'cost-free'}.png`;

/** Đường dẫn khung mặt trước theo loại hoặc mặt sau trung tính. */
export const cardArt = (code: CardCode | 'back'): string =>
  code === 'back' ? cardBack() : cardFrame(CARD[code].category);

export const WEATHER: Record<WeatherCode, { name: MessageKey; text: MessageKey }> = {
  ice: { name: 'iceAge', text: 'rooksBishopsAndQueensCan' },
  lava: { name: 'lava', text: 'twoSquaresCrackPiecesStill' },
  portal: { name: 'gameData.portal', text: 'stopOnOnePortalTo' },
};

export const SKILL: Record<SkillCode, { name: MessageKey; kind: MessageKey; when: MessageKey; text: MessageKey }> = {
  fur: { name: 'furCoat', kind: 'mitigation', when: 'duringIceAge', text: 'yourSlidingPiecesCanMove' },
  boots: { name: 'fireproofBoots', kind: 'resistance', when: 'duringLavaAfterLosingAt', text: 'yourPiecesCannotBurn' },
  blizzard: { name: 'blizzard', kind: 'boost', when: 'duringIceAgeAfterCapturing', text: 'opposingSlidingPiecesCanMove' },
};

/** AI 3 art paths (docs/design/style.md §7). */
export const artIcon = (code: SkillCode) => `/art/icons/${code}.png`;

/** Energy from captures (spec §4). 3 points = 1 card. */
export const ENERGY: Record<string, number> = { p: 1, n: 1.5, b: 1.5, r: 6, q: 9, k: 0 };

/** Own-side badge state (luật 2026-12-12): not yet revealed = dim, spent = dim + struck through; revealed = normal. */
export type BadgeState = 'hidden' | 'spent';

/** Ability markers on a piece: shape + letter, never colour alone. */
export function AbilityBadges({ abilities, side, states }: {
  abilities: readonly AbilityCode[]; side: Side; states?: Partial<Record<AbilityCode, BadgeState>>;
}) {
  return createElement(
    'span',
    { className: `wc-badges wc-side-${side}`, 'aria-hidden': true },
    abilities.map((a) => createElement(
      'span',
      { key: a, className: `wc-badge wc-ab-${a}${states?.[a] ? ` is-${states[a]}` : ''}` },
      ABILITY[a].mark,
    )),
  );
}
