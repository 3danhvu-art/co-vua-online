import { Chess, type Square } from 'chess.js';
import type { Color } from './rules';

type Board = ReturnType<Chess['board']>;
type Piece = NonNullable<Board[number][number]>;
const squareColor = (square: Square) => (square.charCodeAt(0) + square.charCodeAt(1)) % 2;
const MAX_POSITIONS = 192;

function materialMayMate(pieces: Piece[], side: Color): boolean {
  const own = pieces.filter((piece) => piece.color === side && piece.type !== 'k');
  const opposing = pieces.filter((piece) => piece.color !== side && piece.type !== 'k');
  if (!own.length) return false;
  if (own.some(({ type }) => type === 'p' || type === 'r' || type === 'q')) return true;
  if (own.some(({ type }) => type === 'n')) {
    // A defending piece can obstruct its own king. A lone opposing queen cannot do so.
    return own.length >= 2 || opposing.some(({ type }) => type !== 'q');
  }
  const colors = new Set(own.map(({ square }) => squareColor(square)));
  return colors.size > 1 || opposing.some(({ type, square }) => type !== 'b' || !colors.has(squareColor(square)));
}

const KING_STEPS = [
  [-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1],
];
const BISHOP_STEPS = KING_STEPS.filter(([row, file]) => row !== 0 && file !== 0);

type SquarePosition = { row: number; file: number };
type MobilePiece = SquarePosition & { color: Color; type: 'k' | 'b' };
type Pawns = (Color | undefined)[][];

function attackedByPawn(pawns: Pawns, row: number, file: number, attacker: Color): boolean {
  const rank = pawns[row + (attacker === 'w' ? 1 : -1)];
  return rank?.[file - 1] === attacker || rank?.[file + 1] === attacker;
}

/** The other mobile pieces are ignored as blockers to overestimate reachability. */
function reachBehindPawns(piece: MobilePiece, pawns: Pawns): Set<number> | null {
  const enemy = piece.color === 'w' ? 'b' : 'w';
  const isKing = piece.type === 'k';
  const directions = isKing ? KING_STEPS : BISHOP_STEPS;
  const reachable: SquarePosition[] = [piece];
  const seen = new Set([piece.row * 8 + piece.file]);
  for (const { row, file } of reachable) {
    for (const [dy, dx] of directions) {
      for (let y = row + dy, x = file + dx; y >= 0 && y < 8 && x >= 0 && x < 8; y += dy, x += dx) {
        const attacked = attackedByPawn(pawns, y, x, enemy);
        if (isKing && attacked) break;
        if (pawns[y][x] === enemy) return null;
        if (pawns[y][x] === piece.color) break;
        // A bishop landing here would let an enemy pawn move by capturing it.
        if (attacked) return null;
        const index = y * 8 + x;
        if (!seen.has(index)) {
          seen.add(index);
          reachable.push({ row: y, file: x });
        }
        if (isKing) break;
      }
    }
  }
  return seen;
}

/** Prove that a pawn barrier stays closed and neither side can give check. */
function frozenPawns(board: Board, position: Chess): boolean {
  if (position.isCheck() || position.fen().split(' ')[3] !== '-') return false;
  const pawns = board.map((rank) => rank.map((piece) => piece?.type === 'p' ? piece.color : undefined));
  const mobile: MobilePiece[] = [];
  for (const [row, rank] of board.entries()) {
    for (const [file, piece] of rank.entries()) {
      if (!piece) continue;
      if (piece.type === 'k' || piece.type === 'b') mobile.push({ row, file, color: piece.color, type: piece.type });
      else if (piece.type !== 'p') return false;
      else {
        const next = pawns[row + (piece.color === 'w' ? -1 : 1)];
        if (!next?.[file] || [next[file - 1], next[file + 1]].some((color) => color && color !== piece.color)) return false;
      }
    }
  }

  const kings = new Map<Color, Set<number>>();
  const bishops: { color: Color; squares: Set<number> }[] = [];
  for (const piece of mobile) {
    if (piece.type === 'b' && attackedByPawn(pawns, piece.row, piece.file, piece.color === 'w' ? 'b' : 'w')) return false;
    const squares = reachBehindPawns(piece, pawns);
    if (!squares) return false;
    if (piece.type === 'k') kings.set(piece.color, squares);
    else bishops.push({ color: piece.color, squares });
  }
  return bishops.every(({ color, squares }) =>
    ![...(kings.get(color === 'w' ? 'b' : 'w') ?? [])].some((square) => squares.has(square)),
  );
}

/** FIDE 6.9 considers any legal continuation, including cooperation by the flagged side. */
export function canPossiblyMate(chess: Chess, side: Color): boolean {
  const initialFen = chess.fen();
  const board = chess.board();
  if (!materialMayMate(board.flat().filter((piece) => piece !== null), side)) return false;
  if (frozenPawns(board, chess)) return false;

  const pending = [initialFen];
  const seen = new Map<string, number>();
  let visited = 0;
  while (pending.length) {
    const fen = pending.pop()!;
    const fields = fen.split(' ');
    const key = fields.slice(0, 4).join(' ');
    const halfmoves = Number(fields[4]);
    const previous = seen.get(key);
    if (previous !== undefined && previous <= halfmoves) continue;
    if (visited >= MAX_POSITIONS) return true; // A limited search cannot prove that the game is drawn.
    visited++;
    seen.set(key, halfmoves);
    const position = new Chess(fen);
    if (!materialMayMate(position.board().flat().filter((piece) => piece !== null), side)) continue;
    const replies = position.moves({ verbose: true });
    if (!replies.length && position.isCheck() && position.turn() !== side) return true;
    // Under FIDE 9.6.2, checkmate on the last half-move takes priority over the automatic draw.
    if (halfmoves >= 150) continue;
    for (const reply of replies) pending.push(reply.after);
  }
  return false;
}

export type TimeoutOutcome =
  | { winner: Color; reason: 'timeout' }
  | { winner: null; reason: 'insufficient' };

export function resolveTimeout(chess: Chess, timedOutSide: Color): TimeoutOutcome {
  const winner = timedOutSide === 'w' ? 'b' : 'w';
  return canPossiblyMate(chess, winner)
    ? { winner, reason: 'timeout' }
    : { winner: null, reason: 'insufficient' };
}
