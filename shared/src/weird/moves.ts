import type { Color, Promotion } from '../rules';
import { breakIgnores, type Draft, MODULES } from './abilities';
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
  | 'pass';
/** Các kiểu nước chỉ có nhờ ability (tiêu một ability). */
export const ABILITY_KINDS: readonly MoveKind[] = ['boost', 'quick', 'jump', 'bash', 'forceCastle'];
export type WeirdMove = { from: number; to: number; kind: MoveKind; promotion?: Promotion };

export type WeirdEvent =
  | { type: 'move'; piece: string; from: string; to: string; kind: MoveKind }
  | { type: 'capture'; piece: string; target: string; square: string }
  | { type: 'promote'; piece: string; to: PieceType }
  | { type: 'ability'; ability: AbilityCode; piece: string; square: string } // kích hoạt = lộ
  | { type: 'shield'; piece: string; by: string; square: string; against: 'capture' | 'boom' | 'fear' }
  | { type: 'ignore'; piece: string; target: string; abilities: AbilityCode[] }
  | { type: 'boom'; piece: string; removed: string[] }
  | { type: 'zombie'; piece: string; square: string }
  | { type: 'fear'; piece: string; affected: string[] }
  | { type: 'boost'; piece: string; affected: string[] }
  | { type: 'push'; piece: string; target: string; from: string; to: string }
  | { type: 'crown'; piece: string; square: string }
  | { type: 'pass'; piece: string };

/** Ability bị tiêu bởi mỗi kiểu nước. */
const KIND_ABILITY: Partial<Record<MoveKind, AbilityCode>> = {
  boost: 'confident',
  quick: 'quick',
  jump: 'jump',
  bash: 'bash',
  forceCastle: 'castle',
};

type Board = readonly (Piece | null)[];

const ORTHO = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const;
const DIAG = [[1, 1], [1, -1], [-1, 1], [-1, -1]] as const;
const KNIGHT = [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]] as const;
const forward = (color: Color) => (color === 'w' ? 1 : -1);

function jumps(square: number, offsets: readonly (readonly [number, number])[]): number[] {
  return offsets.map(([df, dr]) => step(square, df, dr)).filter((t) => t >= 0);
}

function slide(board: Board, square: number, dirs: readonly (readonly [number, number])[], max: number): number[] {
  const out: number[] = [];
  for (const [df, dr] of dirs) {
    for (let d = 1, t = step(square, df, dr); d <= max && t >= 0; d++, t = step(t, df, dr)) {
      out.push(t);
      if (board[t]) break;
    }
  }
  return out;
}

/** Các ô quân ở square có thể ăn (đứng ở ô nào cũng tính, kể cả ô trống). */
export function attacks(board: Board, square: number): number[] {
  const piece = board[square]!;
  switch (piece.type) {
    case 'p': {
      const dir = forward(piece.color);
      return [step(square, -1, dir), step(square, 1, dir)].filter((t) => t >= 0);
    }
    case 'z': {
      const dir = forward(piece.color);
      return [step(square, 0, dir), step(square, -1, 0), step(square, 1, 0)].filter((t) => t >= 0);
    }
    case 'n':
      return jumps(square, KNIGHT);
    case 'b':
      return slide(board, square, DIAG, 7);
    case 'r':
      return slide(board, square, ORTHO, 7);
    case 'q':
      return slide(board, square, [...ORTHO, ...DIAG], 7);
    case 'k':
      return jumps(square, [...ORTHO, ...DIAG]);
  }
}

/**
 * Ô square có bị bên by ăn tới không. Chỉ những quân có thể với tới mới cần xét:
 * quân đầu tiên trên 8 tia, ô nhảy Mã, và 8 ô kề (Tốt, Vua, các ô thêm của Range).
 */
export function isAttacked(board: Board, square: number, by: Color): boolean {
  const candidates = new Set<number>([...jumps(square, KNIGHT), ...jumps(square, [...ORTHO, ...DIAG])]);
  for (const t of slide(board, square, [...ORTHO, ...DIAG], 7)) if (board[t]) candidates.add(t);
  for (const from of candidates) {
    if (board[from]?.color === by && attacks(board, from).includes(square)) return true;
  }
  return false;
}

export function inCheck(board: Board, color: Color): boolean {
  const king = board.findIndex((piece) => piece?.color === color && piece.type === 'k');
  return king >= 0 && isAttacked(board, king, other(color));
}

const CORNERS: Record<string, keyof Castling> = { h1: 'wk', a1: 'wq', h8: 'bk', a8: 'bq' };

function castlingMoves(state: WeirdState, square: number): WeirdMove[] {
  const { board, turn, castling } = state;
  const king = board[square]!;
  const home = turn === 'w' ? 4 : 60;
  if (inCheck(board, turn) || square !== home || king.id !== nameOf(home)) return [];
  const out: WeirdMove[] = [];
  for (const [side, rookSquare, path, through] of [
    ['k', home + 3, [home + 1, home + 2], [home + 1, home + 2]],
    ['q', home - 4, [home - 1, home - 2, home - 3], [home - 1, home - 2]],
  ] as const) {
    const right = castling[`${turn}${side}` as keyof Castling];
    if (!right || board[rookSquare]?.id !== nameOf(rookSquare)) continue;
    if (path.some((t) => board[t])) continue;
    if (through.some((t) => isAttacked(board, t, other(turn)))) continue;
    out.push({ from: square, to: side === 'k' ? home + 2 : home - 2, kind: 'castle' });
  }
  return out;
}

function withPromotion(move: WeirdMove, piece: Piece): WeirdMove[] {
  const last = piece.color === 'w' ? 7 : 0;
  if (piece.type !== 'p' || rankOf(move.to) !== last) return [move];
  return (['q', 'r', 'b', 'n'] as const).map((promotion) => ({ ...move, promotion }));
}

/** Nước đi chưa xét Vua có bị chiếu sau đó không. */
function pseudoMoves(state: WeirdState): WeirdMove[] {
  const { board, turn } = state;
  const out: WeirdMove[] = [];
  board.forEach((piece, from) => {
    if (piece?.color !== turn) return;
    const add = (to: number, kind: MoveKind) => out.push(...withPromotion({ from, to, kind }, piece));
    const enemy = (t: number) => board[t] && board[t]!.color !== turn && board[t]!.type !== 'k';
    const reach = attacks(board, from);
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
      if (piece.type === 'k') out.push(...castlingMoves(state, from));
    }
    // Nước nhờ ability: bỏ nước trùng đích với nước thường (R3), riêng bash luôn giữ.
    for (const module of MODULES) {
      if (!live(piece, module.code)) continue;
      for (const m of module.moves?.(state, from) ?? []) {
        const same = (o: WeirdMove) => o.from === m.from && o.to === m.to && o.kind !== 'bash';
        if (m.kind !== 'bash' && out.some(same)) continue;
        out.push(...withPromotion(m, piece));
      }
    }
  });
  return out;
}

export type Applied = { state: Omit<WeirdState, 'seen'>; events: WeirdEvent[]; removed: Piece[] };

/** Shield chặn nước ăn: quân ăn đứng yên, bên ăn mất lượt (R7: bộ đếm do Task 4 lo). */
function blocked(state: WeirdState, capturer: Piece, square: number): Applied {
  const board = [...state.board];
  const target = board[square]!;
  board[square] = spend(target, 'shield');
  const name = nameOf(square);
  return {
    state: {
      board,
      turn: other(state.turn),
      castling: state.castling,
      ep: null,
      halfmove: state.halfmove + 1,
      fullmove: state.fullmove + (state.turn === 'b' ? 1 : 0),
      extra: null,
    },
    events: [
      { type: 'ability', ability: 'shield', piece: target.id, square: name },
      { type: 'shield', piece: target.id, by: capturer.id, square: name, against: 'capture' },
    ],
    removed: [],
  };
}

/**
 * Thực hiện một nước đã biết là đúng luật đi của quân.
 * effects = false: ăn thường, bỏ qua Break, Shield và mọi hiệu ứng khi ăn / bị ăn.
 */
export function applyMove(state: WeirdState, move: WeirdMove, effects = true): Applied {
  const board = [...state.board];
  const { turn } = state;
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
  const ignored = breaking ? breakIgnores(target!) : [];
  if (effects && capturing && !breaking && live(target!, 'shield') && !inCheck(state.board, turn)) {
    return blocked(state, piece, targetSquare);
  }

  const removed: Piece[] = [];
  const clearCorner = (square: number) => {
    const right = CORNERS[nameOf(square)];
    if (right) castling[right] = false;
  };
  let moved: Piece = { ...piece, moved: true };
  const used = KIND_ABILITY[move.kind];
  if (used) moved = spend(moved, used);
  if (ignored.length) moved = spend(moved, 'break');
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
    events.unshift({ type: 'capture', piece: piece.id, target: target.id, square: nameOf(targetSquare) });
  }
  board[move.to] = moved;
  // Thứ tự: ability, move, rồi các hiệu ứng.
  events.unshift({ type: 'move', piece: piece.id, from: nameOf(move.from), to: nameOf(move.to), kind: move.kind });
  if (used) events.unshift({ type: 'ability', ability: used, piece: piece.id, square: nameOf(move.from) });

  if (move.kind === 'castle') {
    const kingSide = move.to > move.from;
    const rookFrom = kingSide ? move.from + 3 : move.from - 4;
    const rookTo = kingSide ? move.from + 1 : move.from - 1;
    board[rookTo] = { ...board[rookFrom]!, moved: true };
    board[rookFrom] = null;
  }
  if (piece.type === 'k') {
    castling[`${turn}k`] = false;
    castling[`${turn}q`] = false;
  }
  clearCorner(move.from);

  if (effects && capturing) {
    const draft: Draft = { board, castling, events, mover: turn, removed };
    if (ignored.length) {
      events.push(
        { type: 'ability', ability: 'break', piece: piece.id, square: nameOf(move.from) },
        { type: 'ignore', piece: piece.id, target: target!.id, abilities: ignored },
      );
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

  const reset = piece.type === 'p' || removed.length > 0;
  return {
    state: {
      board,
      turn: other(turn),
      castling,
      ep: move.kind === 'double' ? step(move.from, 0, dir) : null,
      halfmove: reset ? 0 : state.halfmove + 1,
      fullmove: state.fullmove + (turn === 'b' ? 1 : 0),
      extra: null,
    },
    events,
    removed,
  };
}

/** Nước ăn có ability nào có thể tác động (cần chạy thêm applyMove với hiệu ứng). */
function effectful(state: WeirdState, move: WeirdMove): boolean {
  const piece = state.board[move.from]!;
  const target = move.kind === 'enpassant' ? state.board[step(move.to, 0, -forward(state.turn))] : state.board[move.to];
  if (!target || move.kind === 'bash') return false;
  return piece.abilities.length > piece.spent.length || target.abilities.length > target.spent.length;
}

/** Hợp lệ khi Vua an toàn cả khi ăn thường lẫn khi có hiệu ứng (ghim vẫn tính dù có Shield). */
export function legalMoves(state: WeirdState): WeirdMove[] {
  const safe = (move: WeirdMove, effects: boolean) => !inCheck(applyMove(state, move, effects).state.board, state.turn);
  return pseudoMoves(state).filter((move) => safe(move, false) && (!effectful(state, move) || safe(move, true)));
}
