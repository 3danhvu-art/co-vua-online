import { nameOf, parseSquare } from '../../board';
import { distance } from '../../weather/env';
import type { CardEffect } from '../play';
import { tileIndexAt, tileSquares, withTiles } from './tiles';

/** Dời Ô: tính nước; mục tiêu [từ, đến]. Từ thuộc tile không phải Sụp Đổ/Đá; đến cách 1–2 ô, không có Vua, chưa thuộc tile cùng kỹ năng. */
export const shiftTile: CardEffect = {
  costsMove: true,
  targets(state) {
    const tiles = state.weather?.tiles ?? [];
    return tileSquares(state, ['collapse', 'rock']).flatMap((from) => {
      const skill = tiles[tileIndexAt(state, from, ['collapse', 'rock'])].skill;
      const same = new Set(tiles.filter((t) => t.skill === skill).flatMap((t) => t.squares));
      return state.board.flatMap((piece, to) =>
        piece?.type !== 'k' && distance(from, to) >= 1 && distance(from, to) <= 2 && !same.has(to) ? [[nameOf(from), nameOf(to)]] : [],
      );
    });
  },
  apply(state, input) {
    const from = parseSquare(input.targets![0])!;
    const to = parseSquare(input.targets![1])!;
    // Phán quyết V: ô đích thật có Vua (Vua ẩn trong sương nên người đánh thấy trống): không có tác dụng, lá vẫn tính.
    if (state.board[to]?.type === 'k') return { state, events: [] };
    const index = tileIndexAt(state, from, ['collapse', 'rock']);
    const tiles = state.weather!.tiles.map((t, i) => (i === index ? { ...t, squares: t.squares.map((s) => (s === from ? to : s)) } : t));
    return { state: withTiles(state, tiles), events: [] };
  },
};
