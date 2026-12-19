// @vitest-environment jsdom
import { useState } from 'react';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { analyseWeird, evaluateWeirdBot, newWeirdGame, WEIRD_MATE, weirdFromFen, weirdHintSnapshot } from 'shared';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import WeirdAnalysisPanel, { WeirdReviewControls } from './WeirdAnalysisPanel';
import type { WeirdReviewUpdate } from './analysis.worker';
import { DECKS, LOADOUTS } from './cards.test-utils';
import { forcedSacrifice, reviewKind } from './weirdJudging';

const start = weirdFromFen('5r1k/6pp/7N/3Q4/8/8/8/K7 w - - 0 1');
const played = { from: 'd5', to: 'g8' };
const options = { mode: 'review' as const, interactive: true, played, now: () => 0, evaluate: evaluateWeirdBot };
const deep = analyseWeird(start, { ...options, maxDepth: 2 });
const shallow = analyseWeird(start, { ...options, maxDepth: 1 });

const workers: TestWorker[] = [];
class TestWorker {
  onmessage?: (event: { data: WeirdReviewUpdate }) => void;
  terminate = vi.fn();
  postMessage = vi.fn();
  constructor() { workers.push(this); }
  reply(data: WeirdReviewUpdate) { act(() => this.onmessage!({ data })); }
}
const waitForSearch = () => act(() => { vi.advanceTimersByTime(110); });
beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal('Worker', TestWorker);
});
afterEach(() => {
  cleanup();
  workers.length = 0;
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it('giữ chuỗi d2 và nhãn Thiên tài xác nhận ở d1 sau khi đóng rồi mở lại Review', () => {
  const kind = reviewKind(shallow, forcedSacrifice(start, played, false));
  expect(kind).toBe('brilliant');
  const actions = [played];
  function Replay() {
    const [step, onStep] = useState<number | null>(null);
    return <WeirdReviewControls step={step} onStep={onStep} start={start} state={start} actions={actions} onReview={() => {}} />;
  }
  const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
  const line = () => screen.getAllByRole('listitem').map((item) => item.textContent);
  const page = render(<Replay />);
  click('Xem lại ván');
  waitForSearch();
  workers[0].reply({ ...deep, kind: null, searching: true });
  const original = line();
  expect(original).toHaveLength(2);
  click('← Về ván cờ');
  expect(workers[0].terminate).toHaveBeenCalledOnce();
  click('Xem lại ván');
  waitForSearch();
  workers[0].reply({ ...deep, kind: 'best' }); // Late reply from the cancelled search.
  workers[1].reply({ ...shallow, kind: null, searching: true });
  expect(line()).toEqual(original);
  expect(page.container.querySelector('[data-kind]')).toBeNull();
  expect(page.container.querySelector('[data-review-search="running"]')).toBeTruthy();

  workers[1].reply({ ...shallow, kind });
  const check = () => {
    expect(line()).toEqual(original);
    expect(page.container.querySelector('[data-review-search="finished"]')?.textContent).toContain('d2/16');
    expect(screen.getByText(/Thiên tài · d1/)).toBeTruthy();
    expect(page.container.querySelector('[data-kind="brilliant"]')).toBeTruthy();
    expect(screen.queryByText(/Chưa có đánh giá/)).toBeNull();
  };
  check();
  click('← Về ván cờ');
  click('Xem lại ván');
  waitForSearch();
  expect(workers).toHaveLength(2);
  check();
});

it('không ghép điểm hai độ sâu, không chuyển dữ liệu Review sang Hint', () => {
  const review = { cache: new Map(), step: 0 };
  const panel = <WeirdAnalysisPanel state={start} mode="review" played={played} review={review} />;
  const page = render(panel);
  waitForSearch();
  const suggestion = { ...deep, depth: 16, score: 50, playedScore: -500 };
  const result = { ...shallow, depth: 15, score: WEIRD_MATE - 1, playedScore: WEIRD_MATE - 1 };
  const final = { ...result, kind: reviewKind(result, false) };
  expect(final.kind).toBe('best');
  workers[0].reply({ ...suggestion, kind: null, searching: true });
  page.rerender(<></>);
  page.rerender(panel);
  waitForSearch();
  workers[1].reply(final);
  expect(review.cache.get(0)).toEqual({ suggestion, final });
  expect(page.container.querySelector('[data-kind="best"]')).toBeTruthy();

  const game = newWeirdGame(LOADOUTS, { seed: 1, decks: DECKS });
  page.rerender(<WeirdAnalysisPanel state={game} mode="hint" />);
  expect(workers[2].postMessage).toHaveBeenCalledWith({ mode: 'hint', state: weirdHintSnapshot(game) });
  expect(page.container.querySelector('[data-kind], .wcw-analysis-line')).toBeNull();
});

it('so sánh thẻ của Đen theo cùng một vòng, không biến điểm kết thúc thành số Tốt hoặc chuyển sang Hint', () => {
  const game = newWeirdGame(LOADOUTS, { seed: 1, decks: DECKS });
  const state = { ...game, turn: 'b' as const };
  const action = { card: 'cool', hand: 0, targets: ['a2'] } as const;
  const review = { cache: new Map(), step: 0 };
  const panel = <WeirdAnalysisPanel state={state} mode="review" played={action} review={review} />;
  const page = render(panel);
  const compare = () => page.container.querySelector('[data-card-comparison]')?.textContent;
  waitForSearch();
  workers[0].reply({ ...deep, specialActions: true, score: WEIRD_MATE - 2, playedScore: WEIRD_MATE - 2,
    keepCard: { move: { ghost: null }, score: -21 }, searching: true, kind: null });
  expect(compare()).toContain('Ước tính cho Đen');
  expect(compare()).toContain('đánh thẻ Thắng');
  expect(compare()).toContain('giữ thẻ (Bỏ nước giả) -0,21');
  page.rerender(<></>);
  page.rerender(panel);
  waitForSearch();
  workers[1].reply({ ...shallow, specialActions: true, score: 30, playedScore: 0,
    keepCard: { move: { from: 'e7', to: 'e5' }, score: 30 }, kind: null });
  expect(compare()).toContain('đánh thẻ Thắng');
  expect(compare()).toContain('giữ thẻ (Bỏ nước giả) -0,21');
  expect(page.container.querySelector('[data-kind]')).toBeNull();
  page.rerender(<WeirdAnalysisPanel state={state} mode="hint" />);
  expect(compare()).toBeUndefined();
});
