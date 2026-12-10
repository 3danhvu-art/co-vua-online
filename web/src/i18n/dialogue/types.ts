import type { CheckKind } from '../../analysis/facts';
import type { MoveKind } from '../../analysis/judge';

type FiveLines = readonly [string, string, string, string, string];
type SixLines = readonly [...FiveLines, string];
type ThreeLines = readonly [string, string, string];

export type OpeningFamily = 'sicilian' | 'french' | 'caroKann' | 'spanish' | 'italian' | 'queensGambit';

export type DialogueCatalog = Record<Exclude<MoveKind, 'book'> | 'quiet', FiveLines>
  & Record<CheckKind, ThreeLines>
  & { opening: SixLines; openingIdeas: Record<OpeningFamily, string> };
