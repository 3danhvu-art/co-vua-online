type Store = Pick<Storage, 'getItem' | 'setItem'>;
const KEY = 'co-vua:hien-danh-gia';
const DEPTH_KEY = 'co-vua:basic-analysis-depth';

export const BROWSER_ANALYSIS_MAX_DEPTH = 16;
export const ANALYSIS_DEPTHS = [14, 15, BROWSER_ANALYSIS_MAX_DEPTH] as const;
type AnalysisDepth = typeof ANALYSIS_DEPTHS[number];
export const BASIC_ANALYSIS = { depth: BROWSER_ANALYSIS_MAX_DEPTH, lines: 3 } as const;

export function browserAnalysisDepth(depth: unknown): AnalysisDepth {
  return ANALYSIS_DEPTHS.find((value) => value === depth) ?? BASIC_ANALYSIS.depth;
}

export function loadAnalysisDepth(): AnalysisDepth {
  try {
    const saved = localStorage.getItem(DEPTH_KEY);
    // Older 20/22/24 choices all become the strongest browser preset (16).
    const depth = ANALYSIS_DEPTHS.find((value) => String(value) === saved);
    return browserAnalysisDepth(depth);
  } catch {
    return BASIC_ANALYSIS.depth;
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
