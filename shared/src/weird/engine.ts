import type { Color } from '../rules';
import { nameOf, type WeirdState } from './board';
import { advanceWeird, legalMoves, weirdHintPosition, weirdStatus, weirdViewStatus, withSeen, type MoveInput } from './game';
import type { WeirdMove } from './moves';
import { evaluateWeirdPosition, PIECE_VALUE } from './evaluate';
import { explainPosition, type WeirdBreakdown } from './explain';
import { dangerousPush, tacticalMove, weatherEmergency } from './forcing';
import { MATE, reviewMove, type WeirdMoveReview } from './review';
import { stateFromHintSnapshot, weirdPublicSnapshot } from './view';

export { evaluateWeirdBaseline } from './evaluate';
export { MATE };
const DEFAULT_NODES = 512;
const MAX_NODES = 4_096;
const MAX_DEPTH = 5;

export type WeirdAnalysis = {
  best: MoveInput | null;
  line: MoveInput[];
  /** Evaluation points from the perspective of the side that requested analysis. */
  score: number;
  depth: number;
  nodes: number;
  breakdown?: WeirdBreakdown;
  review?: WeirdMoveReview;
};

export function orderValue(state: WeirdState, move: WeirdMove): number {
  const victim = move.kind === 'enpassant' ? 100 : PIECE_VALUE[state.board[move.to]?.type ?? 'k'];
  const capture = move.kind === 'pass' || (move.kind === 'bash' && !dangerousPush(state, move)) ? 0 : victim;
  const promotion = move.promotion ? PIECE_VALUE[move.promotion] - PIECE_VALUE.p : 0;
  return capture + promotion + (move.kind === 'castle' || move.kind === 'forceCastle' ? 20 : 0);
}

export function toMoveInput(move: WeirdMove): MoveInput {
  return { from: nameOf(move.from), to: nameOf(move.to), via: move.kind, ...(move.promotion && { promotion: move.promotion }) };
}

type Line = { score: number; moves: WeirdMove[] };

export type WeirdEvaluator = (state: WeirdState, side: Color) => number;

/** Deterministic search of Weird actions. Extra rook actions keep the same maximizing side. */
export function analyseWeird(
  state: WeirdState,
  options: {
    mode?: 'hint' | 'public' | 'review'; maxDepth?: number; maxNodes?: number;
    evaluate?: WeirdEvaluator; explain?: boolean;
    /** Chỉ chấm nước đã chơi khi xem lại bằng bộ đánh giá mặc định. */
    played?: MoveInput;
  } = {},
): WeirdAnalysis {
  const projectWeather = options.mode !== 'review';
  const root = options.mode === 'review' ? state : options.mode === 'public'
    ? withSeen(stateFromHintSnapshot(weirdPublicSnapshot(state)))
    : weirdHintPosition(state);
  const side = root.turn;
  const evaluate = options.evaluate ?? evaluateWeirdPosition;
  const maxDepth = Number.isSafeInteger(options.maxDepth) ? Math.min(MAX_DEPTH, Math.max(1, options.maxDepth!)) : 3;
  const maxNodes = Number.isSafeInteger(options.maxNodes) ? Math.min(MAX_NODES, Math.max(1, options.maxNodes!)) : DEFAULT_NODES;
  let nodes = 0;
  // Gợi ý chạy trên góc nhìn: không xét hoà thiếu quân khi đối thủ đang giấu quân.
  const statusOf = (position: WeirdState) => (projectWeather ? weirdViewStatus(position, side) : weirdStatus(position));

  const input = options.mode === 'review' && !options.evaluate && !root.cards?.ghost && !root.cards?.fog
    ? options.played : undefined;
  const played = input && legalMoves(root).find((m) => nameOf(m.from) === input.from && nameOf(m.to) === input.to
    && (!input.via || m.kind === input.via) && input.promotion === m.promotion);
  const round: { played?: Line } = {};
  let completedPlayed: Line | undefined;
  const extensions = maxNodes >= 1024 && (root.weather || root.board.some((p) => p?.abilities.length)) ? 4 : 2;

  function search(position: WeirdState, depth: number, ply: number, alpha: number, beta: number, extension = extensions): Line | null {
    if (nodes >= maxNodes) return null;
    nodes++;
    const status = statusOf(position);
    if (status.over) return {
      score: !status.winner ? 0 : status.winner === side ? MATE - ply : -MATE + ply,
      moves: [],
    };
    if (depth === 0 && extension === 0 && position.extra === null) return { score: evaluate(position, side), moves: [] };

    const maximize = position.turn === side;
    const all = legalMoves(position);
    if (!all.length) return { score: evaluate(position, side), moves: [] }; // Chỉ còn hành động thẻ bài.
    const quiet = depth === 0 && !status.check && position.extra === null && !weatherEmergency(position)
      && all.some((move) => move.kind !== 'pass');
    const candidates = quiet ? all.filter((move) => tacticalMove(position, move)) : all;
    const moves = [...candidates].sort((a, b) => orderValue(position, b) - orderValue(position, a));
    let best: Line | undefined = quiet ? { score: evaluate(position, side), moves: [] } : undefined;
    if (best) {
      if (maximize) alpha = Math.max(alpha, best.score);
      else beta = Math.min(beta, best.score);
      if (alpha >= beta) return best;
    }
    for (const move of moves) {
      const next = advanceWeird(position, move, projectWeather).state;
      // Chấm nước đã chơi với cửa sổ đầy để không lấy cận alpha làm điểm thật.
      const compare = ply === 0 && move === played;
      const cost = next.extra === null ? 1 : 0;
      const reply = search(next, Math.max(0, depth - cost), ply + 1, compare ? -Infinity : alpha, compare ? Infinity : beta,
        depth === 0 ? Math.max(0, extension - cost) : extension);
      if (!reply) return null;
      if (compare) round.played = { score: reply.score, moves: [move, ...reply.moves] };
      if (!best || (maximize ? reply.score > best.score : reply.score < best.score)) {
        best = { score: reply.score, moves: [move, ...reply.moves] };
      }
      if (maximize) alpha = Math.max(alpha, best.score);
      else beta = Math.min(beta, best.score);
      if (alpha >= beta) break;
    }
    return best ?? null;
  }

  const status = statusOf(root);
  if (status.over) return {
    best: null, line: [], score: status.winner ? (status.winner === side ? MATE : -MATE) : 0, depth: 0, nodes: 1,
  };
  let line: Line = { score: evaluate(root, side), moves: [] };
  let depth = 0;
  for (let attempt = 1; attempt <= maxDepth; attempt++) {
    round.played = undefined;
    const completed = search(root, attempt, 0, -Infinity, Infinity);
    if (!completed) break;
    depth = attempt;
    line = completed;
    completedPlayed = round.played;
  }
  const actions = line.moves.map(toMoveInput);
  const result: WeirdAnalysis = { best: actions[0] ?? null, line: actions, score: line.score, depth, nodes };
  if (completedPlayed) {
    const { score, moves } = completedPlayed;
    result.review = reviewMove(root, line.score, score, moves, moves.map(toMoveInput));
  }
  if (options.explain && !options.evaluate) {
    const whiteScore = side === 'w' ? line.score : -line.score;
    result.breakdown = explainPosition(root, Math.abs(whiteScore) >= MATE / 2 ? null : whiteScore);
  }
  return result;
}
