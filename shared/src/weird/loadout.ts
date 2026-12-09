import type { Color } from '../rules';
import { ABILITY_CODES, ABILITY_GROUP } from './abilities';
import { type AbilityCode, initialBoard, parseSquare } from './board';
import type { Loadout } from './game';

export const MAX_PER_PIECE = 2;
export const MAX_PIECES = 10;
export const MIN_PAWNS = 4;

const START = initialBoard();

/** Lỗi của bộ trang bị, viết cho người chơi đọc; mảng rỗng là hợp lệ. */
export function loadoutErrors(color: Color, loadout: Loadout): string[] {
  const errors: string[] = [];
  let pawns = 0;
  const entries = Object.entries(loadout).filter(([, codes]) => codes.length > 0);
  for (const [square, codes] of entries) {
    const index = parseSquare(square);
    const piece = index === null ? null : START[index];
    if (!piece || piece.color !== color) {
      errors.push(`Ô ${square} không có quân của bạn lúc đầu ván.`);
      continue;
    }
    if (codes.some((code) => !ABILITY_CODES.includes(code))) errors.push(`Quân ở ${square} có ability không tồn tại.`);
    if (codes.length > MAX_PER_PIECE) errors.push(`Quân ở ${square} có quá ${MAX_PER_PIECE} ability.`);
    if (new Set(codes).size !== codes.length) errors.push(`Quân ở ${square} lắp trùng ability.`);
    if (piece.type === 'k' && codes.some((code) => ABILITY_GROUP[code] !== 'buff')) {
      errors.push('Vua chỉ lắp được ability nhóm Buff.');
    }
    if (piece.type === 'p') pawns++;
  }
  if (entries.length > MAX_PIECES) errors.push(`Tối đa ${MAX_PIECES} quân có ability (đang có ${entries.length}).`);
  if (pawns < MIN_PAWNS) errors.push(`Cần ít nhất ${MIN_PAWNS} tốt có ability (đang có ${pawns}).`);
  return errors;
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
