import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router';
import { useLocale } from '../../i18n/LocaleProvider';
import { loadCourseProgress } from '../../courses/storage';
import { loadPuzzleProgress } from '../../puzzles/storage';
import { onProgressMerged } from '../../lib/supabaseProgress';
import { buildEventMilestones, readPlayerEventProgress } from '../data';
import { buildAcademySnapshot, type AcademySnapshot } from './academyData';
import { permanentCopy } from './permanentCopy';
import '../../ui/skins/event-tokens.css';
import './permanent.css';

function readSnapshot(): AcademySnapshot {
  return buildAcademySnapshot(loadCourseProgress(localStorage), loadPuzzleProgress(localStorage));
}

/** Serpentine path: rows of 9 nodes, alternating direction, bottom (easiest) to top (hardest). */
function trailPoints(count: number, perRow = 9) {
  const rows = Math.ceil(count / perRow);
  const width = 560;
  const rowGap = 92;
  const height = 40 + (rows - 1) * rowGap + 40;
  const points = Array.from({ length: count }, (_, i) => {
    const row = Math.floor(i / perRow);
    const col = i % perRow;
    const x = 30 + ((row % 2 === 0 ? col : perRow - 1 - col) * (width - 60)) / (perRow - 1);
    const y = height - 40 - row * rowGap;
    return { x, y };
  });
  return { width, height, points };
}

export default function AcademyNotebook() {
  const { locale, t } = useLocale();
  const c = permanentCopy(locale);
  const [snapshot, setSnapshot] = useState(readSnapshot);
  const [page, setPage] = useState<'chapters' | 'trail'>('chapters');

  useEffect(() => onProgressMerged(() => setSnapshot(readSnapshot())), []);

  const milestones = useMemo(
    () => buildEventMilestones('puzzle-course-sprint', readPlayerEventProgress(), locale),
    [locale, snapshot],
  );
  const { width, height, points } = trailPoints(snapshot.trail.length);
  const nextIndex = snapshot.trail.findIndex((step) => !step.solved);
  const low = snapshot.trail[0]?.puzzle.rating ?? 0;
  const high = snapshot.trail[snapshot.trail.length - 1]?.puzzle.rating ?? 0;
  const next = snapshot.nextLesson;
  const nextChapter = next ? snapshot.chapters.find((chapter) => chapter.stage.id === next.stage) : undefined;

  return (
    <section className="wcpe-book" data-page={page} aria-label={c('notebook')}>
      <ul className="wcpe-ribbons" aria-label={c('milestones')} title={c('rewardNote')}>
        {milestones.map((milestone) => (
          <li key={milestone.id} data-done={milestone.current >= milestone.target ? 'true' : undefined}>
            <span className="wcpe-visually-hidden">
              {milestone.label}: {milestone.current}/{milestone.target} · {milestone.reward}
            </span>
          </li>
        ))}
      </ul>

      <div className="wcpe-book-tabs" role="tablist">
        <button type="button" role="tab" aria-selected={page === 'chapters'} onClick={() => setPage('chapters')}>{c('chapters')}</button>
        <button type="button" role="tab" aria-selected={page === 'trail'} onClick={() => setPage('trail')}>{c('trail')}</button>
      </div>

      <div className="wcpe-page wcpe-page--chapters">
        <h2>{c('chapters')} · {snapshot.lessonsDone}/{snapshot.lessonsTotal}</h2>
        <ol className="wcpe-chapters">
          {snapshot.chapters.map((chapter) => (
            <li key={chapter.stage.id} data-complete={chapter.complete ? 'true' : undefined}>
              <span className="wcpe-stamp" aria-hidden="true">{chapter.complete ? c('stamp') : chapter.stage.number}</span>
              <span className="wcpe-chapter-name">
                <strong>{t(chapter.stage.title)}</strong>
                <small>{c('lessonsOf', chapter.done, chapter.lessons.length)}</small>
              </span>
              <span className="wcpe-pips" aria-hidden="true">
                {chapter.lessons.map((lesson, i) => <i key={lesson.id} data-on={i < chapter.done ? 'true' : undefined} />)}
              </span>
            </li>
          ))}
        </ol>
        <div className="wcpe-next">
          <span>
            <small>{c('next')}</small>
            <strong>{next ? `${t(next.title)}${nextChapter ? ' · ' + t(nextChapter.stage.title) : ''}` : c('lessonsDone')}</strong>
          </span>
          {next && <Link className="wc-btn primary" to={`/courses?lesson=${encodeURIComponent(next.id)}`}>{c('learn')}</Link>}
        </div>
      </div>

      <div className="wcpe-page wcpe-page--trail">
        <h2>{c('trail')} · {snapshot.puzzlesSolved}/{snapshot.trail.length}</h2>
        <dl className="wcpe-stats">
          <div><dt>{c('streak')}</dt><dd>{snapshot.streak}</dd></div>
          <div><dt>{c('best')}</dt><dd>{snapshot.bestStreak}</dd></div>
          <div><dt>{c('rating')}</dt><dd>{snapshot.rating}</dd></div>
        </dl>
        <svg className="wcpe-trail" viewBox={`0 0 ${width} ${height}`} role="img" aria-label={c('trailLabel', low, high)}>
          <polyline points={points.map(({ x, y }) => `${x},${y}`).join(' ')} />
          {snapshot.trail.map((step, i) => {
            const { x, y } = points[i];
            const state = step.solved ? 'solved' : i === nextIndex ? 'next' : 'open';
            return (
              <rect key={step.puzzle.id} x={x - 8} y={y - 8} width={16} height={16} data-state={state}>
                <title>{c('puzzleNode', t(step.puzzle.title), step.puzzle.rating)}</title>
              </rect>
            );
          })}
          {points.length > 0 && <>
            <text x={points[0].x} y={points[0].y + 28}>{low}</text>
            <text x={points[points.length - 1].x} y={points[points.length - 1].y - 16}>{high}</text>
          </>}
        </svg>
        <div className="wcpe-next">
          <span>
            <small>{c('next')}</small>
            <strong>{snapshot.nextPuzzle ? c('puzzleNode', t(snapshot.nextPuzzle.title), snapshot.nextPuzzle.rating) : c('puzzlesDone')}</strong>
          </span>
          {snapshot.nextPuzzle && <Link className="wc-btn primary" to={`/puzzles?puzzle=${encodeURIComponent(snapshot.nextPuzzle.id)}`}>{c('solve')}</Link>}
        </div>
      </div>
    </section>
  );
}
