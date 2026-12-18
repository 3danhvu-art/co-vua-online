import { cpSync, existsSync, mkdirSync, renameSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const web = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const out = resolve(web, process.argv[2] === 'public' ? 'dist/beta-khach' : 'dist-beta-guest');
renameSync(resolve(out, 'beta-guest.html'), resolve(out, 'index.html'));
for (const name of [
  'art/pieces', 'art/board', 'art/icons/pixel', 'art/icons/default',
  'audio/sfx/chess-default', 'audio/sfx/chess-electronic', 'ui/fonts',
  'openings.json', 'openings-LICENSE.txt', 'stockfish',
]) {
  const src = resolve(web, 'public', name);
  if (!existsSync(src)) throw new Error(`Missing Beta asset ${name}`);
  const dest = resolve(out, name);
  mkdirSync(dirname(dest), { recursive:true });
  cpSync(src, dest, {recursive:true});
}
const base = execFileSync('git',['rev-parse','HEAD'],{cwd:web,encoding:'utf8'}).trim();
writeFileSync(resolve(out,'beta-build.json'), JSON.stringify({app:'WeirdChess',scope:'guest-classic',release:'0.1',source:base})+'\n');
if (process.argv[2] !== 'public') writeFileSync(resolve(out,'_headers'), `/*
  X-Robots-Tag: noindex, nofollow
  X-Content-Type-Options: nosniff
  Referrer-Policy: no-referrer
  Content-Security-Policy: default-src 'none'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; media-src 'self'; connect-src 'self'; worker-src 'self'; base-uri 'none'; form-action 'none'; object-src 'none'; frame-ancestors 'none'
`);
