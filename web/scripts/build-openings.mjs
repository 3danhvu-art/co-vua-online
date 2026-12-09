// Dựng public/openings.json từ lichess-org/chess-openings (CC0). Chạy: node scripts/build-openings.mjs
// Cảnh báo: script này TẢI file từ mạng.
import { Chess } from 'chess.js';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const BASE = 'https://raw.githubusercontent.com/lichess-org/chess-openings/master/';
const out = join(dirname(fileURLToPath(import.meta.url)), '..', 'public');
const key = (fen) => fen.split(' ').slice(0, 4).join(' ');

const lines = [];
for (const letter of ['a', 'b', 'c', 'd', 'e']) {
  const res = await fetch(`${BASE}${letter}.tsv`);
  if (!res.ok) throw new Error(`${letter}.tsv: ${res.status}`);
  const [header, ...rows] = (await res.text()).split(/\r?\n/).filter((line) => line.trim());
  const cols = header.split('\t');
  const [ecoAt, nameAt, pgnAt] = ['eco', 'name', 'pgn'].map((name) => cols.indexOf(name));
  for (const row of rows) {
    const cells = row.split('\t');
    const chess = new Chess();
    try {
      chess.loadPgn(cells[pgnAt]);
    } catch {
      continue;
    }
    lines.push({ eco: cells[ecoAt], name: cells[nameAt], sans: chess.history() });
  }
}

// Ghi cả các thế trung gian của mỗi đường. Xử lý đường ngắn trước (sort ổn định) nên
// "ai trước được trước" cho mỗi thế tên của đường ngắn nhất đi qua nó; thế là điểm cuối
// của một đường luôn được ghi trước mọi đường dài hơn đi qua nó.
lines.sort((x, y) => x.sans.length - y.sans.length);
const book = {};
for (const { eco, name, sans } of lines) {
  const chess = new Chess();
  for (const san of sans) {
    chess.move(san);
    const k = key(chess.fen());
    if (!(k in book)) book[k] = [eco, name];
  }
}

const count = Object.keys(book).length;
if (count <= 3000) throw new Error(`Chỉ có ${count} khoá`);
const italian = new Chess();
for (const san of ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4']) italian.move(san);
if (!book[key(italian.fen())]?.[1].includes('Italian')) throw new Error('Thiếu Italian Game');

mkdirSync(out, { recursive: true });
writeFileSync(join(out, 'openings.json'), JSON.stringify(book));
writeFileSync(
  join(out, 'openings-LICENSE.txt'),
  `Opening names and ECO codes: lichess-org/chess-openings (${BASE}), released under CC0 1.0.\nDownloaded: ${new Date().toISOString().slice(0, 10)}\n`,
);
console.log(`Wrote ${count} openings`);
