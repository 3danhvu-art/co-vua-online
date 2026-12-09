import { type AbilityCode, live, type Piece } from '../board';

/** Hiệu ứng của quân bị ăn mà Break bỏ qua. */
const IGNORED: readonly AbilityCode[] = ['shield', 'boom', 'zombie', 'fear'];

/** Ability chưa dùng của mục tiêu mà Break sẽ bỏ qua; rỗng thì Break không bị tiêu. */
export const breakIgnores = (target: Piece): AbilityCode[] => IGNORED.filter((code) => live(target, code));
