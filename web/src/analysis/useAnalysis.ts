import { Chess } from 'chess.js';
import { useLocale } from '../i18n/LocaleProvider';
import { useEffect, useMemo, useRef, useState } from 'react';
import { type Color, replay } from 'shared';
import { type Analysis, type Engine, loadStockfish } from '../bot/engine';
import { dialogueLine } from './dialogue';
import { classify } from './classify';
import { explain } from './explain';
import { moveFacts } from './facts';
import { type Eval, type MoveKind, finalEval, toWhite } from './judge';
import { type Book, bookInfo, bookKey, loadBook as defaultLoadBook, openingNarrationName } from './openings';
import {
  type AnalysisDepth, BASIC_ANALYSIS, BROWSER_ANALYSIS_MAX_DEPTH, browserAnalysisDepth,
  loadAnalysisDepth, positionDepth, saveAnalysisDepth,
} from './settings';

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
  /** A rating needs both sides of a move. A standalone meter only needs its current position. */
  range?: 'game' | 'lastMove' | 'position';
  /** Keep opening labels and the worker, but abort searches while the bot thinks. */
  paused?: boolean;
  /** Coach/Analysis Board still need suggestions for the current book position. */
  analyzeCurrent?: boolean;
  /** Only views that actually render the provisional PVs need progress updates. */
  previewLines?: boolean;
  delayMs?: number;
  /** The analysis board can opt out of the extra ply for narrow positions. */
  selectableDepth?: boolean;
};

const EMPTY: Book = new Map();
const PREVIEW_INTERVAL_MS = 180;

/**
 * Đánh giá theo thế, dùng chung cho mọi hook (chỉ trong bộ nhớ). Khoá là cả chuỗi nước
 * đi nên không bao giờ dùng nhầm sau khi đi lại; cùng depth/MultiPV thì kết quả như nhau.
 */
// Each history has one entry. A narrow position can have two distinct searches.
type CachedPosition = { adaptive: AnalysisDepth; scores: Partial<Record<AnalysisDepth, Eval>> };
const evalCache = new Map<string, CachedPosition>();

function cappedDepth(limit: AnalysisDepth, adaptive: AnalysisDepth) {
  return limit < adaptive ? limit : adaptive;
}

function cachedEval(id: string, limit: AnalysisDepth) {
  const entry = evalCache.get(id);
  return entry?.scores[cappedDepth(limit, entry.adaptive)];
}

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
    fen, range = 'game', paused = false, analyzeCurrent = false, delayMs = 0, selectableDepth = false,
  } = options;
  const [preferredDepth, setDepth] = useState(loadAnalysisDepth);
  const depthLimit = selectableDepth ? preferredDepth : BROWSER_ANALYSIS_MAX_DEPTH;
  const { lines } = BASIC_ANALYSIS;
  const engine = useRef<Engine | null>(null);
  const reviewedCache = useRef(new Map<string, {
    kind: MoveKind;
    facts: ReturnType<typeof moveFacts>;
  } | null>());
  const [liveEval, setLiveEval] = useState<{ id: string; target: number; value: Eval } | null>(null);
  const [version, setVersion] = useState(0);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  // null: chưa biết; Map rỗng: không tải được sách.
  const [book, setBook] = useState<Book | null>(null);
  const key = moves.join(' ');
  const base = `/${lines}/${fen ?? ''}|`;
  const scope = depthLimit + base;
  const { verbose, turnAtEnd, currentFen } = useMemo(() => {
    const chess = replay(moves, fen);
    return { verbose: chess.history({ verbose: true }), turnAtEnd: chess.turn(), currentFen: chess.fen() };
  }, [key, fen]);
  const { plies, opening } = useMemo(() => bookInfo(book ?? EMPTY, moves, fen), [book, key, fen]);
  // Grade the first move OUT of book against the last book position. No score
  // is needed for an entirely book game, and no synthetic CP enters accuracy.
  const firstPosition = plies === moves.length && !analyzeCurrent ? plies + 1 : plies;
  const start = range === 'position' ? moves.length : range === 'lastMove' ? moves.length - 1 : 0;
  const firstSearch = Math.max(firstPosition, start);
  const preview = options.previewLines ?? false;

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
    setLiveEval(null);
    if (!enabled || paused || !book) return;
    setFailed(false);
    if (firstSearch > moves.length) return;
    const controller = new AbortController();
    const { signal } = controller;
    async function run() {
      const lengths = Array.from({ length: moves.length + 1 - firstSearch }, (_, i) => firstSearch + i);
      if (order === 'latest') lengths.reverse();
      for (const length of lengths) {
        if (signal.aborted) return;
        const prefix = moves.slice(0, length);
        const history = prefix.join(' ');
        const id = base + history;
        if (cachedEval(id, depthLimit)) continue;
        let result = finalEval(prefix, fen);
        // Choose a target independently for each prefix, including in full game reviews.
        const adaptive = evalCache.get(id)?.adaptive ?? (result ? BASIC_ANALYSIS.depth
          : positionDepth(new Chess(verbose[length]?.before ?? currentFen)));
        const depth = cappedDepth(depthLimit, adaptive);
        if (!result) {
          // A warm Stockfish hash can change PV1 even at the same fixed depth.
          // Reset search state, keeping the full game history in the position command.
          if (engine.current) {
            await engine.current.newGame?.();
            if (signal.aborted) return;
          } else {
            engine.current = createEngine();
          }
          const turn = verbose[length]?.color ?? turnAtEnd;
          let lastPreview = -Infinity;
          const onProgress = preview && length === moves.length
            ? (partial: Analysis) => {
                if (signal.aborted) return;
                const now = performance.now();
                if (now - lastPreview < PREVIEW_INTERVAL_MS) return;
                lastPreview = now;
                setLiveEval({ id: scope + history, target: depth, value: evaluatedPosition(partial, turn) });
              }
            : undefined;
          const found = await engine.current.analyse(
            verbose.slice(0, length).map((m) => m.lan), depth, lines, fen, { signal, onProgress },
          );
          if (found.depth !== depth) {
            throw new Error(`Expected Stockfish depth ${depth}, received ${found.depth}`);
          }
          result = evaluatedPosition(found, turn);
        }
        if (signal.aborted) return;
        const entry: CachedPosition = evalCache.get(id) ?? { adaptive, scores: {} };
        entry.scores[depth] ??= result;
        evalCache.set(id, entry);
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
  }, [key, scope, enabled, paused, book, firstSearch, attempt, order, preview, delayMs]);

  const { finalEvals, reviewed } = useMemo(() => {
    const evals = Array.from({ length: moves.length + 1 }, (_, i) =>
      i < firstPosition ? undefined : cachedEval(base + moves.slice(0, i).join(' '), depthLimit));
    if (firstPosition > moves.length && plies) {
      evals[moves.length] = finalEval(moves, fen) ?? undefined;
    }
    let quietStreak = 0;
    const reviewed = verbose.map((move, i): Reviewed | undefined => {
      // A move that actually checkmated needs no scoring engine to prove it.
      const mate = move.san.endsWith('#');
      const mateWithoutEngine = mate && (!evals[i] || !evals[i + 1] || !book);
      if (i < plies || mateWithoutEngine) {
        const name = i < plies ? book?.get(bookKey(move.after))?.name : undefined;
        const openingName = name ? openingNarrationName(name) : null;
        const kind = mate ? 'best' : 'book';
        return {
          kind, drop: 0,
          main: mate ? t('checkmate') : openingName ? t('namedBookMove', openingName) : t('bookMove'),
          dialogue: dialogueLine(locale, { kind, opening: openingName, check: mate ? 'mate' : null, quietStreak: 0, variation: dialogueSeed + i }),
          better: null, betterLan: null, betterLine: [],
        };
      }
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
          const facts = moveFacts(move.before, move.lan, before, after, false, verbose[i - 1]?.before);
          value = { kind: classify(facts), facts };
        } catch {
          value = null; // máy trả nước không hợp lệ: bỏ qua nhận xét thay vì làm hỏng trang
        }
        reviewedCache.current.set(id, value);
      }
      if (!value) {
        quietStreak = 0;
        return undefined;
      }
      const { facts, kind } = value;
      const ordinary = kind === 'good' && !facts.check && !facts.gained && !facts.lost && !facts.evenTrade;
      quietStreak = ordinary ? quietStreak + 1 : 0;
      const text = explain(facts, kind, null, before.score, after.score, t);
      return {
        kind,
        drop: facts.drop,
        beforeWin: facts.beforeWin,
        main: text.main,
        dialogue: dialogueLine(locale, { kind, opening: null, check: facts.check, quietStreak, variation: dialogueSeed + i }),
        better: text.better,
        betterLan: facts.better?.lan ?? null,
        betterLine: facts.better?.line ?? [],
      };
    });
    return { finalEvals: evals, reviewed };
  }, [key, scope, version, book, plies, firstPosition, t, locale, dialogueSeed]);

  // Show provisional lines on the active board only. Move grades and shared caches use final evals.
  const previewEvals = enabled && !paused && !failed && preview && liveEval?.id === scope + key && !finalEvals[moves.length]
    ? [...finalEvals.slice(0, -1), liveEval.value]
    : finalEvals;

  return {
    depthLimit,
    depth: finalEvals[moves.length]?.depth ?? (liveEval?.id === scope + key ? liveEval.target : undefined),
    changeDepth(next: typeof depthLimit) {
      if (!selectableDepth) return;
      const supported = browserAnalysisDepth(next);
      setDepth(supported);
      saveAnalysisDepth(supported);
    },
    evals: finalEvals,
    currentFinal: finalEvals[moves.length],
    previewEval: previewEvals[moves.length],
    meterEvals: finalEvals,
    inBook: plies === moves.length,
    reviewed,
    opening,
    book,
    progress: {
      done: book ? firstSearch + finalEvals.slice(firstSearch).filter(Boolean).length : 0,
      total: moves.length + 1,
    },
    failed,
    retry() {
      engine.current?.close();
      engine.current = null;
      setFailed(false);
      setAttempt((value) => value + 1);
    },
  };
}
