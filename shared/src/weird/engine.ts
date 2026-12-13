import type { Color } from '../rules';
import { nameOf, other, type WeirdState } from './board';
import { advanceWeird, legalMoves, weirdHintPosition, weirdStatus, weirdViewStatus, withSeen, type MoveInput } from './game';
import type { WeirdMove } from './moves';
import { evaluateWeirdPosition, PIECE_VALUE } from './evaluate';
import { explainPosition, type WeirdBreakdown } from './explain';
import { stateFromHintSnapshot, weirdPublicSnapshot } from './view';

export { evaluateWeirdBaseline } from './evaluate';
export const MATE = 100_000;
const DEFAULT_NODES = 512;
const MAX_NODES = 4_096;
const MAX_DEPTH = 4;

export type WeirdAnalysis = {
  best: MoveInput | null;
  line: MoveInput[];
  /** Evaluation points from the perspective of the side that requested analysis. */
  score: number;
  depth: number;
  nodes: number;
  breakdown?: WeirdBreakdown;
};

export function orderValue(state: WeirdState, move: WeirdMove): number {
  const victim = move.kind === 'enpassant' ? 100 : PIECE_VALUE[state.board[move.to]?.type ?? 'k'];
  const capture = move.kind === 'bash' || move.kind === 'pass' ? 0 : victim;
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
  options: { mode?: 'hint' | 'public' | 'review'; maxDepth?: number; maxNodes?: number; evaluate?: WeirdEvaluator; explain?: boolean } = {},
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

  function search(position: WeirdState, depth: number, ply: number, alpha: number, beta: number, extension = 2): Line | null {
    if (nodes >= maxNodes) return null;
    nodes++;
    const status = statusOf(position);
    if (status.over) return {
      score: !status.winner ? 0 : status.winner === side ? MATE - ply : -MATE + ply,
      moves: [],
    };
    if (depth === 0 && extension === 0) return { score: evaluate(position, side), moves: [] };

    const maximize = position.turn === side;
    const all = legalMoves(position);
    const quiet = depth === 0 && !status.check && position.extra === null && all.some((move) => move.kind !== 'pass');
    const candidates = quiet ? all.filter((move) => move.promotion || move.kind === 'enpassant'
      || (move.kind !== 'bash' && move.kind !== 'pass' && position.board[move.to]?.color === other(position.turn))) : all;
    const moves = [...candidates].sort((a, b) => orderValue(position, b) - orderValue(position, a));
    let best: Line | undefined = quiet ? { score: evaluate(position, side), moves: [] } : undefined;
    if (best) {
      if (maximize) alpha = Math.max(alpha, best.score);
      else beta = Math.min(beta, best.score);
      if (alpha >= beta) return best;
    }
    for (const move of moves) {
      const next = advanceWeird(position, move, projectWeather).state;
      const reply = search(next, Math.max(0, depth - 1), ply + 1, alpha, beta, depth === 0 ? extension - 1 : extension);
      if (!reply) return null;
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
    const completed = search(root, attempt, 0, -Infinity, Infinity);
    if (!completed) break;
    depth = attempt;
    line = completed;
  }
  const actions = line.moves.map(toMoveInput);
  const result: WeirdAnalysis = { best: actions[0] ?? null, line: actions, score: line.score, depth, nodes };
  if (options.explain && !options.evaluate) {
    const whiteScore = side === 'w' ? line.score : -line.score;
    result.breakdown = explainPosition(root, Math.abs(whiteScore) >= MATE / 2 ? null : whiteScore);
  }
  return result;
}
