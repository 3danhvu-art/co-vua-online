import type { MessageKey } from '../i18n/messages/vi';
import { type Translate, vietnamese } from '../i18n/locale';
import { createElement } from 'react';
import './ability-badges.css';
import type { SkinDef } from './skin';

/** Display data for WeirdChess codes (docs/roles/README.md). Rules live in shared/, not here. */
export type Side = 'w' | 'b';
export type PieceCode = `${Side}${'p' | 'n' | 'b' | 'r' | 'q' | 'k'}`;
export const pieceSrcFor = (skin: SkinDef) => (code: PieceCode) =>
  `${import.meta.env.BASE_URL}${skin.pieces ? `art/skins/${skin.id}/pieces` : 'art/pieces'}/${code}.png`;
export const pieceSrc = (code: PieceCode) => `${import.meta.env.BASE_URL}art/pieces/${code}.png`;
export type AbilityCode = 'range' | 'block' | 'slow' | 'drag';
export type CardCode = 'teleport' | 'shield' | 'freeze' | 'revive';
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

export const ABILITY: Record<AbilityCode, { name: MessageKey; mark: string; group: MessageKey; text: MessageKey }> = {
  range: { name: 'extendedRange', mark: 'T', group: 'buff', text: 'addsAMoveOrCapture' },
  block: { name: 'block', mark: 'C', group: 'turnControl', text: 'blocksOneCaptureBothPieces' },
  slow: { name: 'slow', mark: 'L', group: 'debuff', text: 'thePieceThatCapturesIt' },
  drag: { name: 'takeDown', mark: 'K', group: 'passive', text: 'whenCapturedRemovesEnemyPieces' },
};

export const CARD: Record<CardCode, { name: MessageKey; text: MessageKey; glyph: string }> = {
  teleport: { name: 'teleport', text: 'moveOneOfYourPieces', glyph: '⇄' },
  shield: { name: 'shield', text: 'protectsOneOfYourPieces', glyph: '◆' },
  freeze: { name: 'freeze', text: 'oneOpposingPieceExceptThe', glyph: '✱' },
  revive: { name: 'revive', text: 'returnACapturedPawnTo', glyph: '✚' },
};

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
