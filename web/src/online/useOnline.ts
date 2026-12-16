import { useEffect, useReducer, useRef } from 'react';
import type { ClientEvents, MatchMode, Promotion, RoomOptions, ServerEvents } from 'shared';
import { io, type Socket } from 'socket.io-client';
import { initialState, reduce } from './state';

type GameSocket = Socket<ServerEvents, ClientEvents>;

export function useOnline(serverUrl: string, getToken: () => Promise<string>) {
  const [state, dispatch] = useReducer(reduce, initialState);
  const socketRef = useRef<GameSocket | null>(null);
  const searching = useRef<MatchMode | null>(null);
  searching.current = state.searching ? state.searchMode : null;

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
      if (!hasGame && searching.current) socket.emit('queue:join', { mode: searching.current });
    });
    socket.on('game:state', (game, you) => dispatch({ type: 'game', game, you, at: Date.now() }));
    socket.on('rating:update', (gameId, change) => dispatch({ type: 'rating', gameId, change }));
    socket.on('room:created', (room) => dispatch({ type: 'room-created', room }));
    socket.on('room:closed', () => dispatch({ type: 'room-closed' }));
    socket.on('room:error', (reason) => dispatch({ type: 'room-error', reason }));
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
    /** Gọi thẳng từ onClick cũng được: tham số không phải 'casual' thì là hàng xếp hạng. */
    search(mode?: unknown) {
      const picked: MatchMode = mode === 'casual' ? 'casual' : 'ranked';
      dispatch({ type: 'search', mode: picked });
      live()?.emit('queue:join', { mode: picked });
    },
    createRoom(options: RoomOptions) {
      const socket = live();
      if (!socket) return;
      dispatch({ type: 'room-request' });
      socket.emit('room:create', options);
    },
    joinRoom(code: string) {
      const socket = live();
      if (!socket) return;
      dispatch({ type: 'room-request' });
      socket.emit('room:join', code);
    },
    cancelRoom() {
      dispatch({ type: 'room-closed' });
      live()?.emit('room:cancel');
    },
    cancel() {
      dispatch({ type: 'cancel' });
      live()?.emit('queue:leave');
    },
    move(moves: string[], from: string, to: string, promotion?: Promotion) {
      if (state.game?.snapshot.savingResult) return;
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
