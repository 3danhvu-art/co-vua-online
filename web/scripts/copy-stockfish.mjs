// Chép Stockfish (GPL-3.0) vào public/ để trình duyệt tải làm Web Worker.
import { copyFileSync, mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const source = dirname(createRequire(import.meta.url).resolve('stockfish/package.json'));
const target = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'stockfish');
mkdirSync(target, { recursive: true });
copyFileSync(join(source, 'bin', 'stockfish-19-lite-single.js'), join(target, 'stockfish.js'));
copyFileSync(join(source, 'bin', 'stockfish-19-lite-single.wasm'), join(target, 'stockfish.wasm'));
copyFileSync(join(source, 'Copying.txt'), join(target, 'Copying.txt'));
