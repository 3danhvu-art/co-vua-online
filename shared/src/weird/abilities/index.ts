import type { AbilityCode } from '../board';
import { bash } from './bash';
import { boom } from './boom';
import { jump } from './jump';
import { quick } from './quick';
import type { AbilityModule } from './types';

/** Thứ tự nước ability khớp R3: quick, jump, bash; sau đó các ability chỉ có hiệu ứng. */
export const MODULES: readonly AbilityModule[] = [quick, jump, bash, boom];

export const moduleOf = (code: AbilityCode): AbilityModule | undefined => MODULES.find((m) => m.code === code);
export { breakIgnores } from './break';
export { shieldAbsorbs } from './shield';
export type { AbilityModule, Draft } from './types';
