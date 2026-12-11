import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { join, dirname } from 'node:path';
import { createInterface } from 'node:readline';
import type { UciWorker } from '../src/bot/engine';

export const stockfish = join(dirname(createRequire(import.meta.url).resolve('stockfish/package.json')), 'bin', 'stockfish-19-lite-single.js');

export function stockfishWorker(build: 'lite' | 'full' = 'lite'): UciWorker {
  const executable = build === 'lite' ? stockfish : join(dirname(stockfish), 'stockfish-19-single.js');
  const child = spawn(process.execPath, [executable], { stdio: ['pipe', 'pipe', 'inherit'] });
  const lines = createInterface({ input: child.stdout });
  let closed = false;
  const adapter: UciWorker = {
    onmessage: null,
    onerror: null,
    postMessage: (line) => child.stdin.write(line + '\n'),
    terminate: () => { closed = true; lines.close(); child.kill(); },
  };
  lines.on('line', (data) => adapter.onmessage?.({ data }));
  child.on('error', (error) => adapter.onerror?.(error));
  child.stdin.on('error', (error) => { if (!closed) adapter.onerror?.(error); });
  child.on('exit', (code) => { if (!closed) adapter.onerror?.(code); });
  return adapter;
}
