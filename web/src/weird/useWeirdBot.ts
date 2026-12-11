import { useEffect, useLayoutEffect, useRef } from 'react';
import {
  advanceWeird,
  type BotLevel,
  type Candidate,
  type Color,
  evaluateWeirdBot,
  type MoveInput,
  nameOf,
  type Played,
  playWeird,
  stateFromHintSnapshot,
  weirdHintSnapshot,
  weirdLegalMoves,
  type WeirdMove,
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

const toInput = ({ from, to, kind, promotion }: WeirdMove): MoveInput =>
  ({ from: nameOf(from), to: nameOf(to), via: kind, ...(promotion ? { promotion } : {}) });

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
  const scored = weirdLegalMoves(view)
    .map((move) => {
      const next = advanceWeird(view, move, true).state;
      return { move, score: evaluateWeirdBot(next, side), loses: next.weather?.lost?.color === side };
    })
    .sort((a, b) => b.score - a.score);
  const safe = scored.filter(({ loses }) => !loses);
  // Mọi nước đều mất Vua: bỏ lượt nếu được, không thì nước điểm cao nhất, để lượt vẫn kết thúc.
  const order = safe.length > 0
    ? safe
    : [...scored.filter(({ move }) => move.kind === 'pass'), ...scored.filter(({ move }) => move.kind !== 'pass')];
  for (const { move } of order) {
    const result = attempt(toInput(move));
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

/** Khi đến lượt máy: gửi snapshot công khai cho Worker, áp dụng kết quả nếu vẫn còn mới. */
export function useWeirdBot({ state, botSide, level, onPlayed, createWorker = createBotWorker }: Options): { thinking: boolean } {
  const active = state.turn === botSide && !weirdStatus(state).over;
  const workerRef = useRef<BotWorker | null>(null);
  const createRef = useRef(createWorker);
  const onPlayedRef = useRef(onPlayed);
  const stateRef = useRef(state);
  /** Yêu cầu mới nhất: id và trạng thái đã gửi (null khi đã xử lý). */
  const request = useRef<{ id: number; sent: WeirdState | null }>({ id: 0, sent: null });

  useLayoutEffect(() => {
    stateRef.current = state;
    onPlayedRef.current = onPlayed;
  });

  const respond = useRef((id: number, candidates: Candidate[]) => {
    const { id: latest, sent } = request.current;
    if (id !== latest || !sent || sent !== stateRef.current) return;
    request.current = { id, sent: null };
    onPlayedRef.current(applyBotTurn(sent, candidates));
  }).current;

  /** Bỏ Worker hiện tại (đang tìm cho yêu cầu cũ, hoặc đã hỏng); lần gửi sau tạo cái mới. */
  const dropWorker = useRef(() => {
    workerRef.current?.terminate();
    workerRef.current = null;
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
      request.current = { id: request.current.id, sent: null };
    },
    [dropWorker],
  );

  useEffect(() => {
    // Còn yêu cầu chưa trả lời: nó đã cũ, dừng tìm kiếm thay vì chờ nó xong.
    if (request.current.sent) {
      dropWorker();
      request.current = { id: request.current.id, sent: null };
    }
    if (!active) return;
    const id = request.current.id + 1;
    request.current = { id, sent: state };
    const worker = ensureWorker();
    if (worker) worker.postMessage({ id, snapshot: weirdHintSnapshot(state), level });
    else queueMicrotask(() => respond(id, []));
  }, [active, state, level, respond, dropWorker, ensureWorker]);

  return { thinking: active };
}
