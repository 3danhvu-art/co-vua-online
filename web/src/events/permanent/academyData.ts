import { COURSE_STAGES, LESSONS, type CourseStage, type Lesson } from '../../courses/data';
import type { CourseProgress } from '../../courses/storage';
import { PUZZLES, type Puzzle } from '../../puzzles/data';
import type { PuzzleProgress } from '../../puzzles/storage';

export type AcademyChapter = {
  stage: CourseStage;
  lessons: readonly Lesson[];
  done: number;
  complete: boolean;
};

export type AcademyTrailStep = { puzzle: Puzzle; solved: boolean };

export type AcademySnapshot = {
  chapters: readonly AcademyChapter[];
  lessonsDone: number;
  lessonsTotal: number;
  nextLesson: Lesson | null;
  /** Puzzles in rising rating order, the same order as Puzzle Streak. */
  trail: readonly AcademyTrailStep[];
  puzzlesSolved: number;
  nextPuzzle: Puzzle | null;
  streak: number;
  bestStreak: number;
  rating: number;
};

export function buildAcademySnapshot(
  course: CourseProgress,
  puzzle: PuzzleProgress,
  lessons: readonly Lesson[] = LESSONS,
  puzzles: readonly Puzzle[] = PUZZLES,
): AcademySnapshot {
  const doneLessons = new Set(course.completedIds);
  const solved = new Set(puzzle.solvedIds);
  const chapters = COURSE_STAGES.map((stage) => {
    const inStage = lessons.filter((lesson) => lesson.stage === stage.id);
    const done = inStage.filter((lesson) => doneLessons.has(lesson.id)).length;
    return { stage, lessons: inStage, done, complete: inStage.length > 0 && done === inStage.length };
  });
  const trail = [...puzzles]
    .sort((a, b) => a.rating - b.rating)
    .map((p) => ({ puzzle: p, solved: solved.has(p.id) }));
  return {
    chapters,
    lessonsDone: lessons.filter((lesson) => doneLessons.has(lesson.id)).length,
    lessonsTotal: lessons.length,
    nextLesson: lessons.find((lesson) => !doneLessons.has(lesson.id)) ?? null,
    trail,
    puzzlesSolved: trail.filter((step) => step.solved).length,
    nextPuzzle: trail.find((step) => !step.solved)?.puzzle ?? null,
    streak: puzzle.streak,
    bestStreak: puzzle.bestStreak,
    rating: puzzle.rating,
  };
}

/** Where "Continue" goes: the next lesson, then the next puzzle, then the Learn hub. */
export function academyContinueHref(snapshot: AcademySnapshot): string {
  if (snapshot.nextLesson) return `/courses?lesson=${encodeURIComponent(snapshot.nextLesson.id)}`;
  if (snapshot.nextPuzzle) return `/puzzles?puzzle=${encodeURIComponent(snapshot.nextPuzzle.id)}`;
  return '/learn';
}
