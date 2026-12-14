import { Chess, DEFAULT_POSITION } from 'chess.js';

export type Opening = { eco: string; name: string };
/** Khoá là 4 trường đầu của FEN (bỏ số nước đi). */
export type Book = Map<string, Opening>;

export const bookKey = (fen: string): string => fen.split(' ').slice(0, 4).join(' ');
const MAX_BOOK_PLIES = 20; // 10 nước mỗi bên, kể cả phần đã đi trước FEN nhập vào.

/** Some book entries append move notation to the opening name. Omit it in narration. */
export function openingNarrationName(name: string): string {
  return name.replace(/[:,]\s*(?:(?:with|early)\s+(?:\.+\s*)?|(?:\d+\s*)?\.+\s*)[KQRBN]?[a-h]?[1-8]?x?[a-h][1-8].*$/i, '');
}

let cached: Promise<Book> | null = null;

/** Tải sách khai cuộc một lần cho cả phiên; lỗi (kể cả 404) thì từ chối và lần sau thử lại. */
export function loadBook(): Promise<Book> {
  cached ??= (async () => {
    // The judge waits for this lookup, but a stalled download must not block review.
    const res = await fetch(`${import.meta.env.BASE_URL}openings.json`, { signal: AbortSignal.timeout(5000) });
    if (!res.ok) throw new Error(`openings.json: ${res.status}`);
    const data = (await res.json()) as Record<string, [string, string]>;
    return new Map(Object.entries(data).map(([key, [eco, name]]) => [key, { eco, name }]));
  })();
  cached.catch(() => (cached = null));
  return cached;
}

/** `plies`: số nước liên tiếp từ đầu ván mà thế vẫn có trong sách; `opening`: mục của nước cuối trong số đó. */
export function bookInfo(book: Book, moves: readonly string[], fen?: string): { plies: number; opening: Opening | null } {
  const chess = new Chess(fen);
  const offset = (chess.moveNumber() - 1) * 2 + Number(chess.turn() === 'b');
  const start = bookKey(chess.fen());
  if (start !== bookKey(DEFAULT_POSITION) && !book.has(start)) return { plies: 0, opening: null };
  let plies = 0;
  let opening: Opening | null = null;
  for (const san of moves) {
    if (offset + plies >= MAX_BOOK_PLIES) break;
    chess.move(san);
    const entry = book.get(bookKey(chess.fen()));
    if (!entry) break;
    plies++;
    opening = entry;
  }
  return { plies, opening };
}
