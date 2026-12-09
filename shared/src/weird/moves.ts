import type { Color, Promotion } from '../rules';
import { SLOW_SLIDE, SLOW_TURNS } from './abilities';
import { type Castling, nameOf, other, type Piece, type PieceType, rankOf, step, type WeirdState } from './board';

export type MoveKind = 'normal' | 'double' | 'castle' | 'enpassant' | 'range';
export type WeirdMove = { from: number; to: number; kind: MoveKind; promotion?: Promotion };

export type WeirdEvent =
  | { type: 'move'; piece: string; from: string; to: string; kind: MoveKind }
  | { type: 'capture'; piece: string; target: string; square: string }
  | { type: 'block'; piece: string; target: string; square: string }
  | { type: 'slow'; piece: string; source: string; turns: number }
  | { type: 'drag'; source: string; removed: string[] }
  | { type: 'promote'; piece: string; to: PieceType };

type Board = readonly (Piece | null)[];

const ORTHO = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const;
const DIAG = [[1, 1], [1, -1], [-1, 1], [-1, -1]] as const;
const KNIGHT = [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]] as const;
const forward = (color: Color) => (color === 'w' ? 1 : -1);
const has = (piece: Piece, code: Piece['abilities'][number]) => piece.abilities.includes(code);

function jumps(square: number, offsets: readonly (readonly [number, number])[], keep = (_dr: number) => true): number[] {
  return offsets.filter(([, dr]) => keep(dr)).map(([df, dr]) => step(square, df, dr)).filter((t) => t >= 0);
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
  const range = has(piece, 'range');
  const slow = piece.slowed > 0;
  const max = slow ? SLOW_SLIDE : 7;
  switch (piece.type) {
    case 'p': {
      const dir = forward(piece.color);
      return [step(square, -1, dir), step(square, 1, dir), range ? step(square, 0, dir) : -1].filter((t) => t >= 0);
    }
    case 'n':
      // Bị chậm thì Mã không nhảy lùi.
      return [
        ...jumps(square, KNIGHT, (dr) => !slow || dr * forward(piece.color) > 0),
        ...(range ? jumps(square, ORTHO) : []),
      ];
    case 'b':
      return [...slide(board, square, DIAG, max), ...(range ? jumps(square, ORTHO) : [])];
    case 'r':
      return [...slide(board, square, ORTHO, max), ...(range ? jumps(square, DIAG) : [])];
    case 'q':
      return slide(board, square, [...ORTHO, ...DIAG], max);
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

function castlingMoves(state: WeirdState, square: number, checked: boolean): WeirdMove[] {
  const { board, turn, castling } = state;
  const king = board[square]!;
  const home = turn === 'w' ? 4 : 60;
  if (checked || square !== home || king.id !== nameOf(home)) return [];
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
function pseudoMoves(state: WeirdState, checked: boolean): WeirdMove[] {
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
        if (enemy(t)) add(t, t === step(from, 0, dir) ? 'range' : 'normal');
        else if (t === state.ep && t !== step(from, 0, dir)) add(t, 'enpassant');
      }
      const one = step(from, 0, dir);
      if (one >= 0 && !board[one]) {
        add(one, 'normal');
        const two = step(from, 0, 2 * dir);
        const start = rankOf(from) === (turn === 'w' ? 1 : 6);
        if (start && piece.slowed === 0 && !board[two]) add(two, 'double');
      }
      return;
    }
    const extra = new Set(
      piece.abilities.includes('range')
        ? piece.type === 'n' ? jumps(from, ORTHO) : piece.type === 'b' ? jumps(from, ORTHO) : piece.type === 'r' ? jumps(from, DIAG) : []
        : [],
    );
    for (const t of reach) {
      if (!board[t] || enemy(t)) add(t, extra.has(t) ? 'range' : 'normal');
    }
    if (piece.type === 'q' && has(piece, 'range')) {
      for (const t of jumps(from, KNIGHT)) if (!board[t]) add(t, 'range');
    }
    if (piece.type === 'k') {
      const castles = castlingMoves(state, from, checked);
      out.push(...castles);
      if (has(piece, 'range') && !checked) {
        for (const [df, dr] of ORTHO) {
          const middle = step(from, df, dr);
          const to = step(from, 2 * df, 2 * dr);
          if (to < 0 || board[middle] || board[to] || castles.some((c) => c.to === to)) continue;
          if (isAttacked(board, middle, other(turn))) continue;
          add(to, 'range');
        }
      }
    }
  });
  return out;
}

export type Applied = { state: Omit<WeirdState, 'seen'>; events: WeirdEvent[]; removed: Piece[] };

/** Thực hiện một nước đã biết là đúng luật đi của quân, gồm mọi hiệu ứng ability. */
export function applyMove(state: WeirdState, move: WeirdMove, checked: boolean): Applied {
  const board = [...state.board];
  const { turn } = state;
  const piece = board[move.from]!;
  const dir = forward(turn);
  const targetSquare = move.kind === 'enpassant' ? step(move.to, 0, -dir) : move.to;
  const target = board[targetSquare];
  const castling = { ...state.castling };
  const events: WeirdEvent[] = [];
  const next = (patch: Partial<Applied['state']>): Applied['state'] => ({
    board,
    turn: other(turn),
    castling,
    ep: null,
    halfmove: state.halfmove + 1,
    fullmove: state.fullmove + (turn === 'b' ? 1 : 0),
    ...patch,
  });

  // Block: chặn một lần bị ăn; không có tác dụng khi người ăn đang giải chiếu.
  if (target && has(target, 'block') && !target.blockUsed && !checked) {
    board[targetSquare] = { ...target, blockUsed: true };
    events.push({ type: 'block', piece: piece.id, target: target.id, square: nameOf(targetSquare) });
    return { state: next({}), events, removed: [] };
  }

  const removed: Piece[] = [];
  const clearCorner = (square: number) => {
    const right = CORNERS[nameOf(square)];
    if (right) castling[right] = false;
  };
  let moved: Piece = { ...piece, slowed: Math.max(0, piece.slowed - 1) };
  if (move.promotion) {
    moved = { ...moved, type: move.promotion };
    events.push({ type: 'promote', piece: piece.id, to: move.promotion });
  }
  board[move.from] = null;
  if (target) {
    board[targetSquare] = null;
    removed.push(target);
    clearCorner(targetSquare);
    events.unshift({ type: 'capture', piece: piece.id, target: target.id, square: nameOf(targetSquare) });
    if (has(target, 'slow') && moved.type !== 'k') {
      moved = { ...moved, slowed: SLOW_TURNS };
      events.push({ type: 'slow', piece: piece.id, source: target.id, turns: SLOW_TURNS });
    }
  }
  board[move.to] = moved;
  events.unshift({ type: 'move', piece: piece.id, from: nameOf(move.from), to: nameOf(move.to), kind: move.kind });

  if (move.kind === 'castle') {
    const kingSide = move.to > move.from;
    const rookFrom = kingSide ? move.from + 3 : move.from - 4;
    board[kingSide ? move.from + 1 : move.from - 1] = board[rookFrom];
    board[rookFrom] = null;
  }
  if (piece.type === 'k') {
    castling[`${turn}k`] = false;
    castling[`${turn}q`] = false;
  }
  clearCorner(move.from);

  // Kéo theo: loại quân của người ăn ở 4 ô chéo kề, không bao giờ là Vua.
  if (target && has(target, 'drag')) {
    const dragged: string[] = [];
    for (const [df, dr] of DIAG) {
      const t = step(targetSquare, df, dr);
      const victim = t >= 0 ? board[t] : null;
      if (!victim || victim.color !== turn || victim.type === 'k') continue;
      board[t] = null;
      removed.push(victim);
      dragged.push(victim.id);
      clearCorner(t);
    }
    if (dragged.length) events.push({ type: 'drag', source: target.id, removed: dragged });
  }

  const reset = piece.type === 'p' || removed.length > 0;
  return {
    state: next({
      ep: move.kind === 'double' ? step(move.from, 0, dir) : null,
      halfmove: reset ? 0 : state.halfmove + 1,
    }),
    events,
    removed,
  };
}

export function legalMoves(state: WeirdState): WeirdMove[] {
  const checked = inCheck(state.board, state.turn);
  return pseudoMoves(state, checked).filter(
    (move) => !inCheck(applyMove(state, move, checked).state.board, state.turn),
  );
}
