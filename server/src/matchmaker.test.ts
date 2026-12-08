import { describe, expect, it } from 'vitest';
import { Matchmaker } from './matchmaker';

const player = (userId: string, rating: number) => ({ userId, name: userId, rating });
const ids = (pairs: ReturnType<Matchmaker['pair']>) => pairs.map(([a, b]) => [a.userId, b.userId]);

describe('Matchmaker', () => {
  it('ghép hai người trong khoảng 100 điểm', () => {
    const queue = new Matchmaker();
    queue.join(player('a', 1200), 0);
    queue.join(player('b', 1300), 0);
    expect(ids(queue.pair(0))).toEqual([['a', 'b']]);
    expect(queue.has('a')).toBe(false);
  });
  it('nới thêm 100 điểm mỗi 10 giây chờ', () => {
    const queue = new Matchmaker();
    queue.join(player('a', 1200), 0);
    queue.join(player('b', 1450), 0);
    expect(queue.pair(19_999)).toEqual([]);
    expect(ids(queue.pair(20_000))).toEqual([['a', 'b']]);
  });
  it('chọn người gần điểm nhất cho người chờ lâu nhất', () => {
    const queue = new Matchmaker();
    queue.join(player('a', 1200), 0);
    queue.join(player('b', 1290), 1);
    queue.join(player('c', 1210), 2);
    expect(ids(queue.pair(3))).toEqual([['a', 'c']]);
  });
  it('vào hàng hai lần không tự ghép với mình', () => {
    const queue = new Matchmaker();
    queue.join(player('a', 1200), 0);
    queue.join(player('a', 1200), 1);
    expect(queue.pair(2)).toEqual([]);
  });
  it('huỷ tìm trận', () => {
    const queue = new Matchmaker();
    queue.join(player('a', 1200), 0);
    queue.leave('a');
    queue.join(player('b', 1200), 0);
    expect(queue.pair(0)).toEqual([]);
  });
});
