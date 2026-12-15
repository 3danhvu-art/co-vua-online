// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { DECK_PRESETS, type MoveInput, nameOf, newWeirdGame, PRESETS, presetFor, replayWeird, type WeirdAction } from 'shared';
import { DECKS, LOADOUTS, seedWith } from './cards.test-utils';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import * as sound from '../audio/soundManager';
import { fakeWorkers } from './fakeBotWorker.test-utils';
import WeirdBot from './WeirdBot';

const KEY = 'co-vua:weird-may';
const THINKING = 'Máy đang nghĩ…';
const square = (sq: string) => screen.getByRole('gridcell', { name: new RegExp(`^${sq}\\b`) });
const click = (sq: string) => fireEvent.click(square(sq));
const move = (from: string, to: string) => {
  click(from);
  click(to);
};
const text = () => screen.getByRole('status').textContent;
const button = (name: string) => screen.getByRole('button', { name }) as HTMLButtonElement;
const press = (name: string) => fireEvent.click(button(name));
const saved = () => JSON.parse(localStorage.getItem(KEY)!);
const store = (data: object) => localStorage.setItem(KEY, JSON.stringify(data));
/** Bản lưu hợp lệ: hai bên bộ Cân bằng, hạt giống 1. */
const game = (human: 'w' | 'b', moves: MoveInput[], patch: object = {}) => ({
  v: 1, level: 'medium', human, white: presetFor('w', PRESETS[0]), black: presetFor('b', PRESETS[0]), seed: 1, moves, ...patch,
});
const candidates = (move: MoveInput) => [{ move, score: 0 }];

/** Máy (Đen) Force Castle rồi Xe đi thêm Rd8-e8; sau đó tới lượt người (Trắng). */
const BOT_FORCE_CASTLE: MoveInput[] = [
  { from: 'a2', to: 'a3' }, { from: 'b8', to: 'c6' }, { from: 'a3', to: 'a4' }, { from: 'd7', to: 'd6' },
  { from: 'h2', to: 'h3' }, { from: 'c8', to: 'e6' }, { from: 'h3', to: 'h4' }, { from: 'd8', to: 'd7' },
  { from: 'b2', to: 'b3' }, { from: 'e8', to: 'c8', via: 'forceCastle' }, { from: 'd8', to: 'e8' },
];
/** Trắng (người) dọn đường để nhập thành cánh Hậu. */
const READY_TO_CASTLE: MoveInput[] = [
  { from: 'b1', to: 'c3' }, { from: 'h7', to: 'h6' }, { from: 'd2', to: 'd3' }, { from: 'h6', to: 'h5' },
  { from: 'c1', to: 'e3' }, { from: 'h5', to: 'h4' }, { from: 'd1', to: 'd2' }, { from: 'g7', to: 'g6' },
];

beforeAll(() => {
  // jsdom chưa có showModal/close cho <dialog>.
  HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) { this.setAttribute('open', ''); };
  HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) { this.removeAttribute('open'); };
});
beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers();
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('WeirdBot', () => {
  it('WeirdBot: cầm Đen thì máy đi trước', () => {
    const { create, workers, reply } = fakeWorkers();
    render(<WeirdBot createWorker={create} random={() => 0.4} />);
    press('Khó');
    press('Đen');
    expect(screen.getByText('Lắp kỹ năng cho Đen')).toBeTruthy();
    press('Tiếp: chọn bộ bài');
    press('Bắt đầu');
    expect(saved()).toMatchObject({ v: 1, level: 'hard', human: 'b', moves: [] });
    // random() = 0.4 → bộ mẫu thứ 2 cho máy (Trắng); người giữ bộ đang lắp, đổi sang phía Đen.
    expect(saved().white).toEqual(presetFor('w', PRESETS[1]));
    expect(saved().black).toEqual(presetFor('b', PRESETS[0]));
    expect(Number.isInteger(saved().seed)).toBe(true);
    expect(screen.getByText(THINKING)).toBeTruthy();
    expect(workers).toHaveLength(1);
    expect(workers[0].sent).toHaveLength(1);
    expect(workers[0].sent[0].level).toBe('hard');
    reply(workers[0], { id: workers[0].sent[0].id, candidates: candidates({ from: 'e2', to: 'e4' }) });
    expect(saved().moves).toEqual([{ from: 'e2', to: 'e4' }]);
    expect(text()).toBe('Lượt Đen');
    expect(screen.queryByText(THINKING)).toBeNull();
    expect(square('e4').getAttribute('aria-label')).toContain('Tốt trắng');
    move('e7', 'e5');
    expect(saved().moves).toEqual([{ from: 'e2', to: 'e4' }, { from: 'e7', to: 'e5' }]);
    expect(workers[0].sent).toHaveLength(2);
  });

  it('WeirdBot: Ngẫu nhiên chọn màu bằng nguồn random', () => {
    const values = [0.7, 0.9];
    const { create, workers } = fakeWorkers();
    render(<WeirdBot createWorker={create} random={() => values.shift()!} />);
    press('Ngẫu nhiên');
    press('Tiếp: chọn bộ bài');
    press('Bắt đầu');
    expect(saved()).toMatchObject({ level: 'medium', human: 'b' });
    expect(saved().white).toEqual(presetFor('w', PRESETS[2]));
    expect(workers[0].sent).toHaveLength(1);
  });

  it('WeirdBot: không cho đi khi máy đang nghĩ', () => {
    store(game('w', [{ from: 'e2', to: 'e4' }]));
    const { create, workers } = fakeWorkers();
    render(<WeirdBot createWorker={create} />);
    expect(workers[0].sent).toHaveLength(1);
    expect(screen.getByText(THINKING)).toBeTruthy();
    move('e7', 'e5');
    move('d2', 'd4');
    expect(saved().moves).toEqual([{ from: 'e2', to: 'e4' }]);
    expect(screen.queryByRole('button', { name: /^Bỏ/ })).toBeNull();
  });

  it('WeirdBot: đi lại khi máy đang nghĩ → lùi ngay, phản hồi cũ bị bỏ', () => {
    store(game('w', [{ from: 'e2', to: 'e4' }]));
    const { create, workers, reply } = fakeWorkers();
    render(<WeirdBot createWorker={create} />);
    expect(screen.getByText(THINKING)).toBeTruthy();
    const old = workers[0].sent[0];
    expect(button('Đi lại').disabled).toBe(false);
    press('Đi lại');
    expect(saved().moves).toEqual([]);
    expect(text()).toBe('Lượt Trắng');
    expect(screen.queryByText(THINKING)).toBeNull();
    expect(workers[0].terminated).toBe(true);
    // Phản hồi muộn của yêu cầu cũ không được áp vào ván.
    reply(workers[0], { id: old.id, candidates: candidates({ from: 'e7', to: 'e5' }) });
    expect(saved().moves).toEqual([]);
    // Người đi lại nước khác, máy nghĩ bằng worker mới và đáp bình thường.
    move('d2', 'd4');
    expect(workers).toHaveLength(2);
    const fresh = workers[1].sent[0];
    expect(fresh.id).toBeGreaterThan(old.id);
    reply(workers[1], { id: fresh.id, candidates: candidates({ from: 'd7', to: 'd5' }) });
    expect(saved().moves).toEqual([{ from: 'd2', to: 'd4' }, { from: 'd7', to: 'd5' }]);
  });

  it('WeirdBot: đi lại về lượt người gần nhất', () => {
    store(game('w', BOT_FORCE_CASTLE));
    const { create, workers } = fakeWorkers();
    render(<WeirdBot createWorker={create} />);
    expect(text()).toBe('Lượt Trắng');
    expect(button('Đi lại').disabled).toBe(false);
    // Máy vừa Force Castle: lùi qua cả 2 nửa nước của máy và nước của người.
    press('Đi lại');
    expect(saved().moves).toEqual(BOT_FORCE_CASTLE.slice(0, 8));
    expect(text()).toBe('Lượt Trắng');
    press('Đi lại');
    expect(saved().moves).toEqual(BOT_FORCE_CASTLE.slice(0, 6));
    expect(text()).toBe('Lượt Trắng');
    expect(workers.flatMap((worker) => worker.sent)).toHaveLength(0);
  });

  it('WeirdBot: người vừa xong Force Castle → đi lại về trước nửa nước đầu', () => {
    store(game('w', READY_TO_CASTLE));
    const { create, workers, reply } = fakeWorkers();
    render(<WeirdBot createWorker={create} />);
    const forceCastle = () => {
      click('e1');
      fireEvent.contextMenu(document.querySelector('[data-sq="c1"]')!); // chuột phải = Force Castle
    };
    // Đang dở Force Castle: về đầu lượt hiện tại.
    forceCastle();
    expect(saved().moves).toHaveLength(9);
    expect(text()).toBe('Lượt Trắng');
    press('Đi lại');
    expect(saved().moves).toEqual(READY_TO_CASTLE);
    // Xong cả 2 nửa nước, máy đáp: đi lại không dừng ở nước thêm của Xe.
    forceCastle();
    press('Bỏ nước đi thêm');
    expect(screen.getByText(THINKING)).toBeTruthy();
    const worker = workers.at(-1)!;
    reply(worker, { id: worker.sent.at(-1)!.id, candidates: candidates({ from: 'a7', to: 'a6' }) });
    expect(saved().moves).toHaveLength(11);
    expect(text()).toBe('Lượt Trắng');
    press('Đi lại');
    expect(saved().moves).toEqual(READY_TO_CASTLE);
    expect(text()).toBe('Lượt Trắng');
  });

  it('WeirdBot: Struggle Round giữ turn → ranh giới lượt vẫn đúng', () => {
    // Máy (Trắng, bộ Phòng thủ: Hậu d1 mang Struggle Round) bị Fool's mate, Hậu lên làm Vua, lượt về lại Đen.
    const fool: MoveInput[] = [{ from: 'f2', to: 'f3' }, { from: 'e7', to: 'e5' }, { from: 'g2', to: 'g4' }];
    store(game('b', fool, { white: presetFor('w', PRESETS[2]) }));
    const { create, workers, reply } = fakeWorkers();
    render(<WeirdBot createWorker={create} />);
    move('d8', 'h4');
    expect(saved().moves).toHaveLength(4);
    expect(screen.getByText('Struggle Round: Hậu d1 lên làm Vua')).toBeTruthy();
    expect(text()).toBe('Lượt Đen');
    expect(workers.flatMap((worker) => worker.sent)).toHaveLength(0);
    // Người đi tiếp ngay (hai hành động liền nhau của người), máy đáp.
    move('a7', 'a6');
    reply(workers[0], { id: workers[0].sent[0].id, candidates: candidates({ from: 'h2', to: 'h3' }) });
    expect(saved().moves).toHaveLength(6);
    expect(text()).toBe('Lượt Đen');
    press('Đi lại');
    expect(saved().moves).toHaveLength(4);
    expect(text()).toBe('Lượt Đen');
    press('Đi lại');
    expect(saved().moves).toEqual(fool);
    expect(text()).toBe('Lượt Đen');
  });

  it('WeirdBot: tải lại khi tới lượt máy thì máy đi tiếp', () => {
    store(game('w', [{ from: 'e2', to: 'e4' }], { level: 'easy' }));
    const { create, workers, reply } = fakeWorkers();
    render(<WeirdBot createWorker={create} />);
    expect(workers[0].sent).toHaveLength(1);
    expect(workers[0].sent[0].level).toBe('easy');
    expect(workers[0].sent[0].snapshot.turn).toBe('b');
    reply(workers[0], { id: workers[0].sent[0].id, candidates: candidates({ from: 'e7', to: 'e5' }) });
    expect(saved().moves).toEqual([{ from: 'e2', to: 'e4' }, { from: 'e7', to: 'e5' }]);
    expect(text()).toBe('Lượt Trắng');
  });

  it('WeirdBot: bản lưu hỏng → về màn cài đặt', () => {
    const broken = [
      game('w', [{ from: 'e2', to: 'e5' }]),
      game('w', [], { v: 3 }),
      game('w', [], { level: 'insane' }),
      game('w', [], { human: 'x' }),
      game('w', [], { seed: undefined }),
      game('w', [], { black: { e7: ['boom'] } }),
    ];
    for (const data of broken) {
      store(data);
      const { unmount } = render(<WeirdBot createWorker={fakeWorkers().create} />);
      expect(button('Tiếp: chọn bộ bài')).toBeTruthy();
      expect(screen.queryByRole('grid')).toBeNull();
      unmount();
    }
  });

  it('WeirdBot: kết quả luôn của người, kể cả khi lật bàn', () => {
    // Người cầm Đen chiếu hết bằng Fool's mate.
    const fool: MoveInput[] = [{ from: 'f2', to: 'f3' }, { from: 'e7', to: 'e5' }, { from: 'g2', to: 'g4' }, { from: 'd8', to: 'h4' }];
    store(game('b', fool));
    render(<WeirdBot createWorker={fakeWorkers().create} />);
    const result = (sq: string) => square(sq).dataset.fx ?? '';
    expect(result('e8')).toContain('result-win');
    expect(result('e1')).not.toContain('result-');
    press('Xoay bàn');
    expect(result('e8')).toContain('result-win');
    expect(result('e1')).not.toContain('result-');
  });

  it.each([['w', 'game-lose'], ['b', 'game-win']] as const)('WeirdBot: phát kết quả từ phía %s', (human, sfx) => {
    const play = vi.spyOn(sound, 'playSfx').mockReturnValue(true);
    const fool: MoveInput[] = [{ from: 'f2', to: 'f3' }, { from: 'e7', to: 'e5' }, { from: 'g2', to: 'g4' }];
    store(game(human, fool));
    const { create, workers, reply } = fakeWorkers();
    render(<WeirdBot createWorker={create} />);
    expect(play).not.toHaveBeenCalled();

    if (human === 'b') {
      move('d8', 'h4');
    } else {
      const worker = workers[0];
      reply(worker, { id: worker.sent[0].id, candidates: candidates({ from: 'd8', to: 'h4' }) });
    }
    press('Xoay bàn');
    expect(play.mock.calls).toEqual([[sfx]]);
  });

  it('WeirdBot: bảng ván ghi mức và hai bên là Bạn / Máy', () => {
    store(game('b', [], { level: 'hard' }));
    render(<WeirdBot createWorker={fakeWorkers().create} />);
    expect(screen.getByText('Mức: Khó')).toBeTruthy();
    const rows = within(screen.getByRole('list', { name: 'Hai bên' })).getAllByRole('listitem').filter((li) => li.classList.contains('wcw-row'));
    expect(rows.map((row) => row.querySelector('b')?.textContent)).toEqual(['Bạn', 'Máy']);
  });

  it('WeirdBot: Ván mới về màn cài đặt và xoá bản lưu', () => {
    store(game('w', []));
    render(<WeirdBot createWorker={fakeWorkers().create} />);
    press('Ván mới');
    expect(button('Tiếp: chọn bộ bài')).toBeTruthy();
    expect(localStorage.getItem(KEY)).toBeNull();
  });
});

describe('WeirdBot thẻ bài', () => {
  it.each(['pending', 'skip', 'place'])('Đi lại lùi về trước nước bắt quân mở Phục Sinh (%s)', (resolution) => {
    const seed = seedWith(['revive'], DECKS, 'b');
    const hand = newWeirdGame(LOADOUTS, { seed, decks: DECKS }).cards!.b.hand.indexOf('revive');
    const opening: WeirdAction[] = [
      { from: 'e2', to: 'e4' },
      { card: 'revive', hand, targets: ['d7'] },
      { from: 'd7', to: 'd5' },
      { from: 'e4', to: 'd5' },
    ];
    const capture: WeirdAction = { from: 'd8', to: 'd5' };
    const actions = [...opening, capture];
    const pending = replayWeird(LOADOUTS, actions, seed, DECKS).state.cards!.pendingRevive;
    expect(pending).toMatchObject({ color: 'b', type: 'p' });
    store(game('b', [], { moves: actions, seed, decks: DECKS, cardRules: 2 }));
    render(<WeirdBot createWorker={fakeWorkers().create} />);
    if (resolution === 'skip') {
      press('Bỏ phục sinh');
      expect(saved().moves).toEqual([...actions, { revive: null }]);
    } else if (resolution === 'place') {
      const target = nameOf(pending!.squares[0]);
      click(target);
      expect(saved().moves).toEqual([...actions, { revive: target }]);
    }
    press('Đi lại');
    expect(saved().moves).toEqual(opening);
    expect(screen.queryByRole('button', { name: 'Bỏ phục sinh' })).toBeNull();
  });

  it('lưu đủ hành động của máy (bài + nước đi), Đi lại bỏ cả lá không tính nước của người', () => {
    // Hạt giống mà cả hai bên đều có Phục Sinh trong tay đầu ván.
    const seed = Array.from({ length: 2000 }, (_, i) => i + 1).find((s) =>
      (['w', 'b'] as const).every((c) => newWeirdGame(LOADOUTS, { seed: s, decks: DECKS }).cards![c].hand.includes('revive')))!;
    const blackRevive = newWeirdGame(LOADOUTS, { seed, decks: DECKS }).cards!.b.hand.indexOf('revive');
    store(game('w', [], { seed, decks: DECKS, cardRules: 2 }));
    const { create, workers, reply } = fakeWorkers();
    render(<WeirdBot createWorker={create} />);
    move('e2', 'e4');
    const request = workers[0].sent[0];
    reply(workers[0], { id: request.id, candidates: candidates({ from: 'e7', to: 'e5' }), actions: [{ card: 'revive', hand: blackRevive, targets: ['e7'] }] });
    expect(saved().moves).toEqual([{ from: 'e2', to: 'e4' }, { card: 'revive', hand: blackRevive, targets: ['e7'] }, { from: 'e7', to: 'e5' }]);
    expect(text()).toBe('Lượt Trắng');
    // Người đánh Phục Sinh vào e4 rồi đi; Đi lại về đầu lượt người, bỏ cả lá đó.
    fireEvent.keyDown(screen.getAllByRole('button', { name: 'Phục Sinh' })[0], { key: ' ' });
    fireEvent.click(screen.getByRole('gridcell', { name: /^e4\b/ }));
    move('d2', 'd4');
    expect(saved().moves).toHaveLength(5);
    reply(workers.at(-1)!, { id: workers.at(-1)!.sent.at(-1)!.id, candidates: candidates({ from: 'd7', to: 'd5' }) });
    press('Đi lại');
    expect(saved().moves).toEqual([{ from: 'e2', to: 'e4' }, { card: 'revive', hand: blackRevive, targets: ['e7'] }, { from: 'e7', to: 'e5' }]);
  });
});

describe('WeirdBot chọn bộ bài', () => {
  it('đấu máy: người chọn bộ, máy có bộ mẫu, bài máy hiện úp', () => {
    const { create } = fakeWorkers();
    render(<WeirdBot createWorker={create} random={() => 0.1} />);
    press('Tiếp: chọn bộ bài');
    press('Bộ mẫu: Mưu mẹo');
    expect(screen.getByText('Đã chọn 20/20')).toBeTruthy();
    // Người thấy danh sách 20 lá của máy trước khi vào ván (spec 2.1).
    const botList = screen.getByRole('region', { name: 'Bộ bài đối thủ' }).textContent;
    press('Bắt đầu');
    expect(saved().human).toBe('w');
    expect(saved().decks.w).toEqual(DECK_PRESETS[1].deck);
    expect(DECK_PRESETS.map((p) => p.deck)).toContainEqual(saved().decks.b);
    const botPreset = DECK_PRESETS.find((p) => JSON.stringify(p.deck) === JSON.stringify(saved().decks.b))!;
    expect(botList).toContain(botPreset.id === 'trick' ? 'Sương Mù ×2' : 'Phục Sinh ×2');
    // Tay người hiện mặt (3 lá), bài máy chỉ hiện số lá úp, không có tên lá nào trong phần đối thủ cầm.
    expect(screen.getByLabelText('Bài trên tay').querySelectorAll('.wc-card')).toHaveLength(3);
    const opponent = document.querySelector('.wc-opp-cards summary')!;
    expect(opponent.textContent).toContain('Đối thủ cầm 3 lá');
    expect(screen.getByRole('img', { name: 'Đối thủ cầm 3 lá' }).querySelectorAll('img')).toHaveLength(3);
    // Không có màn chuyền máy khi đấu máy.
    move('e2', 'e4');
    expect(screen.queryByText(/Chuyền máy/)).toBeNull();
    expect(screen.getAllByRole('gridcell').length).toBe(64);
  });
});
