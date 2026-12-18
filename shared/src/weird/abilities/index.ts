import type { AbilityCode } from '../board';
import { bash } from './bash';
import { bless } from './bless';
import { boom } from './boom';
import { confident } from './confident';
import { fear } from './fear';
import { jump } from './jump';
import { quick } from './quick';
import { swap } from './swap';
import type { AbilityModule } from './types';
import { zombie } from './zombie';

/**
 * Thứ tự nước ability khớp R3: quick, jump, bash; sau đó các ability chỉ có hiệu ứng.
 * Hiệu ứng khi bị ăn chạy theo thứ tự này: Pawn Boom trước Zombie (ô bị nổ trống ra trước khi hồi sinh).
 */
export const MODULES: readonly AbilityModule[] = [quick, jump, bash, swap, boom, zombie, fear, bless, confident];

export const moduleOf = (code: AbilityCode): AbilityModule | undefined => MODULES.find((m) => m.code === code);
export { breakIgnores } from './break';
export { shieldAbsorbs, wardOf } from './shield';
export type { AbilityModule, Draft } from './types';
