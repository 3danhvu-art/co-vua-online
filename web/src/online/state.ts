import { type Translate, vietnamese } from '../i18n/locale';
import type { MessageKey } from '../i18n/messages/vi';
import type {
  ActionReceipt, ActionScope, Color, EndReason, GameSnapshot, GameSyncReply, MatchMode, MoveAction, RatingChange, Result, RoomError, RoomInfo,
} from 'shared';

export type MovePhase = 'sending' | 'syncing' | 'retry';
export type PendingMove = { request: MoveAction; phase: MovePhase; legacy: boolean };

export const sameAction = (a: ActionScope, b: ActionScope) => a.gameId === b.gameId && a.actionId === b.actionId;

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
    pending?: PendingMove | null;
    issue?: MessageKey | null;
  } | null;
  notice: MessageKey | null;
  /** Điểm thay đổi của ván gần nhất đã được lưu. */
  rating: (RatingChange & { gameId: string }) | null;
};

export type OnlineEvent =
  | { type: 'connection'; status: ConnectionStatus }
  | { type: 'ready'; hasGame: boolean; resumeGameId?: string }
  | { type: 'search'; mode: MatchMode }
  | { type: 'room-request' }
  | { type: 'room-created'; room: RoomInfo }
  | { type: 'room-closed' }
  | { type: 'room-error'; reason: RoomError }
  | { type: 'cancel' }
  | { type: 'game'; game: GameSnapshot; you: Color; at: number }
  | { type: 'optimistic'; moves: string[]; pending?: PendingMove }
  | { type: 'move-phase'; scope: ActionScope; phase: MovePhase }
  | { type: 'move-ack'; receipt: ActionReceipt }
  | { type: 'move-sync'; scope: ActionScope; reply: GameSyncReply; at: number }
  | { type: 'leave' }
  | { type: 'rating'; gameId: string; change: RatingChange };

export const initialState: OnlineState = {
  connection: 'connecting', ready: false, searching: false, searchMode: 'ranked', room: null, roomError: null,
  game: null, notice: null, rating: null,
};

function notFound(state: OnlineState): OnlineState {
  return { ...state, game: null, notice: 'online.gameNotFound' };
}

function olderSnapshot(previous: GameSnapshot, snapshot: GameSnapshot): boolean {
  if (previous.id !== snapshot.id) return false;
  if (previous.result && !snapshot.result) return true;
  if (previous.revision !== undefined) return snapshot.revision === undefined || snapshot.revision < previous.revision;
  return snapshot.revision === undefined && snapshot.moves.length < previous.moves.length;
}

function applySnapshot(state: OnlineState, snapshot: GameSnapshot, you: Color, at: number): OnlineState {
  const previous = state.game?.snapshot.id === snapshot.id ? state.game : null;
  if (previous) {
    if (olderSnapshot(previous.snapshot, snapshot)) return state;
    if (snapshot.revision !== undefined && snapshot.revision === previous.snapshot.revision) {
      // Equal revisions are replays of the same board. Don't re-anchor its running clock.
      return state;
    }
  }
  return {
    ...state,
    searching: false,
    room: null,
    roomError: null,
    notice: null,
    game: {
      snapshot, you, at, optimistic: null,
      pending: !snapshot.result && !previous?.pending?.legacy ? previous?.pending ?? null : null,
      issue: null,
    },
  };
}

export function reduce(state: OnlineState, event: OnlineEvent): OnlineState {
  switch (event.type) {
    case 'connection':
      // Server ngắt kết nối cũ ngay sau khi báo "replaced"; giữ nguyên thông báo đó.
      if (state.connection === 'replaced') return state;
      return {
        ...state,
        connection: event.status,
        ready: event.status === 'online' ? state.ready : false,
        game: state.game && event.status !== 'online' && state.game.pending
          ? { ...state.game, optimistic: null, pending: event.status === 'replaced' ? null : { ...state.game.pending, phase: 'syncing' } }
          : state.game,
      };
    case 'ready': {
      if (state.connection === 'replaced') return state;
      const lost = !event.hasGame && (state.game ? !state.game.snapshot.result : !!event.resumeGameId);
      // Server đóng phòng khi mất kết nối, nên mã cũ không còn dùng được.
      const base = { ...state, ready: !event.hasGame, room: null };
      if (!lost) return base;
      return state.game && state.game.snapshot.revision === undefined
        ? { ...base, game: null, notice: 'gameEndedWhileDisconnected' }
        : notFound(base);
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
    case 'game': {
      if (state.connection === 'replaced') return state;
      const current = state.game?.snapshot;
      if (current && current.id !== event.game.id && !current.result && state.ready) return state;
      if (current && olderSnapshot(current, event.game)) return state;
      const next = applySnapshot(state, event.game, event.you, event.at);
      return next.ready ? next : { ...next, ready: true };
    }
    case 'optimistic':
      if (!state.game || state.game.snapshot.result || state.game.pending) return state;
      return { ...state, game: { ...state.game, optimistic: event.moves, pending: event.pending ?? null, issue: null } };
    case 'move-phase':
      if (!state.game?.pending || !sameAction(state.game.pending.request, event.scope)) return state;
      return { ...state, game: { ...state.game, optimistic: null, pending: { ...state.game.pending, phase: event.phase } } };
    case 'move-ack': {
      const pending = state.game?.pending;
      if (!state.game || !pending || pending.legacy || !sameAction(pending.request, event.receipt)) return state;
      const reply = event.receipt;
      if (!reply.ok && reply.reason === 'session_replaced') return reduce(state, { type: 'connection', status: 'replaced' });
      if (!reply.ok && reply.reason === 'not_found') return notFound(state);
      if (reply.revision !== null && reply.revision > (state.game.snapshot.revision ?? -1)) {
        return reduce(state, { type: 'move-phase', scope: reply, phase: 'syncing' });
      }
      // Compare identity, not revision: an ACK for this action still resolves it after newer board frames.
      return { ...state, game: { ...state.game, optimistic: null, pending: null, issue: reply.ok ? null : 'online.moveRejected' } };
    }
    case 'move-sync': {
      const pending = state.game?.pending;
      if (!state.game || !pending || !sameAction(pending.request, event.scope) || event.scope.gameId !== event.reply.gameId) return state;
      const reply = event.reply;
      if (!reply.ok) {
        if (reply.reason === 'not_found') return notFound(state);
        if (reply.reason === 'session_replaced') return reduce(state, { type: 'connection', status: 'replaced' });
        return reduce(state, { type: 'move-phase', scope: event.scope, phase: 'retry' });
      }
      if (reply.snapshot.id !== event.scope.gameId || reply.you !== state.game.you || reply.snapshot.revision === undefined) {
        return reduce(state, { type: 'move-phase', scope: event.scope, phase: 'retry' });
      }
      const synced = applySnapshot(state, reply.snapshot, reply.you, event.at);
      const game = synced.game!;
      const known = reply.action && sameAction(event.scope, reply.action) ? reply.action : null;
      return {
        ...synced, ready: true,
        game: {
          ...game, optimistic: null, pending: null,
          issue: game.snapshot.result || known?.ok ? null : known ? 'online.moveRejected' : 'online.moveNotConfirmed',
        },
      };
    }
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
