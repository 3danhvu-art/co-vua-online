import type { AddressInfo } from 'node:net';
import type { Color, GameSnapshot } from 'shared';
import { io, type Socket } from 'socket.io-client';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createGameServer } from './app';

let server: ReturnType<typeof createGameServer>;
let url: string;
let clock = 0;
let finished: GameSnapshot[] = [];
const clients: Socket[] = [];

beforeEach(async () => {
  clock = 0;
  finished = [];
  server = createGameServer({
    // Đăng nhập giả chỉ dùng trong test: token chính là tên người chơi.
    authenticate: async (token) => (token === 'bad' ? null : { userId: token, name: token, rating: 1200 }),
    now: () => clock,
    random: () => 0,
    onFinished: (game) => void finished.push(game),
    tickMs: 10,
  });
  await new Promise<void>((done) => server.httpServer.listen(0, done));
  url = `http://localhost:${(server.httpServer.address() as AddressInfo).port}`;
});

afterEach(async () => {
  for (const client of clients.splice(0)) client.close();
  await server.close();
});

type State = { game: GameSnapshot; you: Color };

async function connect(token: string) {
  const socket = io(url, { auth: { token }, transports: ['websocket'], reconnection: false });
  clients.push(socket);
  const states: State[] = [];
  const events: string[] = [];
  socket.on('game:state', (game, you) => states.push({ game, you }));
  socket.onAny((event) => events.push(event));
  await new Promise<void>((done, fail) => {
    socket.on('connect', () => done());
    socket.on('connect_error', fail);
  });
  return { socket, states, events, last: () => states.at(-1)! };
}

const until = async (check: () => boolean) => {
  for (let i = 0; i < 200 && !check(); i++) await new Promise((done) => setTimeout(done, 5));
  expect(check()).toBe(true);
};
const settle = () => new Promise((done) => setTimeout(done, 60));

async function pairUp() {
  const a = await connect('an');
  const b = await connect('binh');
  a.socket.emit('queue:join');
  b.socket.emit('queue:join');
  await until(() => a.states.length > 0 && b.states.length > 0);
  const [white, black] = a.last().you === 'w' ? [a, b] : [b, a];
  return { white, black, gameId: a.last().game.id };
}

describe('game server', () => {
  it('từ chối token sai', async () => {
    await expect(connect('bad')).rejects.toThrow('unauthorized');
  });

  it('ghép trận và đồng bộ nước đi cho cả hai', async () => {
    const { white, black, gameId } = await pairUp();
    expect(black.last().you).toBe('b');
    white.socket.emit('game:move', { gameId, from: 'e2', to: 'e4' });
    await until(() => black.last().game.moves.length === 1);
    expect(white.last().game.moves).toEqual(['e4']);
  });

  it('bỏ qua dữ liệu sai dạng, sai lượt và người ngoài ván', async () => {
    const { white, black, gameId } = await pairUp();
    const stranger = await connect('cuong');
    const raw = white.socket as unknown as { emit: (event: string, ...args: unknown[]) => void };
    for (const junk of [undefined, null, 5, 'x', {}, { gameId, from: 1, to: {} }, { gameId, from: 'z9', to: 'e4' }]) {
      raw.emit('game:move', junk);
    }
    raw.emit('game:resign', { toString: null });
    black.socket.emit('game:move', { gameId, from: 'e7', to: 'e5' });
    stranger.socket.emit('game:move', { gameId, from: 'e2', to: 'e4' });
    stranger.socket.emit('game:resign', gameId);
    await settle();
    expect(white.last().game).toMatchObject({ moves: [], result: null });
    white.socket.emit('game:move', { gameId, from: 'd2', to: 'd4' });
    await until(() => black.last().game.moves.length === 1);
  });

  it('đang có ván thì "Tìm trận" chỉ gửi lại ván đó', async () => {
    const { white, gameId } = await pairUp();
    const count = white.states.length;
    white.socket.emit('queue:join');
    await until(() => white.states.length > count);
    expect(white.last().game.id).toBe(gameId);
  });

  it('kết nối mới thay kết nối cũ, không bị tính mất kết nối', async () => {
    const { white, black, gameId } = await pairUp();
    white.socket.emit('game:move', { gameId, from: 'e2', to: 'e4' });
    await until(() => black.last().game.moves.length === 1);
    black.socket.emit('game:move', { gameId, from: 'e7', to: 'e5' });
    await until(() => white.last().game.moves.length === 2);
    const second = await connect(white.last().game.white.userId);
    await until(() => white.events.includes('session:replaced') && second.states.length > 0);
    await until(() => !white.socket.connected);
    expect(second.last().game.id).toBe(gameId);
    clock = 61_000;
    await settle();
    expect(finished).toEqual([]);
    second.socket.emit('game:move', { gameId, from: 'g1', to: 'f3' });
    await until(() => second.last().game.moves.length === 3);
  });

  it('mất kết nối quá lâu thì đối thủ thắng, ván được báo một lần', async () => {
    const { white, black, gameId } = await pairUp();
    white.socket.emit('game:move', { gameId, from: 'e2', to: 'e4' });
    await until(() => black.last().game.moves.length === 1);
    black.socket.emit('game:move', { gameId, from: 'e7', to: 'e5' });
    await until(() => white.last().game.moves.length === 2);
    black.socket.close();
    await settle();
    clock = 61_000;
    await until(() => white.last().game.result !== null);
    expect(white.last().game.result).toEqual({ winner: 'w', reason: 'abandon' });
    await settle();
    expect(finished).toHaveLength(1);
  });

  it('xong ván thì tìm được trận mới', async () => {
    const { white, black, gameId } = await pairUp();
    white.socket.emit('game:resign', gameId);
    await until(() => black.last().game.result !== null);
    white.socket.emit('queue:join');
    black.socket.emit('queue:join');
    await until(() => white.last().game.id !== gameId);
  });

  it('rời hàng chờ khi ngắt kết nối', async () => {
    const a = await connect('an');
    a.socket.emit('queue:join');
    await settle();
    a.socket.close();
    await settle();
    const b = await connect('binh');
    b.socket.emit('queue:join');
    await settle();
    expect(b.states).toHaveLength(0);
  });
});

describe('session:ready', () => {
  it('báo có hay không còn ván đang chơi', async () => {
    const readies: boolean[] = [];
    const open = async (token: string) => {
      const socket = io(url, { auth: { token }, transports: ['websocket'], reconnection: false });
      clients.push(socket);
      socket.on('session:ready', (hasGame) => readies.push(hasGame));
      await until(() => socket.connected);
      return socket;
    };
    await open('dung');
    await until(() => readies.length === 1);
    const { white } = await pairUp();
    await open(white.last().game.white.userId);
    await until(() => readies.length === 2);
    expect(readies).toEqual([false, true]);
  });
});

describe('rating:update', () => {
  it('gửi điểm mới sau khi lưu và dùng cho ván sau', async () => {
    await server.close();
    server = createGameServer({
      authenticate: async (token) => ({ userId: token, name: token, rating: 1200 }),
      random: () => 0,
      onFinished: async () => ({ w: { before: 1200, after: 1184 }, b: { before: 1200, after: 1216 } }),
      tickMs: 10,
    });
    await new Promise<void>((done) => server.httpServer.listen(0, done));
    url = `http://localhost:${(server.httpServer.address() as AddressInfo).port}`;
    const { white, black, gameId } = await pairUp();
    const updates: unknown[] = [];
    white.socket.on('rating:update', (...args) => updates.push(args));
    white.socket.emit('game:resign', gameId);
    white.socket.emit('game:move', { gameId, from: 'e2', to: 'e4' });
    await until(() => updates.length === 1);
    expect(updates[0]).toEqual([gameId, { before: 1200, after: 1184 }]);
    white.socket.emit('queue:join');
    black.socket.emit('queue:join');
    // Chênh 32 điểm vẫn trong khoảng ghép ±100.
    await until(() => white.last().game.id !== gameId);
    expect(white.last().game.white.rating + white.last().game.black.rating).toBe(2400);
    expect(white.last().game.white.rating).not.toBe(1200);
  });
});

describe('kiểm tra sức khoẻ', () => {
  it('GET /health trả 200, đường dẫn khác trả 404', async () => {
    expect((await fetch(`${url}/health`)).status).toBe(200);
    expect((await fetch(`${url}/khong-co`)).status).toBe(404);
  });
});

describe('engine review sau khi lưu ván', () => {
  it('lưu trạng thái pending cùng ván và phát Elo trước bước chấm', async () => {
    await server.close();
    server = createGameServer({
      authenticate: async (token) => ({ userId: token, name: token, rating: 1200 }),
      random: () => 0,
      onFinished: async (game) => {
        finished.push(game);
        return { w: { before: 1200, after: 1184 }, b: { before: 1200, after: 1216 } };
      },
      queueEngineReviews: true,
    });
    await new Promise<void>((done) => server.httpServer.listen(0, done));
    url = `http://localhost:${(server.httpServer.address() as AddressInfo).port}`;
    const { white, black, gameId } = await pairUp();
    white.socket.emit('game:move', { gameId, from: 'e2', to: 'e4' });
    await until(() => black.last().game.moves.length === 1);
    black.socket.emit('game:move', { gameId, from: 'e7', to: 'e5' });
    await until(() => white.last().game.moves.length === 2);
    white.socket.emit('game:resign', gameId);
    await until(() => white.events.includes('rating:update'));
    expect(finished).toHaveLength(1);
    expect(finished[0].engineReview?.status).toBe('pending');
  });
});
