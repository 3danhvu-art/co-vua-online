import { replay } from 'shared';

export type PositionAnalysis = {
  bestLan: string | null;
  actualLan: string;
  bestCp: number | null;
  actualCp: number | null;
};

export type EngineReview = {
  status: 'pending' | 'reviewed' | 'insufficient' | 'failed' | 'not_configured';
  positions: number;
  topMoveMatchRate: number;
  avgCpLoss: number;
  suspicious: boolean;
};

export type AnalyzePosition = (movesBefore: readonly string[]) => Promise<PositionAnalysis>;

export const NO_ENGINE_REVIEW: EngineReview = {
  status: 'not_configured', positions: 0, topMoveMatchRate: 0, avgCpLoss: 0, suspicious: false,
};

export async function reviewGame(
  moves: readonly string[],
  analyze: AnalyzePosition,
): Promise<EngineReview> {
  if (moves.length < 12) {
    return { status: 'insufficient', positions: moves.length, topMoveMatchRate: 0, avgCpLoss: 0, suspicious: false };
  }

  const scores: number[] = [];
  let matches = 0;
  let compared = 0;

  for (let i = 0; i < moves.length; i++) {
    let chess;
    try {
      chess = replay(moves.slice(0, i));
    } catch {
      return { ...NO_ENGINE_REVIEW, status: 'failed' };
    }
    if (chess.isGameOver()) break;

    try {
      const chessBeforeMove = replay(moves.slice(0, i));
      const chessAfterMove = replay(moves.slice(0, i + 1));
      const actualLan = chessAfterMove.history({ verbose: true }).at(-1)?.lan;
      if (!actualLan) continue;
      const result = await analyze(moves.slice(0, i));
      compared++;
      if (result.bestLan && result.bestLan === actualLan) matches++;
      if (result.bestCp !== null && result.actualCp !== null) {
        scores.push(Math.max(0, result.bestCp - result.actualCp));
      }
      void chessBeforeMove;
    } catch {
      return { ...NO_ENGINE_REVIEW, status: 'failed' };
    }
  }

  if (compared < 12) {
    return { status: 'insufficient', positions: compared, topMoveMatchRate: 0, avgCpLoss: 0, suspicious: false };
  }

  const topMoveMatchRate = matches / compared;
  const avgCpLoss = scores.length
    ? scores.reduce((sum, value) => sum + value, 0) / scores.length
    : Number.POSITIVE_INFINITY;
  const suspicious = topMoveMatchRate >= 0.72 && Number.isFinite(avgCpLoss) && avgCpLoss <= 25;

  return {
    status: 'reviewed',
    positions: compared,
    topMoveMatchRate,
    avgCpLoss,
    suspicious,
  };
}
