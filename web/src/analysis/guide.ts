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
export type BoardArrow = { startSquare: string; endSquare: string; color: string; kind?: GuideKind };

export function suggestedMoves(fen: string, evaluation: Eval, book: Book | null) {
  return evaluation.lines.flatMap((line) => {
    const lan = line.moves[0];
    if (!lan) return [];
    const next = playLine(fen, [lan]);
    if (!next.san.length) return [];
    const nextFen = next.chess.fen();
    const score = toWhite(line.score, next.chess.turn() === 'w' ? 'b' : 'w');
    const after = { score, lines: [{ score: toWhite(line.score, 'b'), moves: line.moves.slice(1) }], best: line.moves[1] ?? null };
    const kind = classify(moveFacts(fen, lan, evaluation, after, book?.has(bookKey(nextFen)) ?? false));
    const arrow: BoardArrow | undefined = Object.hasOwn(ARROW_COLORS, kind) ? {
      startSquare: lan.slice(0, 2), endSquare: lan.slice(2, 4),
      color: ARROW_COLORS[kind as GuideKind], kind: kind as GuideKind,
    } : undefined;
    return [{ lan, kind, score, san: playLine(fen, line.moves, 6).san.join(' '), arrow }];
  });
}

export const MOVE_VOICE: Record<MoveKind, string> = {
  book: 'Một bước quen thuộc. Hãy xem quân nào cần được phát triển tiếp.',
  good: 'Nước đi này giữ được thế cờ. Bạn có thể tiếp tục với kế hoạch đang xây dựng.',
  excellent: 'Bạn đã tìm được một phương án rất chắc. Hãy nhìn phản ứng mạnh nhất của bên kia.',
  best: 'Đúng thời điểm. Đây là cách tận dụng thế cờ hiệu quả nhất.',
  great: 'Một lựa chọn quan trọng. Các phương án khác khó giữ được cùng lợi thế.',
  brilliant: 'Một cú hi sinh có tính toán. Hãy xem thế cờ thay đổi ra sao nếu đối thủ nhận quân.',
  inaccuracy: 'Thế cờ vẫn chơi được. Thử so với phương án được gợi ý để xem mình đã nhường gì.',
  mistake: 'Nước này làm thế cờ khó hơn. Quay lại một bước và xem đối thủ có thể đáp thế nào.',
  blunder: 'Lợi thế vừa đổi đáng kể. Hãy kiểm tra các nước chiếu và bắt quân trước khi thử lại.',
  miss: 'Có một cơ hội mạnh hơn ở thế vừa rồi. Lùi một bước để tìm đòn đó.',
};
