import { describe, expect, it } from 'vitest';
import { loadMoves, saveMoves } from './storage';

function memory(initial?: string) {
  let value: string | null = initial ?? null;
  return { getItem: () => value, setItem: (_: string, next: string) => void (value = next) };
}

describe('storage', () => {
  it('lưu rồi đọc lại', () => {
    const store = memory();
    saveMoves(store, ['e4', 'e5']);
    expect(loadMoves(store)).toEqual(['e4', 'e5']);
  });
  it.each(['không phải json', '{"a":1}', '[1,2]', '["e4","e4"]'])('dữ liệu hỏng %s thì ván mới', (raw) => {
    expect(loadMoves(memory(raw))).toEqual([]);
  });
  it('không lỗi khi trình duyệt chặn lưu', () => {
    const blocked = {
      getItem: () => { throw new Error('blocked'); },
      setItem: () => { throw new Error('blocked'); },
    };
    expect(() => saveMoves(blocked, ['e4'])).not.toThrow();
    expect(loadMoves(blocked)).toEqual([]);
  });
});
