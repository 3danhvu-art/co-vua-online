import type { WeirdState } from './board';

/** Phiên bản luật mới (giai đoạn 1+). Ván không có trường `ruleset` chạy đúng luật cũ. */
export const RULESET = 4;

export const isV4 = (state: Pick<WeirdState, 'ruleset'>): boolean => state.ruleset === 4;
