import { type AbilityCode, live, type Piece } from '../board';

/** Hiệu ứng của quân bị ăn mà Break bỏ qua. */
const IGNORED: readonly AbilityCode[] = ['shield', 'boom', 'zombie', 'fear', 'bless', 'rest'];

/**
 * Ability chưa dùng của mục tiêu mà Break sẽ bỏ qua; rỗng thì Break không bị tiêu.
 * Shield không áp dụng khi bên ăn đang bị chiếu nên không tính (mục 4).
 */
export const breakIgnores = (target: Piece, capturerInCheck = false): AbilityCode[] =>
  IGNORED.filter((code) => live(target, code) && !(code === 'shield' && capturerInCheck));
