import type { MessageKey } from '../i18n/messages/vi';

export type RankTier = 'unranked' | 'bronze' | 'silver' | 'gold' | 'platinum' | 'diamond' | 'master';

/** Mốc Elo thấp nhất của từng bậc, từ cao xuống thấp. */
const TIERS: readonly [RankTier, number][] = [
  ['master', 1800],
  ['diamond', 1600],
  ['platinum', 1400],
  ['gold', 1200],
  ['silver', 1000],
  ['bronze', 0],
];

/** null: chưa có điểm ở chế độ này (Weird online chưa mở). */
export function rankTier(rating: number | null): RankTier {
  if (rating === null) return 'unranked';
  return TIERS.find(([, min]) => rating >= min)![0];
}

export const RANK_LABELS: Record<RankTier, MessageKey> = {
  unranked: 'rank.unranked',
  bronze: 'rank.bronze',
  silver: 'rank.silver',
  gold: 'rank.gold',
  platinum: 'rank.platinum',
  diamond: 'rank.diamond',
  master: 'rank.master',
};
