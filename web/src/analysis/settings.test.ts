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
  it('mặc định độ sâu 20 khi cài đặt đã cũ, không hợp lệ hoặc không thể đọc', () => {
    const store = memory();
    try {
      vi.stubGlobal('localStorage', store);
      for (const value of ['14', '19', '99', 'invalid']) {
        store.setItem('co-vua:basic-analysis-depth', value);
        expect(loadAnalysisDepth()).toBe(20);
      }
      saveAnalysisDepth(24);
      expect(loadAnalysisDepth()).toBe(24);
      vi.stubGlobal('localStorage', broken);
      expect(loadAnalysisDepth()).toBe(20);
      expect(() => saveAnalysisDepth(22)).not.toThrow();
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
