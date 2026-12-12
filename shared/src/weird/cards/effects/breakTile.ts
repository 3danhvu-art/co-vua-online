import { nameOf, parseSquare } from '../../board';
import type { CardEffect } from '../play';
import { tileIndexAt, tileSquares, withTiles } from './tiles';

/** Phá Ô: tính nước; bỏ một ô khỏi tile (tile hết ô thì gỡ). */
export const breakTile: CardEffect = {
  costsMove: true,
  targets: (state) => tileSquares(state).map((s) => [nameOf(s)]),
  apply(state, input) {
    const square = parseSquare(input.targets![0])!;
    const index = tileIndexAt(state, square);
    const tiles = state.weather!.tiles.map((t, i) => (i === index ? { ...t, squares: t.squares.filter((s) => s !== square) } : t));
    return { state: withTiles(state, tiles), events: [] };
  },
};
