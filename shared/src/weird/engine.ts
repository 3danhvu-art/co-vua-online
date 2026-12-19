import type { Color } from '../rules';
import { fileOf, live, nameOf, rankOf, type PieceType, type WeirdState } from './board';
import type { GhostInput } from './cards/types';
import { advanceWeird, isCardAction, isGhostAction, isGhostActive, isMoveAction, legalMoves, playAction, viewMoves,
  weirdHintPosition, weirdReviewLeaf, weirdStatus, weirdViewStatus,
  type MoveInput, type WeirdAction } from './game';
import { reviewBoardMoves, reviewSpecialActions, sameReviewAction } from './reviewActions';
import type { WeirdMove } from './moves';

const VALUE: Record<PieceType, number> = { p: 100, z: 65, n: 310, b: 330, r: 500, q: 900, k: 0 };
export const MATE = 100_000;
const DEFAULT_NODES = 512;
const MAX_NODES = 4_096;
const MAX_DEPTH = 4;

/** Worker giao diện chỉ dùng browser. Deep phải chọn tường minh ngoài UI; huấn luyện giữ trần mặc định. */
export const WEIRD_JUDGE_PROFILES = {
  browser: {
    hint: { maxDepth: 15, maxNodes: 45_000, ms: 1600 },
    review: { maxDepth: 16, maxNodes: 120_000, ms: 4000 },
  },
  deep: {
    hint: { maxDepth: 18, maxNodes: 150_000, ms: 3200 },
    review: { maxDepth: 20, maxNodes: 400_000, ms: 8000 },
  },
} as const;

export type WeirdAnalysisLimit = 'ghost' | 'fog' | 'card';

export type WeirdAnalysis = {
  best: MoveInput | null;
  /** Tiền tố chỉ có nước bàn, giữ tương thích với Hint và các bộ đo cũ. */
  line: MoveInput[];
  /** Chuỗi Review đầy đủ; chỉ có khi chuỗi chứa hành động ngoài nước bàn. */
  actionLine?: WeirdAction[];
  /** Có nhánh Lượt Ma/thẻ cần mô hình giới hạn: dùng để xem lại, không chấm nhãn. */
  specialActions?: true;
  /** Evaluation points from the perspective of the side that requested analysis. */
  score: number | null;
  /** Chưa đủ thông tin hoặc cây chỉ xét nước bàn, không thể đi tiếp theo luật. */
  limitedBy?: WeirdAnalysisLimit;
  /** Vòng hoàn tất cuối cùng, không ghi độ sâu yêu cầu thay thế. */
  depth: number;
  /** Điểm của nước đã đi tại cùng độ sâu, cùng thế gốc và góc nhìn với score. */
  playedScore?: number;
  /** Review lá tự chọn: phương án tốt nhất khi giữ lá và đi ngay, cùng vòng với playedScore. */
  keepCard?: { score: number; move: MoveInput | GhostInput };
  nodes: number;
};

export function evaluateWeirdBaseline(state: WeirdState, side: Color): number {
  let score = 0;
  for (const [square, piece] of state.board.entries()) {
    if (!piece) continue;
    const development = piece.type === 'p' ? 5 * (piece.color === 'w' ? rankOf(square) : 7 - rankOf(square))
      : piece.type === 'k' ? 0 : 2 * (7 - Math.abs(3.5 - rankOf(square)) - Math.abs(3.5 - fileOf(square)));
    const abilities = piece.abilities.filter((code) => live(piece, code)).length * 13;
    const value = VALUE[piece.type] + development + abilities + piece.boost * 5 - piece.fear * 10 - piece.wait * 12;
    score += piece.color === side ? value : -value;
  }
  return score;
}

export function orderValue(state: WeirdState, move: WeirdMove): number {
  const victim = move.kind === 'enpassant' ? 100 : VALUE[state.board[move.to]?.type ?? 'k'];
  // Dịch Chuyển (ruleset 4) đổi chỗ với quân mình: không phải nước ăn.
  const capture = move.kind === 'bash' || move.kind === 'pass' || move.kind === 'swap' ? 0 : victim;
  const promotion = move.promotion ? VALUE[move.promotion] - VALUE.p : 0;
  return capture + promotion + (move.kind === 'castle' || move.kind === 'forceCastle' ? 20 : 0);
}

export function toMoveInput(move: WeirdMove): MoveInput {
  return { from: nameOf(move.from), to: nameOf(move.to), via: move.kind, ...(move.promotion && { promotion: move.promotion }) };
}

type Step = { action: WeirdAction; move?: WeirdMove };
type Line = { score: number; steps: Step[] };
type ReviewNode = {
  status?: ReturnType<typeof weirdStatus>;
  hasBoardMove?: boolean;
  moves?: Step[];
  priority?: Step;
  score?: number;
  next: Map<Step, WeirdState | null>;
};

// Reuse only the exact state on the same path (including seen, decks and future weather).
// Never merge "equal-looking" boards: their repetition count, cards and RNG can differ.
const REVIEW_CACHE_DEPTH = 4;
const REVIEW_CACHE_EDGES = 8192;


export type WeirdEvaluator = (state: WeirdState, side: Color) => number;

/** Deterministic search of Weird actions. Extra rook actions keep the same maximizing side. */
export function analyseWeird(
  state: WeirdState,
  options: {
    mode?: 'hint' | 'review'; maxDepth?: number; maxNodes?: number; evaluate?: WeirdEvaluator;
    interactive?: boolean; now?: () => number; played?: WeirdAction; maxMs?: number;
    /** Optional explicit profile; interactive alone always means browser. */
    profile?: keyof typeof WEIRD_JUDGE_PROFILES;
    /** Only completed, exact iterations; never used by Hint or training. */
    onIteration?: (result: WeirdAnalysis) => void;
  } = {},
): WeirdAnalysis {
  const isHint = options.mode !== 'review';
  const profile = options.profile ?? (options.interactive ? 'browser' : undefined);
  const budget = profile ? WEIRD_JUDGE_PROFILES[profile][isHint ? 'hint' : 'review'] : null;
  const now = options.now ?? Date.now;
  const maxMs = Number.isFinite(options.maxMs) ? Math.max(1, options.maxMs!) : Infinity;
  const deadline = budget ? now() + Math.min(budget.ms, maxMs) : Infinity;
  const incremental = !isHint && Boolean(budget);
  const cache = new WeakMap<WeirdState, ReviewNode>();
  let cachedEdges = 0;
  const root = isHint ? weirdHintPosition(state) : state;
  const side = root.turn;
  const evaluate = options.evaluate ?? evaluateWeirdBaseline;
  const maxDepth = Number.isSafeInteger(options.maxDepth)
    ? Math.min(budget?.maxDepth ?? MAX_DEPTH, Math.max(1, options.maxDepth!)) : budget?.maxDepth ?? 3;
  const maxNodes = Number.isSafeInteger(options.maxNodes)
    ? Math.min(budget?.maxNodes ?? MAX_NODES, Math.max(1, options.maxNodes!)) : budget?.maxNodes ?? DEFAULT_NODES;
  // Đi trước nước đã chơi ở gốc để lấy điểm chính xác (cửa sổ đầy), không chạy engine thứ hai.
  const played = options.played;
  let roundScore: number | undefined;
  let playedScore: number | undefined;
  let nodes = 0;
  let limitedBy: WeirdAnalysisLimit | undefined;
  let roundSpecial = false, specialActions = false;
  // Chủ chỉ được đi nước giả; đối thủ có thể gặp bóng giả. Cây chỉ xét nước bàn không mô phỏng hai trường hợp này.
  const ghostInPlay = (position: WeirdState) => position.cards?.ghost != null && !position.cards.ghost.paused;
  // Với Hint, trạng thái đối thủ ẩn từ gốc không tự xuất hiện lại trong mô phỏng, kể cả khi hiệu ứng hết.
  // Dừng trước khi hỏi trạng thái ván để không biến bàn thiếu quân thành chiếu hết/hòa.
  const hiddenAtRoot: WeirdAnalysisLimit | undefined = isHint && root.cards?.fog && root.cards.fog.color !== side
    ? 'fog'
    : isHint && ghostInPlay(root) ? 'ghost'
    : isHint && root.cards?.pendingRevive ? 'card' : undefined;
  const noAnalysis = (limit: WeirdAnalysisLimit): WeirdAnalysis =>
    ({ best: null, line: [], score: null, depth: 0, nodes, limitedBy: limit });
  if (hiddenAtRoot) return noAnalysis(hiddenAtRoot);
  // Gợi ý chạy trên góc nhìn: không xét hoà thiếu quân khi đối thủ đang giấu quân.
  const statusOf = (position: WeirdState) => (isHint ? weirdViewStatus(position, side) : weirdStatus(position));

  // Only the recorded, legal cast competes with holding the card. Do not branch on
  // every target in the deck. A free cast can also precede a required Ghost action.
  const cast = !isHint && played && isCardAction(played) && root.cards?.[side].hand[played.hand] === played.card
    && (isGhostActive(root) || legalMoves(root).length > 0) ? playAction(root, played) : null;
  const afterCard = cast && cast !== 'forbidden' ? cast.state : undefined;
  let keepCard: WeirdAnalysis['keepCard'];
  // In this comparison count completed turns, not clicks. turnCard stays set for
  // a free card and Reinforce until its decoy/pass. A skip may return the same
  // side after a *completed* turn, so checking only next.turn would be wrong.
  const plyCost = (next: WeirdState) => afterCard
    && (next.cards?.turnCard || next.cards?.pendingRevive || next.extra !== null) ? 0 : 1;

  function search(position: WeirdState, depth: number, ply: number, alpha: number, beta: number,
    previous: readonly Step[]): Line | null {
    if (nodes >= maxNodes || (budget && nodes % 16 === 0 && now() >= deadline)) return null;
    nodes++;
    let entry: ReviewNode | undefined;
    if (incremental && ply <= REVIEW_CACHE_DEPTH) {
      entry = cache.get(position);
      if (!entry) { entry = { next: new Map() }; cache.set(position, entry); }
    }
    if (incremental && depth === 0) {
      const leaf = entry?.status ? { status: entry.status, hasBoardMove: entry.hasBoardMove! } : weirdReviewLeaf(position);
      if (entry) ({ status: entry.status, hasBoardMove: entry.hasBoardMove } = leaf);
      const status = leaf.status;
      if (status.over) return { score: !status.winner ? 0 : status.winner === side ? MATE - ply : -MATE + ply, steps: [] };
      if (position.cards?.ghost || position.cards?.pendingRevive || !leaf.hasBoardMove) roundSpecial = true;
      return { score: entry ? (entry.score ??= evaluate(position, side)) : evaluate(position, side), steps: [] };
    }
    const status = entry ? (entry.status ??= statusOf(position)) : statusOf(position);
    if (status.over) return {
      score: !status.winner ? 0 : status.winner === side ? MATE - ply : -MATE + ply, steps: [],
    };
    const legal = legalMoves(position);
    if (entry) entry.hasBoardMove = legal.length > 0;
    const ghostOwner = isGhostActive(position);
    const revivePending = position.cards?.pendingRevive?.color === position.turn;
    const forcedSpecial = ghostOwner || revivePending;
    if (!isHint && (position.cards?.ghost || revivePending || legal.length === 0)) roundSpecial = true;
    if (isHint && (ghostInPlay(position) || revivePending || legal.length === 0)) {
      limitedBy = ghostInPlay(position) ? 'ghost' : 'card';
      return null;
    }
    if (depth === 0) return { score: entry ? (entry.score ??= evaluate(position, side)) : evaluate(position, side), steps: [] };

    function candidates(): Step[] {
      const board = isHint ? legal : forcedSpecial ? [] : reviewBoardMoves(position);
      const ranked = board.map((move) => ({ move, action: toMoveInput(move), order: orderValue(position, move) }));
      const moves: Step[] = ranked.sort((a, b) => b.order - a.order);
      if (!isHint && (forcedSpecial || legal.length === 0)) {
        for (const action of reviewSpecialActions(position)) moves.push({ action });
        // The special branches can also include board choices in projected views.
        if (board.length) moves.sort((a, b) => (b.move ? orderValue(position, b.move) : 0) - (a.move ? orderValue(position, a.move) : 0));
      }
      return moves;
    }
    const moves = entry ? (entry.moves ??= candidates()) : candidates();
    const maximize = position.turn === side;
    const head = previous[0]?.action;
    const previousBest = head && moves.find(({ action }) => sameReviewAction(action, head));
    const preferred = previousBest ?? entry?.priority;
    // Go first with the recorded action and a full alpha–beta window to obtain an exact score.
    let actual: Step | undefined;
    if (position === root && played && !afterCard) {
      const choices = moves.filter((step) => sameReviewAction(step.action, played));
      if (choices.length > 1 && isMoveAction(played) && !played.via) {
        const selected = [...viewMoves(position), ...legal].find((move) => sameReviewAction(toMoveInput(move), played));
        actual = selected && choices.find((step) => step.move?.kind === selected.kind);
      } else actual = choices[0];
    }
    const ordered = actual || preferred
      ? [actual, actual !== preferred ? preferred : undefined, ...moves.filter((s) => s !== actual && s !== preferred)]
      : moves;
    let best: Line | undefined;
    for (const step of ordered) {
      if (!step) continue;
      let next = entry?.next.get(step);
      if (next === undefined) {
        // With explicit move kind + promotion, a true legal move without Fog/decoys resolves
        // to that same move in playWeird. Skip UI notation and view reconstruction in this case.
        next = step.move && (isHint || !position.cards
          || (incremental && !position.cards.ghost && !position.cards.fog && !position.cards.pendingRevive))
          ? advanceWeird(position, step.move, isHint).state
          : (() => {
            const applied = playAction(position, step.action);
            return applied && applied !== 'forbidden' ? applied.state : null;
          })();
        if (entry && ply < REVIEW_CACHE_DEPTH && cachedEdges < REVIEW_CACHE_EDGES) {
          entry.next.set(step, next);
          cachedEdges++;
        }
      }
      if (!next) continue;
      const cost = plyCost(next);
      const reply = search(next, depth - cost, ply + cost, alpha, beta,
        step === previousBest ? previous.slice(1) : []);
      if (!reply) return null;
      if (step === actual) roundScore = reply.score;
      if (!best || (maximize ? reply.score > best.score : reply.score < best.score)) {
        best = { score: reply.score, steps: [step, ...reply.steps] };
      }
      if (maximize) alpha = Math.max(alpha, best.score);
      else beta = Math.min(beta, best.score);
      if (alpha >= beta) break;
    }
    if (entry && best) entry.priority = best.steps[0];
    if (!best && !isHint && (forcedSpecial || legal.length === 0)) limitedBy = ghostOwner ? 'ghost' : 'card';
    return best ?? null;
  }

  const status = statusOf(root);
  if (status.over) return {
    best: null, line: [], score: status.winner ? (status.winner === side ? MATE : -MATE) : 0, depth: 0, nodes: 1,
  };
  if (isHint && legalMoves(root).length === 0) return noAnalysis('card');
  let line: Line = { score: evaluate(root, side), steps: [] };
  let depth = 0;
  let previousHold: Step[] = [], previousCast: Step[] = [];
  for (let attempt = 1; attempt <= maxDepth; attempt++) {
    // Chỉ áp dụng ưu tiên đường chính cho worker tương tác. Các bộ huấn luyện ngoài ván giữ thứ tự cũ.
    roundScore = undefined;
    roundSpecial = false;
    let completed = search(root, attempt, 0, -Infinity, Infinity, previousHold);
    if (!completed) break;
    if (budget) previousHold = completed.steps;
    if (afterCard && played) {
      const move = completed.steps[0]?.action;
      if (!move || !(isMoveAction(move) || isGhostAction(move))) break;
      // Independent full windows, one clock and one node budget. A cutoff from
      // the stronger line must never be published as the other line's score.
      const cost = plyCost(afterCard);
      const continuation = search(afterCard, attempt - cost, cost, -Infinity, Infinity, previousCast);
      if (!continuation) break;
      if (budget) previousCast = continuation.steps;
      keepCard = { score: completed.score, move };
      roundScore = continuation.score;
      roundSpecial = true;
      if (continuation.score > completed.score) {
        completed = { score: continuation.score, steps: [{ action: played }, ...continuation.steps] };
      }
    }
    playedScore = roundScore;
    specialActions = roundSpecial;
    depth = attempt;
    line = completed;
    if (incremental) options.onIteration?.(result());
    if (budget && line.score === MATE - 1) break;
  }
  if (depth === 0 && limitedBy) return noAnalysis(limitedBy);
  return result();

  function result(): WeirdAnalysis {
    const actions = line.steps.map(({ action }) => action);
    const boardPrefix: MoveInput[] = [];
    for (const action of actions) {
      if (!isMoveAction(action)) break;
      boardPrefix.push(action);
    }
    return {
      best: boardPrefix[0] ?? null, line: boardPrefix, score: line.score, depth, nodes,
      ...(boardPrefix.length !== actions.length && { actionLine: actions }),
      ...(specialActions ? { specialActions: true } : {}),
      ...(playedScore !== undefined && { playedScore }), ...(keepCard && { keepCard }), ...(limitedBy && { limitedBy }),
    };
  }
}
