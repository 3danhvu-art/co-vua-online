import type { Color } from '../rules';
import { type AbilityCode, initialBoard, parseSquare } from './board';
import { ABILITY_CODES, ABILITY_INFO, EXCLUSIVE, KING_CATEGORIES, LEGACY_ABILITY_CODES, NOT_ON_KING, SCOUT_EXCLUSIVE, GAMBLER_EXCLUSIVE } from './catalog';
import type { Loadout } from './game';

export const MAX_PER_PIECE = 2;
export const ABILITIES_PER_SIDE = 8;
export const MIN_PAWNS = 4;

const START = initialBoard();

/** Lỗi của bộ trang bị, viết cho người chơi đọc; mảng rỗng là hợp lệ. */
export function loadoutErrors(color: Color, loadout: Loadout, ruleset?: 4): string[] {
  const allowed = ruleset === 4 ? ABILITY_CODES : LEGACY_ABILITY_CODES;
  const errors: string[] = [];
  const owner = new Map<AbilityCode, string>();
  const repeated = new Set<AbilityCode>();
  let total = 0;
  let pawns = 0;
  for (const [square, codes] of Object.entries(loadout)) {
    if (codes.length === 0) continue;
    total += codes.length;
    const index = parseSquare(square);
    const piece = index === null ? null : START[index];
    if (!piece || piece.color !== color) {
      errors.push(`Ô ${square} không có quân của bạn lúc đầu ván.`);
      continue;
    }
    if (codes.some((code) => !allowed.includes(code))) {
      errors.push(`Quân ở ${square} có ability không tồn tại.`);
      continue;
    }
    if (codes.length > MAX_PER_PIECE) errors.push(`Quân ở ${square} có quá ${MAX_PER_PIECE} ability.`);
    if (new Set(codes).size !== codes.length) errors.push(`Quân ở ${square} lắp trùng ability.`);
    for (const code of new Set(codes)) {
      if (owner.has(code) && owner.get(code) !== square) repeated.add(code);
      owner.set(code, square);
    }
    if (ruleset === 4) {
      for (const [a, b] of [...EXCLUSIVE, ...SCOUT_EXCLUSIVE, ...GAMBLER_EXCLUSIVE]) {
        if (codes.includes(a) && codes.includes(b)) {
          errors.push(`${ABILITY_INFO[a].name} không lắp chung với ${ABILITY_INFO[b].name}.`);
        }
      }
      if (piece.type === 'k') {
        for (const code of codes) {
          if (NOT_ON_KING.includes(code)) errors.push(`Vua không lắp được ${ABILITY_INFO[code].name}.`);
        }
      }
    }
    if (piece.type === 'k') {
      if (codes.length > 1) errors.push('Vua mang tối đa 1 ability.');
      if (codes.some((code) => !KING_CATEGORIES.includes(ABILITY_INFO[code].category))) {
        errors.push('Vua chỉ lắp được ability nhóm Buff và Range.');
      }
    }
    if (piece.type === 'p') pawns++;
  }
  for (const code of repeated) errors.push(`${ABILITY_INFO[code].name} đang lắp cho nhiều quân.`);
  if (total !== ABILITIES_PER_SIDE) errors.push(`Cần đúng ${ABILITIES_PER_SIDE} ability khác nhau (đang có ${total}).`);
  if (pawns < MIN_PAWNS) errors.push(`Cần ít nhất ${MIN_PAWNS} tốt có ability (đang có ${pawns}).`);
  return errors;
}

/** Đổi bộ trang bị của Trắng thành của Đen (hàng 1 → 8, 2 → 7). */
export function mirrorLoadout(loadout: Loadout): Loadout {
  const flip: Record<string, string> = { '1': '8', '2': '7' };
  return Object.fromEntries(Object.entries(loadout).map(([square, codes]) => [square[0] + flip[square[1]], codes]));
}

export type Preset = { id: string; name: string; white: Loadout };

export const PRESETS: readonly Preset[] = [
  {
    id: 'balanced',
    name: 'Cân bằng',
    white: {
      c2: ['boom'], d2: ['zombie'], e2: ['bash'], f2: ['break'],
      e1: ['quick'], d1: ['shield'], a1: ['castle'], b1: ['jump'],
    },
  },
  {
    id: 'attack',
    name: 'Tấn công',
    white: {
      c2: ['bash'], d2: ['break'], e2: ['boom', 'confident'], f2: ['zombie'],
      e1: ['quick'], b1: ['jump'], a1: ['castle'],
    },
  },
  {
    id: 'defense',
    name: 'Phòng thủ',
    white: {
      c2: ['shield'], d2: ['zombie'], e2: ['boom'], f2: ['fear'],
      e1: ['confident'], d1: ['struggle'], a1: ['castle'], c1: ['break'],
    },
  },
];

export const presetFor = (color: Color, preset: Preset): Loadout =>
  color === 'w' ? preset.white : mirrorLoadout(preset.white);
