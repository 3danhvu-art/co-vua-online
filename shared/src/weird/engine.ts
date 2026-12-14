import type { Color } from '../rules';
import { nameOf, type WeirdState } from './board';
import { advanceWeird, legalMoves, weirdHintPosition, weirdStatus, weirdViewStatus, withSeen, type MoveInput } from './game';
import type { WeirdMove } from './moves';
import { evaluateWeirdPosition, PIECE_VALUE } from './evaluate';
import { explainPosition, type WeirdBreakdown } from './explain';
import { dangerousPush, imminent, safeHintMoves, tacticalMove, weatherEmergency } from './forcing';
import { MATE, reviewMove, type WeirdMoveReview } from './review';
import { stateFromHintSnapshot, weirdPublicSnapshot } from './view';

export { evaluateWeirdBaseline } from './evaluate';
export { MATE };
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
  line: MoveInput[];
  /** Evaluation points from the perspective of the side that requested analysis. */
  score: number;
  depth: number;
  nodes: number;
  /** Đã chấm hết một lượt, kể cả bước Xe thêm, nhưng chưa kiểm tra các đòn đáp trả. */
  fallback?: true;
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
    /** Chỉ dùng để tái lập dữ liệu tự đấu cũ với cùng thứ tự tìm và giới hạn. */
    phase4Corpus?: boolean;
    /** Thanh công khai có thể tìm thêm một lượt ở thế ít nhánh hoặc có đòn quyết định. */
    adaptivePublic?: boolean;
    /** Trả vòng đã hoàn tất ở ngân sách 4.1 nếu thanh vẫn đang tính tiếp. */
    onPublicPreview?: (result: WeirdAnalysis) => void;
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
  const liveSearch = projectWeather && !options.phase4Corpus;
  const suggest = liveSearch && options.mode !== 'public';
  const adaptive = options.mode === 'public' && options.adaptivePublic && liveSearch;
  let nodes = 0;
  let limit = maxNodes;
  let preferred: WeirdMove | undefined;
  let defense: WeirdMove | undefined;
  let thirdRound = false;
  // Dùng lại trạng thái chiếu và danh sách nước đáp đã tính khi xét kết quả ở vòng đầu.
  // Cùng mốc tàn cuộc với bộ tự đấu. Giữ thứ tự cũ khi còn đông quân.
  const forcing = adaptive && !options.evaluate && root.board.filter(Boolean).length <= 12
    ? new Set<WeirdMove>() : undefined;
  // Gợi ý chạy trên góc nhìn: không xét hoà thiếu quân khi đối thủ đang giấu quân.
  const statusOf = (position: WeirdState) => (projectWeather ? weirdViewStatus(position, side) : weirdStatus(position));

  const input = options.mode === 'review' && !options.evaluate && !root.cards?.ghost && !root.cards?.fog
    ? options.played : undefined;
  const played = input && legalMoves(root).find((m) => nameOf(m.from) === input.from && nameOf(m.to) === input.to
    && (!input.via || m.kind === input.via) && input.promotion === m.promotion);
  const round: { played?: Line } = {};
  let completedPlayed: Line | undefined;
  const extensions = maxNodes >= 1024 && (root.weather || root.board.some((p) => p?.abilities.length)) ? 4 : 2;

  function search(
    position: WeirdState, depth: number, ply: number, alpha: number, beta: number,
    extension = extensions, rootMove?: WeirdMove,
  ): Line | null {
    if (nodes >= limit) return null;
    if (adaptive && nodes === 768 && options.onPublicPreview) options.onPublicPreview(completedResult());
    nodes++;
    const status = statusOf(position);
    if (status.over) return {
      score: !status.winner ? 0 : status.winner === side ? MATE - ply : -MATE + ply,
      moves: [],
    };
    if (forcing && rootMove && position.turn !== side && (status.check || legalMoves(position).length <= 2)) {
      forcing.add(rootMove);
    }
    // Thế chưa kết thúc chỉ có thể thắng sớm nhất ở hành động kế tiếp.
    if (thirdRound && alpha >= MATE - ply - 1) return { score: MATE - ply - 1, moves: [] };
    if (depth === 0 && extension === 0 && position.extra === null) return { score: evaluate(position, side), moves: [] };

    const maximize = position.turn === side;
    const all = ply === 0 ? rootMoves : legalMoves(position);
    if (!all.length) return { score: evaluate(position, side), moves: [] }; // Chỉ còn thẻ bài hoặc không có gợi ý an toàn.
    const quiet = depth === 0 && !status.check && position.extra === null && !weatherEmergency(position)
      && all.some((move) => move.kind !== 'pass');
    const candidates = quiet ? all.filter((move) => tacticalMove(position, move)) : all;
    // Ưu tiên biến tốt của vòng trước. Nếu sắp có thiên tai, thử lại cách phòng thủ
    // vừa hiệu quả ở nhánh bên cạnh, nhưng chỉ khi nước đó vẫn trong danh sách hợp lệ.
    const danger = liveSearch && imminent(position)?.squares;
    const useDefense = (danger || thirdRound) && ply === 1 && position.turn !== side;
    // Nếu số lựa chọn hai lượt của bên đi ước tính vẫn vừa ngân sách cơ bản thì
    // giữ nước tốt vòng trước. Khi cây rộng và hơn ít nhất một Hậu, thử nước ép trước.
    const forcingMoves = thirdRound && ply === 0 && line.score >= PIECE_VALUE.q
      && nodes + all.length ** 2 > PUBLIC_BASE_NODES ? forcing : undefined;
    const priority = (move: WeirdMove) => {
      if (forcingMoves?.has(move)) return Number.MAX_SAFE_INTEGER;
      if (ply === 0 && move === preferred) return Number.MAX_SAFE_INTEGER - 1;
      if (useDefense && defense && move.from === defense.from && move.to === defense.to
        && move.kind === defense.kind && move.promotion === defense.promotion) return Infinity;
      const rescue = danger && danger.includes(move.from) && !danger.includes(move.to)
        ? PIECE_VALUE[position.board[move.from]!.type] : 0;
      return orderValue(position, move) + rescue;
    };
    const moves = [...candidates].sort((a, b) => priority(b) - priority(a));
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
        depth === 0 ? Math.max(0, extension - cost) : extension, ply === 0 && depth === 1 ? move : undefined);
      if (!reply) return null;
      if (compare) round.played = { score: reply.score, moves: [move, ...reply.moves] };
      if (!best || (maximize ? reply.score > best.score : reply.score < best.score)) {
        best = { score: reply.score, moves: [move, ...reply.moves] };
      }
      if (maximize) alpha = Math.max(alpha, best.score);
      else beta = Math.min(beta, best.score);
      if (alpha >= beta) break;
      // Hai vòng trước đã loại trừ thắng trong một hoặc hai hành động.
      // Một nhánh thắng trong ba hành động ở gốc đã đạt điểm cao nhất có thể.
      if (thirdRound && ply === 0 && best.score >= MATE - 3) break;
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
  const rootMoves = suggest ? safeHintMoves(root, legalMoves(root)) : legalMoves(root);
  let line: Line = { score: evaluate(root, side), moves: [] };
  if (suggest && !rootMoves.length) return { best: null, line: [], score: line.score, depth: 0, nodes: 1 };
  let depth = 0;
  // Dành đủ nút cho một lượt tĩnh hoàn chỉnh nếu vòng tìm chiến thuật đầu tiên bị ngắt.
  // Mỗi Xe có tối đa 14 ô và một lựa chọn bỏ lượt sau Force Castle.
  const reserve = 1 + rootMoves.length + 15 * rootMoves.filter(m => m.kind === 'forceCastle').length;
  if (suggest && maxNodes >= 2 * reserve) limit -= reserve;
  for (let attempt = 1; attempt <= maxDepth; attempt++) {
    round.played = undefined;
    // Giữ độ dài tìm tĩnh cũ ở hai vòng đầu. Dành phần còn lại cho thế ít nhánh,
    // đang bị chiếu hoặc đã có chênh lệch khoảng một quân nhẹ.
    if (adaptive && attempt > 2 && (Math.abs(line.score) >= MATE / 2
      || (nodes > 384 && Math.abs(line.score) < PIECE_VALUE.n && !status.check))) break;
    thirdRound = !!adaptive && attempt === 3 && !options.evaluate;
    // Chỉ mở thêm ngân sách ở vòng ba khi bên đi đã hơn ít nhất giá trị Xe.
    if (adaptive) limit = Math.min(limit, thirdRound && line.score >= PIECE_VALUE.r ? 3072 : PUBLIC_BASE_NODES);
    const completed = search(root, attempt, 0, -Infinity, Infinity, adaptive && attempt <= 2 ? 2 : extensions);
    limit = maxNodes;
    if (!completed) {
      if (suggest && depth === 0) line = search(root, 1, 0, -Infinity, Infinity, 0) ?? line;
      break;
    }
    if (liveSearch) preferred = completed.moves[0];
    depth = attempt;
    line = completed;
    completedPlayed = round.played;
  }
  return completedResult();

  // Đọc kết quả vòng trước kể cả khi vòng hiện tại đang chấm dở một nhánh.
  function completedResult(): WeirdAnalysis {
    const actions = line.moves.map(toMoveInput);
    const result: WeirdAnalysis = { best: actions[0] ?? null, line: actions, score: line.score, depth, nodes };
    if (!depth && actions.length) result.fallback = true;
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
}
