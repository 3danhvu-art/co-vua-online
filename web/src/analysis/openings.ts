import { Chess } from 'chess.js';

export type Opening = { eco: string; name: string };
/** Khoá là 4 trường đầu của FEN (bỏ số nước đi). */
export type Book = Map<string, Opening>;

export const bookKey = (fen: string): string => fen.split(' ').slice(0, 4).join(' ');

/** Some book entries append move notation to the opening name. Omit it in narration. */
export function openingNarrationName(name: string): string {
  return name.replace(/[:,]\s*(?:(?:with|early)\s+(?:\.+\s*)?|(?:\d+\s*)?\.+\s*)[KQRBN]?[a-h]?[1-8]?x?[a-h][1-8].*$/i, '');
}

let cached: Promise<Book> | null = null;

/** Tải sách khai cuộc một lần cho cả phiên; lỗi (kể cả 404) thì từ chối và lần sau thử lại. */
export function loadBook(): Promise<Book> {
  cached ??= (async () => {
    const res = await fetch(`${import.meta.env.BASE_URL}openings.json`);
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
  let plies = 0;
  let opening: Opening | null = null;
  for (const san of moves) {
    chess.move(san);
    const entry = book.get(bookKey(chess.fen()));
    if (!entry) break;
    plies++;
    opening = entry;
  }
  return { plies, opening };
}
