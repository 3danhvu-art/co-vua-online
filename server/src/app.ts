import { createServer } from 'node:http';
import type { ClientEvents, MoveRequest, PlayerInfo, ServerEvents } from 'shared';
import { Server } from 'socket.io';
import { Lobby, type LobbyOptions } from './lobby';

export type GameServerOptions = Partial<LobbyOptions> & {
  /** Trả về người chơi nếu token hợp lệ, ngược lại null. */
  authenticate: (token: string) => Promise<PlayerInfo | null>;
  tickMs?: number;
  corsOrigin?: string;
};

function parseMove(data: unknown): MoveRequest | null {
  if (typeof data !== 'object' || data === null) return null;
  const { gameId, from, to, promotion } = data as Record<string, unknown>;
  if (typeof gameId !== 'string' || typeof from !== 'string' || typeof to !== 'string') return null;
  if (promotion !== undefined && !['q', 'r', 'b', 'n'].includes(promotion as string)) return null;
  return { gameId, from, to, promotion: promotion as MoveRequest['promotion'] };
}

export function createGameServer(options: GameServerOptions) {
  const lobby = new Lobby({
    now: options.now ?? Date.now,
    random: options.random ?? Math.random,
    onFinished: options.onFinished ?? (() => {}),
  });
  // Socket.IO tự xử lý /socket.io; /health để dịch vụ hosting biết server còn sống.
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
    if (!player) return next(new Error('unauthorized'));
    socket.data.player = player;
    next();
  });

  io.on('connection', (socket) => {
    const { userId } = socket.data.player;
    const connection = {
      send: <E extends keyof ServerEvents>(event: E, ...args: Parameters<ServerEvents[E]>) =>
        void socket.emit(event, ...(args as never)),
      close: () => void socket.disconnect(true),
    };
    socket.on('queue:join', () => lobby.joinQueue(userId));
    socket.on('queue:leave', () => lobby.leaveQueue(userId));
    socket.on('game:move', (data) => {
      const move = parseMove(data);
      if (move) lobby.act(userId, move.gameId, (match, color, now) => match.move(color, move, now));
    });
    socket.on('game:resign', (id) => lobby.act(userId, id, (m, color, now) => m.resign(color, now)));
    socket.on('game:draw-offer', (id) => lobby.act(userId, id, (m, color, now) => m.offerDraw(color, now)));
    socket.on('game:draw-decline', (id) => lobby.act(userId, id, (m, color, now) => m.declineDraw(color, now)));
    socket.on('disconnect', () => lobby.disconnect(userId, connection));
    lobby.connect(socket.data.player, connection);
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
