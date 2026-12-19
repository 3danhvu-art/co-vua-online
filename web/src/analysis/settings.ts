import type { Chess } from 'chess.js';

type Store = Pick<Storage, 'getItem' | 'setItem'>;
const KEY = 'co-vua:hien-danh-gia';
// v2 thêm mức 14 và 16. Khoá cũ từng xem 14–17 là giá trị lỗi thời nên chỉ nhận 18 và 19 từ đó.
const DEPTH_KEY = 'co-vua:analysis-depth-v2';
const LEGACY_DEPTH_KEY = 'co-vua:basic-analysis-depth';
const SHOW_ARROWS_KEY = 'co-vua:analysis-arrows';

export const BROWSER_ANALYSIS_MAX_DEPTH = 19;
/** 19 nghĩa là "18–19": 18 thường, thêm một mức ở thế ít lựa chọn. Các mức khác là trần cố định. */
export const ANALYSIS_DEPTHS = [14, 16, 18, BROWSER_ANALYSIS_MAX_DEPTH] as const;
export type AnalysisDepth = typeof ANALYSIS_DEPTHS[number];
export const BASIC_ANALYSIS = { depth: 18, lines: 3 } as const satisfies { depth: AnalysisDepth; lines: number };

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

export function analysisDepthLabel(depth: AnalysisDepth): string {
  return depth === BROWSER_ANALYSIS_MAX_DEPTH ? `${BASIC_ANALYSIS.depth}–${depth}` : String(depth);
}

export function loadAnalysisDepth(): AnalysisDepth {
  try {
    const saved = localStorage.getItem(DEPTH_KEY);
    const depth = ANALYSIS_DEPTHS.find((value) => String(value) === saved);
    if (depth !== undefined) return depth;
    // Legacy values fall back to adaptive 18–19. The preference is a ceiling.
    const legacy = localStorage.getItem(LEGACY_DEPTH_KEY);
    return legacy === String(BASIC_ANALYSIS.depth) ? BASIC_ANALYSIS.depth : BROWSER_ANALYSIS_MAX_DEPTH;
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

/** Mũi tên gợi ý nước đi trên bàn phân tích; mặc định bật. */
export function loadShowArrows(store: Store): boolean {
  try {
    return store.getItem(SHOW_ARROWS_KEY) !== '0';
  } catch {
    return true;
  }
}

export function saveShowArrows(store: Store, on: boolean): void {
  try {
    store.setItem(SHOW_ARROWS_KEY, on ? '1' : '0');
  } catch {
    // Trình duyệt chặn lưu: công tắc vẫn dùng được, chỉ không nhớ.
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
