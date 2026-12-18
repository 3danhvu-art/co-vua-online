import type { AbilityCode, Castling, Piece, WeirdState } from '../board';
import type { WeirdEvent, WeirdMove } from '../moves';
import type { Color } from '../../rules';

/** Bản nháp của nước đang thực hiện, để ability sửa bàn cờ. */
export type Draft = {
  board: (Piece | null)[];
  castling: Castling;
  events: WeirdEvent[];
  mover: Color;
  removed: Piece[];
  /** Ô tường: quân trên đó đóng băng, hiệu ứng bỏ qua. */
  walls: ReadonlySet<number>;
  /** Ruleset 4: Khiên đỡ xong thì hồi 1 ô hình dấu cộng thay vì đứng yên. */
  ruleset?: 4;
};

export type AbilityModule = {
  code: AbilityCode;
  /** Nước chỉ có nhờ ability còn chưa dùng của quân ở from. */
  moves?: (state: WeirdState, from: number) => WeirdMove[];
  /** Hiệu ứng của quân bị ăn. */
  onCaptured?: (draft: Draft, victim: Piece, square: number) => void;
  /** Hiệu ứng của quân ăn. */
  onCapture?: (draft: Draft, capturer: Piece, square: number) => void;
};
