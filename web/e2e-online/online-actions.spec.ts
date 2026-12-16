import { expect, test, type Page } from '@playwright/test';
import type { Color, GameSnapshot } from 'shared';
import { io, type Socket } from 'socket.io-client';
import { createGameServer } from '../../server/src/app';
import { authOrigin } from '../e2e/auth';

const FRONTEND = 'http://localhost:5191';
const BACKEND = 'http://127.0.0.1:5192';
const SOCKET = /^ws:\/\/127\.0\.0\.1:5192\/socket\.io\//;
const SQUARES = (page: Page, square: string) => page.locator(`[data-square="${square}"]`);
const status = (page: Page) => page.locator('.wcc-status');
const closed: GameSnapshot[] = [];
let server: ReturnType<typeof createGameServer>;
let clockOffset = 0;
const clients: Socket[] = [];

test.beforeAll(async () => {
  server = createGameServer({
    corsOrigin: FRONTEND,
    now: () => Date.now() + clockOffset,
    authenticate: async (token) => /^fixture-[a-z0-9-]+$/.test(token) ? { userId: token, name: token, rating: 1_200 } : null,
    onFinished: (snapshot) => { closed.push(snapshot); },
  });
  await new Promise<void>((resolve, reject) => server.httpServer.once('error', reject).listen(5192, '127.0.0.1', resolve));
});
test.afterEach(() => {
  for (const client of clients.splice(0)) client.close();
  clockOffset = 0;
});
test.afterAll(async () => server.close());

async function connect(token: string) {
  const socket = io(BACKEND, { transports: ['websocket'], auth: { token }, reconnection: false });
  clients.push(socket);
  const snapshots: GameSnapshot[] = [];
  socket.on('game:state', (snapshot) => snapshots.push(snapshot));
  await new Promise<void>((resolve, reject) => socket.once('connect', resolve).once('connect_error', reject));
  return { socket, latest: () => snapshots.at(-1) };
}

async function fixture(name: string, peerColor: Color) {
  const browser = `fixture-${name}-browser`;
  const peer = await connect(`fixture-${name}-peer`);
  const placeholder = await connect(browser);
  const room = new Promise<{ code: string }>((resolve) => peer.socket.once('room:created', resolve));
  peer.socket.emit('room:create', { mode: 'casual', timeControl: { baseMinutes: 10, incrementSeconds: 3 }, color: peerColor, style: 'classic' });
  placeholder.socket.emit('room:join', (await room).code);
  await expect.poll(() => peer.latest()?.id).toBeTruthy();
  return { browser, peer, placeholder, gameId: peer.latest()!.id };
}

async function signedIn(page: Page, token: string) {
  await page.route(`${authOrigin}/**`, async (route) => {
    const path = new URL(route.request().url()).pathname;
    if (path === '/rest/v1/profiles') return route.fulfill({ json: [{ display_name: 'Người thử Online', rating: 1_200 }] });
    return route.fulfill({ status: 200, json: [] });
  });
  await page.addInitScript(({ key, token }) => {
    localStorage.setItem('wc-locale', 'vi');
    localStorage.setItem(`wc:tour:account:${token}`, '1');
    localStorage.setItem(key, JSON.stringify({
      access_token: token, refresh_token: 'fixture-only', expires_at: Math.floor(Date.now() / 1000) + 3600,
      user: { id: token, email: 'online@example.test' },
    }));
  }, { key: `sb-${new URL(authOrigin).hostname.split('.')[0]}-auth-token`, token });
}

function eventFrame(message: string) {
  const packet = /^42(\d*)(\[.*\])$/.exec(message);
  if (!packet) return null;
  const [event, data] = JSON.parse(packet[2]) as [string, unknown];
  return { event, data, ack: packet[1] };
}

async function faults(page: Page, targetPly: number, dropFirstSync: boolean) {
  const observed = { upgraded: false, actions: 0, syncs: 0, finishedDropped: false, released: false };
  await page.routeWebSocket(SOCKET, (client) => {
    const remote = client.connectToServer();
    let dropActionAck: string | undefined;
    let dropSyncAck: string | undefined;
    client.onMessage((message) => {
      if (typeof message === 'string') {
        if (message === '5') observed.upgraded = true;
        const packet = eventFrame(message);
        if (packet?.event === 'game:action') {
          observed.actions++;
          dropActionAck ??= packet.ack;
        }
        if (packet?.event === 'game:sync') {
          observed.syncs++;
          if (dropFirstSync && observed.syncs === 1) dropSyncAck = packet.ack;
        }
      }
      remote.send(message);
    });
    remote.onMessage((message) => {
      if (typeof message === 'string' && !observed.released) {
        const ack = /^43(\d+)\[/.exec(message)?.[1];
        if (ack !== undefined && (ack === dropActionAck || ack === dropSyncAck)) return;
        const packet = eventFrame(message);
        if (packet?.event === 'game:state' && (packet.data as GameSnapshot).moves.length === targetPly) {
          observed.finishedDropped ||= !!(packet.data as GameSnapshot).result;
          return;
        }
      }
      client.send(message);
    });
  });
  return observed;
}

test('Online mất ACK và lần đồng bộ đầu; nút thử lại không gửi nước lần hai', async ({ page }) => {
  const { browser, peer } = await fixture('sync', 'b');
  const fault = await faults(page, 1, true);
  await signedIn(page, browser);
  await page.goto('/play');
  await expect(status(page)).toHaveText('Đến lượt bạn');
  await expect.poll(() => fault.upgraded).toBe(true);
  await SQUARES(page, 'e2').click();
  await SQUARES(page, 'e4').click();
  await expect(status(page)).toHaveText('Đang gửi nước đi…');
  await expect.poll(() => peer.latest()?.moves).toEqual(['e4']);
  await expect(status(page)).toHaveText('Đang đồng bộ bàn cờ…');
  await expect(status(page)).toHaveText('Chưa đồng bộ được bàn cờ');
  fault.released = true;
  await page.getByRole('button', { name: 'Thử đồng bộ lại' }).click();
  await expect(status(page)).toHaveText('Đợi đối thủ');
  await expect(page.getByText('1 nước', { exact: true })).toBeVisible();
  expect(fault.actions).toBe(1);
  expect(fault.syncs).toBe(2);
});

test('Online reload khi mất ACK và thông báo chiếu hết, vẫn mở lại đúng ván', async ({ page }) => {
  const { browser, peer, placeholder, gameId } = await fixture('final', 'w');
  for (const [sender, from, to, ply] of [[peer, 'f2', 'f3', 1], [placeholder, 'e7', 'e5', 2], [peer, 'g2', 'g4', 3]] as const) {
    sender.socket.emit('game:move', { gameId, from, to });
    await expect.poll(() => peer.latest()?.moves.length).toBe(ply);
  }
  const fault = await faults(page, 4, false);
  await signedIn(page, browser);
  await page.goto('/play');
  await expect(status(page)).toHaveText('Đến lượt bạn');
  await expect.poll(() => fault.upgraded).toBe(true);
  await SQUARES(page, 'd8').click();
  await SQUARES(page, 'h4').click();
  await expect.poll(() => peer.latest()?.result).toEqual({ reason: 'checkmate', winner: 'b' });
  await expect.poll(() => fault.finishedDropped).toBe(true);
  await expect(status(page)).toHaveText('Đang gửi nước đi…');
  fault.released = true;
  await page.reload();
  await expect(status(page)).toHaveText('Bạn thắng: chiếu hết');
  await expect(page.getByText('4 nước', { exact: true })).toBeVisible();
  expect(fault.actions).toBe(1);
  expect(closed.filter((game) => game.id === gameId)).toHaveLength(1);

  // A fresh load has no in-memory board. Restore the same resume hint as an older tab would retain.
  await page.evaluate(({ key, gameId }) => sessionStorage.setItem(key, gameId), {
    key: `co-vua:online-active:${BACKEND}:${browser}`, gameId,
  });
  clockOffset = 5 * 60_000 + 100;
  await page.reload();
  await expect(page.getByText('Máy chủ không còn trạng thái ván này.')).toBeVisible();
  expect(closed.filter((game) => game.id === gameId)).toHaveLength(1);
});
