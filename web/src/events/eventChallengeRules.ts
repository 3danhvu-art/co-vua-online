import { Chess, type Square } from 'chess.js';
import type { PieceCode } from '../ui/game-data';
import type { ChallengeFixture } from './gameContent';

export type ChallengeState = {
  fen: string;
  pieces: Partial<Record<string, PieceCode>>;
  tiles: Readonly<Record<string, number>>;
  actions: readonly string[];
  lastMove: { from: string; to: string } | null;
};

const square = (value: string): value is Square => /^[a-h][1-8]$/.test(value);
const boardPieces = (chess: Chess): ChallengeState['pieces'] =>
  Object.fromEntries(chess.board().flatMap((rank) =>
    rank.flatMap((piece) => piece ? [[piece.square, `${piece.color}${piece.type}` as PieceCode]] : [])));

export function initialChallengeState(challenge: Pick<ChallengeFixture, 'fen' | 'tiles'>): ChallengeState {
  return { fen: challenge.fen, pieces: boardPieces(new Chess(challenge.fen)), tiles: challenge.tiles ?? {}, actions: [], lastMove: null };
}

export function normalTargets(challenge: Pick<ChallengeFixture, 'mode'>, state: ChallengeState, from: string): string[] {
  if (!square(from) || challenge.mode === 'revive') return [];
  if (challenge.mode !== 'standard' && state.pieces[from] !== 'wk') return [];
  return new Chess(state.fen).moves({ square: from, verbose: true }).map((move) => move.to);
}

const distance = (a: Square, b: Square) =>
  Math.max(Math.abs(a.charCodeAt(0) - b.charCodeAt(0)), Math.abs(a.charCodeAt(1) - b.charCodeAt(1)));
export function shiftTargets(state: ChallengeState, from: string): string[] {
  if (!square(from) || !state.tiles[from]) return [];
  return Array.from({ length: 64 }, (_, i) => ('abcdefgh'[i % 8] + (1 + Math.floor(i / 8))) as Square)
    .filter((to) => distance(from, to) > 0 && distance(from, to) <= 2 && !state.tiles[to] && !state.pieces[to]?.endsWith('k'));
}

/** Fixed local puzzles, not free play. The server independently matches exact solution actions. */
export function applyChallengeAction(challenge: Pick<ChallengeFixture, 'solution' | 'mode' | 'reserve' | 'wards'>, state: ChallengeState, token: string): ChallengeState | null {
  if (state.actions.length >= challenge.solution.length || challenge.solution[state.actions.length] !== token) return null;
  const [kind, first, second] = token.split(':');
  const next: ChallengeState = { ...state, actions: [...state.actions, token] };
  if (kind === 'move' && square(first) && square(second)) {
    if (challenge.mode !== 'standard' && state.tiles[second]) return null;
    const chess = new Chess(state.fen);
    try {
      chess.move({ from: first, to: second });
    } catch {
      return null;
    }
    return { ...next, fen: chess.fen(), pieces: boardPieces(chess), lastMove: { from: first, to: second } };
  }
  if (kind === 'shift' && challenge.mode === 'shift' && shiftTargets(state, first).includes(second)) {
    const tiles = { ...state.tiles, [second]: state.tiles[first] };
    delete tiles[first];
    return { ...next, tiles };
  }
  if (kind === 'shorten' && challenge.mode === 'shorten' && square(first) && state.tiles[first] > 0 && state.tiles[first] <= 4) {
    const tiles = { ...state.tiles };
    delete tiles[first];
    return { ...next, tiles };
  }
  if (kind === 'revive' && challenge.mode === 'revive' && square(second) && !state.pieces[second] &&
      (first === 'r' || first === 'b' || first === 'n') && challenge.reserve?.includes(first) && challenge.wards?.includes(second)) {
    const chess = new Chess(state.fen);
    if (!chess.put({ type: first, color: 'w' }, second) || chess.inCheck()) return null;
    return { ...next, fen: chess.fen(), pieces: boardPieces(chess) };
  }
  return null;
}
