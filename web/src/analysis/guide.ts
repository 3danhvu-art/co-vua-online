import type { MessageKey } from '../i18n/messages/vi';
import { classify } from './classify';
import { moveFacts } from './facts';
import { type Eval, type MoveKind, toWhite } from './judge';
import { playLine } from './material';
import { type Book, bookKey } from './openings';

const ARROW_COLORS = {
  good: 'var(--guide-good)',
  excellent: 'var(--guide-excellent)',
  best: 'var(--guide-best)',
  great: 'var(--guide-great)',
  brilliant: 'var(--guide-brilliant)',
} as const;

export type GuideKind = keyof typeof ARROW_COLORS;
export type BoardArrow = {
  startSquare: string;
  endSquare: string;
  color: string;
  kind?: GuideKind;
  id?: string;
  rank?: number;
};

export function suggestedMoves(fen: string, evaluation: Eval, book: Book | null) {
  const seen = new Set<string>();
  return evaluation.lines.flatMap((line, index) => {
    const lan = line.moves[0];
    if (!lan || seen.has(lan)) return [];
    const next = playLine(fen, [lan]);
    if (!next.san.length) return [];
    seen.add(lan);
    const nextFen = next.chess.fen();
    const score = toWhite(line.score, next.chess.turn() === 'w' ? 'b' : 'w');
    const after = { score, lines: [{ score: toWhite(line.score, 'b'), moves: line.moves.slice(1) }], best: line.moves[1] ?? null };
    const kind = classify(moveFacts(fen, lan, evaluation, after, book?.has(bookKey(nextFen)) ?? false));
    const arrow: BoardArrow | undefined = Object.hasOwn(ARROW_COLORS, kind) ? {
      startSquare: lan.slice(0, 2), endSquare: lan.slice(2, 4),
      id: lan, rank: index + 1,
      color: ARROW_COLORS[kind as GuideKind], kind: kind as GuideKind,
    } : undefined;
    return [{ lan, kind, score, san: playLine(fen, line.moves, 6).san.join(' '), arrow }];
  });
}

export const MOVE_VOICE: Record<MoveKind, MessageKey> = {
  book: "moveVoice.book",
  good: "moveVoice.good",
  excellent: "moveVoice.excellent",
  best: "moveVoice.best",
  great: "moveVoice.great",
  brilliant: "moveVoice.brilliant",
  inaccuracy: "moveVoice.inaccuracy",
  mistake: "moveVoice.mistake",
  blunder: "moveVoice.blunder",
  miss: "moveVoice.miss",
};
