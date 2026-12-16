import type { AddressInfo } from 'node:net';
import type { Color, GameSnapshot } from 'shared';
import { io, type Socket } from 'socket.io-client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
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
    white.socket.emit('game:move', { gameId, from: 'e2', to: 'e4' });
    await until(() => black.last().game.moves.length === 1);
    black.socket.emit('game:move', { gameId, from: 'e7', to: 'e5' });
    await until(() => white.last().game.moves.length === 2);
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
  it('giữ Elo tới khi đã xác nhận và không áp dụng thông báo cũ', async () => {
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
    await until(() => finished.length === 1);
    expect(finished[0].engineReview?.status).toBe('pending');
    await settle();
    expect(white.events).not.toContain('rating:update');
    const rows = [
      {game_id:gameId, user_id:white.last().game.white.userId, rating_before:1200, rating_after:1184, settlement_version:2},
      {game_id:gameId, user_id:black.last().game.black.userId, rating_before:1200, rating_after:1216, settlement_version:2},
    ];
    await server.refreshSettlements(async () => rows);
    await server.refreshSettlements(async () => [{...rows[0], settlement_version:1,rating_after:1200}]);
    await server.refreshSettlements(async () => rows);
    await until(() => white.events.includes('rating:update'));
    await settle();
    expect(white.events.filter(event => event === 'rating:update')).toHaveLength(1);
    white.socket.emit('queue:join');
    black.socket.emit('queue:join');
    await until(() => white.last().game.id !== gameId);
    expect(white.last().game.white.rating).toBe(1184);
  });
});

describe('ván giao lưu', () => {
  it('chỉ ghép người cùng hàng giao lưu, ván không tính điểm', async () => {
    const a = await connect('an');
    const b = await connect('binh');
    const c = await connect('chi');
    a.socket.emit('queue:join', { mode: 'casual' });
    b.socket.emit('queue:join');
    await settle();
    expect(a.states).toEqual([]);
    c.socket.emit('queue:join', { mode: 'casual' });
    await until(() => a.states.length > 0 && c.states.length > 0);
    expect(b.states).toEqual([]);
    const game = a.last().game;
    expect(game.mode).toBe('casual');
    const loser = a.last().you === 'w' ? a : c;
    loser.socket.emit('game:move', { gameId: game.id, from: 'e2', to: 'e4' });
    const other = loser === a ? c : a;
    await until(() => other.last().game.moves.length === 1);
    other.socket.emit('game:move', { gameId: game.id, from: 'e7', to: 'e5' });
    await until(() => loser.last().game.moves.length === 2);
    loser.socket.emit('game:resign', game.id);
    await until(() => finished.length === 1);
    expect(finished[0]).toMatchObject({ mode: 'casual', rated: false, integrityReason: null });
  });

  it('bỏ qua dữ liệu hàng chờ sai dạng', async () => {
    const a = await connect('an');
    const b = await connect('binh');
    a.socket.emit('queue:join', { mode: 'blitz' });
    b.socket.emit('queue:join', { mode: 'casual', extra: 1 });
    await settle();
    expect(a.events).not.toContain('queue:status');
    expect(b.events).not.toContain('queue:status');
  });
});

describe('phòng riêng', () => {
  const options = { mode: 'casual', timeControl: { baseMinutes: 5, incrementSeconds: 3 }, color: 'b', style: 'classic' } as const;

  async function openRoom(token = 'an', room: object = options) {
    const host = await connect(token);
    const rooms: { code: string }[] = [];
    host.socket.on('room:created', (info) => rooms.push(info));
    host.socket.emit('room:create', room);
    await until(() => rooms.length === 1);
    return { host, room: rooms[0] };
  }

  it('mở phòng, người khác vào bằng mã (không phân biệt hoa thường) và nhận đúng thời gian, màu', async () => {
    const { host, room } = await openRoom();
    expect(room).toEqual({ ...options, code: expect.stringMatching(/^[A-Z2-9]{6}$/) });
    const guest = await connect('binh');
    guest.socket.emit('room:join', ` ${room.code.toLowerCase()} `);
    await until(() => host.states.length > 0 && guest.states.length > 0);
    expect(host.last().you).toBe('b');
    expect(guest.last().you).toBe('w');
    expect(host.last().game).toMatchObject({
      mode: 'casual',
      room: room.code,
      timeControl: { baseMinutes: 5, incrementSeconds: 3 },
      clock: { w: 5 * 60_000, b: 5 * 60_000 },
    });
  });

  it('phòng xếp hạng vẫn tính điểm', async () => {
    const { room } = await openRoom('an', { ...options, mode: 'ranked', color: 'w' });
    const guest = await connect('binh');
    guest.socket.emit('room:join', room.code);
    await until(() => guest.states.length > 0);
    expect(guest.last().game.mode).toBe('ranked');
    guest.socket.emit('game:resign', guest.last().game.id);
    await until(() => finished.length === 1);
    // Chưa đi nước nào nên ván bị huỷ, nhưng không bị ép thành ván giao lưu.
    expect(finished[0].mode).toBe('ranked');
  });

  it('báo lỗi khi mã không có, tự vào phòng mình, hoặc mã sai dạng', async () => {
    const { host, room } = await openRoom();
    const errors: string[] = [];
    host.socket.on('room:error', (reason) => errors.push(reason));
    host.socket.emit('room:join', room.code);
    const guest = await connect('binh');
    guest.socket.on('room:error', (reason) => errors.push(reason));
    guest.socket.emit('room:join', 'ZZZZZZ');
    guest.socket.emit('room:join', 'O0I1');
    await until(() => errors.length === 3);
    expect(errors).toEqual(['self', 'not_found', 'not_found']);
  });

  it('chưa nhận kiểu Weird, và bỏ qua tuỳ chọn sai', async () => {
    const host = await connect('an');
    const errors: string[] = [];
    host.socket.on('room:error', (reason) => errors.push(reason));
    host.socket.emit('room:create', { ...options, style: 'weird' });
    host.socket.emit('room:create', { ...options, timeControl: { baseMinutes: 7, incrementSeconds: 0 } });
    host.socket.emit('room:create', { ...options, color: 'x' });
    await settle();
    expect(errors).toEqual(['unsupported']);
    expect(host.events).not.toContain('room:created');
  });

  it('huỷ phòng, ngắt kết nối hoặc vào hàng chờ thì đóng phòng', async () => {
    const first = await openRoom('an');
    const closed: string[] = [];
    first.host.socket.on('room:closed', () => closed.push('cancel'));
    first.host.socket.emit('room:cancel');
    await until(() => closed.length === 1);

    const second = await openRoom('chi');
    second.host.socket.close();
    const third = await openRoom('dung');
    third.host.socket.on('room:closed', () => closed.push('queue'));
    third.host.socket.emit('queue:join', { mode: 'casual' });
    await until(() => closed.length === 2);

    const guest = await connect('binh');
    const errors: string[] = [];
    guest.socket.on('room:error', (reason) => errors.push(reason));
    for (const { room } of [first, second, third]) guest.socket.emit('room:join', room.code);
    await until(() => errors.length === 3);
    expect(errors).toEqual(['not_found', 'not_found', 'not_found']);
  });

  it('phòng không ai vào thì tự đóng sau 30 phút', async () => {
    const { host } = await openRoom();
    const closed: string[] = [];
    host.socket.on('room:closed', () => closed.push('ttl'));
    clock = 30 * 60_000;
    await until(() => closed.length === 1);
  });
});

it('waits for a single persistence acknowledgement before notifying either terminal socket', async () => {
  await server.close();
  let acknowledge!: () => void;
  const persist = vi.fn(async () => {
    await new Promise<void>(resolve => { acknowledge=resolve; });
  });
  server = createGameServer({
    authenticate: async token=>({userId:token,name:token,rating:1200}),
    now:()=>clock, random:()=>0, persistFinished:persist, tickMs:10,
    onFinished:game=>{ finished.push(game); }, queueEngineReviews:true,
  });
  await new Promise<void>(done=>server.httpServer.listen(0,'127.0.0.1',done));
  url=`http://127.0.0.1:${(server.httpServer.address() as AddressInfo).port}`;
  const {white,black,gameId}=await pairUp();
  white.socket.emit('game:move',{gameId,from:'e2',to:'e4'});
  await until(()=>black.last().game.moves.length===1);
  black.socket.emit('game:move',{gameId,from:'e7',to:'e5'});
  await until(()=>white.last().game.moves.length===2);
  white.socket.emit('game:resign',gameId);
  await until(()=>black.last().game.savingResult===true && persist.mock.calls.length===1);
  expect(white.last().game.result).toBeNull();
  expect(finished).toHaveLength(0);
  clock=15_000;
  const seen=black.states.length;
  black.socket.emit('queue:join');
  await until(()=>black.states.length>seen);
  expect(black.last().game.id).toBe(gameId);
  expect(black.last().game.savingResult).toBe(true);
  expect(black.last().game.moves).toEqual(['e4','e5']);
  expect(persist).toHaveBeenCalledTimes(1);
  acknowledge();
  await until(()=>white.last().game.result!==null&&black.last().game.result!==null);
  expect(white.last().game).toMatchObject({id:gameId,result:{winner:'b',reason:'resign'}});
  expect(white.states.filter(s=>s.game.result)).toHaveLength(1);
  expect(black.states.filter(s=>s.game.result)).toHaveLength(1);
  expect(finished).toHaveLength(1);
});

it('refuses durable online admission rather than claiming a final result when storage is unconfigured', async () => {
  await server.close();
  server=createGameServer({admitOnline:false,authenticate:async token=>({userId:token,name:token,rating:1200})});
  await new Promise<void>(done=>server.httpServer.listen(0,'127.0.0.1',done));
  url=`http://127.0.0.1:${(server.httpServer.address() as AddressInfo).port}`;
  await expect(connect('an')).rejects.toThrow('match persistence unavailable');
  expect((await fetch(url+'/health')).status).toBe(200);
});
