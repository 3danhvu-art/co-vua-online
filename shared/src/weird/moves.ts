import type { Color, Promotion } from '../rules';
import { advanceWeird, isGhostActive, hasLegalShieldSacrifice, weirdStatus } from './game';
import { breakIgnores, type Draft, MODULES, shieldAbsorbs, wardOf } from './abilities';
import { isV4 } from './ruleset';
import { applyBless, blessGuard, blessOnDeath } from './abilities/bless';
import { landReturned, returnSquares, toRest } from './abilities/rest';
import { forceCastleMoves } from './abilities/castle';
import { crown } from './abilities/struggle';
import { SCOUT_BLOCKED, scoutMoves, scouts } from './abilities/scout';
import { gambleRange, type GambleEvent, gambles, useRoll } from './abilities/gambler';
import {
  type AbilityCode,
  type Castling,
  enPassantVictim,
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
import { cardsCanAct } from './cards/play';
import { resolvePortal, type PortalEvent } from './weather/portalLab';
import { tickLabDisease } from './weather/diseaseLab';
import { between, distance, envOf, limitOf } from './weather/env';
import { type Env, isPlainEnv, NO_ENV, type SkillCode, type WeatherKind } from './weather/types';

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
  | 'swap'
  | 'pass';
/** Các kiểu nước chỉ có nhờ ability (tiêu một ability). */
export const ABILITY_KINDS: readonly MoveKind[] = ['boost', 'quick', 'jump', 'bash', 'forceCastle', 'swap'];
export type WeirdMove = { from: number; to: number; kind: MoveKind; promotion?: Promotion };

export type WeirdEvent =
  | { type: 'move'; piece: string; from: string; to: string; kind: MoveKind }
  | { type: 'capture'; piece: string; target: string; square: string; revealed?: PieceType } // revealed: loại thật của quân Trợ Quân bị ăn khi đang giả dạng
  | { type: 'promote'; piece: string; to: PieceType }
  | { type: 'ability'; ability: AbilityCode; piece: string; square: string } // kích hoạt = lộ
  | { type: 'shield'; piece: string; by: string; square: string; against: 'capture' | 'boom' | 'fear' | 'weather' }
  | {type:'labThirdCast'; plan:import('./weather/thirdTypes').ThirdPlan}
  | {type:'labSlideHit'; effect:'stun'|'crush';lane:number;square:string;piece:string}
  | PortalEvent
  | { type: 'labDisease'; effect: 'vaccine' | 'lost' | 'kingLocked'; piece: string; square: string; acid: number; poison: number }
  | { type: 'labShieldSacrifice'; piece: string; from: string; to: string }
  | { type: 'labWard'; ward: 'shield' | 'rebound'; piece: string; by: string; square: string; blocked: boolean }
  | { type: 'ignore'; piece: string; target: string; abilities: AbilityCode[] }
  | { type: 'boom'; piece: string; removed: string[] }
  | { type: 'zombie'; piece: string; square: string }
  | { type: 'fear'; piece: string; affected: string[] }
  | { type: 'bless'; piece: string; square: string; cleansed: string[]; reserved: string[] } // Ban Phước: gỡ hiệu ứng xấu / nhận lượt tự thanh tẩy
  | { type: 'rest'; piece: string; square: string; left: number } // Nghỉ Cái Đã: bị ăn, rời bàn chờ left lượt phe
  | { type: 'return'; piece: string; square: string } // Nghỉ Cái Đã: đặt quân về sân nhà
  | GambleEvent // Con Bạc: roll đầu lượt chủ; kept = false khi hàng chờ đã đủ
  | { type: 'boost'; piece: string; affected: string[] }
  | { type: 'push'; piece: string; target: string; from: string; to: string }
  | { type: 'crown'; piece: string; square: string }
  | { type: 'pass'; piece: string }
  | { type: 'wave'; phase: 'start' | 'end'; kind: WeatherKind }
  | { type: 'skill'; skill: SkillCode; squares: string[] }
  | { type: 'snowCold'; piece: string; square: string; source: 'snow' | 'wall' | 'chill' | 'card'; deficit: number; rapid: number; frozen: boolean }
  | { type: 'coldDeath'; piece: string; square: string }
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
  swap: 'swap',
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
export function attacks(board: Board, square: number, env: Env = NO_ENV, forMovement = false): number[] {
  const piece = board[square]!;
  // Quân đóng băng không với tới đâu; Mã suy yếu không có nước; quân Trợ Quân đang chờ không chiếu, không ăn.
  if (((piece.labQuiet || piece.labResume) && !forMovement) || piece.masked || piece.decoyKing || env.walls.has(square) || (piece.type === 'n' && piece.weak > 0 && !scouts(piece, env) && !gambles(piece, env))) return [];
  const range = limitOf(piece, square, env);
  const reach = reachOf(board, square, piece, range, env);
  if (isPlainEnv(env) && piece.weak === 0 && piece.chill === 0) return reach;
  return reach.filter((t) => !env.walls.has(t) && distance(square, t) <= range);
}

function reachOf(board: Board, square: number, piece: Piece, range: number, env: Env): number[] {
  // Trinh Thám thay hẳn cách đi: chỉ ăn 4 ô kề theo hình dấu cộng, bất kể loại quân.
  if (scouts(piece, env)) return jumps(square, ORTHO);
  // Con Bạc thay hẳn cách đi: 8 hướng tối đa N ô (kết quả chờ đầu), không có thì 1 ô như Vua; không xuyên quân.
  if (gambles(piece, env)) return slide(board, square, [...ORTHO, ...DIAG], Math.min(gambleRange(piece), range), env);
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
    const piece=board[from];
    if (piece?.color !== by) continue;
    // Adjacent kings are illegal even if one has temporary Shield recovery.
    if(piece.type==='k'&&(piece.labQuiet||piece.labResume)&&!piece.masked&&!piece.decoyKing&&distance(from,square)===1)return true;
    if (attacks(board, from, env).includes(square)) return true;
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
    if (board[rookSquare]!.stun > 0 || board[rookSquare]!.labStun || board[rookSquare]!.labQuiet || env.walls.has(rookSquare)) continue;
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
function pseudoMoves(state: WeirdState, env: Env, firstLegalOnly = false, probeReply = false): WeirdMove[] {
  const { board, turn } = state;
  const all: WeirdMove[] = [];
  for (let from = 0; from < board.length; from++) {
    const piece = board[from];
    if (piece?.color !== turn) continue;
    // Zombie đang chờ và Tốt bị Fear không đi được.
    if (piece.wait > 0 || (piece.type === 'p' && piece.fear > 0 && !scouts(piece, env) && !gambles(piece, env))) continue;
    // Quân bị choáng hoặc đóng băng không đi.
    if (piece.stun > 0 || piece.labStun || env.walls.has(from)) continue;
    // A broken Shield gives a temporary override, not the intersection with the
    // normal move pattern. Every piece uses one empty orthogonal square, no
    // captures/special moves. Keep promotion as the ordinary last-rank rule.
    if (piece.labQuiet) {
      const candidates = jumps(from, ORTHO).filter(to=>!board[to]&&!env.walls.has(to))
        .flatMap(to=>withPromotion({from,to,kind:'normal'},piece));
      if(firstLegalOnly){
        const legal=candidates.find(move=>safeMove(state,move,env,probeReply));
        if(legal)return [legal];
      }else all.push(...candidates);
      continue;
    }
    const out: WeirdMove[] = [];
    const add = (to: number, kind: MoveKind) => out.push(...withPromotion({ from, to, kind }, piece));
    const enemy = (t: number) => board[t] && board[t]!.color !== turn && board[t]!.type !== 'k';
    const reach = attacks(board, from, env, true);
    const scouting = scouts(piece, env);
    const gambling = gambles(piece, env);
    // Trinh Thám, Con Bạc thay hẳn cách đi: không boost, không jump / quick / bash.
    const replaced = scouting || gambling;
    if (scouting) {
      // Trinh Thám: ăn 4 ô kề; đi như Hậu trên đường trống (không xuyên quân). Tốt lên hàng cuối vẫn phong như thường.
      for (const t of reach) if (enemy(t)) add(t, 'normal');
      for (const t of scoutMoves(board, from, limitOf(piece, from, env), env)) add(t, 'normal');
    } else if (gambling) {
      // Con Bạc: đi hoặc ăn trên đúng tầm với (attacks). Tốt không đi 2 ô, không ăn qua đường; lên hàng cuối vẫn phong.
      for (const t of reach) if (!board[t] || enemy(t)) add(t, 'normal');
    } else if (piece.type === 'p') {
      const dir = forward(piece.color);
      for (const t of reach) {
        if (enemy(t)) add(t, 'normal');
        else if (t === state.ep && enPassantVictim(state)) add(t, 'enpassant');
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
    if (piece.boost > 0 && !replaced) boostMoves(state, from, env).forEach(extra);
    for (const module of MODULES) {
      if (live(piece, module.code) && !(replaced && SCOUT_BLOCKED.includes(module.code))) module.moves?.(state, from).forEach(extra);
    }
    // Force Castle luôn cuối (R3) và luôn khác castle thường.
    if (piece.type === 'k') out.push(...forceCastleMoves(state, from, env).filter((m) => {
      const rook = board[m.to > from ? from + 3 : from - 4];
      return !rook?.labQuiet && !rook?.labStun;
    }));
    const reachable = isPlainEnv(env) && piece.weak === 0 && piece.chill === 0 && !piece.labAcid
      ? out
      : out.filter((m) => allowed(board, m, piece, env));
    if (firstLegalOnly) {
      const legal = reachable.find((move) => safeMove(state, move, env, probeReply));
      if (legal) return [legal];
    } else all.push(...reachable);
  }
  return all;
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
    if (!p) return;
    if (p.color !== color) {
      if (p.labResume) {
        const next = { ...p };
        delete next.labResume;
        board[i] = next;
      }
      return;
    }
    if (!(p.boost || p.wait || p.fear || p.labQuiet || p.labStun)) return;
    const fear = p.fear > 0 && (i === moved || p.type === 'p') ? p.fear - 1 : p.fear;
    const next: Piece = { ...p, boost: Math.max(0, p.boost - 1), wait: p.id === pausedRecruit ? p.wait : Math.max(0, p.wait - 1), fear };
    if (p.labQuiet) next.labResume = true;
    delete next.labQuiet;
    delete next.labStun;
    if (next.masked && next.wait === 0) {
      delete next.masked;
      delete next.known;
      events.push({ type: 'reveal', piece: p.id, square: nameOf(i), as: p.type });
    }
    board[i] = next;
  });
}

/**
 * Con Bạc còn ẩn đi từ from tới to mà loại quân thường không tới được (ô đích ngoài tầm đi/ăn của nó) thì lộ ngay.
 */
function exposesGambler(state: WeirdState, from: number, to: number): boolean {
  const piece = state.board[from];
  const env = envOf(state);
  if (!piece || from === to || piece.labQuiet || !gambles(piece, env) || piece.shown.includes('gambler')) return false;
  // Compare the landing against the piece's intrinsic move/capture, not other
  // abilities or temporary buffs. The caller has already resolved the actual path.
  if (piece.type === 'p') {
    const dir = forward(piece.color);
    if (state.board[to]) return to !== step(from, -1, dir) && to !== step(from, 1, dir);
    const one = step(from, 0, dir);
    return to !== one && !(rankOf(from) === (piece.color === 'w' ? 1 : 6)
      && !piece.moved && !state.board[one] && to === step(from, 0, 2 * dir));
  }
  // NO_ENV uses the ordinary non-ability reach and pre-move occupancy.
  return !reachOf(state.board, from, { ...piece, fear: 0 }, 7, NO_ENV).includes(to);
}

/** Shield chặn nước ăn: quân ăn đứng yên; bộ đếm và hàng xúc xắc vẫn chạy. */
function blocked(state: WeirdState, move: WeirdMove, capturer: Piece, square: number, labWard?: Piece['labWard']): Applied {
  const draft: Draft = { board: [...state.board], castling: { ...state.castling }, events: [], mover: state.turn, removed: [], walls: envOf(state).walls, ...(state.ruleset === 4 && { ruleset: 4 as const }) };
  // Nước ăn bằng ability (quick, jump...) bị chặn vẫn là kích hoạt: tiêu và lộ ability, rồi mới tới Shield.
  // Con Bạc: nước ăn bị chặn vẫn là nước đã đi bằng kết quả đầu hàng.
  if (gambles(capturer, envOf(state))) draft.board[move.from] = useRoll(capturer);
  // No landing: a blocked attempt never reveals Con Bạc, even when it consumed a roll.
  const used = KIND_ABILITY[move.kind];
  if (used) {
    draft.board[move.from] = spend(draft.board[move.from]!, used);
    draft.events.push({ type: 'ability', ability: used, piece: capturer.id, square: nameOf(move.from) });
  }
  if (!labWard) shieldAbsorbs(draft, square, capturer.id, 'capture');
  upkeep(draft.board, state, null, draft.events);
  if (labWard) {
    let warded = { ...draft.board[square]! };
    if (isV4(state)) {
      // Kỹ năng thật: tiêu nó thay vì xoá trường thử.
      warded = spend(warded, labWard);
      if (labWard === 'shield') {
        draft.events.push(
          { type: 'ability', ability: 'shield', piece: warded.id, square: nameOf(square) },
          { type: 'shield', piece: warded.id, by: capturer.id, square: nameOf(square), against: 'capture' },
        );
      }
    } else delete warded.labWard;
    if (labWard === 'shield') warded.labQuiet = true;
    else draft.board[move.from] = blessGuard(draft.board[move.from]!, { ...draft.board[move.from]!, labStun: true });
    draft.board[square] = warded;
    draft.events.push({ type: 'labWard', ward: labWard, piece: warded.id, by: capturer.id, square: nameOf(square), blocked: true });
  }
  const labDisease = tickLabDisease(draft.board, state, draft.castling, draft.events);
  return {
    state: {
      board: draft.board,
      turn: other(state.turn),
      castling: draft.castling,
      ...(labDisease && { labDisease }),
      ep: null,
      halfmove: state.halfmove + 1,
      fullmove: state.fullmove + (state.turn === 'b' ? 1 : 0),
      extra: null,
      weather: state.weather,
      cards: state.cards,
      ...(state.ruleset && { ruleset: state.ruleset }),
      ...(state.gambleRng !== undefined && { gambleRng: state.gambleRng }),
      ...(state.resting && { resting: state.resting }),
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
  if (move.kind === 'swap') return applySwap(state, move);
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
  const preCheck = effects && capturing && inCheck(state.board, turn, env);
  const ignored = breaking ? breakIgnores(target!, preCheck && !isV4(state)) : [];
  const labWard = effects && capturing ? wardOf(state, target!) : undefined;
  if (effects && capturing && !breaking && (labWard === 'shield' || (labWard === 'rebound' && isV4(state)))) return blocked(state, move, piece, targetSquare, labWard);
  if (effects && capturing && !breaking && !preCheck) {
    if (labWard) return blocked(state, move, piece, targetSquare, labWard);
    if (live(target!, 'shield')) return blocked(state, move, piece, targetSquare);
  }
  // The new Shield always blocks. Leaving one's king in true check makes
  // that attempt illegal (safeMove). Legacy Shield and Retaliation are unchanged.

  const removed: Piece[] = [];
  const clearCorner = (square: number) => {
    const right = CORNERS[nameOf(square)];
    if (right) castling[right] = false;
  };
  // Dùng buff thì về 0.
  let moved: Piece = { ...piece, moved: true, boost: move.kind === 'boost' ? 0 : piece.boost };
  // Con Bạc: đi xong bỏ kết quả đầu hàng; bước hồi phục Khiên (labQuiet) không đi bằng xúc xắc nên không tiêu.
  if (gambles(piece, env) && !piece.labQuiet) moved = useRoll(moved);
  const used = KIND_ABILITY[move.kind];
  if (used) moved = spend(moved, used);
  const exposed = exposesGambler(state, move.from, move.to);
  if (exposed) moved = reveal(moved, ['gambler']);
  const labPierced = breaking && !!labWard;
  if (ignored.length || labPierced) moved = spend(moved, 'break');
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
    removed.push(ignored.length ? reveal(target, ignored) : target);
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
  if (exposed) events.unshift({ type: 'ability', ability: 'gambler', piece: piece.id, square: nameOf(move.from) });
  if (ignored.length || labPierced) events.unshift({ type: 'ability', ability: 'break', piece: piece.id, square: nameOf(move.from) });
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
  if (labPierced && labWard === 'rebound') {
    // Đặt sau bộ đếm để stun còn nguyên đến lượt kế của đúng quân vừa ăn.
    board[move.to] = blessGuard(board[move.to]!, { ...board[move.to]!, labStun: true });
    events.push({ type: 'labWard', ward: labWard, piece: target!.id, by: piece.id, square: nameOf(targetSquare), blocked: false });
  }

  let resting = state.resting;
  if (effects && capturing) {
    const draft: Draft = { board, castling, events, mover: turn, removed, walls: env.walls, ...(state.ruleset === 4 && { ruleset: 4 as const }) };
    if (ignored.length) {
      events.push({ type: 'ignore', piece: piece.id, target: target!.id, abilities: ignored });
    } else if (!breaking) {
      for (const module of MODULES) if (live(target!, module.code)) module.onCaptured?.(draft, target!, targetSquare);
      if (isV4(state) && live(target!, 'rest')) {
        // Nghỉ Cái Đã: quân bị ăn không chết mà rời bàn chờ quay về; vẫn tính là bị ăn (năng lượng, halfmove).
        const entry = toRest(target!);
        resting = [...(resting ?? []), entry];
        const index = removed.findIndex((p) => p.id === target!.id);
        if (index >= 0) removed[index] = entry.piece;
        events.push(
          { type: 'ability', ability: 'rest', piece: target!.id, square: nameOf(targetSquare) },
          { type: 'rest', piece: target!.id, square: nameOf(targetSquare), left: entry.left },
        );
      }
    }
    for (const module of MODULES) if (live(moved, module.code)) module.onCapture?.(draft, board[move.to]!, move.to);
    // Hiệu ứng có thể đã loại Xe ở góc.
    for (const [name, right] of Object.entries(CORNERS)) {
      const square = parseSquare(name)!;
      if (board[square]?.id !== name) castling[right] = false;
    }
  }

  // Chuyển cháy bỏng: sau mọi hiệu ứng, chỉ khi quân ăn còn trên bàn.
  let weather = state.weather;
  if (capturing && target!.burn >= 1 && weather && board[move.to]?.id === piece.id) {
    const burnt = board[move.to]!;
    const stacks = burnt.burn + Math.max(target!.burn - 2, 1);
    // C7: Khiên (đỡ cái chết) trước, rồi Ban Phước chặn cả lần nhận cháy.
    const guarded = blessGuard(burnt, { ...burnt, burn: stacks }, stacks >= 5);
    if (guarded.burn < stacks) {
      // Ban Phước đã chặn: không nhận cháy.
      board[move.to] = guarded;
    } else {
      events.push({ type: 'burn', piece: burnt.id, stacks });
      if (stacks >= 5 && live(burnt, 'shield')) {
        // Shield đỡ cái chết vì cháy: tiêu Shield, hết cháy bỏng, quân đứng yên lượt kế (ruleset 4: hồi 1 ô hình dấu cộng).
        board[move.to] = { ...spend(burnt, 'shield'), burn: 0, ...(isV4(state) ? { labQuiet: true as const } : { wait: Math.max(burnt.wait, 1) }) };
        events.push(
          { type: 'ability', ability: 'shield', piece: burnt.id, square: nameOf(move.to) },
          { type: 'shield', piece: burnt.id, by: burnt.id, square: nameOf(move.to), against: 'weather' },
        );
      } else if (stacks >= 5) {
        board[move.to] = null;
        events.push({ type: 'burned', piece: burnt.id, square: nameOf(move.to) });
        if (isV4(state)) blessOnDeath(board, move.to, burnt, events);
        weather = { ...weather, burned: weather.burned + 1, lost: burnt.type === 'k' && !weather.lost ? { color: turn, reason: 'burned' } : weather.lost };
      } else {
        board[move.to] = { ...burnt, burn: stacks };
      }
    }
  }

  const hit = capturing && target?.labPoison ? { square: move.to, moverId: piece.id, poison: target.labPoison } : undefined;
  const labDisease = extra === null ? tickLabDisease(board, state, castling, events, hit) : state.labDisease;
  const reset = piece.type === 'p' || removed.length > 0 || events.some(e => e.type === 'labDisease' && e.effect === 'lost');
  return {
    state: {
      board,
      turn: extra === null ? other(turn) : turn,
      castling,
      ...(labDisease && { labDisease }),
      ep: move.kind === 'double' && board[move.to]?.id === piece.id ? step(move.from, 0, dir) : null,
      halfmove: reset ? 0 : state.halfmove + 1,
      fullmove: state.fullmove + (turn === 'b' && extra === null ? 1 : 0),
      extra,
      weather,
      cards: state.cards,
      ...(state.ruleset && { ruleset: state.ruleset }),
      ...(state.gambleRng !== undefined && { gambleRng: state.gambleRng }),
      ...(resting && { resting }),
    },
    events,
    removed,
  };
}

/**
 * Dịch Chuyển (ruleset 4): hai quân mình đổi chỗ, tiêu kỹ năng của quân mang. Không phải nước ăn.
 * Đi như một nước thường cho mọi bộ đếm (đổi lượt, halfmove +1); Xe rời góc thì mất quyền nhập thành cánh đó.
 * Hiệu ứng thời tiết theo ô do nhịp thời tiết xử lý: mỗi quân coi như vừa đi vào ô mới.
 */
function applySwap(state: WeirdState, move: WeirdMove): Applied {
  const board = [...state.board];
  const castling = { ...state.castling };
  const carrier = board[move.from]!;
  const partner = board[move.to]!;
  board[move.from] = { ...partner, moved: true };
  board[move.to] = { ...spend(carrier, 'swap'), moved: true };
  for (const square of [move.from, move.to]) {
    const right = CORNERS[nameOf(square)];
    if (right) castling[right] = false;
  }
  const events: WeirdEvent[] = [
    { type: 'ability', ability: 'swap', piece: carrier.id, square: nameOf(move.from) },
    { type: 'move', piece: carrier.id, from: nameOf(move.from), to: nameOf(move.to), kind: 'swap' },
    { type: 'move', piece: partner.id, from: nameOf(move.to), to: nameOf(move.from), kind: 'swap' },
  ];
  upkeep(board, state, move.to, events);
  const labDisease = tickLabDisease(board, state, castling, events);
  return {
    state: {
      board,
      turn: other(state.turn),
      castling,
      ...(labDisease && { labDisease }),
      ep: null,
      halfmove: state.halfmove + 1,
      fullmove: state.fullmove + (state.turn === 'b' ? 1 : 0),
      extra: null,
      weather: state.weather,
      cards: state.cards,
      ...(state.ruleset && { ruleset: state.ruleset }),
      ...(state.gambleRng !== undefined && { gambleRng: state.gambleRng }),
      ...(state.resting && { resting: state.resting }),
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
  const castling = state.labDisease ? {...state.castling} : state.castling;
  const labDisease = tickLabDisease(board, state, castling, events);
  return {
    state: {
      board,
      turn: other(state.turn),
      castling,
      ...(labDisease && { labDisease }),
      ep: null,
      halfmove: state.halfmove + 1,
      fullmove: state.fullmove + (state.turn === 'b' ? 1 : 0),
      extra: null,
      weather: state.weather,
      cards: state.cards,
      ...(state.ruleset && { ruleset: state.ruleset }),
      ...(state.gambleRng !== undefined && { gambleRng: state.gambleRng }),
      ...(state.resting && { resting: state.resting }),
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
  // Con Bạc: va chạm quân ẩn vẫn là một nước, tiêu kết quả đầu hàng (trừ bước hồi phục Khiên, như applyMove).
  const piece = gambles(board[from]!, envOf(state)) && !board[from]!.labQuiet ? useRoll(board[from]!) : board[from]!;
  board[from] = piece;
  const events: WeirdEvent[] = [];
  const moves = stopAt !== from;
  if (moves) {
    board[from] = null;
    board[stopAt] = { ...piece, moved: true };
    if (exposesGambler(state, from, stopAt)) {
      board[stopAt] = reveal(board[stopAt]!, ['gambler']);
      events.push({ type: 'ability', ability: 'gambler', piece: piece.id, square: nameOf(from) });
    }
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
  const labDisease = tickLabDisease(board, state, castling, events);
  return {
    state: {
      board,
      turn: other(state.turn),
      castling,
      ...(labDisease && { labDisease }),
      ep: null,
      halfmove: state.halfmove + 1,
      fullmove: state.fullmove + (state.turn === 'b' ? 1 : 0),
      extra: null,
      weather: state.weather,
      cards: state.cards,
      ...(state.ruleset && { ruleset: state.ruleset }),
      ...(state.gambleRng !== undefined && { gambleRng: state.gambleRng }),
      ...(state.resting && { resting: state.resting }),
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
  const castling = state.labDisease ? {...state.castling} : state.castling;
  const labDisease = tickLabDisease(board, state, castling, events);
  return {
    state: {
      board,
      turn: other(state.turn),
      castling,
      ...(labDisease && { labDisease }),
      ep: null,
      halfmove: state.halfmove + (move.kind === 'pass' ? 0 : 1),
      fullmove: state.fullmove + (state.turn === 'b' ? 1 : 0),
      extra: null,
      weather: state.weather,
      cards: state.cards,
      ...(state.ruleset && { ruleset: state.ruleset }),
      ...(state.gambleRng !== undefined && { gambleRng: state.gambleRng }),
      ...(state.resting && { resting: state.resting }),
    },
    events,
    removed: [],
  };
}

/** Nước ăn có ability nào có thể tác động (cần chạy thêm applyMove với hiệu ứng). */
function effectful(state: WeirdState, move: WeirdMove): boolean {
  const piece = state.board[move.from]!;
  const target = move.kind === 'enpassant' ? state.board[step(move.to, 0, -forward(state.turn))] : state.board[move.to];
  if (!target || move.kind === 'bash' || move.kind === 'swap') return false;
  return piece.abilities.length > piece.spent.length || target.abilities.length > target.spent.length || !!wardOf(state, target);
}

/** Nước Xe phụ không ăn; chỉ được tạo chiếu nếu thực sự kết thúc ván bằng chiếu hết. */
function extraMoves(state: WeirdState): WeirdMove[] {
  const from = state.extra!;
  const rook = state.board[from]!;
  const env = envOf(state);
  const moves: WeirdMove[] = attacks(state.board, from, env)
    .filter((to) => !state.board[to])
    .map((to) => ({ from, to, kind: 'normal' as const }))
    .filter((move) => {
      const { board } = applyExtra(state, move).state;
      if (inCheck(board, rook.color, env)) return false;
      if (!inCheck(board, other(rook.color), env)) return true;
      const king = board.findIndex(p => p?.color === other(rook.color) && p.type === 'k');
      if (wardOf(state, rook) === 'shield' && attacks(board, move.to, env).includes(king)) return false;
      // Resolve a proposed bonus onto a temporary state: replies, cards, expiry
      // and succession can turn a geometrically final check into a live position.
      const result = weirdStatus(advanceWeird(state, move).state);
      return result.over && result.reason === 'checkmate' && result.winner === rook.color;
    });
  const pass: WeirdMove = { from, to: from, kind: 'pass' };
  // Both participants moved on the first half of Force Castle. Passing
  // completes that turn; it must not preserve a forbidden mate by its rook.
  if (wardOf(state, rook) === 'shield') {
    const after = applyExtra(state, pass).state;
    if (forbiddenShieldMate(state, after, env, [rook], false)) return moves;
  }
  return [...moves, pass];
}

/** Threat produced when the enemy's Shield recovery finishes after this response. */
export function shieldForecast(state: Pick<WeirdState,'board'|'turn'|'weather'>) {
  const { board, turn } = state;
  const king = board.findIndex(p => p?.color === turn && p.type === 'k');
  if (king < 0) return null;
  const env = envOf(state);
  const sources=board.flatMap((p, square) => {
    if (!p || p.color===turn || !p.labResume) return [];
    const projected=[...board];
    projected[square]={...p,labResume:undefined};
    return attacks(projected,square,env).includes(king)?[square]:[];
  });
  return sources.length ? { king, sources } : null;
}

const recoveryCache = new WeakMap<WeirdState,boolean>();
function ownShieldRecovery(state: WeirdState):boolean {
  const known=recoveryCache.get(state);
  if(known!==undefined)return known;
  const present=state.board.some(p=>p?.color===state.turn&&p.labQuiet===true);
  recoveryCache.set(state,present);
  return present;
}

/** Check the effective checking pieces, not merely the piece selected to move. */
function forbiddenShieldMate(before: WeirdState, after: Omit<WeirdState, 'seen'>, env: Env,
  participants: readonly Piece[], recovery: boolean): boolean {
  const protectedIds = participants.filter(p => wardOf(after, p) === 'shield').map(p => p.id);
  if (!protectedIds.length && !recovery) return false;
  const king = after.board.findIndex(p => p?.color === after.turn && p.type === 'k');
  const direct = king >= 0 && after.board.some((p, i) =>
    p && wardOf(after, p) === 'shield' && protectedIds.includes(p.id) && attacks(after.board, i, env).includes(king));
  const next = { ...after, seen: before.seen };
  if (!direct && !(recovery && shieldForecast(next))) return false;
  if (pseudoMoves(next, env, true, true).length) return false;
  // Reset only the last mover's card-use flag for the defender.
  if (next.cards && cardsCanAct({ ...next, cards: { ...next.cards, turnCard: false } })) return false;
  // Ban Phước, đặt quân Nghỉ Cái Đã về (ruleset 4) không tốn lượt: mở được nước thì chưa phải chiếu hết.
  if (blessCanAct(next) || returnCanAct(next)) return false;
  // C11/C12: geometric mate is not final if the defender can succeed its king.
  // Use the same pure Struggle eligibility as finishTurn; a forecast alone never crowns.
  if (direct && inCheck(next.board, next.turn, envOf(next)) && crown(next)) return false;
  return true;
}

function safeMove(state: WeirdState, move: WeirdMove, env: Env, probeReply = false): boolean {
  const project = (effects: boolean) => {
    const raw = applyMove(state, move, effects).state;
    // A pre-existing gate is part of the move, not a second move. A scheduled
    // opening is a subsequent weather event, never a way to skip a legal check reply.
    return state.labPortal && !state.labPortal.pending && state.labPortal.left>0
      ? resolvePortal(state,raw,state.labPortal).state : raw;
  };
  const mover=state.board[move.from]!;
  const target=move.kind==='enpassant'?state.board[step(move.to,0,-forward(state.turn))]:state.board[move.to];
  if(move.kind!=='bash'&&move.kind!=='swap'&&target&&(wardOf(state,target)==='shield'||(isV4(state)&&wardOf(state,target)==='rebound'))&&!live(mover,'break')&&inCheck(state.board,state.turn,env))return false;
  const ordinary=project(false);
  if (inCheck(ordinary.board,state.turn,env)) return false;
  const raw=effectful(state,move)?project(true):ordinary;
  if (raw!==ordinary && inCheck(raw.board,state.turn,env)) return false;
  if (probeReply) return true;
  const recovery = ownShieldRecovery(state);
  const isCastle = move.kind === 'castle' || move.kind === 'forceCastle';
  const swapPartner = move.kind === 'swap' ? state.board[move.to] : undefined;
  if (!isCastle && !recovery && wardOf(state, mover) !== 'shield' && !(swapPartner && wardOf(state, swapPartner) === 'shield')) return true;
  const participants = [mover];
  // Dịch Chuyển đưa quân bị đổi (có thể mang Khiên) tới ô mới: nó cũng là người tham gia nước đi.
  if (swapPartner) participants.push(swapPartner);
  if (isCastle) {
    const rook = state.board[move.to > move.from ? move.from + 3 : move.from - 4];
    if (rook && wardOf(state, rook) === 'shield') {
      participants.push(rook);
      // If passing would be illegal, the first half is still playable when a
      // nonchecking extra rook step exists. Never enter a dead extra phase.
      if (move.kind === 'forceCastle' && raw.extra !== null && !extraMoves({ ...raw, seen: state.seen }).length) return false;
    }
  }
  if (raw.turn !== state.turn &&
      forbiddenShieldMate(state, raw, env, participants, recovery)) return false;
  return true;
}

function weatherPass(state: WeirdState, env: Env): WeirdMove | undefined {
  if (inCheck(state.board, state.turn, env) || shieldForecast(state)) return;
  // Bị khống chế hết (thời tiết, hoặc quân phải đứng yên vì Shield / Zombie chờ) mà không bị chiếu: bỏ lượt.
  const held = state.board.some((p, i) => p?.color === state.turn && (p.stun > 0 || p.weak > 0 || p.chill > 0 || p.wait > 0 || p.labQuiet || p.labStun || env.walls.has(i)));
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

/**
 * Ruleset 4: điều kiện chung cho mọi hành động không tốn lượt (Ban Phước, đặt quân Nghỉ Cái Đã về), dùng cho cả
 * playBless / playReturn lẫn blessCanAct / returnCanAct để hai phía bác đúng cùng các trường hợp: ván đã thua vì thời
 * tiết, đang chờ chọn ô phục sinh, đang Lượt Ma, dở nước phụ Force Castle, cổng đang giữ.
 * Các kết cục khác (chiếu hết, hoà) do weirdStatus xét; weirdStatus gọi *CanAct nên ở đây không gọi lại nó.
 */
export function freeActionAllowed(state: WeirdState): boolean {
  return isV4(state) && state.extra === null && !state.labPortal?.hold && !state.weather?.lost
    && !state.cards?.pendingRevive && !isGhostActive(state);
}

/**
 * Ruleset 4 (như C4 với lá không tốn lượt): bên đi còn Ban Phước chưa dùng mà ban xong còn làm được gì
 * (canActAfterFree: nước, lá tốn lượt, hành động không tốn lượt khác) thì chưa hết nước (không chiếu hết, không hết nước). Chỉ gọi khi không còn nước thường.
 */
export function blessCanAct(state: WeirdState): boolean {
  if (!freeActionAllowed(state)) return false;
  return state.board.some((p, square) => {
    if (!p || p.color !== state.turn || !live(p, 'bless')) return false;
    const board = [...state.board];
    board[square] = spend(p, 'bless');
    applyBless(board, square, []);
    return canActAfterFree({ ...state, board });
  });
}

/**
 * Ruleset 4 (như blessCanAct): bên đi có quân Nghỉ Cái Đã tới hạn mà đặt về một ô hợp lệ xong còn làm được gì
 * (ví dụ quân về chắn chiếu, hoặc về cạnh quân Ban Phước để được gỡ hiệu ứng) thì chưa hết nước. Chỉ gọi khi không còn nước thường.
 */
export function returnCanAct(state: WeirdState): boolean {
  if (!state.resting?.length || !freeActionAllowed(state)) return false;
  return state.resting.some((r) => r.piece.color === state.turn && r.left === 0 && returnSquares(state, r.piece.id).some((square) => {
    const { board, weather } = landReturned(state, r.piece, square);
    return canActAfterFree({ ...state, board, ...(weather && { weather }), resting: state.resting!.filter((x) => x !== r) });
  }));
}

/**
 * Sau một hành động không tốn lượt, bên đi còn làm được gì không (C4): nước thường, nước tự phá Khiên, lá tốn lượt,
 * hoặc một hành động không tốn lượt khác (ví dụ đặt quân bị Sợ Hãi về rồi Ban Phước gỡ).
 * Dừng chắc chắn: mỗi bước tiêu một Ban Phước hoặc bớt một quân đang nghỉ.
 */
function canActAfterFree(state: WeirdState): boolean {
  return hasLegalMove(state) || hasLegalShieldSacrifice(state)
    || cardsCanAct(state) || blessCanAct(state) || returnCanAct(state);
}

/** Exact existence check for search leaves, without generating every legal move. */
export function hasLegalMove(state: WeirdState): boolean {
  if (state.extra !== null) {
    const rook = state.board[state.extra];
    return !rook || wardOf(state, rook) !== 'shield' || extraMoves(state).length > 0;
  }
  const env = envOf(state);
  return pseudoMoves(state, env, true).length > 0 || weatherPass(state, env) !== undefined;
}
