import type { Color } from '../../rules';
import type { PieceType } from '../board';

export type CardRulesVersion = 2 | 3;
export const CARD_RULES_VERSION = 3 satisfies CardRulesVersion;

/** Mã 11 lá bài hiện tại. */
export type CardCode =
  | 'cool'
  | 'shorten'
  | 'weaken'
  | 'cleanse'
  | 'breakTile'
  | 'shiftTile'
  | 'stun'
  | 'expose'
  | 'reinforce'
  | 'fog'
  | 'revive';

/** Bộ bài của một bên (thứ tự không quan trọng, sẽ được xáo theo hạt giống ván). */
export type Deck = readonly CardCode[];

export type CardGroup = 'reduce' | 'remove' | 'convert' | 'boost' | 'control';

/** Phần bài của một bên trong ván. */
export type CardSide = {
  /** Lá còn lại trong bộ, [0] là lá trên cùng. */
  deck: readonly CardCode[];
  hand: readonly CardCode[];
  /** Hàng chờ đổi (tay đã đủ), lá cũ nhất trước. */
  queue: readonly CardCode[];
  /** Số lá đã đánh, tối đa MAX_PLAYED. */
  played: number;
  /** Năng lượng tính bằng nửa điểm; dưới ENERGY_PER_CARD sau khi đổi ra lá. */
  energy: number;
};

/**
 * Pha đi giả gắn với Trợ Quân: bên dùng; số lượt chờ còn lại (0 = đã đi đủ, bóng giả còn tới đầu lượt kế của chủ);
 * at: định danh quân đã đi giả → ô giả (đối thủ thấy quân ở đó, ô thật trông trống);
 * pieceId: định danh quân Trợ Quân (chết thì kết thúc pha đi giả ngay);
 * paused: tạm ngắt để chủ giải chiếu, hết chiếu quay lại ở lượt sau của chủ.
 */
export type Ghost = {
  color: Color;
  turns: number;
  at: Readonly<Record<string, number>>;
  pieceId: string;
  paused?: true;
};

/** Quân mang dấu Phục Sinh đã ngã xuống, đang chờ phe `color` ăn lại đúng `killerId` trong `turns` lượt. */
export type ReviveWatch = {
  color: Color;
  type: PieceType;
  victimId: string;
  killerId: string;
  square: number;
  turns: number;
};

/** Đã ăn lại đúng quân địch vừa giết quân mang dấu: đang chờ chọn ô trống quanh `origin` (hoặc bỏ qua). */
export type PendingRevive = {
  color: Color;
  type: PieceType;
  victimId: string;
  origin: number;
  /** Ô trông hợp lệ theo góc nhìn phe phục sinh; kiểm tra bàn thật khi chọn. */
  squares: readonly number[];
};

export type Cards = {
  /** Phiên bản luật gắn với ván để phát lại đúng các hành động cũ. */
  rules?: CardRulesVersion;
  w: CardSide;
  b: CardSide;
  /** Bộ 20 lá gốc của mỗi bên, công khai. */
  lists: Readonly<Record<Color, Deck>>;
  /** RNG riêng của bài, tách khỏi RNG thời tiết. */
  rng: number;
  /** Bên đang đi đã đánh 1 lá trong lượt này. */
  turnCard: boolean;
  /** Ply của mốc thêm bài kế tiếp. */
  bonusAt: number;
  fog: { color: Color; left: number } | null;
  ghost: Ghost | null;
  reviveWatches: readonly ReviveWatch[];
  pendingRevive: PendingRevive | null;
  /** Hai phe có thể cùng phải bỏ lượt nếu phục sinh liên tiếp. */
  skipTurns: Readonly<Record<Color, boolean>>;
  reviveSeq: number;
};

/** Đổi bài: số = vị trí lá trên tay bỏ đi để lấy lá chờ cũ nhất; 'drop' = bỏ lá chờ cũ nhất. */
export type SwapInput = { swap: number | 'drop' };

/** Đánh bài: lá `card` ở vị trí `hand` trên tay; targets theo từng lá; piece cho Trợ Quân. */
export type CardInput = {
  card: CardCode;
  hand: number;
  targets?: readonly string[];
  piece?: 'p' | 'n' | 'b' | 'r' | 'q';
};

/** Nước giả trong thời gian chờ Trợ Quân; null = không đi nước giả. */
export type GhostInput = { ghost: { from: string; to: string } | null };

/** Chọn ô để phục sinh quân (hoặc null = bỏ qua phục sinh). */
export type ReviveInput = { revive: string | null };

/** Lý do lá không đánh được lúc này. */
export type CardBlock =
  | 'notYourTurn'
  | 'turnCardUsed'
  | 'maxPlayed'
  | 'inCheck'
  | 'givesCheck'
  | 'noTarget'
  | 'extraMove'
  | 'hiddenActive'
  | 'pendingRevive'
  | 'deckEmpty'
  | 'afterMove';
