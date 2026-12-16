// @vitest-environment jsdom
import { useState } from 'react';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { analyseWeird, evaluateWeirdBot, newWeirdGame, WEIRD_MATE, weirdFromFen, weirdHintSnapshot } from 'shared';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import WeirdAnalysisPanel, { WeirdHintPanel, useReviewPanel } from './WeirdAnalysisPanel';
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
    const { panel } = useReviewPanel(start, start, actions, step);
    return <><button onClick={() => onStep(step === null ? 0 : null)}>
      {step === null ? 'Xem lại ván' : '← Về ván cờ'}
    </button>{panel}</>;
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
  const actions = [played];
  function Replay({ opened }: { opened: boolean }) {
    const { panel, analysis } = useReviewPanel(start, start, actions, opened ? 0 : null);
    return <>{panel}<output>{analysis && analysis !== 'error' && analysis.score}</output></>;
  }
  const panel = <Replay opened />;
  const page = render(panel);
  waitForSearch();
  const suggestion = { ...deep, depth: 16, score: 50, playedScore: -500 };
  const result = { ...shallow, depth: 15, score: WEIRD_MATE - 1, playedScore: WEIRD_MATE - 1 };
  const final = { ...result, kind: reviewKind(result, false) };
  expect(final.kind).toBe('best');
  workers[0].reply({ ...suggestion, kind: null, searching: true });
  page.rerender(<Replay opened={false} />);
  page.rerender(panel);
  waitForSearch();
  workers[1].reply(final);
  expect(screen.getByText('50')).toBeTruthy();
  expect(screen.getByText(/Tốt nhất · d15/)).toBeTruthy();
  expect(page.container.querySelector('[data-kind="best"]')).toBeTruthy();

  const game = newWeirdGame(LOADOUTS, { seed: 1, decks: DECKS });
  page.rerender(<WeirdHintPanel state={game} />);
  expect(workers[2].postMessage).toHaveBeenCalledWith({ mode: 'hint', state: weirdHintSnapshot(game) });
  expect(page.container.querySelector('[data-kind], .wcw-analysis-line')).toBeNull();
});

it('chỉ ghi chú gợi ý nhanh khi chưa tìm được nước đáp trả', () => {
  const best = { from: 'e2', to: 'e4' };
  const props = { mode: 'hint', state: start } as const;
  const result = { best, line: [best], score: 30, depth: 0, nodes: 384 };
  const panel = render(<WeirdAnalysisPanel {...props} result={{ ...result, fallback: true }} />);
  expect(screen.getByText('e2 → e4')).toBeTruthy();
  expect(screen.getByRole('status').textContent).toContain('Gợi ý nhanh');
  panel.rerender(<WeirdAnalysisPanel {...props} result={{ ...result, depth: 1 }} />);
  expect(screen.getByRole('status').textContent).not.toContain('Gợi ý nhanh');
});

it('so sánh thẻ của Đen theo cùng một vòng, không biến điểm kết thúc thành số Tốt hoặc chuyển sang Hint', () => {
  const game = newWeirdGame(LOADOUTS, { seed: 1, decks: DECKS });
  const state = { ...game, turn: 'b' as const };
  const action = { card: 'cool', hand: 0, targets: ['a2'] } as const;
  const actions = [action];
  function Replay({ opened }: { opened: boolean }) {
    return useReviewPanel(game, state, actions, opened ? 0 : null).panel;
  }
  const panel = <Replay opened />;
  const page = render(panel);
  const compare = () => page.container.querySelector('[data-card-comparison]')?.textContent;
  waitForSearch();
  workers[0].reply({ ...deep, specialActions: true, score: WEIRD_MATE - 2, playedScore: WEIRD_MATE - 2,
    keepCard: { move: { ghost: null }, score: -21 }, searching: true, kind: null });
  expect(compare()).toContain('Ước tính cho Đen');
  expect(compare()).toContain('đánh thẻ Thắng');
  expect(compare()).toContain('giữ thẻ (Bỏ nước giả) -0,21');
  page.rerender(<Replay opened={false} />);
  page.rerender(panel);
  waitForSearch();
  workers[1].reply({ ...shallow, specialActions: true, score: 30, playedScore: 0,
    keepCard: { move: { from: 'e7', to: 'e5' }, score: 30 }, kind: null });
  expect(compare()).toContain('đánh thẻ Thắng');
  expect(compare()).toContain('giữ thẻ (Bỏ nước giả) -0,21');
  expect(page.container.querySelector('[data-kind]')).toBeNull();
  page.rerender(<WeirdHintPanel state={state} />);
  expect(compare()).toBeUndefined();
});

it('hiện chênh lệch cùng độ sâu và sự kiện trước khi đối thủ đáp lại', () => {
  const actions = [played];
  function Replay() {
    return useReviewPanel(start, start, actions, 0).panel;
  }
  const page = render(<Replay />);
  waitForSearch();
  workers[0].reply({ best: played, line: [played], score: -105, depth: 3, nodes: 450, playedScore: -105,
    review: { immediate: -320, score: -105, line: [played], kind: 'best', weatherLoss: ['c3'],
      escapedFrom: 'd5', skipped: ['b'] }, kind: null, estimate: 'best' });
  const section = page.container.querySelector('.wcw-move-grade')!;
  expect(section.textContent).toContain('Chênh lệch với nước tốt nhất0,00');
  expect(section.textContent).toContain('Mất quân ở c3');
  expect(section.textContent).toContain('Quân ở d5 đã rời ô');
  expect(section.textContent).toContain('Đen mất 1 lượt');
  expect(section.getAttribute('data-grade')).toBe('best');
});

it.each([true, false])('chỉ báo thẻ đảo chiều sau vòng hoàn tất, có lợi %s', (gain) => {
  const action = { card: 'reinforce', hand: 0, piece: 'n', targets: ['b3'] } as const;
  const actions = [action];
  function Replay() {
    return useReviewPanel(start, start, actions, 0).panel;
  }
  const page = render(<Replay />);
  waitForSearch();
  const result = { best: null, line: [], nodes: 1000, depth: 3, kind: null, specialActions: true as const,
    score: 182, playedScore: gain ? 182 : -94, keepCard: { score: gain ? -94 : 182, move: played } };
  workers[0].reply({ ...result, searching: true });
  expect(screen.queryByText(/Theo biến đang xét/)).toBeNull();
  workers[0].reply(result);
  expect(screen.getByText(gain ? /từ bất lợi sang có lợi/ : /từ có lợi sang bất lợi/)).toBeTruthy();
  expect(page.container.querySelector('[data-grade]')).toBeNull();
});

it('phân biệt bỏ lỡ hòa với thế buộc thua và hiện đúng vị trí lá đổi', () => {
  const swap = { swap: 1 };
  const result: WeirdReviewUpdate = {
    kind: null, depth: 2, score: 0, playedScore: -WEIRD_MATE + 2, nodes: 98, line: [], best: null, specialActions: true,
    actionLine: [{ swap: 4 }],
    turnProof: {
      kind: 'missedDraw', defense: [swap, { card: 'stun', hand: 3, targets: ['h3'] }],
      reply: [{ from: 'h6', to: 'g7' }], alternative: [{ swap: 4 }],
    },
  };
  const page = render(<WeirdAnalysisPanel state={start} mode="review" played={swap} result={result} />);
  expect(screen.getByText(/Đổi bài · #5/)).toBeTruthy();
  expect(screen.getByText(/Đã bỏ lỡ cơ hội hòa/)).toBeTruthy();
  expect(screen.getByText(/h6 → g7/)).toBeTruthy();
  const forced: WeirdReviewUpdate = {
    kind: null, best: played, line: [played], depth: 2, nodes: 12, specialActions: true,
    score: -WEIRD_MATE + 2, playedScore: -WEIRD_MATE + 2,
    turnProof: { kind: 'forcedLoss', defense: [played], reply: [{ from: 'f8', to: 'g8' }] },
  };
  page.rerender(<WeirdAnalysisPanel state={start} mode="review" played={played} result={forced} />);
  expect(screen.getByText(/Dù chọn cách phòng thủ nào/)).toBeTruthy();
  expect(page.container.querySelector('[data-grade]')).toBeNull();

  const continued: WeirdReviewUpdate = {
    ...result, turnProof: { kind: 'continuation', defense: [swap, {from:'b1',to:'a1'}], reply: [] },
  };
  page.rerender(<WeirdAnalysisPanel state={start} mode="review" played={swap} result={continued} />);
  expect(screen.getByText(/Sau khi đổi bài.*b1 → a1/)).toBeTruthy();
  expect(screen.queryByText(/Một biến thua/)).toBeNull();
  expect(page.container.querySelector('[data-grade]')).toBeNull();
});

it('phân biệt biến thực có thẻ đáp với nước tốt nhất và chỉ hiện sau khi tính xong', () => {
  const action = {from:'b1',to:'c3'};
  const actions = [action];
  function Replay() { return useReviewPanel(start, start, actions, 0).panel; }
  const page = render(<Replay />);
  waitForSearch();
  const result: WeirdReviewUpdate = {
    best:{from:'b1',to:'d2'}, line:[{from:'b1',to:'d2'}], score:117, playedScore:-WEIRD_MATE+4,
    depth:2, nodes:250, kind:null, specialActions:true,
    playedActionLine:[action,{card:'shorten',hand:0,targets:['a5']},{from:'a8',to:'a1'}],
  };
  workers[0].reply({...result,searching:true});
  expect(page.container.querySelector('[data-played-continuation]')).toBeNull();
  workers[0].reply(result);
  expect(screen.getByText(/b1 → d2/)).toBeTruthy();
  expect(page.container.querySelector('[data-played-continuation]')?.textContent)
    .toMatch(/b1 → c3.*Rút Ngắn.*a5.*a8 → a1/);
  expect(page.container.querySelector('[data-grade]')).toBeNull();
});
