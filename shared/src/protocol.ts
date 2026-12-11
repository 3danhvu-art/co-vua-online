import type { Color, DrawReason, Promotion } from './rules';

export type PlayerInfo = { userId: string; name: string; rating: number };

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

export type GameSnapshot = {
  id: string;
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

export type ClientEvents = {
  'queue:join': () => void;
  'queue:leave': () => void;
  'game:move': (move: MoveRequest) => void;
  'game:resign': (gameId: string) => void;
  'game:draw-offer': (gameId: string) => void;
  'game:draw-decline': (gameId: string) => void;
};

export type ServerEvents = {
  'queue:status': (waiting: boolean) => void;
  'game:state': (game: GameSnapshot, you: Color) => void;
  'session:replaced': () => void;
  'rating:update': (gameId: string, change: RatingChange) => void;
  'session:ready': (hasGame: boolean) => void;
};
