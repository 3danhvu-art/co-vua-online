import { describe, expect, it, vi } from 'vitest';
import { isConstrained, loadAnalysisDepth, loadShowEval, saveAnalysisDepth, saveShowEval } from './settings';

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
  it('dùng trần tự động 19 cho mức cũ, có thể lưu mức cố định 18', () => {
    const store = memory();
    try {
      vi.stubGlobal('localStorage', store);
      for (const value of ['14', '15', '16', '17', '20', '22', '24', '99', 'invalid']) {
        store.setItem('co-vua:basic-analysis-depth', value);
        expect(loadAnalysisDepth()).toBe(19);
      }
      saveAnalysisDepth(18);
      expect(loadAnalysisDepth()).toBe(18);
      vi.stubGlobal('localStorage', broken);
      expect(loadAnalysisDepth()).toBe(19);
      expect(() => saveAnalysisDepth(19)).not.toThrow();
    } finally {
      vi.unstubAllGlobals();
    }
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
