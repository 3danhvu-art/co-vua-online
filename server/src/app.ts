import { createServer } from 'node:http';
import {
  type ClientEvents, type MatchMode, normalizeRoomCode, type PlayerInfo, type RoomOptions, type ServerEvents,
  validTimeControl,
} from 'shared';
import { Server } from 'socket.io';
import { Lobby, type LobbyOptions } from './lobby';
import { actionScope, parseAction, parseMove, parseSync } from './onlineActions';
import { audit, hasOnlyKeys, isObjectPayload, RateLimiter, validGameId, WindowCounter } from './security';

export type GameServerOptions = Partial<LobbyOptions> & {
  authenticate: (token: string) => Promise<PlayerInfo | null>;
  tickMs?: number;
  corsOrigin?: string | string[];
};

function parseGameId(data: unknown): string | null {
  return typeof data === 'string' && validGameId(data) ? data : null;
}

/** Không gửi gì là hàng xếp hạng (client cũ). */
function parseQueueMode(data: unknown): MatchMode | null {
  if (data === undefined || data === null) return 'ranked';
  if (!isObjectPayload(data) || !hasOnlyKeys(data, ['mode'])) return null;
  return data.mode === 'ranked' || data.mode === 'casual' ? data.mode : null;
}

function parseRoomOptions(data: unknown): RoomOptions | null {
  if (!isObjectPayload(data) || !hasOnlyKeys(data, ['mode', 'timeControl', 'color', 'style'])) return null;
  const { mode, timeControl, color, style } = data;
  if (mode !== 'ranked' && mode !== 'casual') return null;
  if (!validTimeControl(timeControl)) return null;
  if (color !== 'w' && color !== 'b' && color !== 'random') return null;
  if (style !== 'classic' && style !== 'weird') return null;
  return { mode, timeControl: { ...timeControl }, color, style };
}

const GAME_ACTION_LIMIT = 20;
const GAME_ACTION_WINDOW_MS = 1_000;
const QUEUE_ACTION_LIMIT = 10;
const QUEUE_ACTION_WINDOW_MS = 1_000;

export function createGameServer(options: GameServerOptions) {
  const lobby = new Lobby({
    now: options.now ?? Date.now,
    random: options.random ?? Math.random,
    onFinished: options.onFinished ?? (() => {}),
    queueEngineReviews: options.queueEngineReviews,
  });
  const httpServer = createServer((request, response) => {
    response.writeHead(request.url === '/health' ? 200 : 404).end();
  });
  const io = new Server<ClientEvents, ServerEvents, Record<string, never>, { player: PlayerInfo }>(httpServer, {
    maxHttpBufferSize: 10_000,
    cors: options.corsOrigin ? { origin: options.corsOrigin } : undefined,
  });

  io.use(async (socket, next) => {
    const token: unknown = socket.handshake.auth.token;
    const player = typeof token === 'string' ? await options.authenticate(token).catch(() => null) : null;
    if (!player) {
      audit({ event: 'auth_rejected', socketId: socket.id });
      return next(new Error('unauthorized'));
    }
    socket.data.player = player;
    next();
  });

  const limiter = new RateLimiter();
  const suspicious = new WindowCounter();

  io.on('connection', (socket) => {
    const { userId } = socket.data.player;
    const now = () => options.now?.() ?? Date.now();
    const allowGameAction = () => limiter.allow(`${userId}:game`, now(), GAME_ACTION_LIMIT, GAME_ACTION_WINDOW_MS);
    const allowQueueAction = () => limiter.allow(`${userId}:queue`, now(), QUEUE_ACTION_LIMIT, QUEUE_ACTION_WINDOW_MS);
    const rejectPayload = (message: string, category: 'move_scan' | 'queue_spam' = 'move_scan') => {
      audit({ event: 'payload_rejected', socketId: socket.id, userId, message });
      const count = suspicious.record(`${userId}:${category}`, now(), 60_000, category === 'move_scan' ? 10 : 20);
      if (count) audit({ event: 'suspicious_activity', socketId: socket.id, userId, category, count });
    };
    const rejectRate = (bucket: string) =>
      audit({ event: 'rate_limited', socketId: socket.id, userId, bucket });

    const connection = {
      send: <E extends keyof ServerEvents>(event: E, ...args: Parameters<ServerEvents[E]>) =>
        void socket.emit(event, ...(args as never)),
      close: () => void socket.disconnect(true),
    };
    socket.on('queue:join', (data) => {
      if (!allowQueueAction()) {
        const count = suspicious.record(`${userId}:queue_spam`, now(), 10_000, 20);
        rejectRate('queue');
        if (count) audit({ event: 'suspicious_activity', socketId: socket.id, userId, category: 'queue_spam', count });
        return;
      }
      const mode = parseQueueMode(data);
      if (!mode) return rejectPayload('invalid queue payload', 'queue_spam');
      lobby.joinQueue(userId, mode);
    });
    socket.on('queue:leave', () => {
      if (!allowQueueAction()) return rejectRate('queue');
      lobby.leaveQueue(userId);
    });
    socket.on('room:create', (data) => {
      if (!allowQueueAction()) return rejectRate('queue');
      const options = parseRoomOptions(data);
      if (!options) return rejectPayload('invalid room payload', 'queue_spam');
      lobby.createRoom(userId, options);
    });
    socket.on('room:join', (data) => {
      if (!allowQueueAction()) return rejectRate('queue');
      const code = normalizeRoomCode(data);
      if (!code) {
        // Mã sai dạng: báo như không có phòng, và đếm để bắt dò mã.
        rejectPayload('invalid room code', 'queue_spam');
        return connection.send('room:error', 'not_found');
      }
      const count = suspicious.record(`${userId}:room_join`, now(), 60_000, 20);
      if (count) audit({ event: 'suspicious_activity', socketId: socket.id, userId, category: 'room_scan', count });
      lobby.joinRoom(userId, code);
    });
    socket.on('room:cancel', () => {
      if (!allowQueueAction()) return rejectRate('queue');
      lobby.cancelRoom(userId);
    });
    socket.on('game:move', (data) => {
      if (!allowGameAction()) return rejectRate('game');
      const move = parseMove(data);
      if (!move) return rejectPayload('invalid move payload', 'move_scan');
      lobby.act(userId, move.gameId, (match, color, at) => match.move(color, move, at));
    });
    socket.on('game:action', (data, reply) => {
      if (typeof reply !== 'function') return;
      const scope = actionScope(data);
      if (!allowGameAction()) {
        rejectRate('game');
        return reply({ ...scope, ok: false, revision: null, reason: 'rate_limited' });
      }
      const move = parseAction(data);
      if (!move) {
        rejectPayload('invalid action payload', 'move_scan');
        return reply({ ...scope, ok: false, revision: null, reason: 'invalid_request' });
      }
      reply(lobby.submitMove(userId, connection, move));
    });
    socket.on('game:sync', (data, reply) => {
      if (typeof reply !== 'function') return;
      const { gameId } = actionScope(data);
      if (!allowGameAction()) {
        rejectRate('game');
        return reply({ gameId, ok: false, reason: 'rate_limited' });
      }
      const request = parseSync(data);
      if (!request) {
        rejectPayload('invalid sync payload', 'move_scan');
        return reply({ gameId, ok: false, reason: 'invalid_request' });
      }
      reply(lobby.syncGame(userId, connection, request));
    });
    socket.on('game:resign', (data) => {
      if (!allowGameAction()) return rejectRate('game');
      const id = parseGameId(data);
      if (!id) return rejectPayload('invalid resign payload', 'move_scan');
      lobby.act(userId, id, (m, color, at) => m.resign(color, at));
    });
    socket.on('game:draw-offer', (data) => {
      if (!allowGameAction()) return rejectRate('game');
      const id = parseGameId(data);
      if (!id) return rejectPayload('invalid draw-offer payload', 'move_scan');
      const count = suspicious.record(`${userId}:draw_offer`, now(), 10_000, 5);
      if (count) audit({ event: 'suspicious_activity', socketId: socket.id, userId, category: 'draw_offer_spam', count });
      lobby.act(userId, id, (m, color, at) => m.offerDraw(color, at));
    });
    socket.on('game:draw-decline', (data) => {
      if (!allowGameAction()) return rejectRate('game');
      const id = parseGameId(data);
      if (!id) return rejectPayload('invalid draw-decline payload', 'move_scan');
      lobby.act(userId, id, (m, color, at) => m.declineDraw(color, at));
    });
    socket.on('disconnect', () => lobby.disconnect(userId, connection));
    const resume: unknown = socket.handshake.auth.resumeGameId;
    lobby.connect(socket.data.player, connection, parseGameId(resume) ?? undefined);
  });

  const timer = setInterval(() => lobby.tick(), options.tickMs ?? 250);

  return {
    httpServer,
    close: async () => {
      clearInterval(timer);
      await io.close();
    },
  };
}
