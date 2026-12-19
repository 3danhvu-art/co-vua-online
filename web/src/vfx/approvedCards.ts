import { approvedCardLoopsA, approvedCardShotsA, prepareApprovedCardsA } from './approvedCardsA';
import { approvedCardLoopsB, approvedCardShotsB, prepareApprovedCardsB } from './approvedCardsB';
import { approvedCardLoopsSupport, approvedCardShotsSupport } from './approvedCardsSupport';

// The shared stage owns timing/layering while legacy ability/weather registries remain unchanged.
export const APPROVED_CARD_SHOTS = { ...approvedCardShotsA, ...approvedCardShotsB, ...approvedCardShotsSupport };
export const APPROVED_CARD_LOOPS = { ...approvedCardLoopsA, ...approvedCardLoopsB, ...approvedCardLoopsSupport };

export function warmApprovedCards() {
  return Promise.all([prepareApprovedCardsA(),prepareApprovedCardsB()]);
}
export function warmApprovedCard(name: string) {
  if(Object.hasOwn(approvedCardShotsA,name)||Object.hasOwn(approvedCardLoopsA,name))return prepareApprovedCardsA();
  if(Object.hasOwn(approvedCardShotsB,name)||Object.hasOwn(approvedCardLoopsB,name))return prepareApprovedCardsB();
  return undefined;
}
