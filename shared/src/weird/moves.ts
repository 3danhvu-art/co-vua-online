import type { Color, Promotion } from '../rules';
import { breakIgnores, type Draft, MODULES, shieldAbsorbs, spendShield } from './abilities';
import { forceCastleMoves } from './abilities/castle';
import { transposeMoves } from './abilities/transpose';
import {
  type AbilityCode,
  type Castling,
  fileOf,
  live,
  nameOf,
  other,
  parseSquare,
  type Piece,
  type PieceType,
  rankOf,
  reveal,
  spend,
  step,
  type WeirdState,
} from './board';
import type { CardCode } from './cards/types';
import { between, distance, envOf, limitOf } from './weather/env';
import { type Env, NO_ENV, type SkillCode, type WeatherKind } from './weather/types';

export type MoveKind =
  | 'normal'
  | 'double'
  | 'castle'
  | 'enpassant'
  | 'boost'
  | 'quick'
  | 'jump'
  | 'bash'
  | 'forceCastle'
  | 'transpose'
  | 'pass';
/** Các kiểu nước chỉ có nhờ ability (tiêu một ability). */
export const ABILITY_KINDS: readonly MoveKind[] = ['boost', 'quick', 'jump', 'bash', 'forceCastle', 'transpose'];
export type WeirdMove = { from: number; to: number; kind: MoveKind; promotion?: Promotion };

export type WeirdEvent =
  | { type: 'move'; piece: string; from: string; to: string; kind: MoveKind }
  | { type: 'capture'; piece: string; target: string; square: string; revealed?: PieceType } // revealed: loại thật của quân Trợ Quân bị ăn khi đang giả dạng
  | { type: 'promote'; piece: string; to: PieceType }
  | { type: 'ability'; ability: AbilityCode; piece: string; square: string } // kích hoạt = lộ
  | { type: 'shield'; piece: string; by: string; square: string; against: 'capture' | 'boom' | 'fear' | 'weather' }
  | { type: 'recoil'; piece: string; target: string; square: string; at: string; pierced: boolean }
  | { type: 'ignore'; piece: string; target: string; abilities: AbilityCode[] }
  | { type: 'boom'; piece: string; removed: string[] }
  | { type: 'zombie'; piece: string; square: string }
  | { type: 'fear'; piece: string; affected: string[] }
  | { type: 'boost'; piece: string; affected: string[] }
  | { type: 'transpose'; piece: string; target: string; from: string; to: string }
  | { type: 'push'; piece: string; target: string; from: string; to: string }
  | { type: 'crown'; piece: string; square: string }
  | { type: 'pass'; piece: string }
  | { type: 'wave'; phase: 'start' | 'end'; kind: WeatherKind }
  | { type: 'skill'; skill: SkillCode; squares: string[] }
  | { type: 'burn'; piece: string; stacks: number }
  | { type: 'burned'; piece: string; square: string }
  | { type: 'fell'; piece: string; square: string }
  | { type: 'stunned'; piece: string; turns: number }
  | { type: 'chilled'; piece: string; turns: number }
  | { type: 'card'; card: CardCode; color: Color; targets: readonly string[] }
  | { type: 'draw'; color: Color; count: number }
  | { type: 'swap'; color: Color }
  | { type: 'expose'; piece: string; square: string; abilities: readonly AbilityCode[] }
  | { type: 'reveal'; piece: string; square: string; as: PieceType } // quân Trợ Quân hết chờ, hiện loại thật
  | { type: 'revive'; piece: string; square: string; kind: PieceType } // phục sinh quân mang dấu
  | { type: 'skipTurn'; color: Color } // mất 1 lượt sau khi phục sinh
  | { type: 'bump'; piece: string; at: string; by: string } // va chạm quân ẩn: quân dừng ở `at`, `by` là ô quân ẩn (lộ cho người đi)
  | { type: 'ghostEnd'; color: Color; pieces: readonly { id: string; from: string; to: string }[] } // Lượt Ma hết: bóng giả trượt từ ô giả về ô thật
  | { type: 'ghostHit'; piece: string; square: string }; // bóng giả Lượt Ma bị đụng (ăn hụt, Choáng, Lộ Diện): tan, quân thật hiện lại

/** Ability bị tiêu bởi mỗi kiểu nước (boost là trạng thái của quân, không tiêu ability). */
const KIND_ABILITY: Partial<Record<MoveKind, AbilityCode>> = {
  quick: 'quick',
  jump: 'jump',
  bash: 'bash',
};

type Board = readonly (Piece | null)[];

const ORTHO = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const;
const DIAG = [[1, 1], [1, -1], [-1, 1], [-1, -1]] as const;
const KNIGHT = [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]] as const;
const forward = (color: Color) => (color === 'w' ? 1 : -1);

function jumps(square: number, offsets: readonly (readonly [number, number])[]): number[] {
  return offsets.map(([df, dr]) => step(square, df, dr)).filter((t) => t >= 0);
}

function slide(board: Board, square: number, dirs: readonly (readonly [number, number])[], max: number, env: Env = NO_ENV): number[] {
  const out: number[] = [];
  for (const [df, dr] of dirs) {
    for (let d = 1, t = step(square, df, dr); d <= max && t >= 0; d++, t = step(t, df, dr)) {
      // Trượt dừng trước ô tường.
      if (env.walls.has(t)) break;
      out.push(t);
      if (board[t]) break;
    }
  }
  return out;
}

/**
 * Các ô quân ở square có thể ăn (đứng ở ô nào cũng tính, kể cả ô trống).
 * Tầm với thường, gồm cả giới hạn của Fear: quân trượt tối đa 5 ô, Mã chỉ 2 ô chéo trước, Tốt không có.
 */
export function attacks(board: Board, square: number, env: Env = NO_ENV): number[] {
  const piece = board[square]!;
  // Quân đóng băng không với tới đâu; Mã suy yếu không có nước; quân Trợ Quân đang chờ không chiếu, không ăn.
  if (piece.masked || piece.decoyKing || piece.shieldLimited || env.walls.has(square)) return [];
  return normalReach(board, square, piece, env);
}

function normalReach(board: Board, square: number, piece: Piece, env: Env): number[] {
  if (piece.type === 'n' && piece.weak > 0) return [];
  const range = limitOf(piece, square, env);
  const reach = reachOf(board, square, piece, range, env);
  if (env === NO_ENV && piece.weak === 0 && piece.chill === 0) return reach;
  return reach.filter((t) => !env.walls.has(t) && distance(square, t) <= range);
}

function reachOf(board: Board, square: number, piece: Piece, range: number, env: Env): number[] {
  const feared = piece.fear > 0;
  switch (piece.type) {
    case 'p': {
      if (feared) return [];
      const dir = forward(piece.color);
      return [step(square, -1, dir), step(square, 1, dir)].filter((t) => t >= 0);
    }
    case 'z': {
      const dir = forward(piece.color);
      return [step(square, 0, dir), step(square, -1, 0), step(square, 1, 0)].filter((t) => t >= 0);
    }
    case 'n': {
      const dir = forward(piece.color);
      return feared ? [step(square, -1, dir), step(square, 1, dir)].filter((t) => t >= 0) : jumps(square, KNIGHT);
    }
    case 'b':
      return slide(board, square, DIAG, range, env);
    case 'r':
      return slide(board, square, ORTHO, range, env);
    case 'q':
      return slide(board, square, [...ORTHO, ...DIAG], range, env);
    case 'k':
      return jumps(square, [...ORTHO, ...DIAG]);
  }
}

/**
 * Ô square có bị bên by ăn tới không. Chỉ những quân có thể với tới mới cần xét:
 * quân đầu tiên trên 8 tia, ô nhảy Mã, và 8 ô kề (Tốt, Vua, các ô thêm của Range).
 */
export function isAttacked(board: Board, square: number, by: Color, env: Env = NO_ENV): boolean {
  const candidates = new Set<number>([...jumps(square, KNIGHT), ...jumps(square, [...ORTHO, ...DIAG])]);
  for (const t of slide(board, square, [...ORTHO, ...DIAG], 7, env)) if (board[t]) candidates.add(t);
  for (const from of candidates) {
    if (env.walls.has(from)) continue;
    if (board[from]?.color === by && attacks(board, from, env).includes(square)) return true;
  }
  return false;
}

export function inCheck(board: Board, color: Color, env: Env = NO_ENV): boolean {
  const king = board.findIndex((piece) => piece?.color === color && piece.type === 'k');
  return king >= 0 && isAttacked(board, king, other(color), env);
}

const CORNERS: Record<string, keyof Castling> = { h1: 'wk', a1: 'wq', h8: 'bk', a8: 'bq' };

function castlingMoves(state: WeirdState, square: number, env: Env): WeirdMove[] {
  const { board, turn, castling } = state;
  const king = board[square]!;
  const home = turn === 'w' ? 4 : 60;
  if (inCheck(board, turn, env) || square !== home || king.id !== nameOf(home)) return [];
  const out: WeirdMove[] = [];
  for (const [side, rookSquare, path, through] of [
    ['k', home + 3, [home + 1, home + 2], [home + 1, home + 2]],
    ['q', home - 4, [home - 1, home - 2, home - 3], [home - 1, home - 2]],
  ] as const) {
    const right = castling[`${turn}${side}` as keyof Castling];
    if (!right || board[rookSquare]?.id !== nameOf(rookSquare)) continue;
    if (path.some((t) => board[t] || env.walls.has(t))) continue;
    if (board[rookSquare]!.stun > 0 || board[rookSquare]!.recoilStun || board[rookSquare]!.shieldLimited || env.walls.has(rookSquare)) continue;
    if (through.some((t) => isAttacked(board, t, other(turn), env))) continue;
    out.push({ from: square, to: side === 'k' ? home + 2 : home - 2, kind: 'castle' });
  }
  return out;
}

const BOOST_KNIGHT = [[1, 3], [3, 1], [3, -1], [1, -3], [-1, -3], [-3, -1], [-3, 1], [-1, 3]] as const;

/**
 * Nước nâng cao của Pushing Confident (quân có boost > 0), không bao giờ ăn Vua và không tạo chiếu.
 * Tốt: thẳng 2 ô (2 ô trống) hoặc ăn chéo xa 2 ô (ô giữa trống). Mã: nhảy (1,3).
 * Vua: 2 ô theo 8 hướng, ô giữa trống và không bị khống chế, Vua không đang bị chiếu.
 */
function boostMoves(state: WeirdState, from: number, env: Env): WeirdMove[] {
  const { board } = state;
  const piece = board[from]!;
  const open = (t: number) => t >= 0 && (!board[t] || (board[t]!.color !== piece.color && board[t]!.type !== 'k'));
  const out: WeirdMove[] = [];
  const add = (to: number) => out.push({ from, to, kind: 'boost' });
  if (piece.type === 'p') {
    const dir = forward(piece.color);
    const one = step(from, 0, dir);
    const two = step(from, 0, 2 * dir);
    if (one >= 0 && two >= 0 && !board[one] && !board[two]) add(two);
    for (const df of [-1, 1]) {
      const mid = step(from, df, dir);
      const t = step(from, 2 * df, 2 * dir);
      if (mid >= 0 && t >= 0 && !board[mid] && board[t] && open(t)) add(t);
    }
  } else if (piece.type === 'n') {
    for (const t of jumps(from, BOOST_KNIGHT)) if (open(t)) add(t);
  } else if (piece.type === 'k' && !inCheck(board, piece.color, env)) {
    for (const [df, dr] of [...ORTHO, ...DIAG]) {
      const mid = step(from, df, dr);
      const t = step(from, 2 * df, 2 * dr);
      if (mid >= 0 && t >= 0 && !board[mid] && open(t) && !isAttacked(board, mid, other(piece.color), env)) add(t);
    }
  }
  return out;
}

function withPromotion(move: WeirdMove, piece: Piece): WeirdMove[] {
  const last = piece.color === 'w' ? 7 : 0;
  if (piece.type !== 'p' || rankOf(move.to) !== last) return [move];
  return (['q', 'r', 'b', 'n'] as const).map((promotion) => ({ ...move, promotion }));
}

/**
 * Giới hạn thời tiết cho mọi nước (kể cả ability, boost, nhập thành, Tốt đi 2): đích không phải tường,
 * khoảng cách vua ≤ limitOf, đường thẳng không qua tường (trừ jump), Bash không đẩy vào tường.
 */
function allowed(board: Board, move: WeirdMove, piece: Piece, env: Env): boolean {
  const { from, to, kind } = move;
  // Hai đầu đã được kiểm tra; dịch chuyển không đi qua các ô ở giữa.
  if (kind === 'transpose') return true;
  if (env.walls.has(to) || distance(from, to) > limitOf(piece, from, env)) return false;
  if (kind === 'castle' || kind === 'forceCastle') {
    const rook = to > from ? from + 3 : from - 4;
    return !between(from, rook)!.some((t) => env.walls.has(t));
  }
  if (kind !== 'jump' && between(from, to)?.some((t) => env.walls.has(t))) return false;
  if (kind === 'bash' && board[to]) {
    const back = step(to, fileOf(to) - fileOf(from), rankOf(to) - rankOf(from));
    if (env.walls.has(back)) return false;
  }
  return true;
}

/** Nước đi chưa xét Vua có bị chiếu sau đó không. */
function pseudoMoves(state: WeirdState, env: Env, firstLegalOnly = false): WeirdMove[] {
  const { board, turn } = state;
  const all: WeirdMove[] = [];
  for (let from = 0; from < board.length; from++) {
    const piece = board[from];
    if (piece?.color !== turn) continue;
    // Zombie đang chờ và Tốt bị Fear không đi được.
    if (piece.wait > 0 || (piece.type === 'p' && piece.fear > 0)) continue;
    // Quân bị choáng hoặc đóng băng không đi.
    if (piece.stun > 0 || piece.recoilStun || env.walls.has(from)) continue;
    const out: WeirdMove[] = [];
    const add = (to: number, kind: MoveKind) => out.push(...withPromotion({ from, to, kind }, piece));
    const enemy = (t: number) => board[t] && board[t]!.color !== turn && board[t]!.type !== 'k';
    const reach = piece.shieldLimited ? normalReach(board, from, piece, env) : attacks(board, from, env);
    if (piece.type === 'p') {
      const dir = forward(piece.color);
      for (const t of reach) {
        if (enemy(t)) add(t, 'normal');
        else if (t === state.ep) add(t, 'enpassant');
      }
      const one = step(from, 0, dir);
      if (one >= 0 && !board[one]) {
        add(one, 'normal');
        const two = step(from, 0, 2 * dir);
        if (!piece.moved && !board[two]) add(two, 'double');
      }
    } else {
      for (const t of reach) {
        if (!board[t] || enemy(t)) add(t, 'normal');
      }
      if (piece.type === 'k') out.push(...castlingMoves(state, from, env));
    }
    // Nước nhờ ability (boost rồi quick, jump, bash): bỏ nước trùng đích với biến thể trước (R3), riêng bash luôn giữ.
    const extra = (m: WeirdMove) => {
      const same = (o: WeirdMove) => o.from === m.from && o.to === m.to && o.kind !== 'bash';
      if (m.kind !== 'bash' && out.some(same)) return;
      out.push(...withPromotion(m, piece));
    };
    if (piece.boost > 0) boostMoves(state, from, env).forEach(extra);
    for (const module of MODULES) {
      if (live(piece, module.code)) module.moves?.(state, from).forEach(extra);
    }
    // Force Castle luôn cuối (R3) và luôn khác castle thường.
    if (piece.type === 'k') out.push(...forceCastleMoves(state, from, env));
    if (state.swapRules === 1 && live(piece, 'transpose')) out.push(...transposeMoves(state, from, env));
    const ranged = env === NO_ENV && piece.weak === 0 && piece.chill === 0
      ? out
      : out.filter((m) => allowed(board, m, piece, env));
    // Giữ hình đi hợp lệ vốn có (kể cả Quick Feet); không cấp bước Vua thay thế cho Mã.
    const candidates = piece.shieldLimited
      ? ranged.filter((m) => (m.kind === 'normal' || m.kind === 'quick') && !board[m.to] && distance(from, m.to) <= 1)
      : ranged;
    if (firstLegalOnly) {
      const legal = candidates.find((move) => safeMove(state, move, env));
      if (legal) return [legal];
    } else all.push(...candidates);
  }
  return all;
}

function triggerRecoil(board: (Piece | null)[], events: WeirdEvent[], defender: Piece, square: number, at: number, attackerId: string, pierced: boolean) {
  const attacker = board[at];
  if (attacker?.id !== attackerId) return;
  board[at] = { ...attacker, recoilStun: true };
  events.push({ type: 'recoil', piece: defender.id, target: attackerId, square: nameOf(square), at: nameOf(at), pierced });
}

export type Applied = { state: Omit<WeirdState, 'seen'>; events: WeirdEvent[]; removed: Piece[] };

/**
 * Bộ đếm cuối nước của bên color: boost và wait giảm 1; Fear giảm cho quân vừa đi (moved)
 * và cho mọi Tốt bị Fear (R1). Gọi trước hiệu ứng nên buff / Fear vừa nhận trong nước này không giảm.
 * Quân Trợ Quân hết chờ thì hiện loại thật (sự kiện reveal vào events).
 */
function upkeep(board: (Piece | null)[], state: WeirdState, moved: number | null, events: WeirdEvent[]) {
  const color = state.turn;
  const ghost = state.cards?.ghost;
  const pausedRecruit = state.cards?.rules !== 2 && ghost?.color === color && ghost.paused ? ghost.pieceId : undefined;
  board.forEach((p, i) => {
    if (p?.color !== color || !(p.boost || p.wait || p.fear || p.shieldLimited || p.recoilStun)) return;
    const fear = p.fear > 0 && (i === moved || p.type === 'p') ? p.fear - 1 : p.fear;
    const next: Piece = { ...p, boost: Math.max(0, p.boost - 1), wait: p.id === pausedRecruit ? p.wait : Math.max(0, p.wait - 1), fear };
    delete next.shieldLimited;
    delete next.recoilStun;
    if (next.masked && next.wait === 0) {
      delete next.masked;
      delete next.known;
      events.push({ type: 'reveal', piece: p.id, square: nameOf(i), as: p.type });
    }
    board[i] = next;
  });
}

/** Khiên/Phản Chấn chặn nước ăn: quân ăn đứng yên, vẫn kết thúc lượt của bên ăn. */
function blocked(state: WeirdState, move: WeirdMove, capturer: Piece, square: number, guard: 'shield' | 'recoil'): Applied {
  const draft: Draft = { board: [...state.board], castling: { ...state.castling }, events: [], mover: state.turn, removed: [], walls: envOf(state).walls, guardRules: state.guardRules };
  // Nước ăn bằng ability (quick, jump...) bị chặn vẫn là kích hoạt: tiêu và lộ ability, rồi mới tới Shield.
  const used = KIND_ABILITY[move.kind];
  if (used) {
    draft.board[move.from] = spend(capturer, used);
    draft.events.push({ type: 'ability', ability: used, piece: capturer.id, square: nameOf(move.from) });
  }
  if (guard === 'shield') shieldAbsorbs(draft, square, capturer.id, 'capture');
  upkeep(draft.board, state, null, draft.events);
  if (guard === 'recoil') {
    const target = draft.board[square]!;
    draft.board[square] = spend(target, 'recoil');
    draft.events.push({ type: 'ability', ability: 'recoil', piece: target.id, square: nameOf(square) });
    triggerRecoil(draft.board, draft.events, target, square, move.from, capturer.id, false);
  }
  return {
    state: {
      ...(state.guardRules ? { guardRules: state.guardRules } : {}),
      ...(state.swapRules ? { swapRules: state.swapRules } : {}),
      board: draft.board,
      turn: other(state.turn),
      castling: draft.castling,
      ep: null,
      halfmove: state.halfmove + 1,
      fullmove: state.fullmove + (state.turn === 'b' ? 1 : 0),
      extra: null,
      weather: state.weather,
      cards: state.cards,
    },
    events: draft.events,
    removed: [],
  };
}

/**
 * Thực hiện một nước đã biết là đúng luật đi của quân.
 * effects = false: ăn thường, bỏ qua Break, Shield và mọi hiệu ứng khi ăn / bị ăn.
 */
export function applyMove(state: WeirdState, move: WeirdMove, effects = true): Applied {
  if (state.extra !== null) return applyExtra(state, move);
  if (move.kind === 'pass') return applyPass(state);
  if (move.kind === 'transpose') return applyTranspose(state, move);
  const board = [...state.board];
  const { turn } = state;
  const env = envOf(state);
  const piece = board[move.from]!;
  const dir = forward(turn);
  const targetSquare = move.kind === 'enpassant' ? step(move.to, 0, -dir) : move.to;
  const target = board[targetSquare];
  const pushing = move.kind === 'bash' && !!target;
  const capturing = !!target && !pushing;
  const castling = { ...state.castling };
  const events: WeirdEvent[] = [];

  // Chuỗi ăn (mục 5): Break bỏ qua hiệu ứng, nếu không thì Shield chặn.
  const breaking = effects && capturing && live(piece, 'break');
  const ignored = breaking ? breakIgnores(target!, inCheck(state.board, turn, env)) : [];
  const recoil = effects && state.guardRules === 2 && capturing && live(target!, 'recoil');
  if (effects && capturing && !breaking && live(target!, 'shield') && !inCheck(state.board, turn, env)) {
    return blocked(state, move, piece, targetSquare, 'shield');
  }
  if (recoil && !breaking) return blocked(state, move, piece, targetSquare, 'recoil');

  const removed: Piece[] = [];
  const clearCorner = (square: number) => {
    const right = CORNERS[nameOf(square)];
    if (right) castling[right] = false;
  };
  // Dùng buff thì về 0.
  let moved: Piece = { ...piece, moved: true, boost: move.kind === 'boost' ? 0 : piece.boost };
  const used = KIND_ABILITY[move.kind];
  if (used) moved = spend(moved, used);
  if (ignored.length || recoil && breaking) moved = spend(moved, 'break');
  const forced = move.kind === 'forceCastle';
  if (move.promotion) {
    moved = { ...moved, type: move.promotion };
    events.push({ type: 'promote', piece: piece.id, to: move.promotion });
  }
  board[move.from] = null;
  if (pushing) {
    // Bash Push: đẩy lùi theo hướng bước, không phải ăn.
    const back = step(move.to, fileOf(move.to) - fileOf(move.from), rankOf(move.to) - rankOf(move.from));
    board[back] = { ...target!, moved: true };
    // Không cần clearCorner: quân ở góc không thể bị đẩy vào trong bàn.
    events.unshift({ type: 'push', piece: piece.id, target: target!.id, from: nameOf(move.to), to: nameOf(back) });
  } else if (target) {
    board[targetSquare] = null;
    // Break làm lộ các ability bị bỏ qua của quân bị ăn.
    const exposed = ignored.length ? reveal(target, ignored) : target;
    removed.push(recoil && breaking ? spend(exposed, 'recoil') : exposed);
    clearCorner(targetSquare);
    events.unshift({
      type: 'capture',
      piece: piece.id,
      target: target.id,
      square: nameOf(targetSquare),
      ...(target.masked ? { revealed: target.type } : {}),
    });
  }
  board[move.to] = moved;
  // Thứ tự: ability, move, rồi các hiệu ứng.
  events.unshift({ type: 'move', piece: piece.id, from: nameOf(move.from), to: nameOf(move.to), kind: move.kind });
  if (ignored.length || recoil && breaking) events.unshift({ type: 'ability', ability: 'break', piece: piece.id, square: nameOf(move.from) });
  if (used) events.unshift({ type: 'ability', ability: used, piece: piece.id, square: nameOf(move.from) });

  let extra: number | null = null;
  if (move.kind === 'castle' || forced) {
    const kingSide = move.to > move.from;
    const rookFrom = kingSide ? move.from + 3 : move.from - 4;
    const rookTo = kingSide ? move.from + 1 : move.from - 1;
    const rook = board[rookFrom]!;
    // Force Castle tiêu ability của Xe, và Xe được đi thêm 1 nước (turn chưa đổi).
    board[rookTo] = forced ? { ...spend(rook, 'castle'), moved: true } : { ...rook, moved: true };
    board[rookFrom] = null;
    if (forced) {
      extra = rookTo;
      events.unshift({ type: 'ability', ability: 'castle', piece: rook.id, square: nameOf(rookFrom) });
    }
  }
  if (piece.type === 'k') {
    castling[`${turn}k`] = false;
    castling[`${turn}q`] = false;
  }
  clearCorner(move.from);
  upkeep(board, state, move.to, events);

  if (effects && capturing) {
    const draft: Draft = { board, castling, events, mover: turn, removed, walls: env.walls, guardRules: state.guardRules };
    if (ignored.length) {
      events.push({ type: 'ignore', piece: piece.id, target: target!.id, abilities: ignored });
    } else if (!breaking) {
      for (const module of MODULES) if (live(target!, module.code)) module.onCaptured?.(draft, target!, targetSquare);
    }
    for (const module of MODULES) if (live(moved, module.code)) module.onCapture?.(draft, board[move.to]!, move.to);
    // Hiệu ứng có thể đã loại Xe ở góc.
    for (const [name, right] of Object.entries(CORNERS)) {
      const square = parseSquare(name)!;
      if (board[square]?.id !== name) castling[right] = false;
    }
  }

  if (recoil && breaking) {
    events.push({ type: 'ability', ability: 'recoil', piece: target!.id, square: nameOf(targetSquare) });
    triggerRecoil(board, events, target!, targetSquare, move.to, piece.id, true);
  }

  // Chuyển cháy bỏng: sau mọi hiệu ứng, chỉ khi quân ăn còn trên bàn.
  let weather = state.weather;
  if (capturing && target!.burn >= 1 && weather && board[move.to]?.id === piece.id) {
    const burnt = board[move.to]!;
    const stacks = burnt.burn + Math.max(target!.burn - 2, 1);
    events.push({ type: 'burn', piece: burnt.id, stacks });
    if (stacks >= 5 && live(burnt, 'shield')) {
      // Shield đỡ cái chết vì cháy: tiêu Shield, hết cháy bỏng, quân đứng yên lượt kế.
      board[move.to] = { ...spendShield(burnt, state.guardRules), burn: 0 };
      events.push(
        { type: 'ability', ability: 'shield', piece: burnt.id, square: nameOf(move.to) },
        { type: 'shield', piece: burnt.id, by: burnt.id, square: nameOf(move.to), against: 'weather' },
      );
    } else if (stacks >= 5) {
      board[move.to] = null;
      events.push({ type: 'burned', piece: burnt.id, square: nameOf(move.to) });
      weather = { ...weather, burned: weather.burned + 1, lost: burnt.type === 'k' && !weather.lost ? { color: turn, reason: 'burned' } : weather.lost };
    } else {
      board[move.to] = { ...burnt, burn: stacks };
    }
  }

  const reset = piece.type === 'p' || removed.length > 0;
  return {
    state: {
      ...(state.guardRules ? { guardRules: state.guardRules } : {}),
      ...(state.swapRules ? { swapRules: state.swapRules } : {}),
      board,
      turn: extra === null ? other(turn) : turn,
      castling,
      ep: move.kind === 'double' ? step(move.from, 0, dir) : null,
      halfmove: reset ? 0 : state.halfmove + 1,
      fullmove: state.fullmove + (turn === 'b' && extra === null ? 1 : 0),
      extra,
      weather,
      cards: state.cards,
    },
    events,
    removed,
  };
}

/**
 * Dịch Chuyển đã qua legalMoves: hoán đổi cả hai ô đồng thời. Không gọi nhánh ăn
 * (không bật Shield/Break, không thưởng năng lượng). Nhịp chung chạy ở finishTurn.
 */
function applyTranspose(state: WeirdState, move: WeirdMove): Applied {
  const board = [...state.board];
  const actor = board[move.from]!;
  const ally = board[move.to]!;
  const from = nameOf(move.from);
  const to = nameOf(move.to);
  board[move.from] = { ...ally, moved: true };
  board[move.to] = { ...spend(actor, 'transpose'), moved: true };
  const castling = { ...state.castling };
  for (const square of [from, to]) {
    const right = CORNERS[square];
    if (right) castling[right] = false;
  }
  const events: WeirdEvent[] = [
    { type: 'ability', ability: 'transpose', piece: actor.id, square: from },
    { type: 'move', piece: actor.id, from, to, kind: 'transpose' },
    { type: 'transpose', piece: actor.id, target: ally.id, from, to },
  ];
  upkeep(board, state, move.to, events);
  return {
    state: {
      ...(state.guardRules ? { guardRules: state.guardRules } : {}),
      ...(state.swapRules ? { swapRules: state.swapRules } : {}),
      board, castling, turn: other(state.turn), ep: null,
      weather: state.weather, cards: state.cards,
      halfmove: actor.type === 'p' || ally.type === 'p' ? 0 : state.halfmove + 1,
      fullmove: state.fullmove + (state.turn === 'b' ? 1 : 0),
      extra: null,
    },
    events,
    removed: [],
  };
}

/**
 * Bỏ lượt vì thời tiết (mọi quân bị khống chế, không bị chiếu): chỉ chạy bộ đếm, đổi lượt.
 * Lá bài "tính nước" cũng kết thúc lượt qua đây.
 */
export function applyPass(state: WeirdState): Applied {
  const board = [...state.board];
  const king = board.find((p) => p?.color === state.turn && p.type === 'k');
  const events: WeirdEvent[] = [{ type: 'pass', piece: king?.id ?? '' }];
  upkeep(board, state, null, events);
  return {
    state: {
      ...(state.guardRules ? { guardRules: state.guardRules } : {}),
      ...(state.swapRules ? { swapRules: state.swapRules } : {}),
      board,
      turn: other(state.turn),
      castling: state.castling,
      ep: null,
      halfmove: state.halfmove + 1,
      fullmove: state.fullmove + (state.turn === 'b' ? 1 : 0),
      extra: null,
      weather: state.weather,
      cards: state.cards,
    },
    events,
    removed: [],
  };
}

/**
 * Va chạm quân ẩn (spec 3.4): quân ở from dời tới stopAt (hoặc đứng yên nếu bằng from), không ăn;
 * là một nước bình thường cho mọi bộ đếm (đổi lượt, halfmove +1). by: ô quân ẩn đã chặn.
 */
export function applyBump(state: WeirdState, from: number, stopAt: number, by: number): Applied {
  const board = [...state.board];
  const castling = { ...state.castling };
  const piece = board[from]!;
  const events: WeirdEvent[] = [];
  const moves = stopAt !== from;
  if (moves) {
    board[from] = null;
    board[stopAt] = { ...piece, moved: true };
    const right = CORNERS[nameOf(from)];
    if (right) castling[right] = false;
    if (piece.type === 'k') {
      castling[`${state.turn}k`] = false;
      castling[`${state.turn}q`] = false;
    }
    events.push({ type: 'move', piece: piece.id, from: nameOf(from), to: nameOf(stopAt), kind: 'normal' });
  }
  events.push({ type: 'bump', piece: piece.id, at: nameOf(stopAt), by: nameOf(by) });
  upkeep(board, state, moves ? stopAt : null, events);
  return {
    state: {
      ...(state.guardRules ? { guardRules: state.guardRules } : {}),
      ...(state.swapRules ? { swapRules: state.swapRules } : {}),
      board,
      turn: other(state.turn),
      castling,
      ep: null,
      halfmove: state.halfmove + 1,
      fullmove: state.fullmove + (state.turn === 'b' ? 1 : 0),
      extra: null,
      weather: state.weather,
      cards: state.cards,
    },
    events,
    removed: [],
  };
}

/** Nước thêm của Xe sau Force Castle: Xe đi không ăn, hoặc bỏ qua (pass). Đây là nước thứ hai của lượt: không chạy bộ đếm. */
function applyExtra(state: WeirdState, move: WeirdMove): Applied {
  const board = [...state.board];
  const rook = board[move.from]!;
  const events: WeirdEvent[] = [];
  if (move.kind === 'pass') {
    events.push({ type: 'pass', piece: rook.id });
  } else {
    // Xe bị Fear: nước thêm tính là một nước của chính nó (không phải pass).
    board[move.from] = null;
    board[move.to] = { ...rook, fear: Math.max(0, rook.fear - 1) };
    events.push({ type: 'move', piece: rook.id, from: nameOf(move.from), to: nameOf(move.to), kind: 'normal' });
  }
  return {
    state: {
      ...(state.guardRules ? { guardRules: state.guardRules } : {}),
      ...(state.swapRules ? { swapRules: state.swapRules } : {}),
      board,
      turn: other(state.turn),
      castling: state.castling,
      ep: null,
      halfmove: state.halfmove + (move.kind === 'pass' ? 0 : 1),
      fullmove: state.fullmove + (state.turn === 'b' ? 1 : 0),
      extra: null,
      weather: state.weather,
      cards: state.cards,
    },
    events,
    removed: [],
  };
}

/** Nước ăn có ability nào có thể tác động (cần chạy thêm applyMove với hiệu ứng). */
function effectful(state: WeirdState, move: WeirdMove): boolean {
  if (move.kind === 'transpose') return false;
  const piece = state.board[move.from]!;
  const target = move.kind === 'enpassant' ? state.board[step(move.to, 0, -forward(state.turn))] : state.board[move.to];
  if (!target || move.kind === 'bash') return false;
  return piece.abilities.length > piece.spent.length || target.abilities.length > target.spent.length;
}

/** Đang trong nước thêm: Xe đi không ăn, không để hai Vua bị chiếu (kể cả chiếu mở), hoặc pass. */
function extraMoves(state: WeirdState): WeirdMove[] {
  const from = state.extra!;
  const rook = state.board[from]!;
  const env = envOf(state);
  const moves: WeirdMove[] = (rook.recoilStun ? [] : rook.shieldLimited
    ? normalReach(state.board, from, rook, env).filter((to) => distance(from, to) <= 1)
    : attacks(state.board, from, env))
    .filter((to) => !state.board[to])
    .map((to) => ({ from, to, kind: 'normal' as const }))
    .filter((move) => {
      const { board } = applyExtra(state, move).state;
      return !inCheck(board, rook.color, env) && !inCheck(board, other(rook.color), env);
    });
  return [...moves, { from, to: from, kind: 'pass' }];
}

function safeMove(state: WeirdState, move: WeirdMove, env: Env): boolean {
  const safe = (effects: boolean) => {
    const board = applyMove(state, move, effects).state.board;
    if (inCheck(board, state.turn, env)) return false;
    return !state.board[move.from]?.shieldLimited || !inCheck(board, other(state.turn), env);
  };
  return safe(false) && (!effectful(state, move) || safe(true));
}

function weatherPass(state: WeirdState, env: Env): WeirdMove | undefined {
  if (inCheck(state.board, state.turn, env)) return;
  // Bị khống chế hết (thời tiết, hoặc quân phải đứng yên vì Shield / Zombie chờ) mà không bị chiếu: bỏ lượt.
  const held = state.board.some((p, i) => p?.color === state.turn && (p.stun > 0 || p.weak > 0 || p.chill > 0 || p.wait > 0 || p.shieldLimited || p.recoilStun || env.walls.has(i)));
  const king = state.board.findIndex((p) => p?.color === state.turn && p.type === 'k');
  return held && king >= 0 ? { from: king, to: king, kind: 'pass' } : undefined;
}

/** Hợp lệ khi Vua an toàn cả khi ăn thường lẫn khi có hiệu ứng (ghim vẫn tính dù có Shield). */
export function legalMoves(state: WeirdState): WeirdMove[] {
  if (state.extra !== null) return extraMoves(state);
  const env = envOf(state);
  const moves = pseudoMoves(state, env).filter((move) => safeMove(state, move, env));
  if (!moves.length) {
    const pass = weatherPass(state, env);
    if (pass) moves.push(pass);
  }
  return moves;
}

/** Exact existence check for search leaves, without generating every legal move. */
export function hasLegalMove(state: WeirdState): boolean {
  // Force Castle's second rook action always includes the valid pass.
  if (state.extra !== null) return true;
  const env = envOf(state);
  return pseudoMoves(state, env, true).length > 0 || weatherPass(state, env) !== undefined;
}
