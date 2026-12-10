import { useLocale } from '../i18n/LocaleProvider';
import { useEffect, useMemo, useRef, useState } from 'react';
import { replay } from 'shared';
import { type Engine, loadStockfish } from '../bot/engine';
import { classify } from './classify';
import { explain } from './explain';
import { moveFacts } from './facts';
import { type Eval, type MoveKind, finalEval, toWhite } from './judge';
import { type Book, type Opening, bookInfo, bookKey, loadBook as defaultLoadBook } from './openings';

const DEPTH = 12;
const LINES = 2;

export type Reviewed = {
  kind: MoveKind;
  /** Phần xác suất thắng bị mất (0-100). */
  drop: number;
  main: string;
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
};

const EMPTY: Book = new Map();

/**
 * Đánh giá theo thế, dùng chung cho mọi hook (chỉ trong bộ nhớ). Khoá là cả chuỗi nước
 * đi nên không bao giờ dùng nhầm sau khi đi lại; cùng depth/MultiPV thì kết quả như nhau.
 */
const evalCache = new Map<string, Eval>();

/** Chỉ dùng trong test: xoá bộ nhớ đánh giá dùng chung. */
export function clearAnalysisCache() {
  evalCache.clear();
}

/**
 * Đánh giá mọi thế trong ván, lần lượt từng thế.
 * evals[i] là thế sau i nước; reviewed[i] là nhận xét cho nước thứ i (đếm từ 0).
 */
export function useAnalysis(moves: readonly string[], enabled: boolean, options: Options = {}) {
  const { t } = useLocale();
  const { createEngine = loadStockfish, order = 'latest', loadBook = defaultLoadBook } = options;
  const engine = useRef<Engine | null>(null);
  const reviewedCache = useRef(new Map<string, {
    kind: MoveKind;
    facts: ReturnType<typeof moveFacts>;
    openingName: string | null;
  } | null>());
  const [version, setVersion] = useState(0);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  // null: chưa biết; Map rỗng: không tải được sách.
  const [book, setBook] = useState<Book | null>(null);
  const key = moves.join(' ');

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
    let current = true;
    void (async () => {
      const verbose = replay(moves).history({ verbose: true });
      const lengths = Array.from({ length: moves.length + 1 }, (_, i) => i);
      if (order === 'latest') lengths.reverse();
      for (const length of lengths) {
        if (!current) break;
        const prefix = moves.slice(0, length);
        const id = prefix.join(' ');
        if (evalCache.has(id)) continue;
        let result = finalEval(prefix);
        if (!result) {
          engine.current ??= createEngine();
          const found = await engine.current.analyse(verbose.slice(0, length).map((m) => m.lan), DEPTH, LINES);
          result = { best: found.best, lines: found.lines, score: toWhite(found.score, length % 2 === 0 ? 'w' : 'b') };
        }
        evalCache.set(id, result);
        if (current) setVersion((value) => value + 1);
      }
    })().catch(() => current && setFailed(true));
    return () => void (current = false);
  }, [key, enabled, attempt, order]);

  const { evals, reviewed, opening } = useMemo(() => {
    const verbose = replay(moves).history({ verbose: true });
    const evals = Array.from({ length: moves.length + 1 }, (_, i) => evalCache.get(moves.slice(0, i).join(' ')));
    const { plies, opening } = bookInfo(book ?? EMPTY, moves);
    const reviewed = verbose.map((move, i): Reviewed | undefined => {
      const before = evals[i];
      const after = evals[i + 1];
      if (!before || !after || !book) return undefined;
      const id = moves.slice(0, i + 1).join(' ');
      let value = reviewedCache.current.get(id);
      if (value === undefined) {
        try {
          const inBook = i < plies;
          const facts = moveFacts(move.before, move.lan, before, after, inBook, verbose[i - 1]?.before);
          const kind = classify(facts);
          const openingName = inBook ? book.get(bookKey(move.after))?.name ?? opening?.name ?? null : null;
          value = { kind, facts, openingName };
        } catch {
          value = null; // máy trả nước không hợp lệ: bỏ qua nhận xét thay vì làm hỏng trang
        }
        reviewedCache.current.set(id, value);
      }
      if (!value) return undefined;
      const { facts, kind, openingName } = value;
      const text = explain(facts, kind, openingName, before.score, after.score, t);
      return {
        kind,
        drop: facts.drop,
        main: text.main,
        better: text.better,
        betterLan: facts.better?.lan ?? null,
        betterLine: facts.better?.line ?? [],
      };
    });
    return { evals, reviewed, opening };
  }, [key, version, book, t]);

  return {
    evals,
    reviewed,
    opening: opening as Opening | null,
    progress: { done: evals.filter(Boolean).length, total: moves.length + 1 },
    failed,
    retry() {
      engine.current?.close();
      engine.current = null;
      setFailed(false);
      setAttempt((value) => value + 1);
    },
  };
}
