import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  advanceWeird,
  type BotLevel,
  type Candidate,
  type Color,
  evaluateWeirdBot,
  LEVELS,
  type MoveInput,
  type Played,
  playWeird,
  stateFromHintSnapshot,
  toMoveInput,
  weirdHintSnapshot,
  weirdLegalMoves,
  type WeirdState,
  weirdStatus,
} from 'shared';
import type { BotRequest, BotResponse } from './bot.worker';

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
  throw new Error('Weird bot: không có nước đi được (ván đã xong?)');
}

type Options = {
  state: WeirdState;
  botSide: Color;
  level: BotLevel;
  onPlayed: (played: BotPlayed) => void;
  createWorker?: () => BotWorker;
};

/** Worker không trả lời sau thời gian của mức cộng chừng này (ms) thì bỏ nó và đi nước dự phòng. */
export const WATCHDOG_SLACK = 5000;

/** Khi đến lượt máy: gửi snapshot công khai cho Worker, áp dụng kết quả nếu vẫn còn mới. */
export function useWeirdBot({ state, botSide, level, onPlayed, createWorker = createBotWorker }: Options): { thinking: boolean } {
  const active = state.turn === botSide && !weirdStatus(state).over;
  const workerRef = useRef<BotWorker | null>(null);
  const createRef = useRef(createWorker);
  const onPlayedRef = useRef(onPlayed);
  const stateRef = useRef(state);
  /** Yêu cầu mới nhất: id và trạng thái đã gửi (null khi đã xử lý). */
  const request = useRef<{ id: number; sent: WeirdState | null }>({ id: 0, sent: null });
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
    if (watchdog.current !== null) clearTimeout(watchdog.current);
    watchdog.current = null;
  }).current;

  const respond = useRef((id: number, candidates: Candidate[]) => {
    const { id: latest, sent } = request.current;
    if (id !== latest || !sent || sent !== stateRef.current) return;
    settle();
    let played: BotPlayed;
    try {
      played = applyBotTurn(sent, candidates);
    } catch (error) {
      // Không để lượt máy treo ở "đang nghĩ"; trạng thái ván giữ nguyên.
      console.error(error);
      dropWorker();
      setFailed(sent);
      return;
    }
    onPlayedRef.current(played);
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
      if (workerRef.current === worker) respond(data.id, data.candidates);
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
    const worker = ensureWorker();
    if (!worker) {
      queueMicrotask(() => respond(id, []));
      return;
    }
    worker.postMessage({ id, snapshot: weirdHintSnapshot(state), level });
    watchdog.current = setTimeout(() => {
      watchdog.current = null;
      if (request.current.id !== id || !request.current.sent) return;
      dropWorker();
      respond(id, []);
    }, LEVELS[level].ms + WATCHDOG_SLACK);
  }, [active, state, level, failed, respond, dropWorker, settle, ensureWorker]);

  return { thinking: active && failed !== state };
}
