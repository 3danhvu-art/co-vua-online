import type { Color } from '../rules';
import { ABILITY_CODES, ABILITY_GROUP } from './abilities';
import { type AbilityCode, initialBoard, parseSquare } from './board';
import type { Loadout } from './game';

export const MAX_PER_PIECE = 2;
export const MAX_PIECES = 10;
export const MIN_PAWNS = 4;

const START = initialBoard();

export type LoadoutIssue =
  | [code: 'loadoutSquare' | 'unsupportedAbility' | 'loadoutDuplicate', square: string]
  | [code: 'loadoutTooManyAbilities', square: string, max: number]
  | [code: 'loadoutKing']
  | [code: 'loadoutPieceLimit' | 'loadoutPawnMinimum', limit: number, count: number];

/** Mảng rỗng là hợp lệ. */
export function loadoutIssues(color: Color, loadout: Loadout): LoadoutIssue[] {
  const errors: LoadoutIssue[] = [];
  let pawns = 0;
  const entries = Object.entries(loadout).filter(([, codes]) => codes.length > 0);
  for (const [square, codes] of entries) {
    const index = parseSquare(square);
    const piece = index === null ? null : START[index];
    if (!piece || piece.color !== color) {
      errors.push(['loadoutSquare', square]);
      continue;
    }
    if (codes.some((code) => !ABILITY_CODES.includes(code))) errors.push(['unsupportedAbility', square]);
    if (codes.length > MAX_PER_PIECE) errors.push(['loadoutTooManyAbilities', square, MAX_PER_PIECE]);
    if (new Set(codes).size !== codes.length) errors.push(['loadoutDuplicate', square]);
    if (piece.type === 'k' && codes.some((code) => ABILITY_GROUP[code] !== 'buff')) {
      errors.push(['loadoutKing']);
    }
    if (piece.type === 'p') pawns++;
  }
  if (entries.length > MAX_PIECES) errors.push(['loadoutPieceLimit', MAX_PIECES, entries.length]);
  if (pawns < MIN_PAWNS) errors.push(['loadoutPawnMinimum', MIN_PAWNS, pawns]);
  return errors;
}

export function loadoutErrors(color: Color, loadout: Loadout): string[] {
  return loadoutIssues(color, loadout).map((issue) => {
    switch (issue[0]) {
      case 'loadoutSquare': return `Ô ${issue[1]} không có quân của bạn lúc đầu ván.`;
      case 'unsupportedAbility': return `Quân ở ${issue[1]} có ability không tồn tại.`;
      case 'loadoutTooManyAbilities': return `Quân ở ${issue[1]} có quá ${issue[2]} ability.`;
      case 'loadoutDuplicate': return `Quân ở ${issue[1]} lắp trùng ability.`;
      case 'loadoutKing': return 'Vua chỉ lắp được ability nhóm Buff.';
      case 'loadoutPieceLimit': return `Tối đa ${issue[1]} quân có ability (đang có ${issue[2]}).`;
      case 'loadoutPawnMinimum': return `Cần ít nhất ${issue[1]} tốt có ability (đang có ${issue[2]}).`;
    }
  });
}

/** Đổi bộ trang bị của Trắng thành của Đen (hàng 1 → 8, 2 → 7). */
export function mirrorLoadout(loadout: Loadout): Loadout {
  const flip: Record<string, string> = { '1': '8', '2': '7' };
  return Object.fromEntries(Object.entries(loadout).map(([square, codes]) => [square[0] + flip[square[1]], codes]));
}

export type Preset = { id: string; name: string; white: Loadout };

const pawns = (codes: AbilityCode[], files = 'cdef') => Object.fromEntries([...files].map((f) => [`${f}2`, codes]));

export const PRESETS: readonly Preset[] = [
  {
    id: 'balanced',
    name: 'Cân bằng',
    white: { ...pawns(['block']), b1: ['range'], g1: ['range'], c1: ['slow'], f1: ['slow'], d1: ['range', 'block'] },
  },
  {
    id: 'attack',
    name: 'Tấn công',
    white: {
      ...pawns(['range', 'drag'], 'de'),
      ...pawns(['range'], 'cf'),
      b1: ['range', 'drag'],
      g1: ['range', 'drag'],
      c1: ['range'],
      f1: ['range'],
      d1: ['range'],
      e1: ['range'],
    },
  },
  {
    id: 'defense',
    name: 'Phòng thủ',
    white: { ...pawns(['block', 'slow']), a1: ['block'], h1: ['block'], d1: ['block', 'slow'], c1: ['slow'], f1: ['slow'] },
  },
];

export const presetFor = (color: Color, preset: Preset): Loadout =>
  color === 'w' ? preset.white : mirrorLoadout(preset.white);
