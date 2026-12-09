import type { AbilityCode } from '../board';
import { bash } from './bash';
import { jump } from './jump';
import { quick } from './quick';
import type { AbilityModule } from './types';

/** Thứ tự khớp R3: quick, jump, bash. */
export const MODULES: readonly AbilityModule[] = [quick, jump, bash];

export const moduleOf = (code: AbilityCode): AbilityModule | undefined => MODULES.find((m) => m.code === code);
export type { AbilityModule, Draft } from './types';
