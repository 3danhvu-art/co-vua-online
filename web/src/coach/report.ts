import { Chess } from 'chess.js';
import type { Color } from 'shared';
import { gameAccuracy, type AccuracySample, type Eval, weightedAccuracy } from '../analysis/judge';
import { VALUE } from '../analysis/material';
import type { Reviewed } from '../analysis/useAnalysis';
import { type Translate, vietnamese } from '../i18n/locale';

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

type Phase = keyof CoachGameReport['phases'];

/** Heuristic for the coach, based on non-pawn material and full move number. */
function phaseAt(board: Chess, previous: Phase): Phase {
  if (previous === 'endgame') return previous;
  let material = 0;
  let queens = 0;
  for (const rank of board.board()) {
    for (const piece of rank) {
      if (!piece || piece.type === 'p' || piece.type === 'k') continue;
      material += VALUE[piece.type];
      if (piece.type === 'q') queens++;
    }
  }
  if (material <= 24 || (queens === 0 && material <= 30)) return 'endgame';
  return board.moveNumber() <= 10 ? 'opening' : 'middlegame';
}

export function buildCoachReport(
  moves: readonly string[],
  reviewed: readonly (Reviewed | undefined)[],
  playerColor: Color,
  t: Translate = vietnamese,
  options: { fen?: string; evals?: readonly (Eval | undefined)[] } = {},
): CoachGameReport {
  const board = new Chess(options.fen);
  const initialTurn = board.turn();
  const samples: Record<Phase, AccuracySample[]> = { opening: [], middlegame: [], endgame: [] };
  const counts = { opening: 0, middlegame: 0, endgame: 0 };
  const ranges: Partial<Record<Phase, { first: number; last: number; turn: Color }>> = {};
  const allSamples: AccuracySample[] = [];
  let phase: Phase = 'opening';

  let blunders = 0;
  let mistakes = 0;
  let misses = 0;

  for (let ply = 0; ply < moves.length; ply++) {
    const turn = board.turn();
    phase = phaseAt(board, phase);
    const range = ranges[phase] ??= { first: ply, last: ply, turn };
    range.last = ply + 1;
    board.move(moves[ply]);

    if (turn !== playerColor) continue;
    const rev = reviewed[ply];
    if (!rev) continue;

    counts[phase]++;
    // Book labels have no measured loss. Older records without position scores
    // may still use their non-book move ratings as a fallback.
    if (!options.evals && rev.kind !== 'book') {
      const sample = { beforeWin: rev.beforeWin ?? 50, drop: rev.drop };
      allSamples.push(sample);
      samples[phase].push(sample);
    }
    if (rev.kind === 'blunder') blunders++;
    else if (rev.kind === 'mistake') mistakes++;
    else if (rev.kind === 'miss') misses++;
  }

  function phaseAccuracy(phase: Phase): number | null {
    const range = ranges[phase];
    return range && options.evals
      ? gameAccuracy(
          options.evals.slice(range.first, range.last + 1), range.turn, reviewed.slice(range.first, range.last),
        )[playerColor]
      : weightedAccuracy(samples[phase]);
  }

  const openingAcc = phaseAccuracy('opening');
  const middleAcc = phaseAccuracy('middlegame');
  const endgameAcc = phaseAccuracy('endgame');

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
    overallAccuracy: options.evals ? gameAccuracy(options.evals, initialTurn, reviewed)[playerColor] : weightedAccuracy(allSamples),
    phases: {
      opening: { label: t('openingName'), accuracy: openingAcc, movesCount: counts.opening },
      middlegame: { label: t('report.middlegame'), accuracy: middleAcc, movesCount: counts.middlegame },
      endgame: { label: t('theme.endgame'), accuracy: endgameAcc, movesCount: counts.endgame },
    },
    blunders,
    mistakes,
    misses,
    recommendation,
  };
}
