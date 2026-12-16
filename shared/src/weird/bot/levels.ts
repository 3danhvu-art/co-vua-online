import type { Color } from '../../rules';
import type { WeirdState } from '../board';
import { botCardActions, botGhostMove, botReviveMove, botSwap, cardBonus } from '../cards/bot';
import { CARD_INFO } from '../cards/catalog';
import type { CardInput } from '../cards/types';
import { MATE } from '../engine';
import { isCardAction, isGhostAction, isMoveAction, isReviveAction, legalMoves, playAction, weirdViewStatus, withSeen, type WeirdAction } from '../game';
import { stateFromHintSnapshot, type WeirdHintSnapshot } from '../view';
import { cardTactic } from './cardTactics';
import { evaluateWeirdBot } from './evaluate';
import { searchWeirdBot, type Candidate } from './search';

export type BotLevel = 'easy' | 'medium' | 'hard';

const ROUTINE_DEPTH = 14;
const TACTICAL_DEPTH = 15;
/** Trần tìm kiếm tính theo hành động Weird, không phải số ply đã đạt hay Elo Stockfish. */
export const LEVELS: Record<BotLevel, { ms: number; maxDepth: number; window: number }> = {
  easy: { ms: 1500, maxDepth: TACTICAL_DEPTH, window: 150 },
  medium: { ms: 2100, maxDepth: TACTICAL_DEPTH, window: 40 },
  hard: { ms: 2800, maxDepth: TACTICAL_DEPTH, window: 0 },
};

/** Chỉ tính từ góc nhìn của máy; không nới ngân sách thời gian khi tăng trần sâu. */
export function weirdBotDepth(state: WeirdState, level: BotLevel, viewer: Color = state.turn): number {
  const status = weirdViewStatus(state, viewer);
  if (status.over) return 0;
  const moves = legalMoves(state);
  if (moves.length === 0) return 0; // Có thể còn lá hoặc nước giả; không mở cây nước bàn.
  const tactical = moves.length > 1 && (status.check || moves.length <= 4 || moves.some((move) => move.promotion));
  return tactical ? LEVELS[level].maxDepth : ROUTINE_DEPTH;
}

const EASY_FAR = 400;
const EASY_FAR_CHANCE = 0.25;

const pickFrom = <T>(list: readonly T[], random: () => number): T =>
  list[Math.min(list.length - 1, Math.floor(random() * list.length))];

/**
 * Sắp lại ứng viên: nước được chọn đứng đầu, phần còn lại theo điểm giảm dần.
 * Không chọn nước thua ngay khi còn nước khác.
 */
export function pickCandidate(candidates: Candidate[], level: BotLevel, random: () => number): Candidate[] {
  const sorted = [...candidates].sort((a, b) => b.score - a.score);
  if (sorted.length === 0) return sorted;
  const safe = sorted.filter(({ score }) => score > -MATE / 2);
  const pool = safe.length > 0 ? safe : sorted;
  const best = pool[0].score;
  const { window } = LEVELS[level];
  const near = pool.filter(({ score }) => best - score <= window);
  let chosen: Candidate;
  if (level === 'hard' || near.length === 0) chosen = pool[0];
  else {
    const far = level === 'easy' ? pool.filter(({ score }) => best - score > window && best - score <= EASY_FAR) : [];
    chosen = far.length > 0 && random() < EASY_FAR_CHANCE ? pickFrom(far, random) : pickFrom(near, random);
  }
  return [chosen, ...sorted.filter((candidate) => candidate !== chosen)];
}

/** Tìm kiếm theo mức tới `deadline` (maxNodes: ngân sách nút thay cho giờ, dùng trong test). */
function searchAt(
  state: WeirdState, level: BotLevel, deadline: number, now: () => number, maxNodes?: number,
  maxDepth = LEVELS[level].maxDepth, viewer: Color = state.turn,
) {
  const depth = weirdBotDepth(state, level, viewer);
  if (depth === 0) return { candidates: [], depth: 0, nodes: 0 };
  return searchWeirdBot(state, {
    viewer,
    maxDepth: Math.min(depth, maxDepth),
    deadline,
    now,
    maxNodes: maxNodes ?? 100_000,
    evaluate: evaluateWeirdBot,
    // Khó: phần vòng dở đã tìm xong vẫn có ích.
    keepPartial: level === 'hard',
  });
}

/** Chạy tìm kiếm theo mức rồi sắp thứ tự thử nước. Chỉ dùng thông tin công khai trong snapshot. */
export function chooseBotMove(
  snapshot: WeirdHintSnapshot,
  level: BotLevel,
  random: () => number = Math.random,
  now: () => number = Date.now,
): Candidate[] {
  const { candidates } = searchAt(stateFromHintSnapshot(snapshot), level, now() + LEVELS[level].ms, now);
  return pickCandidate(candidates, level, random);
}

/**
 * Kế hoạch một lượt của máy. actions: [đổi bài…] [lá không tính nước?] rồi, nếu lượt kết thúc không bằng nước đi,
 * lá tính nước (kèm nước giả nếu là Trợ Quân) hoặc nước giả Trợ Quân, hoặc chọn ô phục sinh.
 * candidates: nước đi xếp theo thứ tự thử — nước của lượt khi actions chưa kết thúc lượt,
 * còn lại là dự phòng nếu hành động cuối không áp được trên ván thật.
 */
export type BotTurn = { actions: WeirdAction[]; candidates: Candidate[] };
export type BotTurnOptions = { random?: () => number; now?: () => number; maxNodes?: number };

/** Số bộ mục tiêu xét cho mỗi lá. */
const CARD_LIMIT: Record<BotLevel, number> = { easy: 2, medium: 2, hard: 3 };
/** Dễ: xác suất dùng một lá ngẫu nhiên trong lượt. */
const EASY_CARD_CHANCE = 0.2;
/** Lá là tài nguyên (10 lá mỗi trận): Trung bình/Khó chỉ đánh khi hơn nước tốt nhất chừng này. */
const SPEND = 30;
/** Phần thời gian của tìm kiếm nước đi khi có lá để xét; phần còn lại chia đều cho các lá. */
const BASE_SHARE = 0.5;

/** Hành động kết thúc lượt: nước đi, nước giả, phục sinh, lá tính nước (trừ Trợ Quân: còn nước giả theo sau). */
const endsTurn = (action: WeirdAction) =>
  isGhostAction(action)
  || isReviveAction(action)
  || (isCardAction(action) && CARD_INFO[action.card].costsMove && action.card !== 'reinforce')
  || isMoveAction(action);

const activeGhost = (state: WeirdState, side: Color) => {
  const g = state.cards?.ghost;
  return Boolean(g && g.color === side && g.turns > 0 && !g.paused);
};

/**
 * Lượt của máy có bài, chỉ trên snapshot góc nhìn của máy: không thấy bài người (chỉ số lá), không mô phỏng
 * người đánh bài (tìm kiếm chỉ đi nước). Ván không bài: đúng như chooseBotMove.
 * Dễ: dùng một lá ngẫu nhiên với xác suất thấp. Trung bình/Khó: lá tính nước chấm bằng tìm kiếm sau lá (độ sâu −1,
 * điểm theo máy), lá không tính nước chấm bằng nước tốt nhất sau lá; đánh lá tốt nhất nếu hơn nước tốt nhất SPEND điểm.
 */
export function planBotTurn(snapshot: WeirdHintSnapshot, level: BotLevel, opts: BotTurnOptions = {}): BotTurn {
  const random = opts.random ?? Math.random;
  const now = opts.now ?? Date.now;
  const { ms, maxDepth } = LEVELS[level];
  const start = now();
  const deadline = start + ms;
  // Mọi thế tìm ở đây là góc nhìn của máy, kể cả khi tới lượt đối thủ (sau lá tính nước).
  const search = (state: WeirdState, until: number, depth = maxDepth) => searchAt(state, level, until, now, opts.maxNodes, depth, side);
  let view = withSeen(stateFromHintSnapshot(snapshot));
  const side: Color = view.turn;
  if (weirdViewStatus(view, side).over) return { actions: [], candidates: [] };
  if (!view.cards) return { actions: [], candidates: pickCandidate(search(view, deadline).candidates, level, random) };

  const actions: WeirdAction[] = [];
  /** Áp hành động lên góc nhìn và ghi lại; false nếu không áp được. */
  const act = (action: WeirdAction): boolean => {
    const result = playAction(view, action);
    if (!result || result === 'forbidden') return false;
    actions.push(action);
    view = result.state;
    return true;
  };

  if (view.cards.pendingRevive?.color === side) {
    if (!act(botReviveMove(view))) actions.push({ revive: null });
    return { actions, candidates: [] };
  }

  if (level !== 'easy') {
    // Share the turn deadline. A node-limited run gets a deterministic cap.
    const until = start + ms * 0.06;
    let left = Math.min(512, (opts.maxNodes ?? 512) * 4);
    const tactical = cardTactic(view, () => left-- > 0 && now() < until);
    if (tactical) return tactical;
  }

  // Đổi bài trước (mỗi lá chờ một lượt đổi), tới khi không còn đổi có lợi.
  for (let swap = botSwap(view); swap; swap = botSwap(view)) {
    // Never trade away the last playable card by accident.
    const step = playAction(view, swap);
    if (!step || step === 'forbidden' || weirdViewStatus(step.state, side).over) break;
    actions.push(swap);
    view = step.state;
  }

  // Pha đi giả của máy (không bị ngắt vì chiếu): chỉ một nước giả.
  if (activeGhost(view, side)) {
    if (!act(botGhostMove(view, level !== 'easy', random))) actions.push({ ghost: null });
    return { actions, candidates: [] };
  }

  const options = botCardActions(view, CARD_LIMIT[level]);
  const baseUntil = options.length > 0 ? start + ms * BASE_SHARE : deadline;
  const base = search(view, baseUntil);
  const moves = pickCandidate(base.candidates, level, random);
  if (options.length === 0) return { actions, candidates: moves };

  /**
   * Đánh lá đã chọn (kèm nước giả nếu là Trợ Quân). Lá không tính nước: nước đi lấy từ `after` (tìm kiếm sau lá
   * đã chạy lúc chấm lá), không có thì tìm lại với phần giờ còn lại (Dễ: nửa sau thời gian của mức).
   */
  const playCard = (input: CardInput, after?: Candidate[]): BotTurn => {
    if (!act(input)) return { actions, candidates: moves };
    if (view.turn === side && activeGhost(view, side)) {
      if (!act(botGhostMove(view, level !== 'easy', random))) actions.push({ ghost: null });
    }
    if (view.turn !== side || endsTurn(actions[actions.length - 1])) return { actions, candidates: moves };
    const next = after ?? search(view, deadline).candidates;
    return { actions, candidates: pickCandidate(next, level, random) };
  };

  /**
   * Điểm (theo máy) sau khi đánh lá: lá tính nước tìm từ lượt đối thủ ở độ sâu `depth`, lá không tính nước tìm
   * nước tốt nhất; after: các nước đi của máy sau lá không tính nước (dùng lại khi chọn lá đó).
   */
  function scoreCard(state: WeirdState, input: CardInput, until: number, depth: number): { value: number; after?: Candidate[] } {
    const played = playAction(state, input);
    if (!played || played === 'forbidden') return { value: -Infinity };
    let next = played.state;
    if (next.turn === side && activeGhost(next, side)) {
      const fake = playAction(next, botGhostMove(next, true, random));
      if (!fake || fake === 'forbidden') return { value: -Infinity };
      next = fake.state;
    }
    const mine = next.turn === side;
    const { candidates } = search(next, until, mine ? maxDepth : depth);
    if (candidates.length > 0) return mine ? { value: candidates[0].score, after: candidates } : { value: -candidates[0].score };
    const status = weirdViewStatus(next, side);
    if (!status.over) return { value: evaluateWeirdBot(next, side) };
    return { value: status.winner === null ? 0 : status.winner === side ? MATE : -MATE };
  }

  if (level === 'easy') {
    // Hết nước đi (chỉ lá tính nước cứu được) thì buộc dùng lá.
    if (moves.length > 0 && random() >= EASY_CARD_CHANCE) return { actions, candidates: moves };
    const pool = moves.length > 0 ? options : options.filter((input) => CARD_INFO[input.card].costsMove);
    if (pool.length === 0) return { actions, candidates: moves };
    return playCard(pool[Math.min(pool.length - 1, Math.floor(random() * pool.length))]);
  }

  const bestMove = base.candidates.length > 0 ? Math.max(...base.candidates.map(({ score }) => score)) : -Infinity;
  const after = maxDepth - 1;
  const slice = (ms * (1 - BASE_SHARE)) / options.length;
  let chosen: { input: CardInput; after?: Candidate[] } | null = null;
  let bestValue = bestMove + SPEND;
  options.forEach((input, i) => {
    const scored = scoreCard(view, input, baseUntil + slice * (i + 1), after);
    const value = scored.value + cardBonus(view, input.card);
    if (value > bestValue) [chosen, bestValue] = [{ input, after: scored.after }, value];
  });
  const pick = chosen as { input: CardInput; after?: Candidate[] } | null;
  return pick ? playCard(pick.input, pick.after) : { actions, candidates: moves };
}

/** Chuỗi hành động một lượt của máy (nước đi cuối là ứng viên đầu khi lượt chưa kết thúc bằng lá / nước giả). */
export function chooseBotTurn(snapshot: WeirdHintSnapshot, level: BotLevel, opts: BotTurnOptions = {}): WeirdAction[] {
  const { actions, candidates } = planBotTurn(snapshot, level, opts);
  const last = actions[actions.length - 1];
  if ((last && endsTurn(last)) || candidates.length === 0) return actions;
  return [...actions, candidates[0].move];
}
