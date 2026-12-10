import { type LocalizedText, localize } from '../i18n/locale';
import { useLocale } from '../i18n/LocaleProvider';
import type { SupabaseClient } from '@supabase/supabase-js';
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { playMove, type Promotion, replay } from 'shared';
import { classifyChessMoveSfx } from '../audio/chessSfx';
import { playSfx } from '../audio/soundManager';
import { type Engine, loadStockfish } from '../bot/engine';
import { loadCourseProgress } from '../courses/storage';
import GameBoard from '../GameBoard';
import { createDebouncedSync, type LearningProgressSnapshot, type SyncClient } from '../lib/progressSync';
import { supabase } from '../lib/supabase';
import {
  createSupabaseSyncClient,
  loadProgressUpdatedAt,
  onProgressMerged,
  touchProgressUpdatedAt,
} from '../lib/supabaseProgress';
import ClassicMatch from '../ui/ClassicMatch';
import GameIcon from '../ui/GameIcon';
import {
  type DifficultyTier,
  matchesTier,
  PUZZLES,
  type Puzzle,
  type PuzzleTheme,
  THEME_LABEL,
  TIER_LABEL,
} from './data';
import { checkPuzzleMove, updatePuzzleRating } from './solver';
import { loadPuzzleProgress, type PuzzleProgress, savePuzzleProgress } from './storage';
import './puzzles.css';

const REPLY_DELAY_MS = 380;

const PUZZLE_MODES = ['practice', 'streak', 'review'] as const;
type PuzzleMode = (typeof PUZZLE_MODES)[number];

type Props = {
  createEngine?: () => Engine;
  puzzles?: readonly Puzzle[];
  userId?: string | null;
  client?: SupabaseClient | null;
  syncClient?: SyncClient | null;
  syncDelayMs?: number;
};

export default function PuzzleGame({
  createEngine = loadStockfish,
  puzzles = PUZZLES,
  userId = null,
  client = supabase,
  syncClient,
  syncDelayMs = 1500,
}: Props) {
  const { t } = useLocale();
  const engine = useRef<Engine | null>(null);
  const replyTimer = useRef<number | null>(null);
  const moveToken = useRef(0);
  const tabsId = useId();

  const [progress, setProgress] = useState(() => loadPuzzleProgress(localStorage));
  const [syncStatus, setSyncStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [syncRev, setSyncRev] = useState(0);
  const activeSyncClient = useMemo(
    () => (syncClient !== undefined ? syncClient : createSupabaseSyncClient(client)),
    [syncClient, client],
  );
  const debouncedSync = useMemo(
    () => (activeSyncClient ? createDebouncedSync(activeSyncClient, syncDelayMs) : null),
    [activeSyncClient, syncDelayMs],
  );
  const [mode, setMode] = useState<PuzzleMode>('practice');
  const [theme, setTheme] = useState<PuzzleTheme | 'all'>('all');
  const [tier, setTier] = useState<DifficultyTier>('all');
  const [index, setIndex] = useState(0);
  const [runId, setRunId] = useState(0);

  // Trạng thái riêng cho chế độ Puzzle Streak & Ôn bài sai
  const [streakRun, setStreakRun] = useState(0);
  const [streakOver, setStreakOver] = useState(false);
  const [reviewSnapshot, setReviewSnapshot] = useState<string[]>([]);

  const streakOrder = useMemo(
    () => [...puzzles].sort((a, b) => a.rating - b.rating),
    [puzzles],
  );

  const { filtered, filterEmpty, reviewEmpty } = useMemo(() => {
    if (mode === 'streak') return { filtered: streakOrder, filterEmpty: false, reviewEmpty: false };
    if (mode === 'review') {
      const failedList = puzzles.filter((p) => reviewSnapshot.includes(p.id));
      return failedList.length
        ? { filtered: failedList, filterEmpty: false, reviewEmpty: false }
        : { filtered: puzzles, filterEmpty: false, reviewEmpty: true };
    }
    const list = puzzles.filter(
      (p) => (theme === 'all' || p.themes.includes(theme)) && matchesTier(p.rating, tier),
    );
    return list.length
      ? { filtered: list, filterEmpty: false, reviewEmpty: false }
      : { filtered: puzzles, filterEmpty: true, reviewEmpty: false };
  }, [mode, puzzles, reviewSnapshot, streakOrder, theme, tier]);

  const puzzle = filtered[index % filtered.length] ?? puzzles[0];
  const puzzleKey = `${mode}:${puzzle.id}:${runId}`;

  type BoardSession = {
    ownerKey: string;
    moves: string[];
    step: number;
    state: 'playing' | 'wrong' | 'solved';
    replying: boolean;
    feedback: LocalizedText | null;
    hintLevel: 0 | 1 | 2;
    hadMistake: boolean;
    revealed: boolean;
  };
  const freshBoard = (ownerKey: string): BoardSession => ({
    ownerKey,
    moves: [],
    step: 0,
    state: 'playing',
    replying: false,
    feedback: null,
    hintLevel: 0,
    hadMistake: false,
    revealed: false,
  });

  const [boardSession, setBoardSession] = useState<BoardSession>(() => freshBoard(puzzleKey));
  // Luôn đồng bộ tức thời ngay trong lúc render nếu puzzle.id / mode / runId vừa đổi (tránh lệch moves vs FEN).
  const activeBoard = boardSession.ownerKey === puzzleKey ? boardSession : freshBoard(puzzleKey);
  const { moves, step, state, replying, feedback, hintLevel, hadMistake, revealed } = activeBoard;

  function patchBoard(updater: (prev: BoardSession) => BoardSession) {
    setBoardSession((prev) => {
      const base = prev.ownerKey === puzzleKey ? prev : freshBoard(puzzleKey);
      return updater(base);
    });
  }

  useEffect(() => savePuzzleProgress(localStorage, progress), [progress]);
  useEffect(() => onProgressMerged(() => setProgress(loadPuzzleProgress(localStorage))), []);
  useEffect(() => () => debouncedSync?.cancel(), [debouncedSync]);
  useEffect(() => {
    if (syncRev === 0 || !userId || !debouncedSync) return;
    const snap: LearningProgressSnapshot = {
      puzzleRating: progress.rating,
      puzzleStreak: progress.streak,
      puzzleBestStreak: progress.bestStreak,
      solvedPuzzleIds: progress.solvedIds,
      failedPuzzleIds: progress.failedIds,
      completedLessonIds: loadCourseProgress(localStorage).completedIds,
      updatedAt: loadProgressUpdatedAt(localStorage) ?? new Date().toISOString(),
    };
    debouncedSync.schedule(userId, snap, setSyncStatus);
  }, [syncRev, userId, debouncedSync]);

  function commitProgress(updater: (prev: PuzzleProgress) => PuzzleProgress) {
    setProgress(updater);
    touchProgressUpdatedAt(localStorage);
    setSyncRev((r) => r + 1);
  }
  useEffect(
    () => () => {
      if (replyTimer.current !== null) window.clearTimeout(replyTimer.current);
      engine.current?.close();
      engine.current = null;
    },
    [],
  );

  function clearAsync() {
    moveToken.current += 1;
    if (replyTimer.current !== null) {
      window.clearTimeout(replyTimer.current);
      replyTimer.current = null;
    }
    setBoardSession((prev) => (prev.replying ? { ...prev, replying: false } : prev));
  }

  function resetBoard() {
    clearAsync();
    setBoardSession(freshBoard(puzzleKey));
  }

  useEffect(() => {
    resetBoard();
  }, [puzzleKey]);

  function switchMode(nextMode: PuzzleMode) {
    if (nextMode === mode) return;
    clearAsync();
    setMode(nextMode);
    setIndex(0);
    setRunId((n) => n + 1);
    setStreakRun(0);
    setStreakOver(false);
    if (nextMode === 'review') {
      setReviewSnapshot(progress.failedIds);
    }
  }

  function restartStreak() {
    clearAsync();
    setIndex(0);
    setRunId((n) => n + 1);
    setStreakRun(0);
    setStreakOver(false);
  }

  const sideToMove = replay([], puzzle.fen).turn();
  const orientation = sideToMove === 'w' ? 'white' : 'black';

  async function handleMove(nextMoves: string[], from: string, to: string, promotion?: Promotion) {
    if (state !== 'playing' || replying || streakOver) return;
    const token = ++moveToken.current;
    const playedUci = `${from}${to}${promotion ?? ''}`;
    patchBoard((prev) => ({ ...prev, moves: nextMoves }));

    // Khởi tạo Stockfish lười: chỉ tạo khi người chơi đi khác đáp án ở nước 1 của bài mateIn2
    const needsEngine =
      step === 0 &&
      playedUci !== puzzle.solution[step] &&
      puzzle.themes.includes('mateIn2');
    if (needsEngine) {
      // Phát ngay tiếng đi quân để không bị cảm giác khựng khi Stockfish kiểm tra lời giải thay thế.
      const instantSfx = classifyChessMoveSfx(nextMoves, { fen: puzzle.fen, pieceOnly: true });
      if (instantSfx) playSfx(instantSfx);
    }
    let engineForCheck: Engine | null = null;
    if (needsEngine) {
      try {
        engine.current ??= createEngine();
        engineForCheck = engine.current;
      } catch {
        engineForCheck = null;
      }
    }

    const verdict = await checkPuzzleMove(
      puzzle,
      nextMoves,
      playedUci,
      step,
      engineForCheck,
    );
    if (token !== moveToken.current) return;

    if (!verdict.ok) {
      playSfx('illegal');
      const addFailed = (list: string[]) => (list.includes(puzzle.id) ? list : [...list, puzzle.id]);
      if (mode === 'streak') {
        setStreakOver(true);
        patchBoard((prev) => ({
          ...prev,
          state: 'wrong',
          feedback: ['puzzleGame.streakEndedFeedback', streakRun, [puzzle.explanation]],
        }));
        commitProgress((prev) => ({
          ...prev,
          rating: updatePuzzleRating(prev.rating, puzzle.rating, false),
          streak: 0,
          failedIds: addFailed(prev.failedIds),
        }));
      } else {
        patchBoard((prev) => ({
          ...prev,
          state: 'wrong',
          feedback: verdict.reason,
          hadMistake: true,
        }));
        if (!hadMistake) {
          commitProgress((prev) => ({
            ...prev,
            rating: updatePuzzleRating(prev.rating, puzzle.rating, false),
            streak: 0,
            failedIds: addFailed(prev.failedIds),
          }));
        }
      }
      return;
    }

    if (verdict.solved) {
      playSfx('puzzle-correct');
      patchBoard((prev) => ({
        ...prev,
        hintLevel: 0,
        state: 'solved',
        feedback: verdict.alternative ? ['puzzleGame.alternativeSolved', [puzzle.explanation]] : puzzle.explanation,
      }));
      if (mode === 'streak') {
        const nextRun = streakRun + 1;
        setStreakRun(nextRun);
        commitProgress((prev) => {
          const solvedIds = prev.solvedIds.includes(puzzle.id) ? prev.solvedIds : [...prev.solvedIds, puzzle.id];
          return {
            ...prev,
            rating: updatePuzzleRating(prev.rating, puzzle.rating, true),
            streak: nextRun,
            bestStreak: Math.max(prev.bestStreak, nextRun),
            solvedIds,
          };
        });
      } else if (!hadMistake) {
        commitProgress((prev) => {
          const nextStreak = prev.streak + 1;
          const solvedIds = prev.solvedIds.includes(puzzle.id) ? prev.solvedIds : [...prev.solvedIds, puzzle.id];
          const failedIds =
            mode === 'review' ? prev.failedIds.filter((id) => id !== puzzle.id) : prev.failedIds;
          return {
            rating: updatePuzzleRating(prev.rating, puzzle.rating, true),
            streak: nextStreak,
            bestStreak: Math.max(prev.bestStreak, nextStreak),
            solvedIds,
            failedIds,
          };
        });
      }
      return;
    }

    if (verdict.replyUci) {
      const moveSfx = classifyChessMoveSfx(nextMoves, { fen: puzzle.fen, pieceOnly: true });
      if (moveSfx) playSfx(moveSfx);
      patchBoard((prev) => ({ ...prev, hintLevel: 0, replying: true }));
      const rFrom = verdict.replyUci.slice(0, 2);
      const rTo = verdict.replyUci.slice(2, 4);
      const rPromo = (verdict.replyUci[4] as Promotion | undefined) || undefined;
      replyTimer.current = window.setTimeout(() => {
        replyTimer.current = null;
        if (token !== moveToken.current) return;
        const afterReply = playMove(nextMoves, rFrom, rTo, rPromo, puzzle.fen);
        if (afterReply) {
          const replySfx = classifyChessMoveSfx(afterReply, { fen: puzzle.fen, pieceOnly: true });
          if (replySfx) playSfx(replySfx);
          patchBoard((prev) => ({
            ...prev,
            moves: afterReply,
            step: prev.step + 2,
            feedback: 'puzzleGame.correctContinue',
            replying: false,
          }));
        } else {
          patchBoard((prev) => ({ ...prev, replying: false }));
        }
      }, REPLY_DELAY_MS);
    }
  }

  function retryMove() {
    patchBoard((prev) => ({
      ...prev,
      moves: prev.moves.slice(0, -1),
      state: 'playing',
      feedback: null,
    }));
  }

  function showSolution() {
    clearAsync();
    let cur: string[] = [];
    for (const uci of puzzle.solution) {
      const next = playMove(
        cur,
        uci.slice(0, 2),
        uci.slice(2, 4),
        (uci[4] as Promotion | undefined) || undefined,
        puzzle.fen,
      );
      if (!next) break;
      cur = next;
    }
    patchBoard((prev) => ({
      ...prev,
      moves: cur,
      revealed: true,
      state: 'solved',
      hadMistake: true,
      feedback: ['puzzleGame.solutionDetails', [puzzle.explanation]],
    }));
  }

  function nextPuzzle() {
    clearAsync();
    setRunId((n) => n + 1);
    if (mode === 'review') {
      const remaining = puzzles.filter((p) => progress.failedIds.includes(p.id));
      setReviewSnapshot(progress.failedIds);
      const currentIdx = remaining.findIndex((p) => p.id === puzzle.id);
      setIndex(currentIdx >= 0 && remaining.length > 0 ? (currentIdx + 1) % remaining.length : 0);
      return;
    }
    setIndex((i) => (i + 1) % filtered.length);
  }

  const expectedUci = puzzle.solution[step];
  const arrows =
    mode !== 'streak' && hintLevel === 2 && state === 'playing' && expectedUci
      ? [{ startSquare: expectedUci.slice(0, 2), endSquare: expectedUci.slice(2, 4), color: 'var(--ok)' }]
      : [];

  const statusLabel = reviewEmpty ? t('puzzleGame.noMissedPuzzlesYet') : streakOver
    ? t('puzzleGame.streakEnded', streakRun)
    : state === 'solved'
      ? (revealed ? t('puzzleGame.solutionRevealed') : t('puzzleGame.puzzleSolved'))
      : state === 'wrong'
        ? t('puzzleGame.notQuite')
        : replying
          ? t('puzzleGame.waitingForTheReply')
          : t('puzzleGame.findTheBestMoveFor', sideToMove === 'w' ? t('white') : t('black'));

  const tabLabels: Record<PuzzleMode, string> = {
    practice: t('puzzleGame.practice'),
    streak: t('puzzleGame.puzzleStreak'),
    review: t('puzzleGame.reviewMisses0', progress.failedIds.length),
  };

  return (
    <ClassicMatch
      alignBoard
      controlsTitle={t('puzzleGame.tacticsTraining')}
      title={
        mode === 'streak'
          ? t('puzzleGame.puzzleStreak2')
          : mode === 'review'
            ? t('puzzleGame.reviewMissedPuzzles')
            : t('puzzleGame.chessTacticsPuzzles')
      }
      status={statusLabel}
      statusIcon={!reviewEmpty && state === 'solved' && !revealed && <GameIcon name="correct" />}
      tone={state === 'solved' ? 'over' : state === 'wrong' ? 'check' : replying ? 'waiting' : undefined}
      moves={moves}
      board={reviewEmpty ? <p className="wcpz-empty-board">{t('puzzleGame.puzzlesYouMissWillAppear')}</p> :
        <GameBoard
          key={puzzleKey}
          fen={puzzle.fen}
          moves={moves}
          orientation={orientation}
          enabled={state === 'playing' && !replying && !streakOver}
          onMove={(next, from, to, promo) => void handleMove(next, from, to, promo)}
          arrows={arrows}
        />
      }
      controls={
        <div className="wcpz-panel">
          <div className="wcpz-modes" role="tablist" aria-label={t('puzzleGame.puzzleMode')} onKeyDown={(event) => {
            const last = PUZZLE_MODES.length - 1;
            const current = PUZZLE_MODES.indexOf(mode);
            const indexes: Record<string, number> = {
              ArrowRight: (current + 1) % PUZZLE_MODES.length,
              ArrowLeft: (current + last) % PUZZLE_MODES.length,
              Home: 0,
              End: last,
            };
            const next = PUZZLE_MODES[indexes[event.key]];
            if (!next) return;
            event.preventDefault();
            switchMode(next);
            document.getElementById(`${tabsId}-${next}`)?.focus();
          }}>
            {PUZZLE_MODES.map((item) => (
              <button
                key={item}
                id={`${tabsId}-${item}`}
                type="button"
                role="tab"
                aria-selected={mode === item}
                aria-controls={`${tabsId}-panel`}
                tabIndex={mode === item ? 0 : -1}
                className={mode === item ? 'wc-btn wc-choice primary' : 'wc-btn wc-choice'}
                onClick={() => switchMode(item)}
              >
                {tabLabels[item]}
              </button>
            ))}
          </div>

          <div className="wcpz-tab-content" id={`${tabsId}-panel`} role="tabpanel" aria-labelledby={`${tabsId}-${mode}`}>
            <div className="wcpz-stats">
              <span>Elo: <strong>{progress.rating}</strong></span>
              <span>{mode === 'streak' ? t('puzzleGame.currentStreak') : t('puzzleGame.streak')}: <strong>{mode === 'streak' ? streakRun : progress.streak}</strong></span>
              <span>{t('puzzleGame.bestStreak')} <strong>{progress.bestStreak}</strong></span>
            </div>

            {userId && (
              <div className="wcpz-sync" role="status" data-status={activeSyncClient ? syncStatus : 'offline'}>
                {!activeSyncClient || syncStatus === 'error'
                  ? t('puzzleGame.savedLocallyOffline')
                  : syncStatus === 'saving'
                    ? t('puzzleGame.saving')
                    : t('puzzleGame.synced')}
              </div>
            )}

            {mode === 'practice' && (
              <div className="wcpz-filters">
                <label className="wcpz-filter">
                  {t('puzzleGame.theme')}
                  <select className="wc-select"
                    value={theme}
                    onChange={(e) => {
                      clearAsync();
                      setTheme(e.target.value as PuzzleTheme | 'all');
                      setIndex(0);
                      setRunId((n) => n + 1);
                    }}
                  >
                    <option value="all">{t('puzzleGame.themeAllCount', puzzles.length)}</option>
                    {(Object.keys(THEME_LABEL) as PuzzleTheme[]).map((themeKey) => (
                      <option key={themeKey} value={themeKey}>{t(THEME_LABEL[themeKey])}</option>
                    ))}
                  </select>
                </label>

                <label className="wcpz-filter">
                  {t('puzzleGame.difficulty')}
                  <select className="wc-select"
                    value={tier}
                    onChange={(e) => {
                      clearAsync();
                      setTier(e.target.value as DifficultyTier);
                      setIndex(0);
                      setRunId((n) => n + 1);
                    }}
                  >
                    {(Object.keys(TIER_LABEL) as DifficultyTier[]).map((k) => (
                      <option key={k} value={k}>{t(TIER_LABEL[k])}</option>
                    ))}
                  </select>
                </label>
                {filterEmpty && (
                  <p className="wc-hint" role="status">{t('puzzleGame.noPuzzlesMatchBothFilters')}</p>
                )}
              </div>
            )}

            {reviewEmpty ? (
              <button type="button" className="wc-btn primary" onClick={() => {
                switchMode('practice');
                document.getElementById(`${tabsId}-practice`)?.focus();
              }}>{t('puzzleGame.backToPractice')}</button>
            ) : (
              <>
                <div className="wcpz-meta">
                  <strong>{t(puzzle.title)}</strong>
                  <span className="wc-hint">
                    {t('puzzleGame.difficulty2')} {puzzle.rating} Elo · {puzzle.themes.map((themeKey) => t(THEME_LABEL[themeKey])).join(', ')}
                  </span>
                </div>

                {mode !== 'streak' && hintLevel >= 1 && state === 'playing' && (
                  <p className="wcpz-hint-box" role="status">💡 {t(puzzle.hint)}</p>
                )}

                {feedback && (
                  <p className={`wcpz-feedback ${state}`} role="status">{localize(t, feedback)}</p>
                )}

                <div className="wcc-actions">
                  {mode === 'streak' ? (
                    streakOver ? (
                      <button type="button" className="wc-btn primary" onClick={restartStreak}>
                        {t('puzzleGame.startANewStreak')}
                      </button>
                    ) : (
                      state === 'solved' && (
                        <button type="button" className="wc-btn primary" onClick={nextPuzzle}>
                          {t('puzzleGame.nextPuzzle')}
                        </button>
                      )
                    )
                  ) : (
                    <>
                      {state === 'wrong' && (
                        <button type="button" className="wc-btn primary" onClick={retryMove}>
                          <GameIcon name="retry" />{t('tryAgain')}
                        </button>
                      )}
                      {state === 'playing' && !replying && (
                        <button
                          type="button"
                          className="wc-btn"
                          onClick={() =>
                            patchBoard((prev) => ({
                              ...prev,
                              hintLevel: prev.hintLevel < 2 ? ((prev.hintLevel + 1) as 1 | 2) : 2,
                            }))
                          }
                        >
                          {hintLevel === 0 ? t('puzzleGame.hint') : t('puzzleGame.showArrow')}
                        </button>
                      )}
                      {state !== 'solved' && (
                        <button type="button" className="wc-btn" onClick={showSolution}>{t('puzzleGame.showSolution')}</button>
                      )}
                      <button type="button" className="wc-btn primary" onClick={nextPuzzle}>
                        {state === 'solved' ? t('puzzleGame.nextPuzzle') : t('puzzleGame.skip')}
                      </button>
                    </>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      }
    />
  );
}
