import type { Color, EndReason, GameSnapshot, RatingChange, Result } from 'shared';

export type ConnectionStatus = 'connecting' | 'online' | 'replaced' | 'failed';

export type OnlineState = {
  connection: ConnectionStatus;
  /** Đã nhận session:ready trên kết nối hiện tại, tức là đã biết có ván đang chạy hay không. */
  ready: boolean;
  searching: boolean;
  game: {
    snapshot: GameSnapshot;
    you: Color;
    /** Lúc nhận snapshot, để tự đếm ngược đồng hồ. */
    at: number;
    /** Nước vừa đi, hiện trước khi server xác nhận. */
    optimistic: string[] | null;
  } | null;
  notice: string | null;
  /** Điểm thay đổi của ván gần nhất đã được lưu. */
  rating: (RatingChange & { gameId: string }) | null;
};

export type OnlineEvent =
  | { type: 'connection'; status: ConnectionStatus }
  | { type: 'ready'; hasGame: boolean }
  | { type: 'search' }
  | { type: 'cancel' }
  | { type: 'game'; game: GameSnapshot; you: Color; at: number }
  | { type: 'optimistic'; moves: string[] }
  | { type: 'leave' }
  | { type: 'rating'; gameId: string; change: RatingChange };

export const initialState: OnlineState = { connection: 'connecting', ready: false, searching: false, game: null, notice: null, rating: null };

export function reduce(state: OnlineState, event: OnlineEvent): OnlineState {
  switch (event.type) {
    case 'connection':
      // Server ngắt kết nối cũ ngay sau khi báo "replaced"; giữ nguyên thông báo đó.
      if (state.connection === 'replaced') return state;
      return { ...state, connection: event.status, ready: event.status === 'online' ? state.ready : false };
    case 'ready': {
      const lost = !event.hasGame && state.game !== null && !state.game.snapshot.result;
      return lost ? { ...state, ready: true, game: null, notice: 'Ván đã kết thúc trong lúc bạn mất kết nối.' } : { ...state, ready: true };
    }
    case 'search':
      return { ...state, searching: true, game: null, notice: null };
    case 'cancel':
      return { ...state, searching: false };
    case 'game':
      return {
        ...state,
        searching: false,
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

const REASONS: Record<Exclude<EndReason, 'aborted'>, string> = {
  checkmate: 'chiếu hết',
  stalemate: 'hết nước đi',
  threefold: 'lặp lại 3 lần',
  fifty: 'luật 50 nước',
  insufficient: 'không đủ quân chiếu hết',
  timeout: 'hết giờ',
  resign: 'đầu hàng',
  agreement: 'hai bên đồng ý',
  abandon: 'bỏ trận',
};

export function resultText(result: Result, you: Color): string {
  if (result.reason === 'aborted') return 'Ván bị huỷ, không tính điểm';
  const outcome = result.winner === null ? 'Hoà' : result.winner === you ? 'Bạn thắng' : 'Bạn thua';
  return `${outcome}: ${endReasonText(result.reason)}`;
}

export function endReasonText(reason: EndReason): string {
  return reason === 'aborted' ? 'không tính điểm' : REASONS[reason];
}
