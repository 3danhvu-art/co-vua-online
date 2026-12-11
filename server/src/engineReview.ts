import { Chess } from 'chess.js';
import {
  moveAccuracy, winChance,
  type Color, type EngineReview, type EvaluationScore, type PlayerEngineReview,
} from 'shared';

export type PositionAnalysis = {
  bestLan: string | null;
  actualLan: string;
  bestCp: number | null;
  actualCp: number | null;
  bestMate?: number;
  actualMate?: number;
};

export type AnalyzePosition = (movesBefore: readonly string[], actualLan: string) => Promise<PositionAnalysis>;
export type ReviewOutcome = EngineReview & { permanentFailure?: true };
export type ReviewFinishedGame = (moves: readonly string[]) => Promise<ReviewOutcome>;

export const NO_ENGINE_REVIEW: EngineReview = {
  status: 'not_configured', positions: 0, topMoveMatchRate: 0, avgCpLoss: 0, suspicious: false,
};

export const PENDING_ENGINE_REVIEW: EngineReview = { ...NO_ENGINE_REVIEW, status: 'pending' };
export const FAILED_ENGINE_REVIEW: ReviewOutcome = { ...NO_ENGINE_REVIEW, status: 'failed' };

const SKIP_OPENING_PLIES = 6;
const MIN_POSITIONS = 12;

type Sample = { matches: boolean; cpLoss: number | null; accuracy: number | null };

function score(cp: number | null, mate?: number): EvaluationScore | null {
  if (mate !== undefined && Number.isFinite(mate)) return { mate };
  return cp !== null && Number.isFinite(cp) ? { cp } : null;
}

function average(values: number[]): number | null {
  return values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null;
}

function summarize(samples: Sample[]): PlayerEngineReview {
  const cpLosses = samples.flatMap((sample) => sample.cpLoss ?? []);
  const accuracies = samples.flatMap((sample) => sample.accuracy ?? []);
  const topMoveMatchRate = samples.length ? samples.filter((sample) => sample.matches).length / samples.length : 0;
  const avgCpLoss = average(cpLosses);
  const accuracy = average(accuracies);
  const suspicious = topMoveMatchRate >= 0.72 && (
    (accuracies.length >= MIN_POSITIONS && accuracy !== null && accuracy >= 96) ||
    (cpLosses.length >= MIN_POSITIONS && avgCpLoss !== null && avgCpLoss <= 20)
  );
  return { positions: samples.length, topMoveMatchRate, avgCpLoss, accuracy, suspicious };
}

export async function reviewGame(
  moves: readonly string[],
  analyze: AnalyzePosition,
): Promise<ReviewOutcome> {
  // Parse once, preserving SAN support and the position history sent to UCI.
  const chess = new Chess();
  const history: string[] = [];
  const positions: { ply: number; color: Color; lan: string }[] = [];
  try {
    for (const [ply, move] of moves.entries()) {
      if (chess.isGameOver()) break;
      const eligible = ply >= SKIP_OPENING_PLIES && chess.moves().length > 1;
      const played = chess.move(move);
      if (eligible) positions.push({ ply, color: played.color, lan: played.lan });
      history.push(played.lan);
    }
  } catch {
    return { ...FAILED_ENGINE_REVIEW, permanentFailure: true };
  }
  if (positions.length < MIN_POSITIONS) {
    return { ...NO_ENGINE_REVIEW, status: 'insufficient', positions: positions.length };
  }

  const samples: Record<Color, Sample[]> = { w: [], b: [] };
  try {
    for (const { ply, color, lan } of positions) {
      const result = await analyze(history.slice(0, ply), lan);
      if (result.actualLan !== lan || !result.bestLan) continue;
      const best = score(result.bestCp, result.bestMate);
      const actual = score(result.actualCp, result.actualMate);
      const matches = result.bestLan === lan;
      const cpLoss = best && 'cp' in best && actual && 'cp' in actual
        ? Math.max(0, best.cp - actual.cp)
        : null;
      const accuracy = best && actual ? moveAccuracy(matches ? 0 : Math.max(0, winChance(best) - winChance(actual))) : null;
      samples[color].push({ matches, cpLoss, accuracy });
    }
  } catch {
    return FAILED_ENGINE_REVIEW;
  }

  const all = summarize([...samples.w, ...samples.b]);
  if (all.positions < MIN_POSITIONS) {
    return { ...NO_ENGINE_REVIEW, status: 'insufficient', positions: all.positions };
  }
  const players = { w: summarize(samples.w), b: summarize(samples.b) };
  return {
    status: 'reviewed',
    positions: all.positions,
    topMoveMatchRate: all.topMoveMatchRate,
    avgCpLoss: all.avgCpLoss ?? -1,
    ...(all.accuracy === null ? {} : { accuracy: all.accuracy }),
    suspicious: players.w.suspicious || players.b.suspicious,
    players,
  };
}
