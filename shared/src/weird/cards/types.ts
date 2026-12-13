import type { Color } from '../../rules';

/** Mã 12 lá bài, theo thứ tự bảng mục 3 của spec. */
export type CardCode =
  | 'cool'
  | 'shorten'
  | 'weaken'
  | 'cleanse'
  | 'breakTile'
  | 'shiftTile'
  | 'stun'
  | 'expose'
  | 'supply'
  | 'reinforce'
  | 'ghost'
  | 'fog';

/** Bộ bài của một bên (thứ tự không quan trọng, sẽ được xáo theo hạt giống ván). */
export type Deck = readonly CardCode[];

export type CardGroup = 'reduce' | 'remove' | 'convert' | 'boost' | 'control' | 'draw';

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
 * Lượt Ma: bên dùng; số lượt mất còn lại, kể cả lượt đang chơi (3 khi vừa đánh; 0 = đã đi đủ, bóng giả còn tới đầu lượt kế của chủ);
 * at: định danh quân đã đi giả → ô giả (đối thủ thấy quân ở đó, ô thật trông trống).
 */
export type Ghost = { color: Color; turns: number; at: Readonly<Record<string, number>> };

export type Cards = {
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
};

/** Đổi bài: số = vị trí lá trên tay bỏ đi để lấy lá chờ cũ nhất; 'drop' = bỏ lá chờ cũ nhất. */
export type SwapInput = { swap: number | 'drop' };

/** Đánh bài: lá `card` ở vị trí `hand` trên tay; targets theo từng lá (spec mục 3); piece cho Trợ Quân. */
export type CardInput = {
  card: CardCode;
  hand: number;
  targets?: readonly string[];
  piece?: 'p' | 'n' | 'b' | 'r' | 'q';
};

/** Nước giả của Lượt Ma (Task 8); null = không đi nước giả. */
export type GhostInput = { ghost: { from: string; to: string } | null };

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
  | 'deckEmpty'
  | 'afterMove';
