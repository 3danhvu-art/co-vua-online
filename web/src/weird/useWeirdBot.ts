import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  advanceWeird,
  type BotLevel,
  botFreeAction,
  botReviveMove,
  botShieldSacrifice,
  type Candidate,
  CARD_INFO,
  type CardInput,
  cardTargets,
  type Color,
  evaluateWeirdBot,
  gamblerAwareMoves,
  isCardAction,
  isGhostAction,
  isGhostActive,
  isMoveAction,
  isReviveAction,
  type MoveInput,
  type Played,
  playAction,
  playWeird,
  stateFromHintSnapshot,
  toMoveInput,
  weirdCanPass,
  weirdHintSnapshot,
  weirdLegalMoves,
  type WeirdAction,
  type WeirdState,
  weirdStatus,
} from 'shared';
import type { BotRequest, BotResponse } from './bot.worker';
import { passMove } from './passMove';

export interface BotWorker {
  onmessage: ((event: MessageEvent<BotResponse>) => void) | null;
  onerror: ((event: ErrorEvent) => void) | null;
  postMessage(request: BotRequest): void;
  terminate(): void;
}

const createBotWorker = (): BotWorker =>
  new Worker(new URL('./bot.worker.ts', import.meta.url), { type: 'module' });

/** Nước máy đã đi, kèm nước đó để lưu như nước của người. */
export type BotPlayed = Played & { move: MoveInput };

/**
 * Đi nước của máy trên trạng thái thật. Thử ứng viên lần lượt (bỏ qua nước sai / bị luật ẩn cấm);
 * hết thì tự chấm nước trong góc nhìn công khai của máy. Trạng thái thật chỉ đi qua playWeird.
 * Ván phải chưa xong.
 */
export function applyBotTurn(state: WeirdState, candidates: Candidate[]): BotPlayed {
  const attempt = (input: MoveInput): BotPlayed | null => {
    const result = playWeird(state, input);
    return result && result !== 'forbidden' ? { ...result, move: input } : null;
  };
  for (const { move } of candidates) {
    const result = attempt(move);
    if (result) return result;
  }

  // Dự phòng: mô phỏng thời tiết đã công khai (không bốc), bỏ nước làm Vua máy cháy / rơi hố.
  const side: Color = state.turn;
  const view = stateFromHintSnapshot(weirdHintSnapshot(state));
  // Đang dở Force Castle thì cùng bên đi nốt nửa nước thêm (chọn cách tốt nhất): nhịp thời tiết (rơi hố,
  // cháy) chỉ chạy khi lượt kết thúc, nên chưa được chấm ở giữa — giống danh sách dự phòng của engine.
  const judge = (position: WeirdState): { score: number; loses: boolean } => {
    if (position.extra === null || weirdStatus(position).over) {
      return { score: evaluateWeirdBot(position, side), loses: position.weather?.lost?.color === side };
    }
    const replies = weirdLegalMoves(position).map((move) => judge(advanceWeird(position, move, true).state));
    const pool = replies.some(({ loses }) => !loses) ? replies.filter(({ loses }) => !loses) : replies;
    return pool.reduce((a, b) => (b.score > a.score ? b : a));
  };
  const scored = weirdLegalMoves(view)
    .map((move) => ({ move, ...judge(advanceWeird(view, move, true).state) }))
    .sort((a, b) => b.score - a.score);
  const safe = scored.filter(({ loses }) => !loses);
  const unsafe = scored.filter(({ loses }) => loses);
  // Nước an toàn trước; hết (hoặc bị luật ẩn cấm hết) thì bỏ lượt nếu được, rồi nước điểm cao nhất, để lượt vẫn kết thúc.
  const order = [
    ...safe,
    ...unsafe.filter(({ move }) => move.kind === 'pass'),
    ...unsafe.filter(({ move }) => move.kind !== 'pass'),
  ];
  for (const { move } of order) {
    const result = attempt(toMoveInput(move));
    if (result) return result;
  }
  // Chỉ dùng quyền bỏ lượt đã hiện cho người chơi; không chọn nước thật từ quân/ô đang ẩn.
  // Bóng giả hoặc sương có thể khiến góc nhìn của Worker không sinh nước bỏ lượt này.
  if (weirdCanPass(state)) {
    const pass = passMove(state);
    const result = pass && attempt(pass);
    if (result) return result;
  }
  // Có Con Bạc còn ẩn: góc nhìn có thể thiếu nước thoát duy nhất, thử nước hợp lệ thật của quân mình.
  {
    // Ván có bài chỉ bù phần do Con Bạc ẩn, không dùng vị trí thật trong sương / bóng giả.
    for (const move of state.cards ? gamblerAwareMoves(state) : weirdLegalMoves(state)) {
      const result = attempt(toMoveInput(move));
      if (result) return result;
    }
  }
  throw new Error('Weird bot: không có nước đi được (ván đã xong?)');
}

/** Loại quân thử cho Trợ Quân khi đánh lá dự phòng (mạnh trước). */
const REINFORCE_PIECES = ['q', 'r', 'b', 'n', 'p'] as const;

/**
 * Dự phòng khi máy không còn nước thật (ván chưa hết nhờ lá "tính nước"): lá tính nước đầu tiên trên tay
 * đánh được trên ván thật, mục tiêu lấy theo luật thật (cardTargets real). null nếu không có.
 */
export function realCardAction(state: WeirdState): { action: CardInput; played: Played } | null {
  const hand = state.cards?.[state.turn].hand ?? [];
  for (const [index, card] of hand.entries()) {
    if (!CARD_INFO[card].costsMove) continue;
    for (const targets of cardTargets(state, card, true)) {
      for (const piece of card === 'reinforce' ? REINFORCE_PIECES : [undefined]) {
        const action: CardInput = { card, hand: index, ...(targets.length ? { targets: [...targets] } : {}), ...(piece ? { piece } : {}) };
        const played = playAction(state, action);
        if (played && played !== 'forbidden') return { action, played };
      }
    }
  }
  return null;
}

/** Lượt máy đã đi: mọi hành động đã áp (để lưu như hành động của người), state sau cùng, sự kiện gộp. */
export type BotTurnPlayed = Played & { actions: WeirdAction[] };

/**
 * Áp lượt của máy trên trạng thái thật bằng playAction, lần lượt: actions (đổi bài, lá, nước giả…) do máy lập
 * trên góc nhìn của nó; hành động không áp được trên ván thật (luật ẩn) thì bỏ qua. Lượt chưa kết thúc thì:
 * trong Lượt Ma của máy đi nước giả rỗng (không bao giờ nước thật), còn lại đi nước theo candidates (applyBotTurn).
 * Ván phải chưa xong.
 */
export function applyBotActions(state: WeirdState, actions: readonly WeirdAction[], candidates: Candidate[]): BotTurnPlayed {
  const side = state.turn;
  let current = state;
  const done: WeirdAction[] = [];
  const events: Played['events'] = [];
  const notation: string[] = [];
  let ended = false;
  const record = (action: WeirdAction, played: Played) => {
    done.push(action);
    events.push(...played.events);
    notation.push(played.notation);
    // Kết thúc lượt: nước đi (trừ khi mở pendingRevive), nước giả, phục sinh, hay lá đổi lượt.
    ended = (isMoveAction(action) && !played.state.cards?.pendingRevive)
      || isGhostAction(action)
      || isReviveAction(action)
      || (isCardAction(action) && played.state.cards?.turnCard === false)
      || played.state.turn !== current.turn;
    current = played.state;
  };
  for (const action of actions) {
    if (ended || weirdStatus(current).over) break;
    const result = playAction(current, action);
    if (result && result !== 'forbidden') record(action, result);
  }
  const activeGhost = () => current.turn === side && isGhostActive(current);
  const skipGhost = () => {
    const skip = { ghost: null };
    const result = playAction(current, skip);
    if (!result || result === 'forbidden') throw new Error('Weird bot: không đi được nước giả');
    record(skip, result);
  };
  const pickRevive = () => {
    const preferred = botReviveMove(current);
    const preferredResult = playAction(current, preferred);
    const chosen = preferredResult && preferredResult !== 'forbidden' ? preferred : { revive: null };
    const result = preferredResult && preferredResult !== 'forbidden' ? preferredResult : playAction(current, chosen);
    if (!result || result === 'forbidden') throw new Error('Weird bot: không xử lý được Phục Sinh');
    record(chosen, result);
  };
  // Bộ tính nước không trả kế hoạch (worker lỗi, quá giờ, hết nước trong góc nhìn): vẫn đặt quân nghỉ về,
  // dùng Ban Phước, và tự phá Khiên khi không còn gì khác (ruleset 4; luật cũ hai hàm này trả null).
  const botView = () => stateFromHintSnapshot(weirdHintSnapshot(current));
  const free = () => !ended && !weirdStatus(current).over && !activeGhost() && !current.cards?.pendingRevive;
  while (free()) {
    const action = botFreeAction(botView());
    const result = action && playAction(current, action);
    if (!result || result === 'forbidden') break;
    record(action, result);
  }
  if (free()) {
    const sacrifice = botShieldSacrifice(botView());
    const result = sacrifice && playAction(current, sacrifice);
    if (result && result !== 'forbidden') record(sacrifice, result);
  }
  if (!ended && !weirdStatus(current).over) {
    if (current.cards?.pendingRevive?.color === side) pickRevive();
    else if (activeGhost()) skipGhost();
    else {
      try {
        const { move, ...played } = applyBotTurn(current, candidates);
        record(move, played);
        if (!weirdStatus(current).over && current.cards?.pendingRevive?.color === side) pickRevive();
      } catch (error) {
        // Không còn nước thật (lá tính nước đã lập hỏng trên ván thật): đánh lá tính nước khác đánh được.
        const fallback = realCardAction(current);
        if (!fallback) throw error;
        record(fallback.action, fallback.played);
        if (!ended && !weirdStatus(current).over && activeGhost()) skipGhost();
      }
    }
  }
  return { state: current, events, notation: notation.join(' '), actions: done };
}

type Options = {
  state: WeirdState;
  botSide: Color;
  level: BotLevel;
  onPlayed: (played: BotTurnPlayed) => void;
  createWorker?: () => BotWorker;
};

/** Tính cả thời gian khởi động Worker và cả đường dự phòng. */
export const MIN_TURN_MS = 500;
export const MAX_TURN_MS = 8000;

/** Khi đến lượt máy: gửi snapshot công khai cho Worker, áp dụng kết quả nếu vẫn còn mới. */
export function useWeirdBot({ state, botSide, level, onPlayed, createWorker = createBotWorker }: Options): { thinking: boolean } {
  const active = state.turn === botSide && !weirdStatus(state).over;
  const workerRef = useRef<BotWorker | null>(null);
  const createRef = useRef(createWorker);
  const onPlayedRef = useRef(onPlayed);
  const stateRef = useRef(state);
  /** Yêu cầu mới nhất: id và trạng thái đã gửi (null khi đã xử lý). */
  const request = useRef<{ id: number; sent: WeirdState | null }>({ id: 0, sent: null });
  const started = useRef(0);
  const release = useRef<ReturnType<typeof setTimeout> | null>(null);
  const watchdog = useRef<ReturnType<typeof setTimeout> | null>(null);
  /** Thế mà máy không đi được (applyBotTurn ném lỗi): thôi nghĩ cho tới khi thế đổi. */
  const [failed, setFailed] = useState<WeirdState | null>(null);

  useLayoutEffect(() => {
    stateRef.current = state;
    onPlayedRef.current = onPlayed;
  });

  /** Bỏ Worker hiện tại (đang tìm cho yêu cầu cũ, hoặc đã hỏng); lần gửi sau tạo cái mới. */
  const dropWorker = useRef(() => {
    workerRef.current?.terminate();
    workerRef.current = null;
  }).current;

  /** Yêu cầu đang chờ đã xong (trả lời, lỗi, cũ, unmount): không chờ nữa, bỏ hẹn giờ. */
  const settle = useRef(() => {
    request.current = { id: request.current.id, sent: null };
    if (release.current !== null) clearTimeout(release.current);
    release.current = null;
    if (watchdog.current !== null) clearTimeout(watchdog.current);
    watchdog.current = null;
  }).current;

  const play = useRef((id: number, candidates: Candidate[], actions: readonly WeirdAction[] = []) => {
    const { id: latest, sent } = request.current;
    if (id !== latest || !sent || sent !== stateRef.current) return;
    settle();
    let played: BotTurnPlayed;
    try {
      played = applyBotActions(sent, actions, candidates);
    } catch (error) {
      // Không để lượt máy treo ở "đang nghĩ"; trạng thái ván giữ nguyên.
      console.error(error);
      dropWorker();
      setFailed(sent);
      return;
    }
    onPlayedRef.current(played);
  }).current;

  // Chỉ nhận phản hồi đầu tiên. Bấm Đi lại / đổi thế trong lúc đợi vẫn huỷ được nước này.
  const respond = useRef((id: number, candidates: Candidate[], actions?: readonly WeirdAction[]) => {
    if (request.current.id !== id || !request.current.sent || release.current !== null) return;
    const wait = MIN_TURN_MS - (performance.now() - started.current);
    if (wait <= 0) play(id, candidates, actions);
    else release.current = setTimeout(() => play(id, candidates, actions), Math.ceil(wait));
  }).current;

  /** Worker hiện tại, tạo mới nếu chưa có; null nếu không tạo được. */
  const ensureWorker = useRef((): BotWorker | null => {
    if (workerRef.current) return workerRef.current;
    let worker: BotWorker;
    try {
      worker = createRef.current();
    } catch {
      return null;
    }
    // Worker đã bị bỏ thì mọi tin nhắn / lỗi của nó đều thuộc yêu cầu cũ.
    worker.onmessage = ({ data }) => {
      if (workerRef.current === worker) respond(data.id, data.candidates, data.actions);
    };
    worker.onerror = () => {
      if (workerRef.current !== worker) return;
      // Worker hiện tại chỉ giữ yêu cầu mới nhất: bỏ nó và đi nước dự phòng.
      dropWorker();
      respond(request.current.id, []);
    };
    workerRef.current = worker;
    return worker;
  }).current;

  useEffect(
    () => () => {
      dropWorker();
      settle();
    },
    [dropWorker, settle],
  );

  useEffect(() => {
    // Còn yêu cầu chưa trả lời: nó đã cũ, dừng tìm kiếm thay vì chờ nó xong.
    if (request.current.sent) {
      dropWorker();
      settle();
    }
    if (!active || failed === state) return;
    const id = request.current.id + 1;
    request.current = { id, sent: state };
    started.current = performance.now();
    const worker = ensureWorker();
    if (!worker) {
      respond(id, []);
      return;
    }
    watchdog.current = setTimeout(() => {
      watchdog.current = null;
      if (request.current.id !== id || !request.current.sent) return;
      dropWorker();
      respond(id, []);
    }, Math.max(0, MAX_TURN_MS - (performance.now() - started.current)));
    try {
      worker.postMessage({ id, snapshot: weirdHintSnapshot(state), level });
    } catch {
      dropWorker();
      respond(id, []);
    }
  }, [active, state, level, failed, respond, dropWorker, settle, ensureWorker]);

  return { thinking: active && failed !== state };
}
