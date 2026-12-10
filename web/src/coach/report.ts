import { type Translate, vietnamese } from '../i18n/locale';
import { type Color } from 'shared';
import { accuracy } from '../analysis/judge';
import type { Reviewed } from '../analysis/useAnalysis';

export type PhaseStats = {
  label: string;
  accuracy: number | null;
  movesCount: number;
};

export type CoachRecommendation = {
  title: string;
  reason: string;
  to: '/courses' | '/puzzles';
  ctaLabel: string;
};

export type CoachGameReport = {
  overallAccuracy: number | null;
  phases: {
    opening: PhaseStats;
    middlegame: PhaseStats;
    endgame: PhaseStats;
  };
  blunders: number;
  mistakes: number;
  misses: number;
  recommendation: CoachRecommendation;
};

/**
 * Tổng hợp báo cáo Huấn luyện viên cho `playerColor` sau khi ván kết thúc.
 * Chia giai đoạn theo số nước: Khai cuộc (nước 1–10), Trung cuộc (11–25), Tàn cuộc (26+).
 */
export function buildCoachReport(
  moves: readonly string[],
  reviewed: readonly (Reviewed | undefined)[],
  playerColor: Color,
  t: Translate = vietnamese,
): CoachGameReport {
  const isMine = (ply: number) => (ply % 2 === 0) === (playerColor === 'w');

  const openingDrops: number[] = [];
  const middleDrops: number[] = [];
  const endgameDrops: number[] = [];
  const allDrops: number[] = [];

  let blunders = 0;
  let mistakes = 0;
  let misses = 0;

  for (let ply = 0; ply < moves.length; ply++) {
    if (!isMine(ply)) continue;
    const rev = reviewed[ply];
    if (!rev) continue;

    allDrops.push(rev.drop);
    if (rev.kind === 'blunder') blunders++;
    else if (rev.kind === 'mistake') mistakes++;
    else if (rev.kind === 'miss') misses++;

    const fullMove = Math.floor(ply / 2) + 1;
    if (fullMove <= 10) openingDrops.push(rev.drop);
    else if (fullMove <= 25) middleDrops.push(rev.drop);
    else endgameDrops.push(rev.drop);
  }

  const openingAcc = accuracy(openingDrops);
  const middleAcc = accuracy(middleDrops);
  const endgameAcc = accuracy(endgameDrops);

  // Chọn khuyến nghị luyện tập phù hợp nhất
  let recommendation: CoachRecommendation;
  if (openingAcc !== null && openingAcc < 70) {
    recommendation = {
      title: t('report.strengthenYourOpeningPlay'),
      reason: t('report.yourOpeningAccuracyWas0', openingAcc),
      to: '/courses',
      ctaLabel: t('report.openTheOpeningAndDefense'),
    };
  } else if (blunders + mistakes + misses >= 2) {
    recommendation = {
      title: t('report.sharpenYourTactics'),
      reason: t('report.youHad0Blunders1', blunders, mistakes, misses),
      to: '/puzzles',
      ctaLabel: t('report.practiceTacticsPuzzles'),
    };
  } else if (endgameAcc !== null && endgameAcc < 75) {
    recommendation = {
      title: t('report.improveYourEndgameTechnique'),
      reason: t('report.yourEndgameAccuracyWas0', endgameAcc),
      to: '/courses',
      ctaLabel: t('report.reviewEndgameLessons'),
    };
  } else {
    recommendation = {
      title: t('report.consistentPlay'),
      reason: t('report.youKeptThePositionUnder'),
      to: '/puzzles',
      ctaLabel: t('report.tryAPuzzleStreak'),
    };
  }

  return {
    overallAccuracy: accuracy(allDrops),
    phases: {
      opening: { label: t('openingName'), accuracy: openingAcc, movesCount: openingDrops.length },
      middlegame: { label: t('report.middlegame'), accuracy: middleAcc, movesCount: middleDrops.length },
      endgame: { label: t('theme.endgame'), accuracy: endgameAcc, movesCount: endgameDrops.length },
    },
    blunders,
    mistakes,
    misses,
    recommendation,
  };
}
