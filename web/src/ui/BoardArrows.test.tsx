// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import BoardArrows from './BoardArrows';

afterEach(cleanup);

const knight = { startSquare: 'd7', endSquare: 'b8', color: 'var(--guide-best)', id: 'd7b8', rank: 1 };
const short = { startSquare: 'e2', endSquare: 'e3', color: 'var(--guide-good)', id: 'e2e3', rank: 3 };
const long = { startSquare: 'e2', endSquare: 'e4', color: 'var(--guide-excellent)', id: 'e2e4', rank: 2 };

it('draws a straight knight arrow and mirrors it when the board flips', () => {
  const { container, rerender } = render(<BoardArrows arrows={[knight]} orientation="white" />);
  function endpoints() {
    const line = container.querySelector('line')!;
    return ['x1', 'y1', 'x2', 'y2'].map((attr) => Number(line.getAttribute(attr)));
  }
  const [x1, y1, x2, y2] = endpoints();
  expect((y2 - y1) / (x2 - x1)).toBeCloseTo(0.5);
  rerender(<BoardArrows arrows={[knight]} orientation="black" />);
  endpoints().forEach((actual, index) => expect(actual).toBeCloseTo(800 - [x1, y1, x2, y2][index]));
});

it('separates overlapping routes and retains original PV ranks when earlier arrows are absent', () => {
  const { container, rerender } = render(<BoardArrows arrows={[short, long]} orientation="white" activeArrow="e2e3" />);
  const [third, second] = container.querySelectorAll('g');
  expect(third.dataset.arrow).toBe('e2-e3');
  expect(third.dataset.rank).toBe('3');
  expect(third.getAttribute('opacity')).toBe('0.96');
  expect(second.getAttribute('opacity')).toBe('0.16');
  expect(third.querySelector('line')?.getAttribute('x1')).not.toBe(second.querySelector('line')?.getAttribute('x1'));
  rerender(<BoardArrows arrows={[long, short]} orientation="white" activeArrow="e2e3" />);
  expect(container.querySelector('[data-arrow="e2-e3"]')?.getAttribute('opacity')).toBe('0.96');
});

it('shares a route for promotion choices and keeps either choice highlightable', () => {
  const queen = { ...knight, startSquare: 'g7', endSquare: 'g8', id: 'g7g8q' };
  const knightPromotion = { ...queen, id: 'g7g8n', rank: 2, color: 'var(--guide-excellent)' };
  const { container } = render(<BoardArrows arrows={[queen, knightPromotion]} orientation="white" activeArrow="g7g8n" />);
  expect(container.querySelectorAll('[data-arrow="g7-g8"]')).toHaveLength(1);
  const group = container.querySelector('g')!;
  expect(group.getAttribute('opacity')).toBe('0.96');
  expect(group.querySelector('line')?.getAttribute('stroke')).toBe(knightPromotion.color);
});
