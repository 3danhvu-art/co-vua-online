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
    const state = run({ type: 'search' }, playing);
    expect(state.searching).toBe(false);
    expect(state.game?.you).toBe('w');
  });
  it('nước đi trước của client bị thay bằng trạng thái server', () => {
    const state = run(playing, { type: 'optimistic', moves: ['e4'] }, playing);
    expect(state.game?.snapshot.moves).toEqual([]);
    expect(state.game?.optimistic).toBeNull();
  });
  it('mất kết nối khi đang tìm vẫn nhớ là đang tìm', () => {
    expect(run({ type: 'search' }, { type: 'connection', status: 'connecting' }).searching).toBe(true);
  });
  it('kết nối lại mà không còn ván thì báo ván đã kết thúc', () => {
    const state = run(playing, { type: 'ready', hasGame: false });
    expect(state.game).toBeNull();
    expect(state.notice).toBe('Ván đã kết thúc trong lúc bạn mất kết nối.');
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
