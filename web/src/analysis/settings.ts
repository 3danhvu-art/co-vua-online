type Store = Pick<Storage, 'getItem' | 'setItem'>;
const KEY = 'co-vua:hien-danh-gia';
const DEPTH_KEY = 'co-vua:basic-analysis-depth';

export const ANALYSIS_DEPTHS = [20, 22, 24] as const;
type AnalysisDepth = typeof ANALYSIS_DEPTHS[number];
export const BASIC_ANALYSIS = { depth: ANALYSIS_DEPTHS[0], lines: 3 } as const;

export function loadAnalysisDepth(): AnalysisDepth {
  try {
    const saved = localStorage.getItem(DEPTH_KEY);
    return ANALYSIS_DEPTHS.find((depth) => String(depth) === saved) ?? BASIC_ANALYSIS.depth;
  } catch {
    return BASIC_ANALYSIS.depth;
  }
}

export function saveAnalysisDepth(depth: AnalysisDepth) {
  try {
    localStorage.setItem(DEPTH_KEY, String(depth));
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
