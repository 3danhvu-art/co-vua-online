import { type LocalizedText, localize } from '../i18n/locale';
import { useLocale } from '../i18n/LocaleProvider';
import type { SupabaseClient } from '@supabase/supabase-js';
import { useEffect, useMemo, useRef, useState } from 'react';
import { getStatus, playMove, type Promotion, replay } from 'shared';
import { type Book, bookKey, loadBook as defaultLoadBook, type Opening } from '../analysis/openings';
import { playLine } from '../analysis/material';
import { classifyChessMoveSfx, useSfxSkin } from '../audio/chessSfx';
import { playSfx } from '../audio/soundManager';
import GameBoard from '../game/GameBoard';
import { createDebouncedSync, type LearningProgressSnapshot, type SyncClient } from '../lib/progressSync';
import { supabase } from '../lib/supabase';
import {
  createSupabaseSyncClient,
  loadProgressUpdatedAt,
  onProgressMerged,
} from '../lib/supabaseProgress';
import { loadPuzzleProgress } from '../puzzles/storage';
import ClassicMatch from '../ui/ClassicMatch';
import { Icon, Panel } from '../ui/components';
import { pieceSrc } from '../ui/game-data';
import { COURSE_STAGES, LESSONS, type Lesson } from './data';
import EndgameDrill from './EndgameDrill';
import { ENDGAME_DRILLS } from './endgameDrills';
import { loadCourseProgress, saveCourseProgress } from './storage';
import './courses.css';
import { tokenColor } from '../ui/token';

const REPLY_DELAY_MS = 380;

type Props = {
  loadBook?: () => Promise<Book>;
  userId?: string | null;
  client?: SupabaseClient | null;
  syncClient?: SyncClient | null;
  syncDelayMs?: number;
};

/** Deep link from the Academy event: /courses?lesson=<id> opens that lesson. */
function initialLessonId(): string | null {
  if (typeof window === 'undefined') return null;
  const id = new URLSearchParams(window.location.search).get('lesson');
  return id && LESSONS.some((lesson) => lesson.id === id) ? id : null;
}

export default function CoursePage({
  loadBook = defaultLoadBook,
  userId = null,
  client = supabase,
  syncClient,
  syncDelayMs = 1500,
}: Props) {
  const { t } = useLocale();
  const [progress, setProgress] = useState(() => loadCourseProgress(localStorage));
  const [activeId, setActiveId] = useState<string | null>(initialLessonId);
  const [activeDrillId, setActiveDrillId] = useState<string | null>(null);
  const [book, setBook] = useState<Book | null>(null);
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

  useEffect(() => saveCourseProgress(localStorage, progress), [progress]);
  useEffect(() => onProgressMerged(() => setProgress(loadCourseProgress(localStorage))), []);
  useEffect(() => () => debouncedSync?.cancel(), [debouncedSync]);
  useEffect(() => {
    if (syncRev === 0 || !userId || !debouncedSync) return;
    const p = loadPuzzleProgress(localStorage);
    const snap: LearningProgressSnapshot = {
      puzzleRating: p.rating,
      puzzleStreak: p.streak,
      puzzleBestStreak: p.bestStreak,
      solvedPuzzleIds: p.solvedIds,
      failedPuzzleIds: p.failedIds,
      completedLessonIds: progress.completedIds,
      updatedAt: loadProgressUpdatedAt(localStorage) ?? new Date(0).toISOString(),
    };
    debouncedSync.schedule(userId, snap, setSyncStatus);
  }, [syncRev, userId, debouncedSync]);

  const activeLesson = activeId ? LESSONS.find((l) => l.id === activeId) ?? null : null;
  const activeDrill = activeDrillId ? ENDGAME_DRILLS.find((d) => d.id === activeDrillId) ?? null : null;

  useEffect(() => {
    if (!activeLesson?.openingBook || book) return;
    let alive = true;
    loadBook().then(
      (loaded) => alive && setBook(loaded),
      () => alive && setBook(new Map()),
    );
    return () => {
      alive = false;
    };
  }, [activeLesson?.openingBook, book, loadBook]);

  function markCompleted(lessonId: string) {
    if (progress.completedIds.includes(lessonId)) return;
    setProgress((prev) =>
      prev.completedIds.includes(lessonId)
        ? prev
        : { completedIds: [...prev.completedIds, lessonId] },
    );
    setSyncRev((r) => r + 1);
  }

  const syncBadge = userId ? (
    <span className="wccr-sync" role="status" data-status={activeSyncClient ? syncStatus : 'offline'}>
      {!activeSyncClient || syncStatus === 'error'
        ? t('puzzleGame.savedLocallyOffline')
        : syncStatus === 'saving'
          ? t('puzzleGame.saving')
          : t('puzzleGame.synced')}
    </span>
  ) : null;

  if (activeDrill) {
    return (
      <div className="wccr-study">
        <EndgameDrill key={activeDrill.id} drill={activeDrill} onBack={() => setActiveDrillId(null)} />
      </div>
    );
  }

  if (activeLesson) {
    const idx = LESSONS.findIndex((l) => l.id === activeLesson.id);
    const nextLesson = LESSONS[idx + 1] ?? null;
    return (
      <div className="wccr-study">
        <LessonRunner
          key={activeLesson.id}
          lesson={activeLesson}
          book={book}
          completed={progress.completedIds.includes(activeLesson.id)}
          onComplete={() => markCompleted(activeLesson.id)}
          onBack={() => setActiveId(null)}
          onNext={nextLesson ? () => setActiveId(nextLesson.id) : undefined}
        />
      </div>
    );
  }

  const doneCount = progress.completedIds.length;
  return (
    <section className="wccr-overview" aria-labelledby="courses-title">
      <header className="wccr-head">
        <div>
          <h1 id="courses-title">{t('coursePage.beginnerChessCourse')}</h1>
          <p className="wc-hint">{t('coursePage.fiveInteractiveStagesPlusEndgame')}</p>
        </div>
        <div className="wccr-head-meta">
          <div className="wccr-progress-pill" role="status">
            {t('coursePage.completedCount', doneCount, LESSONS.length)}
          </div>
          {syncBadge}
        </div>
      </header>

      <div className="wccr-stages">
        {COURSE_STAGES.map((stage) => {
          const items = LESSONS.filter((l) => l.stage === stage.id);
          const stageDone = items.filter((l) => progress.completedIds.includes(l.id)).length;
          return (
            <Panel key={stage.id} title={`${stage.number} · ${t(stage.title)}`} className="wccr-stage-card">
              <p className="wc-hint">{t(stage.description)}</p>
              <p className="wccr-stage-count">{t('coursePage.stageCount', stageDone, items.length)}</p>
              <ul className="wccr-lesson-list">
                {items.map((lesson) => {
                  const done = progress.completedIds.includes(lesson.id);
                  return (
                    <li key={lesson.id}>
                      <button
                        type="button"
                        className={`wccr-lesson-btn${done ? ' done' : ''}`}
                        onClick={() => setActiveId(lesson.id)}
                      >
                        <span className="wccr-check" aria-hidden>{done ? '✓' : '▶'}</span>
                        <span className="wccr-lesson-copy">
                          <strong>
                            {t(lesson.title)}
                            {lesson.eco ? ` (${lesson.eco})` : ''}
                          </strong>
                          <small>{t(lesson.summary)}</small>
                        </span>
                        <LessonArt fen={lesson.fen} line={lesson.openingBook ? lesson.solution.slice(0, 4) : undefined} />
                      </button>
                    </li>
                  );
                })}
              </ul>
            </Panel>
          );
        })}
      </div>

      <Panel title={t('coursePage.label06EndgamePracticeVsStockfish')} className="wccr-stage-card wccr-drills">
        <p className="wc-hint">{t('coursePage.playSixClassicEndgamePositions')}</p>
        <ul className="wccr-lesson-list">
          {ENDGAME_DRILLS.map((drill) => (
            <li key={drill.id}>
              <button
                type="button"
                className="wccr-lesson-btn"
                data-sfx="game-start"
                onClick={() => {
                  playSfx('game-start');
                  setActiveDrillId(drill.id);
                }}
              >
                <span className="wccr-check" aria-hidden>⚔</span>
                <span className="wccr-lesson-copy">
                  <strong>{t(drill.title)} ({drill.goal === 'win' ? t('gameWon') : t('coursePage.holdADraw')})</strong>
                  <small>{t(drill.summary)}</small>
                </span>
                <LessonArt fen={drill.fen} />
              </button>
            </li>
          ))}
        </ul>
      </Panel>
    </section>
  );
}

function LessonArt({ fen, line = [] }: { fen: string; line?: readonly string[] }) {
  const board = playLine(fen, line).chess.board().flat();
  return (
    <span className="wccr-art" aria-hidden>
      {board.map((piece, i) => (
        <span key={i} data-dark={(Math.floor(i / 8) + i) % 2 === 1 || undefined}>
          {piece && <img src={pieceSrc(`${piece.color}${piece.type}`)} alt="" loading="lazy" />}
        </span>
      ))}
    </span>
  );
}

function LessonRunner({
  lesson,
  book,
  completed,
  onComplete,
  onBack,
  onNext,
}: {
  lesson: Lesson;
  book: Book | null;
  completed: boolean;
  onComplete: () => void;
  onBack: () => void;
  onNext?: () => void;
}) {
  const { t } = useLocale();
  const skinId = useSfxSkin();
  type LessonSession = {
    ownerId: string;
    moves: string[];
    step: number;
    state: 'playing' | 'wrong' | 'done';
    replying: boolean;
    feedback: LocalizedText | null;
    showHint: boolean;
  };
  const freshLesson = (ownerId: string): LessonSession => ({
    ownerId,
    moves: [],
    step: 0,
    state: 'playing',
    replying: false,
    feedback: null,
    showHint: false,
  });

  const [session, setSession] = useState<LessonSession>(() => freshLesson(lesson.id));
  const activeSession = session.ownerId === lesson.id ? session : freshLesson(lesson.id);
  const { moves, step, state, replying, feedback, showHint } = activeSession;
  const timerRef = useRef<number | null>(null);
  const lessonTokenRef = useRef(0);

  function patchSession(updater: (prev: LessonSession) => LessonSession) {
    setSession((prev) => {
      const base = prev.ownerId === lesson.id ? prev : freshLesson(lesson.id);
      return updater(base);
    });
  }

  function clearTimer() {
    lessonTokenRef.current += 1;
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }

  function reset() {
    clearTimer();
    setSession(freshLesson(lesson.id));
  }

  useEffect(() => {
    reset();
    return clearTimer;
  }, [lesson.id]);

  const sideToMove = replay([], lesson.fen).turn();
  const orientation = sideToMove === 'w' ? 'white' : 'black';

  // Tra cứu tên khai cuộc hiện tại từ openings.json nếu có
  const currentOpening: Opening | null =
    lesson.openingBook && book
      ? book.get(bookKey(replay(moves, lesson.fen).fen())) ?? null
      : null;

  function handleMove(nextMoves: string[], from: string, to: string, promotion?: Promotion) {
    if (state !== 'playing' || replying) return;
    const playedUci = `${from}${to}${promotion ?? ''}`;
    const expected = lesson.solution[step];

    const status = getStatus(nextMoves, lesson.fen);
    const mateOk = lesson.acceptAnyMate && status.over && status.reason === 'checkmate';

    if (playedUci !== expected && !mateOk) {
      playSfx('illegal');
      const altBook =
        lesson.openingBook && book
          ? book.get(bookKey(replay(nextMoves, lesson.fen).fen())) ?? null
          : null;
      patchSession((prev) => ({
        ...prev,
        moves: nextMoves,
        state: 'wrong',
        feedback: altBook
          ? ['coursePage.alternativeBookLine', altBook.name, altBook.eco, [lesson.title]]
          : 'coursePage.offLessonLine',
      }));
      return;
    }

    const replyUci = mateOk ? undefined : lesson.solution[step + 1];
    if (!replyUci) {
      playSfx('puzzle-correct');
      patchSession((prev) => ({
        ...prev,
        moves: nextMoves,
        showHint: false,
        state: 'done',
        feedback: lesson.successText,
      }));
      onComplete();
      return;
    }

    const moveSfx = classifyChessMoveSfx(nextMoves, { fen: lesson.fen, skinId, pieceOnly: true });
    if (moveSfx) playSfx(moveSfx);
    patchSession((prev) => ({
      ...prev,
      moves: nextMoves,
      showHint: false,
      replying: true,
      feedback: 'coursePage.correctContinue',
    }));
    const rFrom = replyUci.slice(0, 2);
    const rTo = replyUci.slice(2, 4);
    const rPromo = (replyUci[4] as Promotion | undefined) || undefined;
    clearTimer();
    const token = lessonTokenRef.current;
    timerRef.current = window.setTimeout(() => {
      timerRef.current = null;
      if (token !== lessonTokenRef.current) return;
      const afterReply = playMove(nextMoves, rFrom, rTo, rPromo, lesson.fen);
      if (afterReply) {
        const replySfx = classifyChessMoveSfx(afterReply, { fen: lesson.fen, skinId, pieceOnly: true });
        if (replySfx) playSfx(replySfx);
        patchSession((prev) => ({
          ...prev,
          moves: afterReply,
          step: prev.step + 2,
          replying: false,
        }));
      } else {
        patchSession((prev) => ({ ...prev, replying: false }));
      }
    }, REPLY_DELAY_MS);
  }

  const expectedUci = lesson.solution[step];
  const arrows =
    showHint && state === 'playing' && expectedUci
      ? [{ startSquare: expectedUci.slice(0, 2), endSquare: expectedUci.slice(2, 4), color: tokenColor('--hint-arrow', '#4c9f50') }]
      : [];

  const statusLabel =
    state === 'done'
      ? t('coursePage.lessonComplete')
      : state === 'wrong'
        ? t('puzzleGame.notQuite')
        : replying
          ? t('puzzleGame.waitingForTheReply')
          : t('coursePage.practice0', sideToMove === 'w' ? t('coursePage.playingWhite') : t('coursePage.playingBlack'));

  return (
    <ClassicMatch
      controlsTitle={t('lessonTab')}
      title={lesson.eco ? `${t(lesson.title)} (${lesson.eco})` : t(lesson.title)}
      status={statusLabel}
      tone={state === 'done' ? 'over' : state === 'wrong' ? 'check' : replying ? 'waiting' : undefined}
      moves={moves}
      board={
        <GameBoard
          key={lesson.id}
          fen={lesson.fen}
          moves={moves}
          orientation={orientation}
          enabled={state === 'playing' && !replying}
          onMove={handleMove}
          arrows={arrows}
        />
      }
      controls={
        <div className="wccr-lesson-panel">
          <button type="button" className="wc-btn" onClick={onBack}>
            <Icon name="back" />{t('coursePage.lessonList')}
          </button>

          {currentOpening && (
            <p className="wc-hint" role="status">
              {t('coursePage.openingBook')} <strong>{currentOpening.name}</strong> ({currentOpening.eco})
            </p>
          )}

          <ul className="wccr-theory">
            {lesson.theory.map((line, i) => (
              <li key={i}>{t(line)}</li>
            ))}
          </ul>

          {showHint && state === 'playing' && (
            <p className="wccr-box hint" role="status">💡 {t(lesson.hint)}</p>
          )}

          {feedback && (
            <p className={`wccr-box ${state}`} role="status">{localize(t, feedback)}</p>
          )}

          <div className="wcc-actions">
            {state === 'wrong' && (
              <button
                type="button"
                className="wc-btn primary"
                onClick={() =>
                  patchSession((prev) => ({
                    ...prev,
                    moves: prev.moves.slice(0, -1),
                    state: 'playing',
                    feedback: null,
                  }))
                }
              >
                <Icon name="undo" />{t('tryAgain')}
              </button>
            )}
            {state === 'playing' && !replying && (
              <button type="button" className="wc-btn" onClick={() => patchSession((prev) => ({ ...prev, showHint: true }))}>
                {t('puzzleGame.hint')}
              </button>
            )}
            <button type="button" className="wc-btn" onClick={reset}>
              {t('coursePage.restart')}
            </button>
            {state === 'done' && onNext && (
              <button type="button" className="wc-btn primary" onClick={onNext}>
                {t('puzzleGame.nextPuzzle')}
              </button>
            )}
          </div>
          {completed && <p className="wc-hint">{t('coursePage.lessonCompletionSaved')}</p>}
        </div>
      }
    />
  );
}
