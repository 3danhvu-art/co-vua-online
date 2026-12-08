import { useEffect, useReducer, useRef } from 'react';
import type { ClientEvents, Promotion, ServerEvents } from 'shared';
import { io, type Socket } from 'socket.io-client';
import { initialState, reduce } from './state';

type GameSocket = Socket<ServerEvents, ClientEvents>;

export function useOnline(serverUrl: string, getToken: () => Promise<string>) {
  const [state, dispatch] = useReducer(reduce, initialState);
  const socketRef = useRef<GameSocket | null>(null);
  const searching = useRef(false);
  searching.current = state.searching;

  useEffect(() => {
    const socket: GameSocket = io(serverUrl, {
      // Hỏi lại token mỗi lần kết nối, vì token cũ có thể đã hết hạn.
      auth: (send) => void getToken().then((token) => send({ token })),
    });
    socketRef.current = socket;
    socket.on('connect', () => dispatch({ type: 'connection', status: 'online' }));
    socket.on('disconnect', () => dispatch({ type: 'connection', status: 'connecting' }));
    socket.on('connect_error', () =>
      // socket.active = false nghĩa là server từ chối, thư viện sẽ không tự thử lại.
      dispatch({ type: 'connection', status: socket.active ? 'connecting' : 'failed' }),
    );
    socket.on('session:replaced', () => dispatch({ type: 'connection', status: 'replaced' }));
    socket.on('session:ready', (hasGame) => {
      dispatch({ type: 'ready', hasGame });
      if (!hasGame && searching.current) socket.emit('queue:join');
    });
    socket.on('game:state', (game, you) => dispatch({ type: 'game', game, you, at: Date.now() }));
    socket.on('rating:update', (gameId, change) => dispatch({ type: 'rating', gameId, change }));
    return () => {
      socket.removeAllListeners();
      socket.close();
    };
  }, [serverUrl, getToken]);

  const gameId = state.game?.snapshot.id ?? '';
  /** Chỉ gửi khi đang kết nối, để lệnh cũ không bị xếp hàng gửi muộn. */
  const live = () => (socketRef.current?.connected ? socketRef.current : null);

  return {
    state,
    search() {
      dispatch({ type: 'search' });
      live()?.emit('queue:join');
    },
    cancel() {
      dispatch({ type: 'cancel' });
      live()?.emit('queue:leave');
    },
    move(moves: string[], from: string, to: string, promotion?: Promotion) {
      const socket = live();
      if (!socket) return;
      dispatch({ type: 'optimistic', moves });
      socket.emit('game:move', { gameId, from, to, promotion });
    },
    resign: () => void live()?.emit('game:resign', gameId),
    offerDraw: () => void live()?.emit('game:draw-offer', gameId),
    declineDraw: () => void live()?.emit('game:draw-decline', gameId),
    leaveGame: () => dispatch({ type: 'leave' }),
    reconnect() {
      dispatch({ type: 'connection', status: 'connecting' });
      socketRef.current?.disconnect().connect();
    },
  };
}
