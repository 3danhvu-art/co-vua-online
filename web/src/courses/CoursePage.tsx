import { useEffect, useRef, useState } from 'react';
import { getStatus, playMove, type Promotion, replay } from 'shared';
import GameBoard from '../GameBoard';
import ClassicMatch from '../ui/ClassicMatch';
import { Icon, Panel } from '../ui/components';
import { COURSE_STAGES, LESSONS, type Lesson } from './data';
import { loadCourseProgress, saveCourseProgress } from './storage';
import './courses.css';

const REPLY_DELAY_MS = 380;

export default function CoursePage() {
  const [progress, setProgress] = useState(() => loadCourseProgress(localStorage));
  const [activeId, setActiveId] = useState<string | null>(null);

  useEffect(() => saveCourseProgress(localStorage, progress), [progress]);

  const activeLesson = activeId ? LESSONS.find((l) => l.id === activeId) ?? null : null;

  function markCompleted(lessonId: string) {
    setProgress((prev) =>
      prev.completedIds.includes(lessonId)
        ? prev
        : { completedIds: [...prev.completedIds, lessonId] },
    );
  }

  if (activeLesson) {
    const idx = LESSONS.findIndex((l) => l.id === activeLesson.id);
    const nextLesson = LESSONS[idx + 1] ?? null;
    return (
      <LessonRunner
        lesson={activeLesson}
        completed={progress.completedIds.includes(activeLesson.id)}
        onComplete={() => markCompleted(activeLesson.id)}
        onBack={() => setActiveId(null)}
        onNext={nextLesson ? () => setActiveId(nextLesson.id) : undefined}
      />
    );
  }

  const doneCount = progress.completedIds.length;
  return (
    <section className="wccr-overview" aria-labelledby="courses-title">
      <header className="wccr-head">
        <div>
          <h1 id="courses-title">Khóa học Cờ Vua Cơ Bản</h1>
          <p className="wc-hint">Lộ trình 4 chặng tương tác trực tiếp trên bàn cờ theo chuẩn FIDE.</p>
        </div>
        <div className="wccr-progress-pill" role="status">
          Hoàn thành: <strong>{doneCount}/{LESSONS.length}</strong> bài
        </div>
      </header>

      <div className="wccr-stages">
        {COURSE_STAGES.map((stage) => {
          const items = LESSONS.filter((l) => l.stage === stage.id);
          const stageDone = items.filter((l) => progress.completedIds.includes(l.id)).length;
          return (
            <Panel key={stage.id} title={`${stage.number} · ${stage.title}`} className="wccr-stage-card">
              <p className="wc-hint">{stage.description}</p>
              <p className="wccr-stage-count">{stageDone}/{items.length} bài đã xong</p>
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
                        <span>
                          <strong>{lesson.title}</strong>
                          <small>{lesson.summary}</small>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </Panel>
          );
        })}
      </div>
    </section>
  );
}

function LessonRunner({
  lesson,
  completed,
  onComplete,
  onBack,
  onNext,
}: {
  lesson: Lesson;
  completed: boolean;
  onComplete: () => void;
  onBack: () => void;
  onNext?: () => void;
}) {
  const [moves, setMoves] = useState<string[]>([]);
  const [step, setStep] = useState(0);
  const [state, setState] = useState<'playing' | 'wrong' | 'done'>('playing');
  const [replying, setReplying] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [showHint, setShowHint] = useState(false);
  const timerRef = useRef<number | null>(null);

  function clearTimer() {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setReplying(false);
  }

  function reset() {
    clearTimer();
    setMoves([]);
    setStep(0);
    setState('playing');
    setFeedback(null);
    setShowHint(false);
  }

  useEffect(() => {
    reset();
    return clearTimer;
  }, [lesson.id]);

  const sideToMove = replay([], lesson.fen).turn();
  const orientation = sideToMove === 'w' ? 'white' : 'black';

  function handleMove(nextMoves: string[], from: string, to: string, promotion?: Promotion) {
    if (state !== 'playing' || replying) return;
    const playedUci = `${from}${to}${promotion ?? ''}`;
    const expected = lesson.solution[step];
    setMoves(nextMoves);

    const status = getStatus(nextMoves, lesson.fen);
    const mateOk = lesson.acceptAnyMate && status.over && status.reason === 'checkmate';

    if (playedUci !== expected && !mateOk) {
      setState('wrong');
      setFeedback('Chưa đúng ý bài học. Hãy bấm "Thử lại" hoặc xem gợi ý nhé!');
      return;
    }

    setShowHint(false);
    const replyUci = mateOk ? undefined : lesson.solution[step + 1];
    if (!replyUci) {
      setState('done');
      setFeedback(lesson.successText);
      onComplete();
      return;
    }

    setFeedback('Chính xác! Tiếp tục nước kế tiếp…');
    const rFrom = replyUci.slice(0, 2);
    const rTo = replyUci.slice(2, 4);
    const rPromo = (replyUci[4] as Promotion | undefined) || undefined;
    clearTimer();
    setReplying(true);
    timerRef.current = window.setTimeout(() => {
      timerRef.current = null;
      setReplying(false);
      const afterReply = playMove(nextMoves, rFrom, rTo, rPromo, lesson.fen);
      if (afterReply) {
        setMoves(afterReply);
        setStep((s) => s + 2);
      }
    }, REPLY_DELAY_MS);
  }

  const expectedUci = lesson.solution[step];
  const arrows =
    showHint && state === 'playing' && expectedUci
      ? [{ startSquare: expectedUci.slice(0, 2), endSquare: expectedUci.slice(2, 4), color: '#4c9f50' }]
      : [];

  const statusLabel =
    state === 'done'
      ? 'Hoàn thành bài học!'
      : state === 'wrong'
        ? 'Chưa chính xác'
        : 'Thực hành trên bàn cờ';

  return (
    <ClassicMatch
      title={lesson.title}
      status={statusLabel}
      tone={state === 'done' ? 'over' : state === 'wrong' ? 'check' : undefined}
      moves={moves}
      board={
        <GameBoard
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
            <Icon name="back" />Danh sách bài học
          </button>

          <ul className="wccr-theory">
            {lesson.theory.map((line, i) => (
              <li key={i}>{line}</li>
            ))}
          </ul>

          {showHint && state === 'playing' && (
            <p className="wccr-box hint" role="status">💡 {lesson.hint}</p>
          )}

          {feedback && (
            <p className={`wccr-box ${state}`} role="status">{feedback}</p>
          )}

          <div className="wcc-actions">
            {state === 'wrong' && (
              <button
                type="button"
                className="wc-btn primary"
                onClick={() => {
                  setMoves((prev) => prev.slice(0, -1));
                  setState('playing');
                  setFeedback(null);
                }}
              >
                <Icon name="undo" />Thử lại
              </button>
            )}
            {state === 'playing' && (
              <button type="button" className="wc-btn" onClick={() => setShowHint(true)}>
                Gợi ý
              </button>
            )}
            <button type="button" className="wc-btn" onClick={reset}>
              Làm lại từ đầu
            </button>
            {state === 'done' && onNext && (
              <button type="button" className="wc-btn primary" onClick={onNext}>
                Bài tiếp theo →
              </button>
            )}
          </div>
          {completed && <p className="wc-hint">✓ Đã lưu hoàn thành bài này.</p>}
        </div>
      }
    />
  );
}
