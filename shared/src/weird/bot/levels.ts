import { MATE } from '../engine';
import { stateFromHintSnapshot, type WeirdHintSnapshot } from '../view';
import { evaluateWeirdBot } from './evaluate';
import { searchWeirdBot, type Candidate } from './search';

export type BotLevel = 'easy' | 'medium' | 'hard';

export const LEVELS: Record<BotLevel, { ms: number; maxDepth?: number; window: number }> = {
  easy: { ms: 300, maxDepth: 1, window: 150 },
  medium: { ms: 1000, maxDepth: 2, window: 40 },
  hard: { ms: 2500, window: 0 },
};

const EASY_FAR = 400;
const EASY_FAR_CHANCE = 0.25;

const pickFrom = <T>(list: readonly T[], random: () => number): T =>
  list[Math.min(list.length - 1, Math.floor(random() * list.length))];

/**
 * Sắp lại ứng viên: nước được chọn đứng đầu, phần còn lại theo điểm giảm dần.
 * Không chọn nước thua ngay khi còn nước khác.
 */
export function pickCandidate(candidates: Candidate[], level: BotLevel, random: () => number): Candidate[] {
  const sorted = [...candidates].sort((a, b) => b.score - a.score);
  if (sorted.length === 0) return sorted;
  const safe = sorted.filter(({ score }) => score > -MATE / 2);
  const pool = safe.length > 0 ? safe : sorted;
  const best = pool[0].score;
  const { window } = LEVELS[level];
  const near = pool.filter(({ score }) => best - score <= window);
  let chosen: Candidate;
  if (level === 'hard' || near.length === 0) chosen = pool[0];
  else {
    const far = level === 'easy' ? pool.filter(({ score }) => best - score > window && best - score <= EASY_FAR) : [];
    chosen = far.length > 0 && random() < EASY_FAR_CHANCE ? pickFrom(far, random) : pickFrom(near, random);
  }
  return [chosen, ...sorted.filter((candidate) => candidate !== chosen)];
}

/** Chạy tìm kiếm theo mức rồi sắp thứ tự thử nước. Chỉ dùng thông tin công khai trong snapshot. */
export function chooseBotMove(
  snapshot: WeirdHintSnapshot,
  level: BotLevel,
  random: () => number = Math.random,
  now: () => number = Date.now,
): Candidate[] {
  const { ms, maxDepth } = LEVELS[level];
  const { candidates } = searchWeirdBot(stateFromHintSnapshot(snapshot), {
    maxDepth,
    deadline: now() + ms,
    now,
    evaluate: evaluateWeirdBot,
    // Khó chỉ theo giờ: phần vòng dở đã tìm xong vẫn có ích.
    keepPartial: level === 'hard',
  });
  return pickCandidate(candidates, level, random);
}
