// @vitest-environment jsdom
import { cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { analyseWeird, WEIRD_DECISIVE_SCORE, weirdFromFen, weirdStatus } from 'shared';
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
  expect(meter.getAttribute('aria-valuetext')).toContain('≈ 0.0 · Điểm tạm · Độ sâu 1');
  for (const orientation of ['white', 'black'] as const) {
    rerender(<WeirdEngineBar status={status} result={final} orientation={orientation} />);
    expect(meter.getAttribute('aria-busy')).toBe('false');
    expect(meter.getAttribute('aria-valuenow')).toBe('48');
    expect(meter.getAttribute('aria-valuetext')).toBe('-0.1 · Độ sâu 2');
  }
});

it('giữ nguyên điểm số và chỉ đổi tỷ lệ cho ván thẻ đang chơi, kể cả khi Đen đi', () => {
  const status = weirdStatus(weirdFromFen('4k3/8/8/8/8/8/8/R3K3 b - - 0 1'));
  const result = { best: null, line: [], depth: 3, score: -500, nodes: 1024 };
  const bar = (hasCards: boolean, review = false) => <WeirdEngineBar status={status} result={result}
    hasCards={hasCards} review={review} orientation="black" />;
  const { getByRole, getByText, rerender } = render(bar(true));
  const meter = getByRole('meter');
  expect(meter.getAttribute('aria-valuenow')).toBe('69');
  expect(meter.querySelector('span')?.style.width).toBe('31%');
  for (const other of [bar(true, true), bar(false)]) {
    rerender(other);
    expect(meter.getAttribute('aria-valuenow')).toBe('92');
    expect(getByText('+5.0')).toBeTruthy();
  }
});

it('phân biệt biến thắng công khai với kết quả thật, kể cả khi đang mở giải thích', () => {
  HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) { this.setAttribute('open', ''); };
  const state = weirdFromFen('7k/8/5KQ1/8/8/8/8/8 w - - 0 1');
  const result = analyseWeird(state, { mode: 'public', maxDepth: 1, explain: true });
  expect(result.score).toBe(WEIRD_DECISIVE_SCORE - 1);
  const { getByRole, getByText, queryByRole, rerender } = render(
    <WeirdEngineBar hasCards status={weirdStatus(state)} result={result} orientation="white" />);
  const meter = getByRole('meter');
  expect(meter.getAttribute('aria-valuenow')).toBe('97');
  expect(getByText('≈ +∞')).toBeTruthy();
  fireEvent.click(getByRole('button', { name: 'Giải thích điểm' }));
  expect(getByRole('dialog').textContent).toContain('Thẻ bài hoặc kỹ năng chưa lộ');
  expect(getByRole('dialog').textContent).toContain('Độ sâu 1');
  const mate = weirdFromFen('7k/6Q1/5K2/8/8/8/8/8 b - - 0 1');
  rerender(<WeirdEngineBar hasCards status={weirdStatus(mate)} result={result} orientation="white" />);
  expect(queryByRole('dialog')).toBeNull();
  expect(meter.getAttribute('aria-valuenow')).toBe('100');
  expect(getByText('1–0')).toBeTruthy();
});
