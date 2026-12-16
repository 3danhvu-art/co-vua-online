import { describe, expect, it } from 'vitest';
import { normalizeRoomCode, validTimeControl } from './protocol';

describe('mã phòng', () => {
  it('bỏ khoảng trắng, đổi chữ hoa và chỉ nhận ký tự không dễ nhầm', () => {
    expect(normalizeRoomCode(' ab3k9q ')).toBe('AB3K9Q');
    expect(normalizeRoomCode('ABC0EF')).toBeNull();
    expect(normalizeRoomCode('ABCDE')).toBeNull();
    expect(normalizeRoomCode(123456)).toBeNull();
  });
});

describe('thời gian', () => {
  it('chỉ nhận các mức có sẵn', () => {
    expect(validTimeControl({ baseMinutes: 3, incrementSeconds: 2 })).toBe(true);
    expect(validTimeControl({ baseMinutes: 7, incrementSeconds: 0 })).toBe(false);
    expect(validTimeControl({ baseMinutes: 3, incrementSeconds: 4 })).toBe(false);
    expect(validTimeControl({ baseMinutes: 3, incrementSeconds: 2, x: 1 })).toBe(false);
    expect(validTimeControl(null)).toBe(false);
  });
});
