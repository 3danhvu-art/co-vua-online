import { describe, expect, it, vi } from 'vitest';
import { loadAnalysisDepth, loadShowEval, saveAnalysisDepth, saveShowEval } from './settings';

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
  it('quy đổi mức cũ về d16, chỉ lưu d14/d15/d16 làm độ sâu', () => {
    const store = memory();
    try {
      vi.stubGlobal('localStorage', store);
      for (const value of ['17', '20', '22', '24', '99', 'invalid']) {
        store.setItem('co-vua:basic-analysis-depth', value);
        expect(loadAnalysisDepth()).toBe(16);
      }
      saveAnalysisDepth(14);
      expect(loadAnalysisDepth()).toBe(14);
      vi.stubGlobal('localStorage', broken);
      expect(loadAnalysisDepth()).toBe(16);
      expect(() => saveAnalysisDepth(15)).not.toThrow();
    } finally {
      vi.unstubAllGlobals();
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
