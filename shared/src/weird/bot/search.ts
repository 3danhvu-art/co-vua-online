import type { Color } from '../../rules';
import { tacticalMove, weatherEmergency } from '../forcing';
import { other, type WeirdState } from '../board';
import { MATE, orderValue, toMoveInput, type WeirdEvaluator } from '../engine';
import { evaluateWeirdPosition } from '../evaluate';
import { advanceWeird, isGhostActive, legalMoves, projectGhostPass, weirdInCheck, weirdViewStatus, withSeen, type MoveInput } from '../game';
import type { WeirdMove } from '../moves';

/** Điểm theo góc nhìn bên đang đi ở gốc. */
export type Candidate = { move: MoveInput; score: number };
/** candidates: mọi nước gốc, điểm giảm dần; depth: vòng hoàn tất cuối (0 = danh sách dự phòng). */
export type BotSearch = { candidates: Candidate[]; depth: number; nodes: number };

const MAX_PLY = 64;
/** Trần nút khi không có deadline lẫn maxNodes, để lời gọi không ngân sách vẫn dừng. */
const DEFAULT_NODES = 100_000;
/** Số nút giữa hai lần hỏi giờ trong cây (ngoài lần hỏi trước mỗi nước gốc). */
const CLOCK_EVERY = 64;

type Flag = 'exact' | 'lower' | 'upper';
type Entry = { depth: number; score: number; flag: Flag; best: WeirdMove | null };
/** clean = false: điểm có dính lặp thế (phụ thuộc đường đi) nên không ghi vào bảng. */
type Result = { score: number; clean: boolean };

const ABORT = Symbol('abort');

/** Khoá bảng: khoá thế theo luật cộng đồng hồ 50 nước và lịch thời tiết công khai. */
function tableKey(state: WeirdState, key: string): string {
  const w = state.weather;
  const forecast = (plan: NonNullable<WeirdState['weather']>['plan']) =>
    plan ? `${plan.skill}@${plan.at}:${plan.squares.join('.')}` : '-';
  const weather = w ? `${w.ply}:${w.next}:${forecast(w.plan)}:${forecast(w.pending)}` : '-';
  return `${key}|${state.halfmove}|${weather}`;
}

const sameMove = (a: WeirdMove, b: WeirdMove | null) =>
  b !== null && a.from === b.from && a.to === b.to && a.kind === b.kind && a.promotion === b.promotion;

/** Điểm chiếu hết lưu theo khoảng cách từ nút (không phụ thuộc độ sâu nút trong cây). */
const toTable = (score: number, ply: number) => (score > MATE / 2 ? score + ply : score < -MATE / 2 ? score - ply : score);
const fromTable = (score: number, ply: number) => (score > MATE / 2 ? score - ply : score < -MATE / 2 ? score + ply : score);

/**
 * Tìm kiếm cho bot: đào sâu dần, alpha–beta, tìm tĩnh, bảng chuyển vị.
 * Mọi nước gốc được tìm với cửa sổ đầy nên điểm từng ứng viên là chính xác ở độ sâu đã hoàn tất.
 * Thời tiết chỉ mô phỏng phần đã công bố (advanceWeird với projectWeather).
 */
export function searchWeirdBot(
  state: WeirdState,
  opts: {
    maxDepth?: number;
    maxNodes?: number;
    deadline?: number;
    now?: () => number;
    evaluate?: WeirdEvaluator;
    /** Hết giờ giữa vòng: nước gốc đã tìm xong mà vượt nước tốt nhất vòng trước thì lên đầu (điểm mới). */
    keepPartial?: boolean;
    /** Bên có góc nhìn của thế (mặc định bên đang đi): quyết định có xét hoà thiếu quân không (weirdViewStatus). */
    viewer?: Color;
  } = {},
): BotSearch {
  // Thế là góc nhìn của viewer: không xét hoà thiếu quân khi đối thủ của viewer đang giấu quân (weirdViewStatus).
  const viewer = opts.viewer ?? state.turn;
  // Candidates are board MoveInputs. Actual Ghost/Revive actions are planned separately.
  if (weirdViewStatus(state, viewer).over || isGhostActive(state) || state.cards?.pendingRevive) {
    return { candidates: [], depth: 0, nodes: 0 };
  }
  const evaluate = opts.evaluate ?? evaluateWeirdPosition;
  const now = opts.now ?? Date.now;
  const { deadline } = opts;
  const maxDepth = Number.isSafeInteger(opts.maxDepth) ? Math.min(MAX_PLY, Math.max(1, opts.maxDepth!)) : MAX_PLY;
  const maxNodes = opts.maxNodes !== undefined && opts.maxNodes >= 0 ? opts.maxNodes
    : deadline === undefined ? DEFAULT_NODES : Infinity;

  // Khoá thế gốc luôn nằm cuối seen để mọi nút con thấy nó khi xét lặp.
  const rootKey = withSeen(state).seen[0];
  const root: WeirdState = state.seen[state.seen.length - 1] === rootKey ? state : withSeen(state, state.seen);
  const side: Color = root.turn;
  const table = new Map<string, Entry>();
  let nodes = 0;

  const expired = () => deadline !== undefined && now() >= deadline;
  function visit() {
    if (nodes >= maxNodes || (nodes > 0 && nodes % CLOCK_EVERY === 0 && expired())) throw ABORT;
    nodes++;
  }

  /** Nút lá hoặc lặp thế; null nếu phải tìm tiếp. */
  function settled(position: WeirdState, ply: number): Result | null {
    const status = weirdViewStatus(position, viewer);
    if (status.over) {
      if (status.winner === null) return { score: 0, clean: status.reason !== 'threefold' };
      return { score: status.winner === side ? MATE - ply : -MATE + ply, clean: true };
    }
    const key = position.seen[position.seen.length - 1];
    if (ply > 0 && position.seen.indexOf(key) < position.seen.length - 1) return { score: 0, clean: false };
    return null;
  }

  /** Nước tốt nhất từ bảng trước, rồi theo giá trị quân bị ăn / phong cấp; sort ổn định giữ thứ tự sinh nước. */
  const ordered = (position: WeirdState, list: readonly WeirdMove[], first: WeirdMove | null = null) =>
    [...list].sort((a, b) =>
      Number(sameMove(b, first)) - Number(sameMove(a, first)) || orderValue(position, b) - orderValue(position, a));

  /** Model one legal way to finish the mandatory phase, not a board move or a decoy guess. */
  function ghostReply(
    position: WeirdState, ply: number, descend: (next: WeirdState) => Result,
  ): Result | null {
    const next = projectGhostPass(position);
    if (!next) return null;
    // An opponent's public snapshot may hide the remaining duration (Infinity).
    // The current wait is known; don't predict when later waits end.
    return Number.isFinite(position.cards!.ghost!.turns)
      ? descend(next)
      : settled(next, ply + 1) ?? { score: evaluate(next, side), clean: true };
  }

  function quiesce(position: WeirdState, ply: number, alpha: number, beta: number): Result {
    visit();
    const done = settled(position, ply);
    if (done) return done;
    if (ply >= MAX_PLY) return { score: evaluate(position, side), clean: true };
    if (position.cards?.ghost?.color === position.turn) {
      const ghost = ghostReply(position, ply, (next) => quiesce(next, ply + 1, alpha, beta));
      if (ghost) return ghost;
    }
    const maximize = position.turn === side;
    const all = legalMoves(position);
    if (!all.length) return { score: evaluate(position, side), clean: true };
    // Đang dở Force Castle: nửa nước thêm là bắt buộc (bỏ cũng là một nước), chưa được dừng ở đây vì
    // nhịp thời tiết (rơi hố, cháy) chỉ chạy khi lượt kết thúc.
    const forced = position.extra !== null || weirdInCheck(position) || weatherEmergency(position) || all.every((move) => move.kind === 'pass');
    let best = forced ? (maximize ? -Infinity : Infinity) : evaluate(position, side);
    let clean = true;
    if (maximize) alpha = Math.max(alpha, best);
    else beta = Math.min(beta, best);
    if (alpha >= beta) return { score: best, clean };
    // Nửa nước thêm của Xe và bỏ lượt thời tiết không phải "thế yên".
    const moves = forced
      ? all
      : all.filter((move) => tacticalMove(position, move));
    for (const move of ordered(position, moves)) {
      const reply = quiesce(advanceWeird(position, move, true).state, ply + 1, alpha, beta);
      clean &&= reply.clean;
      if (maximize ? reply.score > best : reply.score < best) best = reply.score;
      if (maximize) alpha = Math.max(alpha, best);
      else beta = Math.min(beta, best);
      if (alpha >= beta) break;
    }
    return { score: best, clean };
  }

  function search(position: WeirdState, depth: number, ply: number, alpha: number, beta: number): Result {
    if (depth <= 0) return quiesce(position, ply, alpha, beta);
    visit();
    const done = settled(position, ply);
    if (done) return done;
    if (position.cards?.ghost?.color === position.turn) {
      const ghost = ghostReply(position, ply, (next) => search(next, depth - 1, ply + 1, alpha, beta));
      if (ghost) return ghost;
    }

    const key = tableKey(position, position.seen[position.seen.length - 1]);
    const entry = table.get(key);
    if (entry && entry.depth >= depth) {
      const score = fromTable(entry.score, ply);
      if (entry.flag === 'exact' || (entry.flag === 'lower' && score >= beta) || (entry.flag === 'upper' && score <= alpha)) {
        return { score, clean: true };
      }
    }

    const maximize = position.turn === side;
    const [alpha0, beta0] = [alpha, beta];
    let best = maximize ? -Infinity : Infinity;
    let bestMove: WeirdMove | null = null;
    let clean = true;
    for (const move of ordered(position, legalMoves(position), entry?.best)) {
      const next = advanceWeird(position, move, true).state;
      const reply = search(next, next.extra === null ? depth - 1 : depth, ply + 1, alpha, beta);
      clean &&= reply.clean;
      if (bestMove === null || (maximize ? reply.score > best : reply.score < best)) {
        best = reply.score;
        bestMove = move;
      }
      if (maximize) alpha = Math.max(alpha, best);
      else beta = Math.min(beta, best);
      if (alpha >= beta) break;
    }
    if (!bestMove) return { score: evaluate(position, side), clean: true };
    if (clean) {
      const flag: Flag = best <= alpha0 ? 'upper' : best >= beta0 ? 'lower' : 'exact';
      table.set(key, { depth, score: toTable(best, ply), flag, best: bestMove });
    }
    return { score: best, clean };
  }

  // Dự phòng: chấm sau đúng một nước, theo thứ tự xếp ổn định.
  const moves = ordered(root, legalMoves(root));
  const scored = (list: { move: WeirdMove; score: number }[]): Candidate[] =>
    [...list].sort((a, b) => b.score - a.score).map(({ move, score }) => ({ move: toMoveInput(move), score }));
  /** Điểm sau một nước, đi nốt nửa nước thêm của Force Castle (cùng bên chọn) để thấy nhịp thời tiết. */
  const settle1 = (position: WeirdState, ply: number): number => {
    const done = settled(position, ply);
    if (done) return done.score;
    if (position.cards?.ghost?.color === position.turn) {
      const ghost = ghostReply(position, ply, (next) => ({ score: settle1(next, ply + 1), clean: true }));
      if (ghost) return ghost.score;
    }
    if (position.extra === null) return evaluate(position, side);
    const replies = legalMoves(position).map((move) => settle1(advanceWeird(position, move, true).state, ply + 1));
    return position.turn === side ? Math.max(...replies) : Math.min(...replies);
  };
  let last = moves.map((move) => ({ move, score: settle1(advanceWeird(root, move, true).state, 1) }));
  let depth = 0;

  for (let attempt = 1; attempt <= maxDepth; attempt++) {
    // Nước tốt nhất của vòng trước đi đầu (sort ổn định giữ thứ tự xếp khi bằng điểm).
    const order = depth === 0 ? moves : [...last].sort((a, b) => b.score - a.score).map(({ move }) => move);
    const round: { move: WeirdMove; score: number }[] = [];
    try {
      for (const move of order) {
        if (expired()) throw ABORT;
        const next = advanceWeird(root, move, true).state;
        const reply = search(next, next.extra === null ? attempt - 1 : attempt, 1, -Infinity, Infinity);
        round.push({ move, score: reply.score });
      }
    } catch (error) {
      if (error !== ABORT) throw error;
      // Nước gốc tìm xong có điểm chính xác ở độ sâu này; nước tốt nhất cũ được tìm trước nên so được với nó.
      if (opts.keepPartial && depth > 0 && round.length > 0) {
        const top = round.reduce((a, b) => (b.score > a.score ? b : a));
        if (top.score > Math.max(...last.map(({ score }) => score))) {
          last = [top, ...last.filter(({ move }) => move !== top.move)];
        }
      }
      break;
    }
    last = round;
    depth = attempt;
  }
  return { candidates: scored(last), depth, nodes };
}
