import type { MessageKey } from '../i18n/messages/vi';
import { classify } from './classify';
import { moveFacts } from './facts';
import { finalEval, type Eval, type MoveKind, toWhite } from './judge';
import { BASIC_ANALYSIS } from './settings';
import { playLine } from './material';
import { type Book, bookInfo, bookKey } from './openings';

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

export function suggestedMoves(
  fen: string, evaluation: Eval, book: Book | null, previousFen?: string,
  provisional = evaluation.depth !== undefined && evaluation.depth < BASIC_ANALYSIS.depth,
) {
  const seen = new Set<string>();
  return evaluation.lines.flatMap((line, index) => {
    const lan = line.moves[0];
    if (!lan || seen.has(lan)) return [];
    const next = playLine(fen, [lan]);
    if (!next.san.length) return [];
    seen.add(lan);
    const nextFen = next.chess.fen();
    const after = finalEval([], nextFen) ?? {
      score: toWhite(line.score, next.chess.turn() === 'w' ? 'b' : 'w'),
      lines: [{ score: toWhite(line.score, 'b'), moves: line.moves.slice(1) }],
      best: line.moves[1] ?? null,
    };
    // Partial or preview-depth PVs can be explored without a score-based grade.
    const mate = next.san[0].endsWith('#');
    const inBook = book?.has(bookKey(nextFen)) && bookInfo(book, [next.san[0]], fen).plies === 1;
    const kind = mate ? 'best' : inBook ? 'book' : provisional ? null : classify(moveFacts(fen, lan, evaluation, after, false, previousFen));
    const guide = kind && Object.hasOwn(ARROW_COLORS, kind) ? kind as GuideKind : undefined;
    const arrow: BoardArrow | undefined = !kind || guide ? {
      startSquare: lan.slice(0, 2), endSquare: lan.slice(2, 4),
      id: lan, rank: index + 1, kind: guide,
      color: guide ? ARROW_COLORS[guide] : 'var(--promo-ink-2)',
    } : undefined;
    return [{ lan, kind, score: after.score, san: playLine(fen, line.moves, 6).san.join(' '), arrow }];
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
