import { describe, expect, it } from 'vitest';
import { loadShowEval, saveShowEval } from './settings';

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
