import type { GameSnapshot } from 'shared';
import { describe, expect, it } from 'vitest';
import { formatClock, initialState, type OnlineEvent, type OnlineState, reduce, resultText } from './state';

const game = (patch: Partial<GameSnapshot> = {}): GameSnapshot => ({
  id: 'g1',
  white: { userId: 'u1', name: 'An', rating: 1200 },
  black: { userId: 'u2', name: 'Bình', rating: 1200 },
  moves: [],
  clock: { w: 600_000, b: 600_000 },
  drawOffer: null,
  result: null,
  ...patch,
});
const run = (...events: OnlineEvent[]): OnlineState => events.reduce(reduce, initialState);
const playing: OnlineEvent = { type: 'game', game: game(), you: 'w', at: 0 };

describe('reduce', () => {
  it('có ván thì thôi tìm trận', () => {
    const state = run({ type: 'search', mode: 'ranked' }, playing);
    expect(state.searching).toBe(false);
    expect(state.game?.you).toBe('w');
  });
  it('nước đi trước của client bị thay bằng trạng thái server', () => {
    const state = run(playing, { type: 'optimistic', moves: ['e4'] }, playing);
    expect(state.game?.snapshot.moves).toEqual([]);
    expect(state.game?.optimistic).toBeNull();
  });
  it('mất kết nối khi đang tìm vẫn nhớ là đang tìm', () => {
    expect(run({ type: 'search', mode: 'ranked' }, { type: 'connection', status: 'connecting' }).searching).toBe(true);
  });
  it('kết nối lại mà không còn ván thì báo ván đã kết thúc', () => {
    const state = run(playing, { type: 'ready', hasGame: false });
    expect(state.game).toBeNull();
    expect(state.notice).toBe('gameEndedWhileDisconnected');
  });
  it('ván đã có kết quả thì giữ nguyên khi kết nối lại', () => {
    const done: OnlineEvent = { type: 'game', game: game({ result: { winner: 'w', reason: 'resign' } }), you: 'w', at: 0 };
    expect(run(done, { type: 'ready', hasGame: false }).game).not.toBeNull();
  });
  it('tab bị thay giữ thông báo dù sau đó bị ngắt', () => {
    const state = run({ type: 'connection', status: 'replaced' }, { type: 'connection', status: 'connecting' });
    expect(state.connection).toBe('replaced');
  });
  it('rời ván đã xong', () => {
    expect(run(playing, { type: 'leave' }).game).toBeNull();
  });
  it('nhớ hàng đang chờ là giao lưu hay xếp hạng', () => {
    expect(run({ type: 'search', mode: 'casual' }).searchMode).toBe('casual');
  });
});

describe('phòng riêng', () => {
  const room = { code: 'ABC234', mode: 'casual', timeControl: { baseMinutes: 5, incrementSeconds: 3 }, color: 'random', style: 'classic' } as const;
  it('mở phòng thì thôi tìm trận, có ván thì đóng phòng', () => {
    const open = run({ type: 'search', mode: 'ranked' }, { type: 'room-request' }, { type: 'room-created', room });
    expect(open.searching).toBe(false);
    expect(open.room).toEqual(room);
    expect(run({ type: 'room-created', room }, playing).room).toBeNull();
  });
  it('giữ lỗi phòng đến lần thử sau', () => {
    const failed = run({ type: 'room-error', reason: 'not_found' });
    expect(failed.roomError).toBe('not_found');
    expect(run({ type: 'room-error', reason: 'not_found' }, { type: 'room-request' }).roomError).toBeNull();
  });
  it('kết nối lại thì phòng cũ không còn', () => {
    expect(run({ type: 'room-created', room }, { type: 'ready', hasGame: false }).room).toBeNull();
  });
});

describe('hiển thị', () => {
  it('đồng hồ', () => {
    expect(formatClock(600_000)).toBe('10:00');
    expect(formatClock(59_001)).toBe('1:00');
    expect(formatClock(0)).toBe('0:00');
    expect(formatClock(-5)).toBe('0:00');
  });
  it('kết quả theo phía người chơi', () => {
    expect(resultText({ winner: 'w', reason: 'timeout' }, 'w')).toBe('Bạn thắng: hết giờ');
    expect(resultText({ winner: 'w', reason: 'resign' }, 'b')).toBe('Bạn thua: đầu hàng');
    expect(resultText({ winner: null, reason: 'agreement' }, 'b')).toBe('Hoà: hai bên đồng ý');
    expect(resultText({ winner: null, reason: 'aborted' }, 'b')).toBe('Ván bị huỷ, không tính điểm');
  });
});

describe('ready flag', () => {
  it('is false until session:ready and reset when the connection drops', () => {
    expect(initialState.ready).toBe(false);
    const ready = run({ type: 'connection', status: 'online' }, { type: 'ready', hasGame: false });
    expect(ready.ready).toBe(true);
    expect(reduce(ready, { type: 'connection', status: 'connecting' }).ready).toBe(false);
  });
});
