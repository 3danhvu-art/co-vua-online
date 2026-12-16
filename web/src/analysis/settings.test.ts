import { describe, expect, it, vi } from 'vitest';
import {
  analysisDepthLabel, isConstrained, loadAnalysisDepth, loadShowArrows, loadShowEval, saveAnalysisDepth, saveShowArrows, saveShowEval,
} from './settings';

const memory = () => {
  const data = new Map<string, string>();
  return { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v) };
};
const broken = {
  getItem: () => {
    throw new Error('blocked');
  },
  setItem: () => {
    throw new Error('blocked');
  },
};

describe('settings', () => {
  it('chọn được 14, 16, 18 hoặc 18–19; mức cũ ngoài 18 về 18–19', () => {
    const store = memory();
    try {
      vi.stubGlobal('localStorage', store);
      expect(loadAnalysisDepth()).toBe(19);
      for (const value of ['14', '15', '16', '17', '20', '22', '24', '99', 'invalid']) {
        store.setItem('co-vua:basic-analysis-depth', value);
        expect(loadAnalysisDepth()).toBe(19);
      }
      store.setItem('co-vua:basic-analysis-depth', '18');
      expect(loadAnalysisDepth()).toBe(18);
      for (const depth of [14, 16, 18, 19] as const) {
        saveAnalysisDepth(depth);
        expect(loadAnalysisDepth()).toBe(depth);
      }
      expect(analysisDepthLabel(19)).toBe('18–19');
      expect(analysisDepthLabel(14)).toBe('14');
      vi.stubGlobal('localStorage', broken);
      expect(loadAnalysisDepth()).toBe(19);
      expect(() => saveAnalysisDepth(19)).not.toThrow();
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('mũi tên gợi ý mặc định bật, tắt được và nhớ', () => {
    const store = memory();
    expect(loadShowArrows(store)).toBe(true);
    saveShowArrows(store, false);
    expect(loadShowArrows(store)).toBe(false);
    expect(loadShowArrows(broken)).toBe(true);
    expect(() => saveShowArrows(broken, false)).not.toThrow();
  });

  it('chỉ tăng thêm một mức trong thế ít lựa chọn, bỏ qua nước bắt buộc', () => {
    for (const checked of [true, false]) {
      const counts = [0, 1, 2, 3, 4, 5, 6, 7].filter((n) => isConstrained(n, checked));
      expect(counts).toEqual(checked ? [2, 3, 4, 5] : [2, 3]);
    }
  });

  it('mặc định tắt; lưu rồi đọc lại', () => {
    const store = memory();
    expect(loadShowEval(store)).toBe(false);
    saveShowEval(store, true);
    expect(store.getItem('co-vua:hien-danh-gia')).toBe('1');
    expect(loadShowEval(store)).toBe(true);
    saveShowEval(store, false);
    expect(loadShowEval(store)).toBe(false);
  });
  it('localStorage lỗi thì không ném', () => {
    expect(loadShowEval(broken)).toBe(false);
    expect(() => saveShowEval(broken, true)).not.toThrow();
  });
});
