// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import WeirdAnalysisPanel from './WeirdAnalysisPanel';

afterEach(cleanup);

it('chỉ ghi chú gợi ý nhanh khi chưa tìm được nước đáp trả', () => {
  const best = { from: 'e2', to: 'e4' };
  const props = { mode: 'hint', turn: 'w', extra: false } as const;
  const result = { best, line: [best], score: 30, depth: 0, nodes: 384 };
  const panel = render(<WeirdAnalysisPanel {...props} result={{ ...result, fallback: true }} />);
  expect(screen.getByText('e2 → e4')).toBeTruthy();
  expect(screen.getByRole('status').textContent).toContain('Gợi ý nhanh');
  panel.rerender(<WeirdAnalysisPanel {...props} result={{ ...result, depth: 1 }} />);
  expect(screen.getByRole('status').textContent).not.toContain('Gợi ý nhanh');
});
