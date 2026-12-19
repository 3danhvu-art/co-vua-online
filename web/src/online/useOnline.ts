import { useCallback, useEffect, useRef, useState } from 'react';
import type { ActionScope, ClientEvents, MatchMode, MoveAction, Promotion, RoomOptions, ServerEvents } from 'shared';
import { io, type Socket } from 'socket.io-client';
import { initialState, type OnlineEvent, reduce, sameAction } from './state';

type GameSocket = Socket<ServerEvents, ClientEvents>;
const MOVE_ACK_MS = 2_500;
const SYNC_ACK_MS = 3_000;

function actionId(): string {
  return crypto.randomUUID?.() ?? Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

function remember(key: string | null, gameId?: string) {
  if (!key) return;
  try {
    if (gameId) sessionStorage.setItem(key, gameId);
    else sessionStorage.removeItem(key);
  } catch { /* Playing still works when the browser cannot store a resume hint. */ }
}

function remembered(key: string | null): string | undefined {
  if (!key) return undefined;
  try {
    return sessionStorage.getItem(key) ?? undefined;
  } catch { return undefined; }
}

export function useOnline(serverUrl: string, getToken: () => Promise<string>, userId?: string) {
  const [state, setState] = useState(initialState);
  const current = useRef(initialState);
  const socketRef = useRef<GameSocket | null>(null);
  const syncRef = useRef<(scope: ActionScope) => void>(() => {});
  const legacyTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const storageKey = userId ? `co-vua:online-active:${serverUrl}:${userId}` : null;

  // Socket callbacks and board clicks can arrive before React's next render. The same reducer also guards them synchronously.
  const apply = useCallback((event: OnlineEvent) => {
    const previous = current.current;
    const next = reduce(previous, event);
    if (previous !== next) {
      current.current = next;
      setState(next);
    }
    if (previous.game?.snapshot !== next.game?.snapshot || (event.type === 'ready' && !event.hasGame)) {
      remember(storageKey, next.game?.snapshot.result ? undefined : next.game?.snapshot.id);
    }
    return next;
  }, [storageKey]);

  useEffect(() => {
    let syncGeneration = 0;
    let resumeGameId: string | undefined;
    let readyTimer: ReturnType<typeof setTimeout> | undefined;
    const socket: GameSocket = io(serverUrl, {
      // Ask again after reconnect; keep only a same-tab game ID, not tokens or board data, for a missed final.
      auth: (send) => void getToken().then(
        (token) => {
          resumeGameId = remembered(storageKey);
          send({ token, resumeGameId });
        },
        () => send({ token: '' }),
      ),
    });
    socketRef.current = socket;
    const sync = ({ gameId, actionId }: ActionScope) => {
      const scope = { gameId, actionId };
      const pending = current.current.game?.pending;
      if (!pending || pending.legacy || !sameAction(scope, pending.request) || !socket.connected) return;
      const generation = ++syncGeneration;
      apply({ type: 'move-phase', scope, phase: 'syncing' });
      socket.timeout(SYNC_ACK_MS).emit('game:sync', scope, (error, reply) => {
        if (socketRef.current !== socket || generation !== syncGeneration || !socket.connected) return;
        if (error || !reply || reply.gameId !== scope.gameId) {
          apply({ type: 'move-phase', scope, phase: 'retry' });
          return;
        }
        apply({ type: 'move-sync', scope, reply, at: Date.now() });
      });
    };
    syncRef.current = sync;
    socket.on('connect', () => apply({ type: 'connection', status: 'online' }));
    socket.on('disconnect', () => {
      syncGeneration++;
      clearTimeout(readyTimer);
      apply({ type: 'connection', status: 'connecting' });
    });
    socket.on('connect_error', () =>
      // Socket.IO will not retry automatically after an explicit rejection.
      apply({ type: 'connection', status: socket.active ? 'connecting' : 'failed' }),
    );
    socket.on('session:replaced', () => {
      clearTimeout(readyTimer);
      apply({ type: 'connection', status: 'replaced' });
    });
    socket.on('session:ready', (hasGame) => {
      clearTimeout(readyTimer);
      const next = apply({ type: 'ready', hasGame, resumeGameId });
      if (next.connection === 'replaced') return;
      if (hasGame) {
        if (next.game?.pending) sync(next.game.pending.request);
        readyTimer = setTimeout(() => {
          if (!current.current.ready && socket.connected) apply({ type: 'connection', status: 'failed' });
        }, 2 * SYNC_ACK_MS);
      } else if (next.searching) socket.emit('queue:join', { mode: next.searchMode });
    });
    socket.on('game:state', (game, you) => {
      clearTimeout(readyTimer);
      if (socket.connected && current.current.connection === 'failed') apply({ type: 'connection', status: 'online' });
      apply({ type: 'game', game, you, at: Date.now() });
    });
    socket.on('rating:update', (gameId, change) => apply({ type: 'rating', gameId, change }));
    socket.on('room:created', (room) => apply({ type: 'room-created', room }));
    socket.on('room:closed', () => apply({ type: 'room-closed' }));
    socket.on('room:error', (reason) => apply({ type: 'room-error', reason }));
    return () => {
      syncGeneration++;
      clearTimeout(legacyTimer.current);
      clearTimeout(readyTimer);
      syncRef.current = () => {};
      socketRef.current = null;
      socket.removeAllListeners();
      socket.close();
    };
  }, [serverUrl, getToken, storageKey, apply]);

  /** Never enqueue a move for delivery after reconnect. */
  const live = () => (socketRef.current?.connected && current.current.connection === 'online' ? socketRef.current : null);
  const id = () => current.current.game?.snapshot.id ?? '';

  return {
    state,
    /** Gọi thẳng từ onClick cũng được: tham số không phải 'casual' thì là hàng xếp hạng. */
    search(mode?: unknown) {
      const picked: MatchMode = mode === 'casual' ? 'casual' : 'ranked';
      apply({ type: 'search', mode: picked });
      live()?.emit('queue:join', { mode: picked });
    },
    createRoom(options: RoomOptions) {
      const socket = live();
      if (!socket) return;
      apply({ type: 'room-request' });
      socket.emit('room:create', options);
    },
    joinRoom(code: string) {
      const socket = live();
      if (!socket) return;
      apply({ type: 'room-request' });
      socket.emit('room:join', code);
    },
    cancelRoom() {
      apply({ type: 'room-closed' });
      live()?.emit('room:cancel');
    },
    cancel() {
      apply({ type: 'cancel' });
      live()?.emit('queue:leave');
    },
    move(moves: string[], from: string, to: string, promotion?: Promotion) {
      const socket = live();
      const { game, ready } = current.current;
      if (!socket || !ready || !game || game.pending || game.optimistic || game.snapshot.result) return;
      const revision = game.snapshot.revision;
      const legacy = revision === undefined;
      const request: MoveAction = { gameId: game.snapshot.id, actionId: actionId(), expectedRevision: revision ?? 0, from, to, promotion };
      apply({ type: 'optimistic', moves, pending: { request, phase: 'sending', legacy } });
      if (legacy) {
        socket.emit('game:move', { gameId: request.gameId, from, to, promotion });
        clearTimeout(legacyTimer.current);
        legacyTimer.current = setTimeout(() => {
          const pending = current.current.game?.pending;
          if (socketRef.current !== socket || !socket.connected || !pending || !sameAction(pending.request, request)) return;
          apply({ type: 'move-phase', scope: request, phase: 'syncing' });
          // Old servers don't know game:sync. Rejoin read-only instead of sending the move again.
          socket.disconnect().connect();
        }, MOVE_ACK_MS);
        return;
      }
      socket.timeout(MOVE_ACK_MS).emit('game:action', request, (error, receipt) => {
        const pending = current.current.game?.pending;
        if (socketRef.current !== socket || !pending || !sameAction(pending.request, request)) return;
        if (!socket.connected) return; // session:ready asks for state after reconnect.
        if (error || !receipt || !sameAction(receipt, request)) {
          syncRef.current({ gameId: request.gameId, actionId: request.actionId });
          return;
        }
        const next = apply({ type: 'move-ack', receipt });
        if (next.game?.pending?.phase === 'syncing') syncRef.current({ gameId: request.gameId, actionId: request.actionId });
      });
    },
    retrySync() {
      const request = current.current.game?.pending?.request;
      if (request) syncRef.current({ gameId: request.gameId, actionId: request.actionId });
    },
    resign: () => void live()?.emit('game:resign', id()),
    offerDraw: () => void live()?.emit('game:draw-offer', id()),
    declineDraw: () => void live()?.emit('game:draw-decline', id()),
    leaveGame: () => apply({ type: 'leave' }),
    reconnect() {
      if (current.current.connection === 'replaced') return;
      apply({ type: 'connection', status: 'connecting' });
      socketRef.current?.disconnect().connect();
    },
  };
}
