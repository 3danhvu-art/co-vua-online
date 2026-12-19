import { type Translate, vietnamese } from '../i18n/locale';
import type { MessageKey } from '../i18n/messages/vi';
import type { Color, EndReason, GameSnapshot, MatchMode, RatingChange, Result, RoomError, RoomInfo } from 'shared';

export type ConnectionStatus = 'connecting' | 'online' | 'replaced' | 'failed';

export type OnlineState = {
  connection: ConnectionStatus;
  /** Đã nhận session:ready trên kết nối hiện tại, tức là đã biết có ván đang chạy hay không. */
  ready: boolean;
  searching: boolean;
  /** Hàng đang chờ: xếp hạng hay giao lưu. */
  searchMode: MatchMode;
  /** Phòng riêng mình đang mở, chờ người vào bằng mã. */
  room: RoomInfo | null;
  /** Lỗi gần nhất khi tạo hoặc vào phòng. */
  roomError: RoomError | null;
  game: {
    snapshot: GameSnapshot;
    you: Color;
    /** Lúc nhận snapshot, để tự đếm ngược đồng hồ. */
    at: number;
    /** Nước vừa đi, hiện trước khi server xác nhận. */
    optimistic: string[] | null;
  } | null;
  notice: MessageKey | null;
  /** Điểm thay đổi của ván gần nhất đã được lưu. */
  rating: (RatingChange & { gameId: string }) | null;
};

export type OnlineEvent =
  | { type: 'connection'; status: ConnectionStatus }
  | { type: 'ready'; hasGame: boolean }
  | { type: 'search'; mode: MatchMode }
  | { type: 'room-request' }
  | { type: 'room-created'; room: RoomInfo }
  | { type: 'room-closed' }
  | { type: 'room-error'; reason: RoomError }
  | { type: 'cancel' }
  | { type: 'game'; game: GameSnapshot; you: Color; at: number }
  | { type: 'optimistic'; moves: string[] }
  | { type: 'leave' }
  | { type: 'rating'; gameId: string; change: RatingChange };

export const initialState: OnlineState = {
  connection: 'connecting', ready: false, searching: false, searchMode: 'ranked', room: null, roomError: null,
  game: null, notice: null, rating: null,
};

export function reduce(state: OnlineState, event: OnlineEvent): OnlineState {
  switch (event.type) {
    case 'connection':
      // Server ngắt kết nối cũ ngay sau khi báo "replaced"; giữ nguyên thông báo đó.
      if (state.connection === 'replaced') return state;
      return { ...state, connection: event.status, ready: event.status === 'online' ? state.ready : false };
    case 'ready': {
      const lost = !event.hasGame && state.game !== null && !state.game.snapshot.result;
      // Server đóng phòng khi mất kết nối, nên mã cũ không còn dùng được.
      const base = { ...state, ready: true, room: null };
      return lost ? { ...base, game: null, notice: 'gameEndedWhileDisconnected' } : base;
    }
    case 'search':
      return { ...state, searching: true, searchMode: event.mode, room: null, roomError: null, game: null, notice: null };
    case 'room-request':
      return { ...state, searching: false, roomError: null, notice: null };
    case 'room-created':
      return { ...state, searching: false, room: event.room, roomError: null };
    case 'room-closed':
      return { ...state, room: null };
    case 'room-error':
      return { ...state, roomError: event.reason };
    case 'cancel':
      return { ...state, searching: false };
    case 'game':
      return {
        ...state,
        searching: false,
        room: null,
        roomError: null,
        notice: null,
        game: { snapshot: event.game, you: event.you, at: event.at, optimistic: null },
      };
    case 'optimistic':
      return state.game ? { ...state, game: { ...state.game, optimistic: event.moves } } : state;
    case 'leave':
      return { ...state, game: null };
    case 'rating':
      return { ...state, rating: { ...event.change, gameId: event.gameId } };
  }
}

export function formatClock(ms: number): string {
  const seconds = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

export const REASONS: Record<Exclude<EndReason, 'aborted'>, MessageKey> = {
  checkmate: 'state.checkmate',
  stalemate: 'stalemate',
  threefold: 'threefoldRepetition',
  fifty: 'fiftyMoveRule',
  insufficient: 'insufficientMaterial',
  timeout: 'timeRanOut',
  resign: 'resignation',
  agreement: 'mutualAgreement',
  abandon: 'abandonment',
};

export function resultText(result: Result, you: Color, t: Translate = vietnamese): string {
  if (result.reason === 'aborted') return t('abortedGame');
  const outcome = result.winner === null ? 'draw' : result.winner === you ? 'youWin' : 'youLose';
  return t('resultWithReason', t(outcome), t(REASONS[result.reason]));
}

export function endReasonText(reason: EndReason, t: Translate = vietnamese): string {
  return reason === 'aborted' ? t('abortedGame') : t(REASONS[reason]);
}
