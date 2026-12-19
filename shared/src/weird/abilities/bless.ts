import { live, nameOf, type Piece, spend, step } from '../board';
import type { WeirdEvent } from '../moves';
import type { AbilityModule } from './types';

/** Ô của quân mang Ban Phước muốn dùng kỹ năng (hành động không tốn lượt). */
export type BlessInput = { bless: string };

/** Hiệu ứng xấu mà Ban Phước gỡ và chặn (R5). `wait` của Zombie / Trợ Quân không phải hiệu ứng xấu. */
const NUMERIC = ['burn', 'stun', 'weak', 'fear', 'chill'] as const;
const OPTIONAL = ['snowDeficit', 'snowRapid', 'labAcid', 'labPoison'] as const;

/** Mức của từng hiệu ứng xấu, để so trước/sau (labPillarAge, labStun là cờ: có = 1). */
const levels = (p: Piece): number[] => [
  ...NUMERIC.map((k) => p[k]),
  ...OPTIONAL.map((k) => p[k] ?? 0),
  p.labPillarAge !== undefined ? 1 : 0,
  p.labStun ? 1 : 0,
];

export const hasBadEffect = (p: Piece): boolean => levels(p).some((n) => n > 0);

/** `after` nặng hơn `before` ở ít nhất một hiệu ứng xấu (hiệu ứng xấu mới vừa tới). */
const worsens = (before: Piece, after: Piece): boolean => {
  const a = levels(before);
  return levels(after).some((n, i) => n > a[i]);
};

/** Gỡ hết hiệu ứng xấu (R5), giữ mọi trạng thái khác. */
function cleansed(p: Piece): Piece {
  const next: Piece = { ...p, burn: 0, stun: 0, weak: 0, fear: 0, chill: 0 };
  delete next.labPillarAge;
  delete next.snowDeficit;
  delete next.snowRapid;
  delete next.snowRapidAt;
  delete next.labAcid;
  delete next.labPoison;
  delete next.labAcidRecovery;
  delete next.labStun;
  return next;
}

/**
 * Ban Phước tại center (ruleset 4): mỗi quân cùng màu quân mang trong vòng 1 ô (kể cả quân mang nếu còn trên bàn):
 * đang dính hiệu ứng xấu thì gỡ hết; không thì nhận một lượt tự thanh tẩy (`blessed`), bảo lưu vô thời hạn.
 * carrier mặc định là quân ở center; khi tự kích hoạt lúc chết, center đã là quân địch nên phải truyền quân mang.
 * Không tiêu kỹ năng, không thêm sự kiện `ability` (bên gọi làm).
 */
export function applyBless(board: (Piece | null)[], center: number, events: WeirdEvent[], carrier: Piece = board[center]!): void {
  const cleansedIds: string[] = [];
  const reserved: string[] = [];
  for (let dr = -1; dr <= 1; dr++) {
    for (let df = -1; df <= 1; df++) {
      const t = step(center, df, dr);
      const p = t >= 0 ? board[t] : null;
      if (!p || p.color !== carrier.color) continue;
      if (hasBadEffect(p)) {
        board[t] = cleansed(p);
        cleansedIds.push(p.id);
      } else {
        board[t] = { ...p, blessed: true };
        reserved.push(p.id);
      }
    }
  }
  events.push({ type: 'bless', piece: carrier.id, square: nameOf(center), cleansed: cleansedIds, reserved });
}

/** Quân có lượt tự thanh tẩy: trả quân đã bỏ `blessed` (hiệu ứng xấu vừa tới bị chặn); không có thì null. */
export function blockedByBlessing(piece: Piece): Piece | null {
  if (!piece.blessed) return null;
  const { blessed: _blessed, ...rest } = piece;
  return rest;
}

/**
 * Chốt chặn chung cho nơi áp hiệu ứng xấu: before là quân trước khi trúng, after là quân nếu trúng.
 * Có hiệu ứng xấu mới và quân có `blessed` thì trả quân đã chặn (bỏ `blessed`, không nhận gì); không thì after.
 * C7 (Chống Đỡ → Khiên → Ban Phước): lethal = cú này sẽ giết quân; khi đó Khiên chưa dùng đỡ trước, `blessed` giữ nguyên.
 * TODO(giai đoạn 3): Chống Đỡ xét trước cả Khiên ở đây.
 */
export function blessGuard(before: Piece, after: Piece, lethal = false): Piece {
  if (!before.blessed || !worsens(before, after)) return after;
  if (lethal && live(before, 'shield')) return after;
  return blockedByBlessing(before)!;
}

/**
 * Tự kích hoạt khi quân mang Ban Phước chết mà chưa dùng (ruleset 4): áp tại ô nó chết.
 * Trả quân mang đã tiêu kỹ năng (để bên gọi cập nhật danh sách quân bị loại nếu cần).
 */
export function blessOnDeath(board: (Piece | null)[], square: number, carrier: Piece, events: WeirdEvent[]): Piece {
  if (!live(carrier, 'bless')) return carrier;
  events.push({ type: 'ability', ability: 'bless', piece: carrier.id, square: nameOf(square) });
  applyBless(board, square, events, carrier);
  return spend(carrier, 'bless');
}

/**
 * Bị ăn: tự kích hoạt (sau Khiên — quân có Khiên bị ăn thì nước ăn đã bị chặn trước khi tới đây, theo C7).
 * Quân còn Nghỉ Cái Đã thì không chết (rời bàn chờ quay về) nên không kích hoạt.
 */
export const bless: AbilityModule = {
  code: 'bless',
  onCaptured(draft, victim, square) {
    if (draft.ruleset !== 4 || live(victim, 'rest')) return;
    const spent = blessOnDeath(draft.board, square, victim, draft.events);
    const index = draft.removed.findIndex((p) => p.id === victim.id);
    if (index >= 0) draft.removed[index] = spent;
  },
};
