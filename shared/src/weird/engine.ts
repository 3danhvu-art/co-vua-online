import type { Color } from '../rules';
import { rankOf, type WeirdState } from './board';
import type { GhostInput } from './cards/types';
import { advanceWeird, isCardAction, isGhostAction, isGhostActive, isMoveAction, legalMoves, playAction, toMoveInput, viewMoves, weirdHintPosition, weirdReviewLeaf, weirdStatus, weirdViewStatus, withSeen,
  type MoveInput, type WeirdAction } from './game';
import { reviewBoardMoves, reviewSpecialActions, sameReviewAction } from './reviewActions';
import type { WeirdMove } from './moves';
import { evaluateWeirdPosition, PIECE_VALUE } from './evaluate';
import { explainPosition, type WeirdBreakdown } from './explain';
import { mateAfterDefense } from './reviewDanger';
import { distance } from './weather/env';
import { ghostLeafKey, staticProjection, staticValue, staticScore, type StaticValue } from './reviewLeaves';
import { tacticalCards } from './reviewCards';
import { criticalBurn, dangerousPush, imminent, safeHintMoves, tacticalMove, weatherEmergency } from './forcing';
import { checkTurnLoss, type TurnProof } from './turnTactics';
import { MATE, reviewMove, type WeirdMoveReview } from './review';
import { stateFromHintSnapshot, weirdPublicSnapshot } from './view';

export { evaluateWeirdBaseline } from './evaluate';
export { MATE, toMoveInput };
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

export const WEIRD_ANALYSIS_LIMITS = {
  public: { maxDepth: 3, maxNodes: 4096, adaptivePublic: true },
  hint: { maxDepth: 4, maxNodes: 2048 },
  review: { maxDepth: 5, maxNodes: 4096 },
} as const;
const DEFAULT_NODES = 512;
const MAX_NODES = 4_096;
const MAX_DEPTH = 5;
const PUBLIC_BASE_NODES = 2048;

export type WeirdAnalysis = {
  best: MoveInput | null;
  /** Tiền tố chỉ có nước bàn, giữ tương thích với Hint và các bộ đo cũ. */
  line: MoveInput[];
  /** Chuỗi Review đầy đủ; chỉ có khi chuỗi chứa hành động ngoài nước bàn. */
  actionLine?: WeirdAction[];
  /** Biến của nước thực khi đối đáp có dùng bài, có thể khác biến tốt nhất. */
  playedActionLine?: WeirdAction[];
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
  keepCard?: { score: number; move: MoveInput | GhostInput };
  nodes: number;
  /** Điểm tĩnh đã có sẵn, không cần mở nút. Đếm riêng để kiểm tra chi phí. */
  reusedLeaves?: number;
  /** Đã chấm hết một lượt, kể cả bước Xe thêm, nhưng chưa kiểm tra các đòn đáp trả. */
  fallback?: true;
  breakdown?: WeirdBreakdown;
  review?: WeirdMoveReview;
  /** Kiểm chứng riêng đến hết lượt đáp, chỉ khi xem lại. */
  turnProof?: TurnProof;
};

export function orderValue(state: WeirdState, move: WeirdMove): number {
  const victim = move.kind === 'enpassant' ? 100 : PIECE_VALUE[state.board[move.to]?.type ?? 'k'];
  const capture = move.kind === 'pass' || (move.kind === 'bash' && !dangerousPush(state, move)) ? 0 : victim;
  const promotion = move.promotion ? PIECE_VALUE[move.promotion] - PIECE_VALUE.p : 0;
  return capture + promotion + (move.kind === 'castle' || move.kind === 'forceCastle' ? 20 : 0);
}

type Line = { score: number; moves: WeirdMove[]; actions?: WeirdAction[] };
type Step = WeirdMove | WeirdAction;
function boardMove(step: Step): step is WeirdMove {
  return 'kind' in step;
}
function prepend(step: Step, reply: Line): Line {
  const moves = boardMove(step) ? [step, ...reply.moves] : [];
  if (boardMove(step) && !reply.actions) return { score: reply.score, moves };
  const action = boardMove(step) ? toMoveInput(step) : step;
  return { score: reply.score, moves, actions: [action, ...(reply.actions ?? reply.moves.map(toMoveInput))] };
}

// Chỉ dùng lại con của đúng nút đã duyệt. Hai bàn giống nhau có thể khác lịch sử, bài và thời tiết.
type ReviewNode = {
  next: Map<Step, WeirdState | null>;
  choices?: Step[];
  priority?: Step;
  score?: number;
};

export type WeirdEvaluator = (state: WeirdState, side: Color) => number;

/** Deterministic search of Weird actions. Extra rook actions keep the same maximizing side. */
export function analyseWeird(
  state: WeirdState,
  options: {
    mode?: 'hint' | 'public' | 'review'; maxDepth?: number; maxNodes?: number;
    /** Chỉ dùng để tái lập dữ liệu tự đấu cũ với cùng thứ tự tìm và giới hạn. */
    phase4Corpus?: boolean;
    /** Thanh công khai có thể tìm thêm một lượt ở thế ít nhánh hoặc có đòn quyết định. */
    adaptivePublic?: boolean;
    /** Trả vòng đã hoàn tất ở ngân sách 4.1 nếu thanh vẫn đang tính tiếp. */
    onPublicPreview?: (result: WeirdAnalysis) => void;
    evaluate?: WeirdEvaluator; explain?: boolean;
    /** Chỉ chấm nước đã chơi khi xem lại bằng bộ đánh giá mặc định. */
    played?: WeirdAction;
    interactive?: boolean; now?: () => number; maxMs?: number;
    profile?: keyof typeof WEIRD_JUDGE_PROFILES;
    onIteration?: (result: WeirdAnalysis) => void;
  } = {},
): WeirdAnalysis {
  const projectWeather = options.mode !== 'review';
  const root = options.mode === 'review' ? state : options.mode === 'public'
    ? withSeen(stateFromHintSnapshot(weirdPublicSnapshot(state)))
    : weirdHintPosition(state);
  const side = root.turn;
  const evaluate = options.evaluate ?? evaluateWeirdPosition;
  const profile = options.profile ?? (options.interactive ? 'browser' : undefined);
  const budget = profile && options.mode !== 'public' ? WEIRD_JUDGE_PROFILES[profile][projectWeather ? 'hint' : 'review'] : null;
  const now = options.now ?? Date.now;
  const maxMs = Number.isFinite(options.maxMs) ? Math.max(1, options.maxMs!) : Infinity;
  const deadline = budget ? now() + Math.min(budget.ms, maxMs) : Infinity;
  const maxDepth = Number.isSafeInteger(options.maxDepth)
    ? Math.min(budget?.maxDepth ?? MAX_DEPTH, Math.max(1, options.maxDepth!)) : budget?.maxDepth ?? 3;
  const maxNodes = Number.isSafeInteger(options.maxNodes)
    ? Math.min(budget?.maxNodes ?? MAX_NODES, Math.max(1, options.maxNodes!)) : budget?.maxNodes ?? DEFAULT_NODES;
  // Bộ chấm tùy chỉnh của các bài đo trên main đếm từng hành động, kể cả nửa lượt Xe.
  // Bộ mặc định luôn tính trọn lượt và mở rộng các nước chiến thuật.
  const input = !projectWeather ? options.played : undefined;
  const cast = input && isCardAction(input) && root.cards?.[side].hand[input.hand] === input.card
    && (isGhostActive(root) || legalMoves(root).length > 0) ? playAction(root, input) : null;
  const afterCard = cast && cast !== 'forbidden' ? cast.state : undefined;
  const actionDepth = !projectWeather && !!options.evaluate && !afterCard;
  // Miễn phí, đi giả, chọn ô Phục Sinh và nửa lượt Xe phải được xử lý trước khi hết lượt.
  // Cùng bên đi sau khi đối thủ bị mất lượt vẫn là một lượt đã hoàn tất.
  function turnCost(next: WeirdState) {
    if (actionDepth) return 1;
    return next.extra !== null || next.cards?.pendingRevive || next.cards?.turnCard ? 0 : 1;
  }
  let keepCard: WeirdAnalysis['keepCard'];
  const cache = budget && !projectWeather ? new WeakMap<WeirdState, ReviewNode>() : undefined;
  let cachedEdges = 0;
  const liveSearch = projectWeather && !options.phase4Corpus;
  const suggest = liveSearch && options.mode !== 'public';
  const adaptive = options.mode === 'public' && options.adaptivePublic && liveSearch;
  let nodes = 0;
  let limit = maxNodes;
  let preferred: WeirdMove | undefined;
  let defense: WeirdMove | undefined;
  let thirdRound = false;
  // A check that can only be answered by taking the offered piece
  // needs one further turn to distinguish a sacrifice from a hanging piece.
  const offers = adaptive && !options.evaluate ? new Set<WeirdMove>() : undefined;
  const reviewCards = !projectWeather && !options.evaluate && !!root.cards && maxNodes >= 1024;
  // A free card may change very little of the resulting board. Share
  // only stand-pat scores, with bounded storage and bounded cache hits.
  const compareCard = reviewCards && input && isCardAction(input);
  const wide = compareCard && legalMoves(root).length >= 24;
  const paired = wide && !!afterCard;
  const revival = paired && input.card === 'revive';
  const loneKing = paired && root.board.every(p => !p || p.color === side || p.type === 'k');
  const share = compareCard && !!afterCard && ['cleanse', 'revive', 'expose'].includes(input.card);
  const sharedLeaves = afterCard && (share || (wide && ['cool', 'reinforce'].includes(input.card)))
    ? new Map<string, StaticValue>() : undefined;
  const decoys = compareCard && input.card === 'reinforce' ? new Map<string, number>() : undefined;
  const reuseLimit = Math.min(maxNodes, 4096);
  let reused = 0;
  const pieces = wide ? root.board.filter(Boolean).length : 0;
  // In crowded positions a revival often leaves the same principal reply.
  const replies = compareCard && (!share || (wide && pieces > 20 && input.card === 'revive'))
    ? new Map<number, Step>() : undefined;
  // Dùng lại trạng thái chiếu và danh sách nước đáp đã tính khi xét kết quả ở vòng đầu.
  // Cùng mốc tàn cuộc với bộ tự đấu. Giữ thứ tự cũ khi còn đông quân.
  const forcing = adaptive && !options.evaluate && root.board.filter(Boolean).length <= 12
    ? new Set<WeirdMove>() : undefined;
  // Gợi ý chạy trên góc nhìn: không xét hoà thiếu quân khi đối thủ đang giấu quân.
  const statusOf = (position: WeirdState) => (projectWeather ? weirdViewStatus(position, side) : weirdStatus(position));

  const noAnalysis = (limitedBy: WeirdAnalysisLimit): WeirdAnalysis =>
    ({ best: null, line: [], score: null, depth: 0, nodes, limitedBy });
  if (suggest && root.cards?.fog && root.cards.fog.color !== side) return noAnalysis('fog');
  if (suggest && root.cards?.ghost && !root.cards.ghost.paused) return noAnalysis('ghost');
  if (suggest && root.cards?.pendingRevive) return noAnalysis('card');
  let roundSpecial = false, specialActions = false;
  const round: { played?: Line } = {};
  let completedPlayed: Line | undefined;
  const extensions = maxNodes >= 1024 && (root.weather || root.board.some((p) => p?.abilities.length)) ? 4 : 2;

  // Probe before expanding a leaf. Even identical static boards can
  // differ in repetition, forced moves, card defenses or weather outcomes.
  function cachedLeaf(next: WeirdState, score: number, alpha: number, beta: number): Line | undefined {
    const status = weirdStatus(next);
    if (status.over || status.check || weatherEmergency(next) || criticalBurn(next)) return;
    const moves = legalMoves(next);
    if (!moves.some(m => m.kind !== 'pass')) return;
    const cutoff = next.turn === side ? score >= beta : score <= alpha;
    if (!cutoff && moves.some(m => tacticalMove(next, m))) return;
    reused++;
    return { score, moves: [] };
  }

  function visitCheck() {
    if (nodes >= limit || (budget && now() >= deadline)) return false;
    nodes++;
    return true;
  }

  function search(
    position: WeirdState, depth: number, ply: number, alpha: number, beta: number,
    extension = extensions, rootMove?: WeirdMove, turns = ply,
  ): Line | null {
    if (nodes >= limit || (budget && (nodes + reused) % 16 === 0 && now() >= deadline)) return null;
    if (adaptive && nodes === 768 && options.onPublicPreview) options.onPublicPreview(completedResult());
    const projection = sharedLeaves && !depth && reused < reuseLimit ? staticProjection(position, side, revival) : undefined;
    const saved = projection && sharedLeaves?.get(projection.key);
    if (projection && saved !== undefined) {
      const hit = cachedLeaf(position, staticScore(position, saved, projection), alpha, beta);
      if (hit) return hit;
    }
    const leaf = !projectWeather && options.evaluate && depth === 0 ? weirdReviewLeaf(position) : undefined;
    const status = leaf?.status ?? statusOf(position);
    const decoy = decoys && !depth && !status.over && reused < reuseLimit ? ghostLeafKey(position) : undefined;
    const ghostScore = decoy && decoys?.get(decoy);
    if (typeof ghostScore === 'number') {
      roundSpecial = true;
      reused++;
      return { score: ghostScore, moves: [] };
    }
    nodes++;
    if (status.over) return {
      score: !status.winner ? 0 : status.winner === side ? MATE - ply : -MATE + ply,
      moves: [],
    };
    // A nonterminal position cannot beat a win on the next completed turn.
    // The played action has a full window, so this only cuts inferior siblings.
    if (compareCard && position.turn === side && alpha >= MATE - ply - 1 && position.extra === null
        && !position.cards?.pendingRevive) return { score: MATE - ply - 1, moves: [] };
    if (offers && rootMove && position.turn !== side && status.check && rootMove.kind === 'normal'
      && !root.board[rootMove.to] && ['q','r','b','n'].includes(root.board[rootMove.from]!.type)) {
      const replies = legalMoves(position);
      if (replies.length && replies.every(m => m.to === rootMove.to)) offers.add(rootMove);
    }
    if (forcing && rootMove && position.turn !== side && (status.check || legalMoves(position).length <= 2)) {
      forcing.add(rootMove);
    }
    // Thế chưa kết thúc chỉ có thể thắng sớm nhất ở hành động kế tiếp.
    if (thirdRound && alpha >= MATE - ply - 1) return { score: MATE - ply - 1, moves: [] };
    let entry: ReviewNode | undefined;
    if (cache && ply <= 4) {
      entry = cache.get(position);
      if (!entry) { entry = { next: new Map() }; cache.set(position, entry); }
    }
    const standPat = () => {
      if (!projection || !sharedLeaves) return evaluate(position, side);
      const value = saved ?? staticValue(position, side, projection);
      if (!saved && sharedLeaves.size + (decoys?.size ?? 0) < reuseLimit) sharedLeaves.set(projection.key, value);
      return staticScore(position, value, projection);
    };
    const staticLine = (): Line => ({
      score: entry ? (entry.score ??= standPat()) : standPat(), moves: [],
    });
    if (leaf) {
      if (position.cards?.ghost || position.cards?.fog || position.cards?.pendingRevive || !leaf.hasBoardMove) roundSpecial = true;
      return staticLine();
    }
    const legal = position === root ? rootMoves : legalMoves(position);
    const forced = isGhostActive(position) || !!position.cards?.pendingRevive;
    const special = !projectWeather && (forced || !!position.cards?.ghost || !!position.cards?.fog || !legal.length);
    if (suggest && (forced || !legal.length)) return null;
    if (special) roundSpecial = true;
    // A tactical recapture can open a revival prompt beyond the main depth.
    // Finish that turn (including declining) before evaluating its consequences.
    if (depth === 0 && (extension === 0 || special) && position.extra === null && !position.cards?.pendingRevive) {
      const result = staticLine();
      if (decoy && decoys && decoys.size + (sharedLeaves?.size ?? 0) < reuseLimit) decoys.set(decoy, result.score);
      return result;
    }

    const maximize = position.turn === side;
    const all = special ? forced ? [] : reviewBoardMoves(position) : legal;
    if (!special && !all.length) return staticLine();
    const burn = depth === 0 && !options.evaluate && !options.phase4Corpus && criticalBurn(position);
    const quiet = depth === 0 && !status.check && position.extra === null && !weatherEmergency(position)
      && !burn
      && all.some((move) => move.kind !== 'pass');
    // Ưu tiên biến tốt của vòng trước. Nếu sắp có thiên tai, thử lại cách phòng thủ
    // vừa hiệu quả ở nhánh bên cạnh, nhưng chỉ khi nước đó vẫn trong danh sách hợp lệ.
    const danger = liveSearch && imminent(position)?.squares;
    const useDefense = (danger || thirdRound) && ply === 1 && position.turn !== side;
    // Nếu số lựa chọn hai lượt của bên đi ước tính vẫn vừa ngân sách cơ bản thì
    // giữ nước tốt vòng trước. Khi cây rộng và hơn ít nhất một Hậu, thử nước ép trước.
    const forcingMoves = thirdRound && position === root && line.score >= PIECE_VALUE.q
      && nodes + all.length ** 2 > PUBLIC_BASE_NODES ? forcing : undefined;
    // Break ties by king opposition in lone-king endings. For a revival,
    // try advanced destinations first without dropping any quiet defense.
    const king = loneKing && !maximize ? position.board.findIndex(p => p?.type === 'k' && p.color === side) : -1;
    const priority = (move: WeirdMove) => {
      if (thirdRound && position === root && offers?.has(move)) return Infinity;
      if (forcingMoves?.has(move)) return Number.MAX_SAFE_INTEGER;
      if (position === root && move === preferred) return Number.MAX_SAFE_INTEGER - 1;
      if (useDefense && defense && move.from === defense.from && move.to === defense.to
        && move.kind === defense.kind && move.promotion === defense.promotion) return Infinity;
      const rescue = danger && danger.includes(move.from) && !danger.includes(move.to)
        ? PIECE_VALUE[position.board[move.from]!.type] : 0;
      const tie = king >= 0 ? -distance(move.to, king)
        : revival ? (position.turn === 'w' ? 1 : -1) * rankOf(move.to) : 0;
      return orderValue(position, move) + rescue + tie;
    };
    // Không lưu danh sách đã lọc ở lá tĩnh vì vòng sau phải duyệt cả nước yên.
    const choices = (): Step[] => {
      const ordered: Step[] = (quiet ? all.filter(m => tacticalMove(position, m)) : [...all])
        .sort((a, b) => priority(b) - priority(a));
      if (special) ordered.push(...reviewSpecialActions(position));
      else if (reviewCards && depth > 0 && (turns === 1 || turns === 2))
        ordered.push(...tacticalCards(position, status.check, turns === 1));
      return ordered;
    };
    // A depth-zero check evasion must not reuse a list with optional free
    // cards, nor cache an incomplete list for a deeper iteration.
    const candidates = entry && !quiet && (!reviewCards || depth > 0) ? (entry.choices ??= choices()) : choices();
    let actual: Step | undefined;
    if (position === root && input && !afterCard) {
      // Khi castle và Force Castle cùng đích, khớp thứ tự của playAction trước khi sắp xếp.
      const move = isMoveAction(input) && !input.via
        ? [...viewMoves(position), ...legal].find(m => sameReviewAction(toMoveInput(m), input)) : undefined;
      const target = move ? toMoveInput(move) : input;
      actual = candidates.find(m => sameReviewAction(boardMove(m) ? toMoveInput(m) : m, target));
    }
    // Chấm hành động thực trước với cửa sổ đầy. Dùng lại biến tốt vòng trước nếu vẫn hợp lệ.
    // Reorder only candidates the engine generated in this exact position.
    // Preserve the actual move's full window, even when a sibling cut off.
    const slot = turns * 4 + (maximize ? 2 : 0) + (position.cards?.turnCard ? 1 : 0);
    const suggestion = turns > 0 ? replies?.get(slot) : undefined;
    const matching = suggestion && candidates.find(m => boardMove(suggestion)
      ? boardMove(m) && m.from === suggestion.from && m.to === suggestion.to
        && m.kind === suggestion.kind && m.promotion === suggestion.promotion
      : !boardMove(m) && sameReviewAction(m, suggestion));
    // After a decoy the previous iteration often tries to take the waiting
    // piece. Prefer the latest refutation only if regenerated on this board.
    const preferReply = !afterCard || (paired && position.cards?.ghost && !maximize);
    const first = preferReply ? matching ?? entry?.priority : entry?.priority ?? matching;
    // A wide endgame can hide a quiet mate among dozens of rook or queen moves.
    // Rank previously visited children once, preserving the actual and PV moves.
    let ordered = candidates;
    if (wide && pieces <= 12 && depth >= 3 && !turns && entry) {
      ordered = candidates.map(step => {
        const child = entry.next.get(step);
        let rank = 0;
        if (child && child.turn !== side && boardMove(step)) {
          const result = weirdStatus(child);
          if (result.over) rank = result.winner === side ? 8 : 0;
          else rank = Number(result.check) * 4 + Math.max(0, 3 - legalMoves(child).length);
        }
        return { step, rank };
      }).sort((a, b) => b.rank - a.rank).map(item => item.step);
    }
    const moves = actual || first ? [
      ...(actual ? [actual] : []),
      ...(first && first !== actual && candidates.includes(first) ? [first] : []),
      ...ordered.filter(m => m !== actual && m !== first),
    ] : ordered;
    let best = quiet ? staticLine() : undefined;
    if (best) {
      if (maximize) alpha = Math.max(alpha, best.score);
      else beta = Math.min(beta, best.score);
      if (alpha >= beta) return best;
    }
    for (const step of moves) {
      const move = boardMove(step) ? step : undefined;
      let next = entry?.next.get(step);
      if (next === undefined) {
        if (move && !special) next = advanceWeird(position, move, projectWeather).state;
        else {
          const applied = playAction(position, boardMove(step) ? toMoveInput(step) : step);
          next = applied && applied !== 'forbidden' ? applied.state : null;
        }
        if (entry && ply < 4 && cachedEdges < 8192) {
          entry.next.set(step, next);
          cachedEdges++;
        }
      }
      if (!next) continue;
      const cost = turnCost(next);
      // Free tactical cards do not advance the turn or the mate distance.
      const distance = afterCard || 'card' in step ? cost : 1;
      // Principal variation search at the two wide roots only. Both start
      // with a full window. Re-search every improving probe before grading.
      const probe = paired && (position === root || position === afterCard)
        && !turns && maximize && !!best && alpha + 1 < beta;
      const remaining = Math.max(0, depth - cost);
      const extra = depth === 0 ? Math.max(0, extension - cost) : extension;
      let reply = search(next, remaining, ply + distance, alpha, probe ? alpha + 1 : beta,
        extra, position === root && depth === 1 ? move : undefined, turns + cost);
      if (probe && reply && reply.score > alpha && reply.score < beta) {
        reply = search(next, remaining, ply + distance, alpha, beta, extra, undefined, turns + cost);
      }
      if (!reply) return null;
      // At the horizon, look one move further after a forced defense.
      // A mating reply only makes this choice worse for the mover. Skip the
      // probe when its ordinary score already loses the comparison.
      // When the root itself has few moves, check alternatives as well:
      // losing all of them is different from missing a safe escape.
      // Only a few decoys remain. Each changes the attacker's view, so
      // probe the next check on its own state, including the pass.
      const limitedGhost = forced && 'ghost' in step && candidates.length <= 4;
      if (reviewCards && depth === 1 && turns >= 2 && (!forced || limitedGhost)
        && cost === 1 && next.turn !== position.turn
        && (limitedGhost || (!legal.length && 'card' in step) || (move && (legal.length === 1 || narrowRoot)
          && (maximize ? -reply.score : reply.score) >= PIECE_VALUE.q))
        && (maximize ? reply.score > alpha : reply.score < beta) && Math.abs(reply.score) < MATE / 2) {
        const check = mateAfterDefense(next, visitCheck);
        if (check === null) return null;
        if (check) reply = { score: (next.turn === side ? 1 : -1) * (MATE - ply - distance - 1), moves: [check] };
      }
      if (step === actual) round.played = prepend(step, reply);
      if (!best || (maximize ? reply.score > best.score : reply.score < best.score)) {
        best = prepend(step, reply);
        if (entry) entry.priority = step;
      }
      if (maximize) alpha = Math.max(alpha, best.score);
      else beta = Math.min(beta, best.score);
      // Compare card and hold using the previous principal reply when
      // available. At card-only roots prefer a proven sibling cutoff.
      if (replies && turns > 0 && (afterCard ? step === entry?.priority : alpha >= beta)) {
        replies.set(slot, step);
      }
      if (alpha >= beta) break;
      // A win at the next completed turn cannot be improved. At the root
      // we must still search the move being graded with a full window.
      if (reviewCards && ply > 0 && (maximize ? best.score : -best.score) >= MATE - ply - 1) break;
      // Hai vòng trước đã loại trừ thắng trong một hoặc hai hành động.
      // Một nhánh thắng trong ba hành động ở gốc đã đạt điểm cao nhất có thể.
      if (thirdRound && position === root && best.score >= MATE - 3) break;
      // Đã có một biến thắng trọn vẹn. Cho phép kiểm tra các nước khác để tìm đường
      // thắng ngắn hơn, vẫn tôn trọng ngân sách của bên gọi và chỉ trả vòng đã xong.
      if (forcingMoves?.size && best.score >= MATE / 2) limit = Math.min(maxNodes, WEIRD_ANALYSIS_LIMITS.public.maxNodes);
    }
    if (useDefense && best?.moves.length) defense = best.moves[0];
    return best ?? null;
  }

  const status = statusOf(root);
  if (status.over) return {
    best: null, line: [], score: status.winner ? (status.winner === side ? MATE : -MATE) : 0, depth: 0, nodes: 1,
  };
  if (suggest && !legalMoves(root).length) return noAnalysis('card');
  const rootMoves = suggest ? safeHintMoves(root, legalMoves(root)) : legalMoves(root);
  // Grading a board move compares it to all other moves at this root.
  // Card review already has two full searches (cast/hold), so extend only
  // forced defenses there, on both sides of the comparison.
  const narrowRoot = !compareCard && rootMoves.length > 0 && rootMoves.length <= 4;
  // Proofs use the real hands only in post-game Review. Charge every action
  // to the same search budget. An incomplete probe gives no verdict.
  let turnProof: TurnProof | undefined;
  if (input && root.cards && !options.evaluate && rootMoves.length <= 4 && maxDepth >= 2 && maxNodes >= 1024) {
    const cap = Math.min(4096, Math.floor(maxNodes / 4));
    const until = budget ? Math.min(deadline, now() + Math.min(budget.ms, maxMs) * 0.15) : Infinity;
    turnProof = checkTurnLoss(root, input, () => {
      if (nodes >= cap || (budget && now() >= until)) return false;
      nodes++;
      return true;
    });
    if (turnProof && turnProof.kind !== 'escape' && turnProof.kind !== 'continuation') {
      const { kind, defense, reply, alternative } = turnProof;
      const sequence = alternative ?? [...defense, ...reply];
      const firstCard = sequence.findIndex(a => !isMoveAction(a));
      const prefix = (firstCard === -1 ? sequence : sequence.slice(0, firstCard)) as MoveInput[];
      const distance = reply.length > 0 || (kind === 'forcedLoss' && alternative) ? 2 : 1;
      const score = kind === 'forcedLoss' ? -MATE + distance : 0;
      const result: WeirdAnalysis = {
        turnProof, line: prefix, best: prefix[0] ?? null, score, nodes, depth: 2, specialActions: true,
        playedScore: kind === 'savedDraw' ? 0 : -MATE + (reply.length ? 2 : 1),
      };
      if (firstCard !== -1) result.actionLine = sequence;
      if (options.explain) result.breakdown = explainPosition(root, score === 0 ? 0 : null);
      return result;
    }
  }
  let line: Line = { score: evaluate(root, side), moves: [] };
  if (suggest && !rootMoves.length) return { best: null, line: [], score: line.score, depth: 0, nodes: 1 };
  let depth = 0;
  // Dành đủ nút cho một lượt tĩnh hoàn chỉnh nếu vòng tìm chiến thuật đầu tiên bị ngắt.
  // Mỗi Xe có tối đa 14 ô và một lựa chọn bỏ lượt sau Force Castle.
  const reserve = 1 + rootMoves.length + 15 * rootMoves.filter(m => m.kind === 'forceCastle').length;
  if (suggest && maxNodes >= 2 * reserve) limit -= reserve;
  for (let attempt = 1; attempt <= maxDepth; attempt++) {
    round.played = undefined;
    roundSpecial = false;
    // Giữ độ dài tìm tĩnh cũ ở hai vòng đầu. Dành phần còn lại cho thế ít nhánh,
    // đang bị chiếu hoặc đã có chênh lệch khoảng một quân nhẹ.
    if (adaptive && attempt > 2 && (Math.abs(line.score) >= MATE / 2
      || (nodes > 384 && Math.abs(line.score) < PIECE_VALUE.n && !status.check && !offers?.size))) break;
    thirdRound = !!adaptive && attempt === 3 && !options.evaluate;
    // Chỉ mở thêm ngân sách ở vòng ba khi bên đi đã hơn ít nhất giá trị Xe.
    if (adaptive) limit = Math.min(limit, thirdRound && line.score >= PIECE_VALUE.r ? 3072 : PUBLIC_BASE_NODES);
    let completed = search(root, attempt, 0, -Infinity, Infinity, adaptive && attempt <= 2 ? 2 : extensions);
    limit = maxNodes;
    if (!completed) {
      if (suggest && depth === 0) line = search(root, 1, 0, -Infinity, Infinity, 0) ?? line;
      break;
    }
    // So cả hai nhánh với cửa sổ đầy, cùng ngân sách. Chỉ công bố khi cả hai đã xong.
    if (afterCard && input) {
      const move = completed.actions?.[0] ?? (completed.moves[0] && toMoveInput(completed.moves[0]));
      if (!move || !(isMoveAction(move) || isGhostAction(move))) break;
      const cost = turnCost(afterCard);
      const continuation = search(afterCard, attempt - cost, cost, -Infinity, Infinity);
      if (!continuation) break;
      keepCard = { score: completed.score, move };
      round.played = prepend(input, continuation);
      roundSpecial = true;
      if (continuation.score > completed.score) completed = round.played;
    }
    if (liveSearch) preferred = completed.moves[0];
    depth = attempt;
    line = completed;
    completedPlayed = round.played;
    specialActions = roundSpecial || !!completed.actions || !!completedPlayed?.actions;
    if (cache && options.onIteration) options.onIteration(completedResult());
    if (budget && line.score === MATE - 1) break;
  }
  return completedResult();

  // Đọc kết quả vòng trước kể cả khi vòng hiện tại đang chấm dở một nhánh.
  function completedResult(): WeirdAnalysis {
    const actions = line.moves.map(toMoveInput);
    const result: WeirdAnalysis = { best: actions[0] ?? null, line: actions, score: line.score, depth, nodes };
    if (!depth && actions.length) result.fallback = true;
    if (reused) result.reusedLeaves = reused;
    if (keepCard) result.keepCard = keepCard;
    if (line.actions) result.actionLine = line.actions;
    if (completedPlayed?.actions && (completedPlayed.actions.slice(1).some(isCardAction)
      || (completedPlayed.score < -MATE / 2 && isCardAction(completedPlayed.actions[0])))
      && (!line.actions || !sameReviewAction(line.actions[0], completedPlayed.actions[0])))
      result.playedActionLine = completedPlayed.actions;
    if (turnProof) result.turnProof = turnProof;
    if (specialActions) result.specialActions = true;
    if (completedPlayed) result.playedScore = completedPlayed.score;
    if (completedPlayed && !specialActions && !turnProof && !options.evaluate) {
      const { score, moves } = completedPlayed;
      result.review = reviewMove(root, line.score, score, moves, moves.map(toMoveInput));
    }
    if (options.explain && !options.evaluate) {
      const whiteScore = side === 'w' ? line.score : -line.score;
      result.breakdown = explainPosition(root, Math.abs(whiteScore) >= MATE / 2 ? null : whiteScore);
    }
    return result;
  }
}
