import { Chess } from 'chess.js';
import { type Book, bookKey } from '../analysis/openings';
import type { EngineMove, LevelSettings } from './engine';

/**
 * Tìm một nước đi hợp lệ có trong sách khai cuộc `book` cho thế cờ hiện tại.
 * Chỉ áp dụng khi:
 * - Bot có Elo >= 1000 (các mức dưới 1000 chọn nước theo trọng số MultiPV để giữ sai số tự nhiên)
 * - Ván đang ở trong số nửa nước sách khai cuộc của mức (`level.bookPlies`, mặc định 6)
 * - Đang xuất phát từ bàn cờ tiêu chuẩn (không dùng FEN tùy chỉnh)
 */
export function pickBookMove(
  moves: readonly string[],
  book: Book | null,
  level: LevelSettings,
  random: () => number = Math.random,
): EngineMove | null {
  const maxBookPlies = level.bookPlies ?? 6;
  if (!book || book.size === 0 || level.elo < 1000 || moves.length >= maxBookPlies) return null;

  const chess = new Chess();
  for (const san of moves) chess.move(san);

  const candidates = chess.moves({ verbose: true }).filter((m) => {
    const probe = new Chess(chess.fen());
    probe.move(m);
    return book.has(bookKey(probe.fen()));
  });

  if (candidates.length === 0) return null;
  const chosen = candidates[Math.floor(random() * candidates.length)];
  return {
    from: chosen.from,
    to: chosen.to,
    promotion: chosen.promotion as EngineMove['promotion'],
  };
}
