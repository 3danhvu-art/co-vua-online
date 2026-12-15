import type { Chess } from 'chess.js';

type Store = Pick<Storage, 'getItem' | 'setItem'>;
const KEY = 'co-vua:hien-danh-gia';
const DEPTH_KEY = 'co-vua:basic-analysis-depth';

export const BROWSER_ANALYSIS_MAX_DEPTH = 19;
export const ANALYSIS_DEPTHS = [18, BROWSER_ANALYSIS_MAX_DEPTH] as const;
export type AnalysisDepth = typeof ANALYSIS_DEPTHS[number];
export const BASIC_ANALYSIS = { depth: ANALYSIS_DEPTHS[0], lines: 3 } as const;

// Shared by the bot's clock budget and the judge. Forced moves need no extension.
export function isConstrained(legalCount: number, inCheck: boolean): boolean {
  return legalCount >= 2 && legalCount <= (inCheck ? 5 : 3);
}

export function positionDepth(chess: Chess): AnalysisDepth {
  return isConstrained(chess.moves().length, chess.inCheck()) ? BROWSER_ANALYSIS_MAX_DEPTH : BASIC_ANALYSIS.depth;
}

export function browserAnalysisDepth(depth: unknown): AnalysisDepth {
  return ANALYSIS_DEPTHS.find((value) => value === depth) ?? BROWSER_ANALYSIS_MAX_DEPTH;
}

export function loadAnalysisDepth(): AnalysisDepth {
  try {
    const saved = localStorage.getItem(DEPTH_KEY);
    // Legacy values fall back to adaptive 18–19. The preference is a ceiling.
    const depth = ANALYSIS_DEPTHS.find((value) => String(value) === saved);
    return browserAnalysisDepth(depth);
  } catch {
    return BROWSER_ANALYSIS_MAX_DEPTH;
  }
}

export function saveAnalysisDepth(depth: AnalysisDepth) {
  try {
    localStorage.setItem(DEPTH_KEY, String(browserAnalysisDepth(depth)));
  } catch {
    // The current board keeps its setting even if storage is unavailable.
  }
}

export function loadShowEval(store: Store): boolean {
  try {
    return store.getItem(KEY) === '1';
  } catch {
    return false;
  }
}

export function saveShowEval(store: Store, on: boolean): void {
  try {
    store.setItem(KEY, on ? '1' : '0');
  } catch {
    // Trình duyệt chặn lưu: công tắc vẫn dùng được, chỉ không nhớ.
  }
}
