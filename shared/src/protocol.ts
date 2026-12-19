import type { Color, DrawReason, Promotion } from './rules';

/** avatar/frame là id hồ sơ (xem profile_look); null hoặc thiếu thì web vẽ avatar theo tên, không khung. */
export type PlayerInfo = { userId: string; name: string; rating: number; avatar?: string | null; frame?: string | null };

export type EndReason = 'checkmate' | DrawReason | 'timeout' | 'resign' | 'agreement' | 'abandon' | 'aborted';
export type EngineReviewStatus = 'pending' | 'reviewed' | 'insufficient' | 'failed' | 'not_configured';
export type PlayerEngineReview = {
  positions: number;
  topMoveMatchRate: number;
  avgCpLoss: number | null;
  accuracy: number | null;
  suspicious: boolean;
};
export type EngineReview = {
  status: EngineReviewStatus;
  positions: number;
  topMoveMatchRate: number;
  avgCpLoss: number;
  suspicious: boolean;
  accuracy?: number;
  players?: Record<Color, PlayerEngineReview>;
};

/** winner = null là hoà; riêng 'aborted' là ván bị huỷ, không tính điểm. */
export type Result = { winner: Color | null; reason: EndReason };

/** Thời gian mỗi bên (phút) và số giây cộng thêm sau mỗi nước. */
export type TimeControl = { baseMinutes: number; incrementSeconds: number };

export const TIME_CONTROL_MINUTES = [1, 3, 5, 10, 15, 30] as const;
export const TIME_CONTROL_INCREMENTS = [0, 1, 2, 3, 5, 10] as const;
export const DEFAULT_TIME_CONTROL: TimeControl = { baseMinutes: 10, incrementSeconds: 0 };

export function validTimeControl(value: unknown): value is TimeControl {
  if (typeof value !== 'object' || value === null) return false;
  const { baseMinutes, incrementSeconds } = value as Record<string, unknown>;
  return Object.keys(value).length === 2
    && (TIME_CONTROL_MINUTES as readonly unknown[]).includes(baseMinutes)
    && (TIME_CONTROL_INCREMENTS as readonly unknown[]).includes(incrementSeconds);
}

/** Ván xếp hạng (tính Elo, có Wpoint) hay ván giao lưu (không tính điểm). */
export type MatchMode = 'ranked' | 'casual';

/** Mã phòng: 6 ký tự, bỏ các ký tự dễ nhầm (0/O, 1/I/L). */
export const ROOM_CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const ROOM_CODE_LENGTH = 6;

export function normalizeRoomCode(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const code = value.trim().toUpperCase();
  if (code.length !== ROOM_CODE_LENGTH) return null;
  return [...code].every((char) => ROOM_CODE_ALPHABET.includes(char)) ? code : null;
}

export type RoomColor = 'w' | 'b' | 'random';
/** Kiểu chơi của phòng. Weird online chưa có nên server chỉ nhận 'classic'. */
export type RoomStyle = 'classic' | 'weird';
export type RoomOptions = { mode: MatchMode; timeControl: TimeControl; color: RoomColor; style: RoomStyle };
export type RoomInfo = RoomOptions & { code: string };
export type RoomError = 'not_found' | 'self' | 'busy' | 'unsupported';

export type QueueOptions = { mode: MatchMode };

export type GameSnapshot = {
  id: string;
  /** Có từ giao thức xác nhận nước đi. Đồng hồ tự chạy không làm đổi revision. */
  revision?: number;
  /** Thiếu ở server cũ: coi là 'ranked'. */
  mode?: MatchMode;
  timeControl?: TimeControl;
  /** Mã phòng nếu ván tạo từ phòng riêng. */
  room?: string;
  white: PlayerInfo;
  black: PlayerInfo;
  moves: string[];
  clock: Record<Color, number>;
  drawOffer: Color | null;
  result: Result | null;
  rated?: boolean;
  integrityReason?: 'repeated_pair' | 'forfeit_streak' | null;
  engineReview?: EngineReview;
};

export type RatingChange = { before: number; after: number };
export type RatingChanges = Record<Color, RatingChange>;
export type MoveRequest = { gameId: string; from: string; to: string; promotion?: Promotion };

export type MoveAction = MoveRequest & { actionId: string; expectedRevision: number };
export type ActionScope = Pick<MoveAction, 'gameId' | 'actionId'>;
export type ActionRejectReason =
  | 'stale_revision' | 'illegal_move' | 'action_conflict' | 'game_finished' | 'not_found'
  | 'invalid_request' | 'rate_limited' | 'session_replaced' | 'action_limit';
export type ActionReceipt = ActionScope & (
  { ok: true; revision: number } | { ok: false; revision: number | null; reason: ActionRejectReason }
);
export type GameSyncRequest = { gameId: string; actionId?: string };
export type GameSyncReply = { gameId: string } & (
  { ok: true; snapshot: GameSnapshot; you: Color; action: ActionReceipt | null }
  | { ok: false; reason: 'not_found' | 'invalid_request' | 'rate_limited' | 'session_replaced' }
);

export type ClientEvents = {
  /** Không gửi gì: hàng chờ xếp hạng, như trước. */
  'queue:join': (options?: QueueOptions) => void;
  'queue:leave': () => void;
  'game:move': (move: MoveRequest) => void;
  'game:action': (move: MoveAction, ack: (result: ActionReceipt) => void) => void;
  'game:sync': (request: GameSyncRequest, ack: (result: GameSyncReply) => void) => void;
  'game:resign': (gameId: string) => void;
  'game:draw-offer': (gameId: string) => void;
  'game:draw-decline': (gameId: string) => void;
  'room:create': (options: RoomOptions) => void;
  'room:join': (code: string) => void;
  'room:cancel': () => void;
};

export type ServerEvents = {
  'queue:status': (waiting: boolean, mode?: MatchMode) => void;
  'game:state': (game: GameSnapshot, you: Color) => void;
  'session:replaced': () => void;
  'rating:update': (gameId: string, change: RatingChange) => void;
  'session:ready': (hasGame: boolean) => void;
  /** Phòng đã mở, chờ người vào bằng mã hoặc lời mời. */
  'room:created': (room: RoomInfo) => void;
  'room:closed': () => void;
  'room:error': (reason: RoomError) => void;
};
