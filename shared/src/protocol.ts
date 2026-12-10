import type { Color, DrawReason, Promotion } from './rules';

export type PlayerInfo = { userId: string; name: string; rating: number };

export type EndReason = 'checkmate' | DrawReason | 'timeout' | 'resign' | 'agreement' | 'abandon' | 'aborted';

/** winner = null là hoà; riêng 'aborted' là ván bị huỷ, không tính điểm. */
export type Result = { winner: Color | null; reason: EndReason };

export type GameSnapshot = {
  id: string;
  white: PlayerInfo;
  black: PlayerInfo;
  moves: string[];
  /** Mili giây còn lại tại lúc server gửi. */
  clock: Record<Color, number>;
  drawOffer: Color | null;
  result: Result | null;
  /** Thông tin server-only cho recorder; không dùng để đổi Elo ở client. */
  rated?: boolean;
  integrityReason?: 'repeated_pair' | 'forfeit_streak' | null;
};

export type RatingChange = { before: number; after: number };
export type RatingChanges = Record<Color, RatingChange>;

export type MoveRequest = { gameId: string; from: string; to: string; promotion?: Promotion };

export type ClientEvents = {
  'queue:join': () => void;
  'queue:leave': () => void;
  'game:move': (move: MoveRequest) => void;
  'game:resign': (gameId: string) => void;
  /** Gửi khi đối thủ đang xin hoà nghĩa là đồng ý. */
  'game:draw-offer': (gameId: string) => void;
  'game:draw-decline': (gameId: string) => void;
};

export type ServerEvents = {
  'queue:status': (waiting: boolean) => void;
  'game:state': (game: GameSnapshot, you: Color) => void;
  'session:replaced': () => void;
  /** Gửi sau khi ván đã được lưu và tính điểm. */
  'rating:update': (gameId: string, change: RatingChange) => void;
  /** Gửi ngay sau khi kết nối; hasGame = false nghĩa là không còn ván nào đang chơi. */
  'session:ready': (hasGame: boolean) => void;
};
