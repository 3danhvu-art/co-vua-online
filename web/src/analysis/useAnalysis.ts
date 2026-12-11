import { useLocale } from '../i18n/LocaleProvider';
import { useEffect, useMemo, useRef, useState } from 'react';
import { type Color, replay } from 'shared';
import { type Analysis, type Engine, loadStockfish } from '../bot/engine';
import { dialogueLine } from './dialogue';
import { classify } from './classify';
import { explain } from './explain';
import { moveFacts } from './facts';
import { type Eval, type MoveKind, finalEval, toWhite } from './judge';
import { type Book, type Opening, bookInfo, bookKey, loadBook as defaultLoadBook, openingNarrationName } from './openings';

const DEPTH = 12;
const LINES = 2;

export type Reviewed = {
  kind: MoveKind;
  /** Phần xác suất thắng bị mất (0-100). */
  drop: number;
  beforeWin?: number;
  main: string;
  dialogue: string;
  better: string | null;
  betterLan: string | null;
  /** Đường tốt hơn, dạng SAN. */
  betterLine: string[];
};

type Options = {
  createEngine?: () => Engine;
  /** 'latest': thế mới nhất trước (đang chơi); 'fromStart': từ đầu ván (xem lại). */
  order?: 'latest' | 'fromStart';
  loadBook?: () => Promise<Book>;
  fen?: string;
  latestOnly?: boolean;
  depth?: number;
  lines?: number;
  delayMs?: number;
};

const EMPTY: Book = new Map();

/**
 * Đánh giá theo thế, dùng chung cho mọi hook (chỉ trong bộ nhớ). Khoá là cả chuỗi nước
 * đi nên không bao giờ dùng nhầm sau khi đi lại; cùng depth/MultiPV thì kết quả như nhau.
 */
const evalCache = new Map<string, Eval>();

function evaluatedPosition(result: Analysis, turn: Color): Eval {
  const { score, best, lines, depth, wdl } = result;
  return {
    score: toWhite(score, turn), best, lines, depth,
    wdl: wdl && turn === 'b' ? [wdl[2], wdl[1], wdl[0]] : wdl,
  };
}

/** Chỉ dùng trong test: xoá bộ nhớ đánh giá dùng chung. */
export function clearAnalysisCache() {
  evalCache.clear();
}

/**
 * Đánh giá mọi thế trong ván, lần lượt từng thế.
 * evals[i] là thế sau i nước; reviewed[i] là nhận xét cho nước thứ i (đếm từ 0).
 */
export function useAnalysis(moves: readonly string[], enabled: boolean, options: Options = {}) {
  const { t, locale } = useLocale();
  const [dialogueSeed] = useState(() => Math.floor(Math.random() * 30));
  const {
    createEngine = loadStockfish, order = 'latest', loadBook = defaultLoadBook,
    fen, latestOnly = false, depth = DEPTH, lines = LINES, delayMs = 0,
  } = options;
  const engine = useRef<Engine | null>(null);
  const reviewedCache = useRef(new Map<string, {
    kind: MoveKind;
    facts: ReturnType<typeof moveFacts>;
    openingName: string | null;
  } | null>());
  const [liveEval, setLiveEval] = useState<{ id: string; value: Eval } | null>(null);
  const [version, setVersion] = useState(0);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  // null: chưa biết; Map rỗng: không tải được sách.
  const [book, setBook] = useState<Book | null>(null);
  const key = moves.join(' ');
  const scope = `${depth}/${lines}/${fen ?? ''}|`;

  // Đóng máy khi tắt phân tích (vd. đang xem lại ván) và khi unmount.
  useEffect(() => {
    if (!enabled) return;
    return () => {
      engine.current?.close();
      engine.current = null;
    };
  }, [enabled]);

  useEffect(() => {
    if (!enabled || book) return;
    let current = true;
    const done = (value: Book) => current && setBook(value);
    try {
      loadBook().then(done, () => done(EMPTY));
    } catch {
      done(EMPTY);
    }
    return () => void (current = false);
  }, [enabled, book]);

  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    const { signal } = controller;
    setLiveEval(null);
    async function run() {
      const chess = replay(moves, fen);
      const verbose = chess.history({ verbose: true });
      const start = latestOnly ? Math.max(0, moves.length - 1) : 0;
      const lengths = Array.from({ length: moves.length + 1 - start }, (_, i) => start + i);
      if (order === 'latest') lengths.reverse();
      for (const length of lengths) {
        if (signal.aborted) return;
        const prefix = moves.slice(0, length);
        const id = scope + prefix.join(' ');
        if (evalCache.has(id)) continue;
        let result = finalEval(prefix, fen);
        if (!result) {
          engine.current ??= createEngine();
          const turn = verbose[length]?.color ?? chess.turn();
          const onProgress = latestOnly && length === moves.length
            ? (partial: Analysis) => {
                if (!signal.aborted) setLiveEval({ id, value: evaluatedPosition(partial, turn) });
              }
            : undefined;
          const found = await engine.current.analyse(
            verbose.slice(0, length).map((m) => m.lan), depth, lines, fen, { signal, onProgress },
          );
          result = evaluatedPosition(found, turn);
        }
        if (signal.aborted) return;
        if (!evalCache.has(id)) evalCache.set(id, result);
        setVersion((value) => value + 1);
      }
    }
    const start = () => { void run().catch(() => !signal.aborted && setFailed(true)); };
    const timer = delayMs ? window.setTimeout(start, delayMs) : undefined;
    if (!delayMs) start();
    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [key, scope, enabled, attempt, order, latestOnly, delayMs]);

  const { finalEvals, reviewed, opening } = useMemo(() => {
    const verbose = replay(moves, fen).history({ verbose: true });
    const evals = Array.from({ length: moves.length + 1 }, (_, i) => evalCache.get(scope + moves.slice(0, i).join(' ')));
    const { plies, opening } = bookInfo(book ?? EMPTY, moves, fen);
    let quietStreak = 0;
    const reviewed = verbose.map((move, i): Reviewed | undefined => {
      const before = evals[i];
      const after = evals[i + 1];
      if (!before || !after || !book) {
        quietStreak = 0;
        return undefined;
      }
      const id = scope + moves.slice(0, i + 1).join(' ');
      let value = reviewedCache.current.get(id);
      if (value === undefined) {
        try {
          const inBook = i < plies;
          const facts = moveFacts(move.before, move.lan, before, after, inBook, verbose[i - 1]?.before);
          const kind = classify(facts);
          const bookName = inBook ? book.get(bookKey(move.after))?.name ?? opening?.name : undefined;
          const openingName = bookName ? openingNarrationName(bookName) : null;
          value = { kind, facts, openingName };
        } catch {
          value = null; // máy trả nước không hợp lệ: bỏ qua nhận xét thay vì làm hỏng trang
        }
        reviewedCache.current.set(id, value);
      }
      if (!value) {
        quietStreak = 0;
        return undefined;
      }
      const { facts, kind, openingName } = value;
      const ordinary = kind === 'good' && !facts.check && !facts.gained && !facts.lost && !facts.evenTrade;
      quietStreak = ordinary ? quietStreak + 1 : 0;
      const text = explain(facts, kind, openingName, before.score, after.score, t);
      return {
        kind,
        drop: facts.drop,
        beforeWin: facts.beforeWin,
        main: text.main,
        dialogue: dialogueLine(locale, { kind, opening: openingName, check: facts.check, quietStreak, variation: dialogueSeed + i }),
        better: text.better,
        betterLan: facts.better?.lan ?? null,
        betterLine: facts.better?.line ?? [],
      };
    });
    return { finalEvals: evals, reviewed, opening };
  }, [key, scope, version, book, t, locale, dialogueSeed]);

  // Show provisional lines on the active board only. Move grades and shared caches use final evals.
  const evals = enabled && latestOnly && liveEval?.id === scope + key && !finalEvals[moves.length]
    ? [...finalEvals.slice(0, -1), liveEval.value]
    : finalEvals;

  return {
    evals,
    reviewed,
    opening: opening as Opening | null,
    book,
    progress: { done: finalEvals.filter(Boolean).length, total: moves.length + 1 },
    failed,
    retry() {
      engine.current?.close();
      engine.current = null;
      setFailed(false);
      setAttempt((value) => value + 1);
    },
  };
}
