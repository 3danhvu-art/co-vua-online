import type { AddressInfo } from 'node:net';
import type { Color, GameSnapshot } from 'shared';
import { io, type Socket } from 'socket.io-client';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createGameServer } from './app';

type Snapshot = GameSnapshot & { revision: number };
type Receipt = { gameId: string; actionId: string } & (
  | { ok: true; revision: number }
  | { ok: false; revision: number | null; reason: string }
);
type Sync = { gameId: string } & (
  | { ok: true; snapshot: Snapshot; you: Color; action: Receipt | null }
  | { ok: false; reason: string }
);

let server: ReturnType<typeof createGameServer>;
let url: string;
let now: number;
let finished: GameSnapshot[];
const clients: Socket[] = [];

beforeEach(async () => {
  now = 0;
  finished = [];
  server = createGameServer({
    authenticate: async (token) => ({ userId: token, name: token, rating: 1200 }),
    now: () => now,
    random: () => 0,
    onFinished: (game) => void finished.push(game),
    tickMs: 10,
  });
  await new Promise<void>((resolve) => server.httpServer.listen(0, '127.0.0.1', resolve));
  url = `http://127.0.0.1:${(server.httpServer.address() as AddressInfo).port}`;
});

afterEach(async () => {
  for (const socket of clients.splice(0)) socket.disconnect();
  await server.close();
});

async function connect(token: string, resumeGameId?: string) {
  const socket = io(url, { auth: { token, resumeGameId }, transports: ['websocket'], reconnection: false });
  clients.push(socket);
  const states: { snapshot: Snapshot; you: Color }[] = [];
  const ready: boolean[] = [];
  socket.on('game:state', (snapshot, you) => states.push({ snapshot, you }));
  socket.on('session:ready', (hasGame) => ready.push(hasGame));
  await expect.poll(() => ready.length, { timeout: 3_000 }).toBe(1);
  return { token, socket, states, ready, get snapshot() { return states.at(-1)!.snapshot; } };
}

const action = (socket: Socket, request: unknown): Promise<Receipt> =>
  socket.timeout(2_000).emitWithAck('game:action', request);
const sync = (socket: Socket, gameId: string, actionId?: string): Promise<Sync> =>
  socket.timeout(2_000).emitWithAck('game:sync', { gameId, actionId });

async function pair() {
  const white = await connect('white');
  const black = await connect('black');
  const waiting = new Promise<void>((resolve) => white.socket.once('queue:status', () => resolve()));
  white.socket.emit('queue:join');
  await waiting;
  black.socket.emit('queue:join');
  await expect.poll(() => white.states.at(-1)?.you).toBe('w');
  await expect.poll(() => black.states.at(-1)?.you).toBe('b');
  return { white, black, gameId: white.snapshot.id };
}

describe('Basic Online action receipts and resynchronization', () => {
  it('keeps legacy moves working; retries a newer-client move without broadcasting or debiting the clock twice', async () => {
    const { white, black, gameId } = await pair();
    expect(white.snapshot.revision).toBe(0);
    white.socket.emit('game:move', { gameId, from: 'e2', to: 'e4' });
    await expect.poll(() => black.snapshot.moves).toEqual(['e4']);
    now = 125;
    black.socket.emit('game:move', { gameId, from: 'e7', to: 'e5' });
    await expect.poll(() => white.snapshot.moves).toEqual(['e4', 'e5']);
    now = 1_125;
    const third = { gameId, actionId: 'move-third', expectedRevision: white.snapshot.revision, from: 'g1', to: 'f3' };
    const firstReceipt = await action(white.socket, third);
    expect(firstReceipt).toEqual({ gameId, actionId: 'move-third', ok: true, revision: third.expectedRevision + 1 });
    await expect.poll(() => black.snapshot.moves).toEqual(['e4', 'e5', 'Nf3']);
    expect(black.snapshot.clock.w).toBe(599_000);

    now = 1_625;
    const fourth = { gameId, actionId: 'move-third', expectedRevision: black.snapshot.revision, from: 'b8', to: 'c6' };
    expect(await action(black.socket, fourth)).toMatchObject({ ok: true, revision: fourth.expectedRevision + 1 });
    await expect.poll(() => white.snapshot.moves).toEqual(['e4', 'e5', 'Nf3', 'Nc6']);
    const broadcastCounts = [white.states.length, black.states.length];
    now = 2_125;
    expect(await action(white.socket, third)).toEqual(firstReceipt);
    expect(await action(white.socket, { ...third, to: 'h3' })).toMatchObject({ ok: false, reason: 'action_conflict' });
    expect(await sync(white.socket, gameId, third.actionId)).toMatchObject({
      gameId, ok: true, you: 'w', action: firstReceipt,
      snapshot: { revision: fourth.expectedRevision + 1, moves: ['e4', 'e5', 'Nf3', 'Nc6'], clock: { w: 598_500, b: 599_500 } },
    });
    expect([white.states.length, black.states.length]).toEqual(broadcastCounts);
  });

  it('replays rejects even after a later revision and keeps sync restricted to the requested game and player', async () => {
    const { white, black, gameId } = await pair();
    const stranger = await connect('stranger');
    const move = { gameId, actionId: 'illegal', expectedRevision: white.snapshot.revision, from: 'e2', to: 'e5' };
    const rejected = await action(white.socket, move);
    expect(rejected).toEqual({ gameId, actionId: 'illegal', ok: false, reason: 'illegal_move', revision: 0 });
    expect(await action(white.socket, { ...move, from: 'z9', actionId: 'bad-square' })).toMatchObject({ ok: false, reason: 'invalid_request' });
    expect(await action(stranger.socket, { ...move, to: 'e4' })).toMatchObject({ ok: false, reason: 'not_found' });
    expect(await sync(stranger.socket, gameId, move.actionId)).toEqual({ gameId, ok: false, reason: 'not_found' });
    expect(await sync(white.socket, 'wrong-game', move.actionId)).toEqual({ gameId: 'wrong-game', ok: false, reason: 'not_found' });
    expect(await sync(black.socket, gameId, move.actionId)).toMatchObject({ ok: true, you: 'b', action: null });
    expect(await action(white.socket, { ...move, actionId: 'fresh', to: 'e4' })).toMatchObject({ ok: true, revision: 1 });
    expect(await action(white.socket, move)).toEqual(rejected);
    expect(await action(black.socket, { ...move, actionId: 'stale', from: 'e7', to: 'e5' })).toMatchObject({ ok: false, reason: 'stale_revision', revision: 1 });
    expect(await sync(black.socket, gameId, 'unknown-action')).toMatchObject({ ok: true, action: null, snapshot: { moves: ['e4'], revision: 1 } });
  });

  it('does not reject a legal in-flight move on the same board after an opponent draw offer', async () => {
    const { white, black, gameId } = await pair();
    const move = { gameId, actionId: 'move-before-offer', expectedRevision: white.snapshot.revision, from: 'e2', to: 'e4' };
    black.socket.emit('game:draw-offer', gameId);
    await expect.poll(() => white.snapshot).toMatchObject({ moves: [], revision: 1, drawOffer: 'b' });
    expect(await action(white.socket, move)).toEqual({ gameId, actionId: move.actionId, ok: true, revision: 2 });
    await expect.poll(() => black.snapshot).toMatchObject({ moves: ['e4'], revision: 2, drawOffer: null });
    expect(await action(black.socket, { ...move, actionId: 'stale-after-ply', from: 'e7', to: 'e5' }))
      .toMatchObject({ ok: false, reason: 'stale_revision', revision: 2 });
  });

  it('reloads a terminal board and its original receipt after the submitting client ignores the final ACK', async () => {
    const { white, black, gameId } = await pair();
    for (const [sender, opponent, from, to, san] of [
      [white, black, 'f2', 'f3', 'f3'],
      [black, white, 'e7', 'e5', 'e5'],
      [white, black, 'g2', 'g4', 'g4'],
    ] as const) {
      sender.socket.emit('game:move', { gameId, from, to });
      await expect.poll(() => opponent.snapshot.moves.at(-1)).toBe(san);
      await expect.poll(() => sender.snapshot.moves.at(-1)).toBe(san);
    }
    const final = { gameId, actionId: 'last-action', expectedRevision: black.snapshot.revision, from: 'd8', to: 'h4' };
    // The socket sends this move, but the application does not consume its ACK (e.g. the tab is closing).
    black.socket.emit('game:action', final, () => {});
    await expect.poll(() => white.snapshot.result).toEqual({ winner: 'b', reason: 'checkmate' });
    black.socket.disconnect();

    const reopened = await connect(black.token, gameId);
    expect(reopened.ready).toEqual([true]);
    await expect.poll(() => reopened.states.at(-1)?.snapshot.result).toEqual({ winner: 'b', reason: 'checkmate' });
    const terminal = { gameId, actionId: final.actionId, ok: true, revision: final.expectedRevision + 1 };
    expect(await sync(reopened.socket, gameId, final.actionId)).toMatchObject({
      gameId, ok: true, you: 'b', action: terminal,
      snapshot: { id: gameId, moves: ['f3', 'e5', 'g4', 'Qh4#'], result: { winner: 'b', reason: 'checkmate' } },
    });
    expect(await action(reopened.socket, final)).toEqual(terminal);
    expect(await connect('outsider', gameId)).toMatchObject({ ready: [false], states: [] });
    expect(finished.map(({ id }) => id)).toEqual([gameId]);

    now = 10 * 60_000;
    expect(await sync(reopened.socket, gameId, final.actionId)).toEqual({ gameId, ok: false, reason: 'not_found' });
  });
});
