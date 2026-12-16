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
export class EngineUnavailableError extends Error {}
export type ReviewOutcome = EngineReview & { permanentFailure?: true; engineUnavailable?: true };
export type ReviewFinishedGame = (moves: readonly string[], signal?: AbortSignal) => Promise<ReviewOutcome>;

export const NO_ENGINE_REVIEW: EngineReview = {
  status: 'not_configured', positions: 0, topMoveMatchRate: 0, avgCpLoss: 0, suspicious: false,
};

export const PENDING_ENGINE_REVIEW: EngineReview = { ...NO_ENGINE_REVIEW, status: 'pending' };
export const FAILED_ENGINE_REVIEW: ReviewOutcome = { ...NO_ENGINE_REVIEW, status: 'failed' };

const SKIP_OPENING_PLIES = 6;
const MIN_POSITIONS = 12;
const MIN_MATCH_RATE = 0.72;
const MIN_ACCURACY = 96;

type Sample = { matches: boolean; cpLoss: number | null; accuracy: number; competitive: boolean };

function score(cp: number | null, mate?: number): EvaluationScore | null {
  if (mate !== undefined && Number.isFinite(mate)) return { mate };
  return cp !== null && Number.isFinite(cp) ? { cp } : null;
}

function average(values: number[]): number | null {
  return values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null;
}

function summarize(samples: Sample[]): PlayerEngineReview {
  const cpLosses = samples.flatMap((sample) => sample.cpLoss ?? []);
  const topMoveMatchRate = samples.length ? samples.filter((sample) => sample.matches).length / samples.length : 0;
  const avgCpLoss = average(cpLosses);
  const accuracy = average(samples.map((sample) => sample.accuracy));
  // Saturated winning chances inflate accuracy in already decided positions.
  // Use the same complete, competitive samples for both screening signals.
  const competitive = samples.filter((sample) => sample.competitive);
  const suspicious = competitive.length >= MIN_POSITIONS
    && competitive.filter((sample) => sample.matches).length / competitive.length >= MIN_MATCH_RATE
    && (average(competitive.map((sample) => sample.accuracy)) ?? 0) >= MIN_ACCURACY;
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
      if (!best || !actual) continue;
      const matches = result.bestLan === lan;
      const cpLoss = 'cp' in best && 'cp' in actual
        ? Math.max(0, best.cp - actual.cp)
        : null;
      const beforeWin = winChance(best);
      const accuracy = moveAccuracy(matches ? 0 : beforeWin - winChance(actual));
      samples[color].push({ matches, cpLoss, accuracy, competitive: beforeWin > 10 && beforeWin < 90 });
    }
  } catch (error) {
    return error instanceof EngineUnavailableError
      ? {...FAILED_ENGINE_REVIEW,engineUnavailable:true}
      : FAILED_ENGINE_REVIEW;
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
