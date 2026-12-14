// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { weirdFromFen, weirdStatus } from 'shared';
import WeirdEngineBar from './WeirdEngineBar';

afterEach(cleanup);

it('phân biệt điểm tạm với điểm cuối và giữ tỷ lệ Trắng khi xoay bàn', () => {
  const status = weirdStatus(weirdFromFen('4k3/8/8/8/8/8/8/R3K3 w - - 0 1'));
  const final = { best: null, line: [], depth: 2, score: -15, nodes: 1024 };
  const preview = { ...final, score: 0, depth: 1, nodes: 768, preview: true as const };
  const { getByRole, rerender } = render(<WeirdEngineBar status={status} result={undefined} orientation="white" />);
  const meter = getByRole('meter');
  expect(meter.getAttribute('aria-busy')).toBe('true');
  expect(meter.hasAttribute('aria-valuenow')).toBe(false);
  rerender(<WeirdEngineBar status={status} result={preview} orientation="white" />);
  expect(meter.getAttribute('aria-busy')).toBe('true');
  expect(meter.getAttribute('aria-valuenow')).toBe('50');
  for (const orientation of ['white', 'black'] as const) {
    rerender(<WeirdEngineBar status={status} result={final} orientation={orientation} />);
    expect(meter.getAttribute('aria-busy')).toBe('false');
    expect(meter.getAttribute('aria-valuenow')).toBe('48');
  }
});
