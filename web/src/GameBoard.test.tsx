// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import type { ChessboardOptions } from 'react-chessboard';
import GameBoard from './GameBoard';

let board: ChessboardOptions;
vi.mock('react-chessboard', () => ({
  Chessboard: ({ options }: { options: ChessboardOptions }) => {
    board = options;
    return null;
  },
}));
afterEach(cleanup);

it('vẽ dấu đánh giá trên ô, giữ position: relative', () => {
  render(<GameBoard moves={[]} orientation="white" enabled={false} onMove={() => {}} marks={{ e4: { text: '??', kind: 'blunder' } }} />);
  const e4 = render(<>{board.squareRenderer!({ square: 'e4', children: null, piece: null })}</>);
  expect(e4.container.querySelector('.move-mark.k-blunder')?.textContent).toBe('??');
  expect((e4.container.firstChild as HTMLElement).style.position).toBe('relative');
  const e5 = render(<>{board.squareRenderer!({ square: 'e5', children: null, piece: null })}</>);
  expect(e5.container.querySelector('.move-mark')).toBeNull();
});
