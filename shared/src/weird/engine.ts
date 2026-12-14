import type { Color } from '../rules';
import { fileOf, live, nameOf, rankOf, type PieceType, type WeirdState } from './board';
import { advanceWeird, legalMoves, weirdHintPosition, weirdStatus, weirdViewStatus, type MoveInput } from './game';
import type { WeirdMove } from './moves';

const VALUE: Record<PieceType, number> = { p: 100, z: 65, n: 310, b: 330, r: 500, q: 900, k: 0 };
export const MATE = 100_000;
const DEFAULT_NODES = 512;
const MAX_NODES = 4_096;
const MAX_DEPTH = 4;

/** Chỉ Worker giao diện dùng ngân sách lớn. Huấn luyện / benchmark giữ nguyên trần mặc định. */
export const WEIRD_JUDGE = {
  hint: { maxDepth: 18, maxNodes: 150_000, ms: 3200 },
  review: { maxDepth: 20, maxNodes: 200_000, ms: 4000 },
} as const;

export type WeirdAnalysisLimit = 'ghost' | 'fog' | 'card';

export type WeirdAnalysis = {
  best: MoveInput | null;
  line: MoveInput[];
  /** Evaluation points from the perspective of the side that requested analysis. */
  score: number | null;
  /** Chưa đủ thông tin hoặc cây chỉ xét nước bàn, không thể đi tiếp theo luật. */
  limitedBy?: WeirdAnalysisLimit;
  /** Vòng hoàn tất cuối cùng, không ghi độ sâu yêu cầu thay thế. */
  depth: number;
  /** Điểm của nước đã đi tại cùng độ sâu, cùng thế gốc và góc nhìn với score. */
  playedScore?: number;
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
  const capture = move.kind === 'bash' || move.kind === 'pass' ? 0 : victim;
  const promotion = move.promotion ? VALUE[move.promotion] - VALUE.p : 0;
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
    mode?: 'hint' | 'review'; maxDepth?: number; maxNodes?: number; evaluate?: WeirdEvaluator;
    interactive?: boolean; now?: () => number; played?: MoveInput;
  } = {},
): WeirdAnalysis {
  const isHint = options.mode !== 'review';
  const budget = options.interactive ? WEIRD_JUDGE[isHint ? 'hint' : 'review'] : null;
  const now = options.now ?? Date.now;
  const deadline = budget ? now() + budget.ms : Infinity;
  const root = isHint ? weirdHintPosition(state) : state;
  const side = root.turn;
  const evaluate = options.evaluate ?? evaluateWeirdBaseline;
  const maxDepth = Number.isSafeInteger(options.maxDepth)
    ? Math.min(budget?.maxDepth ?? MAX_DEPTH, Math.max(1, options.maxDepth!)) : budget?.maxDepth ?? 3;
  const maxNodes = Number.isSafeInteger(options.maxNodes)
    ? Math.min(budget?.maxNodes ?? MAX_NODES, Math.max(1, options.maxNodes!)) : budget?.maxNodes ?? DEFAULT_NODES;
  // Đi trước nước đã chơi ở gốc để lấy điểm chính xác (cửa sổ đầy), không chạy engine thứ hai.
  const played = options.played;
  const actual = played && legalMoves(root).find((m) =>
    nameOf(m.from) === played.from && nameOf(m.to) === played.to && m.promotion === played.promotion && (!played.via || m.kind === played.via));
  let roundScore: number | undefined;
  let playedScore: number | undefined;
  let nodes = 0;
  let limitedBy: WeirdAnalysisLimit | undefined;
  // Chủ chỉ được đi nước giả; đối thủ có thể gặp bóng giả. Cây chỉ xét nước bàn không mô phỏng hai trường hợp này.
  const ghostInPlay = (position: WeirdState) => position.cards?.ghost != null;
  // Với Hint, trạng thái đối thủ ẩn từ gốc không tự xuất hiện lại trong mô phỏng, kể cả khi hiệu ứng hết.
  // Dừng trước khi hỏi trạng thái ván để không biến bàn thiếu quân thành chiếu hết/hòa.
  const hiddenAtRoot: WeirdAnalysisLimit | undefined = isHint && root.cards?.fog && root.cards.fog.color !== side
    ? 'fog'
    : isHint && ghostInPlay(root) ? 'ghost' : undefined;
  const noAnalysis = (limit: WeirdAnalysisLimit): WeirdAnalysis =>
    ({ best: null, line: [], score: null, depth: 0, nodes, limitedBy: limit });
  if (hiddenAtRoot) return noAnalysis(hiddenAtRoot);
  // Gợi ý chạy trên góc nhìn: không xét hoà thiếu quân khi đối thủ đang giấu quân.
  const statusOf = (position: WeirdState) => (isHint ? weirdViewStatus(position, side) : weirdStatus(position));

  function search(position: WeirdState, depth: number, ply: number, alpha: number, beta: number,
    previous: readonly WeirdMove[]): Line | null {
    if (nodes >= maxNodes || (budget && nodes % 16 === 0 && now() >= deadline)) return null;
    nodes++;
    const status = statusOf(position);
    if (status.over) return {
      score: !status.winner ? 0 : status.winner === side ? MATE - ply : -MATE + ply,
      moves: [],
    };
    const legal = legalMoves(position);
    const limit = ghostInPlay(position) ? 'ghost' : legal.length === 0 ? 'card' : undefined;
    if (limit) {
      // Dừng vòng hiện tại, giữ vòng đã hoàn tất trước đó (nếu có). Không biến nhánh chưa biết thành điểm hòa.
      limitedBy = limit;
      return null;
    }
    if (depth === 0) return { score: evaluate(position, side), moves: [] };

    const maximize = position.turn === side;
    const head = previous[0];
    const preferred = head && legal.find((move) => move.from === head.from && move.to === head.to
      && move.kind === head.kind && move.promotion === head.promotion);
    const moves = [...legal].sort((a, b) =>
      Number(b === preferred) - Number(a === preferred) || orderValue(position, b) - orderValue(position, a));
    // Vẫn xét nước thực tế đầu tiên với cửa sổ đầy để không lấy nhầm cận làm điểm chấm.
    if (ply === 0 && actual) moves.unshift(...moves.splice(moves.indexOf(actual), 1));
    let best: Line | undefined;
    for (const move of moves) {
      const reply = search(advanceWeird(position, move, isHint).state, depth - 1, ply + 1, alpha, beta,
        move === preferred ? previous.slice(1) : []);
      if (!reply) return null;
      if (ply === 0 && move === actual) roundScore = reply.score;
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
  if (ghostInPlay(root)) return noAnalysis('ghost');
  if (legalMoves(root).length === 0) return noAnalysis('card');
  let line: Line = { score: evaluate(root, side), moves: [] };
  let depth = 0;
  for (let attempt = 1; attempt <= maxDepth; attempt++) {
    // Chỉ áp dụng ưu tiên đường chính cho worker tương tác. Các bộ huấn luyện ngoài ván giữ thứ tự cũ.
    const completed = search(root, attempt, 0, -Infinity, Infinity, budget ? line.moves : []);
    if (!completed) break;
    playedScore = roundScore;
    depth = attempt;
    line = completed;
    if (budget && line.score === MATE - 1) break;
  }
  if (depth === 0 && limitedBy) return noAnalysis(limitedBy);
  const actions = line.moves.map(toMoveInput);
  return {
    best: actions[0] ?? null, line: actions, score: line.score, depth, nodes,
    ...(playedScore !== undefined && { playedScore }), ...(limitedBy && { limitedBy }),
  };
}
