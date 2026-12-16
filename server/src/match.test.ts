import { describe, expect, it } from 'vitest';
import { Match } from './match';

const white = { userId: 'u1', name: 'An', rating: 1200 };
const black = { userId: 'u2', name: 'Bình', rating: 1200 };
const MINUTE = 60_000;
const fresh = () => new Match('g1', white, black, 0);
/** Cả hai đã đi nước đầu ở thời điểm 0, đồng hồ trắng đang chạy. */
function started() {
  const match = fresh();
  match.move('w', { from: 'e2', to: 'e4' }, 0);
  match.move('b', { from: 'e7', to: 'e5' }, 0);
  return match;
}

describe('nước đi', () => {
  it('nhận nước đúng lượt, từ chối sai lượt và sai luật', () => {
    const match = fresh();
    expect(match.move('b', { from: 'e7', to: 'e5' }, 0)).toBe(false);
    expect(match.move('w', { from: 'e2', to: 'e5' }, 0)).toBe(false);
    expect(match.move('w', { from: 'e2', to: 'e4' }, 0)).toBe(true);
    expect(match.snapshot(0).moves).toEqual(['e4']);
  });
  it('chiếu hết thì kết thúc và không nhận thêm lệnh', () => {
    const match = fresh();
    match.move('w', { from: 'f2', to: 'f3' }, 0);
    match.move('b', { from: 'e7', to: 'e5' }, 0);
    match.move('w', { from: 'g2', to: 'g4' }, 0);
    match.move('b', { from: 'd8', to: 'h4' }, 0);
    expect(match.result).toEqual({ winner: 'b', reason: 'checkmate' });
    match.resign('b', 0);
    expect(match.result).toEqual({ winner: 'b', reason: 'checkmate' });
  });
  it('xử hòa lần lặp thứ ba dù lần đầu Tốt bị ghim khi bắt qua đường', () => {
    const match = new Match('g1', white, black, 0, '4r1k1/3p4/8/4P3/8/8/8/4K3 b - - 0 1');
    expect(match.move('b', { from: 'd7', to: 'd5' }, 0)).toBe(true);
    expect(match.move('w', { from: 'e5', to: 'd6' }, 0)).toBe(false);
    for (let i = 0; i < 2; i++) {
      expect(match.result).toBeNull();
      expect(match.move('w', { from: 'e1', to: 'f1' }, 0)).toBe(true);
      expect(match.move('b', { from: 'g8', to: 'h7' }, 0)).toBe(true);
      expect(match.move('w', { from: 'f1', to: 'e1' }, 0)).toBe(true);
      expect(match.move('b', { from: 'h7', to: 'g8' }, 0)).toBe(true);
    }
    expect(match.result).toEqual({ winner: null, reason: 'threefold' });
    expect(match.move('w', { from: 'e1', to: 'f1' }, 0)).toBe(false);
  });
});

describe('đồng hồ', () => {
  it('không chạy trước khi cả hai đi nước đầu', () => {
    const match = fresh();
    match.move('w', { from: 'e2', to: 'e4' }, 20_000);
    expect(match.snapshot(40_000).clock).toEqual({ w: 10 * MINUTE, b: 10 * MINUTE });
  });
  it('trừ giờ bên đang đến lượt', () => {
    const match = started();
    expect(match.snapshot(5_000).clock.w).toBe(10 * MINUTE - 5_000);
    match.move('w', { from: 'g1', to: 'f3' }, 7_000);
    expect(match.snapshot(10_000).clock).toEqual({ w: 10 * MINUTE - 7_000, b: 10 * MINUTE - 3_000 });
  });
  it('nước đi đến sau khi hết giờ bị từ chối', () => {
    const match = started();
    expect(match.move('w', { from: 'g1', to: 'f3' }, 10 * MINUTE)).toBe(false);
    expect(match.result).toEqual({ winner: 'b', reason: 'timeout' });
    expect(match.snapshot(11 * MINUTE).clock.w).toBe(0);
  });
  it('hết giờ nhưng đối thủ không đủ quân thì hoà', () => {
    const match = new Match('g1', white, black, 0, '4k3/8/8/8/8/8/4P3/4K3 w - - 0 1');
    match.move('w', { from: 'e2', to: 'e3' }, 0);
    match.move('b', { from: 'e8', to: 'd7' }, 0);
    match.tick(10 * MINUTE);
    expect(match.result).toEqual({ winner: null, reason: 'insufficient' });
  });
  it('hết giờ khi các nhánh hợp lệ đều mất quân chiếu hết thì hoà', () => {
    const match = new Match('g1', white, black, 0, '6r1/8/8/8/8/5kB1/7P/7K w - - 0 1');
    expect(match.move('w', { from: 'g3', to: 'f2' }, 0)).toBe(true);
    expect(match.move('b', { from: 'g8', to: 'g1' }, 0)).toBe(true);
    expect(match.tick(10 * MINUTE)).toBe(true);
    expect(match.result).toEqual({ winner: null, reason: 'insufficient' });
    expect(match.snapshot(10 * MINUTE).clock.w).toBe(0);
  });
  it('thắng hết giờ bằng Mã nếu quân bên hết giờ có thể tạo thế tự nhốt', () => {
    const match = new Match('g1', white, black, 0, '8/8/8/8/8/7n/P5KP/4k3 w - - 0 1');
    expect(match.move('w', { from: 'g2', to: 'h1' }, 0)).toBe(true);
    expect(match.move('b', { from: 'e1', to: 'f1' }, 0)).toBe(true);
    expect(match.tick(10 * MINUTE)).toBe(true);
    expect(match.result).toEqual({ winner: 'b', reason: 'timeout' });
  });
  it('xử hòa khi Đen hết giờ và hai Tượng đứng hai bên hàng Tốt khóa kín', () => {
    const match = new Match('g1', white, black, 0, '1b5k/8/8/p1p1p1p1/P1P1P1P1/8/8/KB6 b - - 0 1');
    expect(match.move('b', { from: 'b8', to: 'c7' }, 0)).toBe(true);
    expect(match.move('w', { from: 'b1', to: 'a2' }, 0)).toBe(true);
    expect(match.tick(10 * MINUTE - 1)).toBe(false);
    expect(match.move('b', { from: 'h8', to: 'h7' }, 10 * MINUTE)).toBe(false);
    expect(match.result).toEqual({ winner: null, reason: 'insufficient' });
    expect(match.snapshot(10 * MINUTE).clock.b).toBe(0);
  });
  it('huỷ ván nếu không đi nước đầu trong 30 giây', () => {
    const match = fresh();
    expect(match.tick(29_999)).toBe(false);
    expect(match.tick(30_000)).toBe(true);
    expect(match.result).toEqual({ winner: null, reason: 'aborted' });
  });
  it('bên đen cũng có 30 giây tính từ nước của trắng', () => {
    const match = fresh();
    match.move('w', { from: 'e2', to: 'e4' }, 25_000);
    expect(match.tick(54_999)).toBe(false);
    expect(match.tick(55_000)).toBe(true);
  });
});

describe('đầu hàng và xin hoà', () => {
  it('đầu hàng', () => {
    const match = started();
    match.resign('w', 1);
    expect(match.result).toEqual({ winner: 'b', reason: 'resign' });
  });
  it('đầu hàng trước nước đầu thì huỷ ván', () => {
    const match = fresh();
    match.resign('w', 1);
    expect(match.result).toEqual({ winner: null, reason: 'aborted' });
  });
  it('đối thủ gửi xin hoà lại là đồng ý', () => {
    const match = started();
    match.offerDraw('w', 1);
    match.offerDraw('w', 1);
    expect(match.result).toBeNull();
    match.offerDraw('b', 2);
    expect(match.result).toEqual({ winner: null, reason: 'agreement' });
  });
  it('đi tiếp hoặc từ chối thì lời xin hoà mất', () => {
    const match = started();
    match.offerDraw('b', 1);
    match.move('w', { from: 'g1', to: 'f3' }, 2);
    expect(match.snapshot(2).drawOffer).toBeNull();
    match.offerDraw('w', 3);
    match.declineDraw('w', 3);
    expect(match.snapshot(3).drawOffer).toBe('w');
    match.declineDraw('b', 3);
    expect(match.snapshot(3).drawOffer).toBeNull();
  });
});

describe('mất kết nối', () => {
  it('quá 60 giây thì thua', () => {
    const match = started();
    match.disconnect('b', 1_000);
    expect(match.tick(60_999)).toBe(false);
    expect(match.tick(61_000)).toBe(true);
    expect(match.result).toEqual({ winner: 'w', reason: 'abandon' });
  });
  it('quay lại kịp thì chơi tiếp', () => {
    const match = started();
    match.disconnect('b', 1_000);
    match.reconnect('b', 30_000);
    expect(match.tick(90_000)).toBe(false);
  });
  it('quay lại muộn vẫn thua dù server chưa kịp kiểm tra', () => {
    const match = started();
    match.disconnect('b', 0);
    match.reconnect('b', 70_000);
    expect(match.result).toEqual({ winner: 'w', reason: 'abandon' });
  });
  it('mốc nào đến trước thì tính mốc đó', () => {
    const match = started();
    match.disconnect('b', 10 * MINUTE - 1_000); // trắng hết giờ trước hạn của đen
    match.tick(20 * MINUTE);
    expect(match.result).toEqual({ winner: 'b', reason: 'timeout' });
  });
});

describe('thời gian tuỳ chọn', () => {
  it('mặc định 10 phút, ván xếp hạng, không có mã phòng', () => {
    const snapshot = fresh().snapshot(0);
    expect(snapshot.timeControl).toEqual({ baseMinutes: 10, incrementSeconds: 0 });
    expect(snapshot.mode).toBe('ranked');
    expect(snapshot.room).toBeUndefined();
  });
  it('dùng thời gian của phòng và cộng giờ sau mỗi nước từ khi đồng hồ chạy', () => {
    const match = new Match('g1', white, black, 0, undefined, {
      timeControl: { baseMinutes: 3, incrementSeconds: 2 },
      mode: 'casual',
      room: 'ABC234',
    });
    match.move('w', { from: 'e2', to: 'e4' }, 0);
    match.move('b', { from: 'e7', to: 'e5' }, 0);
    expect(match.snapshot(0).clock).toEqual({ w: 3 * MINUTE, b: 3 * MINUTE });
    match.move('w', { from: 'g1', to: 'f3' }, 5_000);
    const snapshot = match.snapshot(5_000);
    expect(snapshot.clock.w).toBe(3 * MINUTE - 5_000 + 2_000);
    expect(snapshot).toMatchObject({ mode: 'casual', room: 'ABC234', timeControl: { baseMinutes: 3, incrementSeconds: 2 } });
  });
  it('hết giờ theo thời gian của phòng', () => {
    const match = new Match('g1', white, black, 0, undefined, { timeControl: { baseMinutes: 1, incrementSeconds: 0 } });
    match.move('w', { from: 'e2', to: 'e4' }, 0);
    match.move('b', { from: 'e7', to: 'e5' }, 0);
    expect(match.tick(MINUTE)).toBe(true);
    expect(match.result).toEqual({ winner: 'b', reason: 'timeout' });
  });
});
