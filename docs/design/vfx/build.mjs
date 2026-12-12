// Bundle preview.ts into one self-contained index.html (script and piece images inlined),
// so the page works when opened straight from disk (file://).
// Run from the repo root: node docs/design/vfx/build.mjs
import { readFileSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';

const here = fileURLToPath(new URL('.', import.meta.url));
const root = fileURLToPath(new URL('../../../', import.meta.url));
const tmp = `${here}.build/`;
const pieces = Object.fromEntries(
  ['wp', 'wn', 'wb', 'wr', 'wq', 'wk', 'bp', 'bn', 'bb', 'br', 'bq', 'bk'].map((c) => [
    c,
    `data:image/png;base64,${readFileSync(`${root}web/public/art/pieces/${c}.png`).toString('base64')}`,
  ]),
);
await build({
  configFile: false,
  logLevel: 'warn',
  define: { PIECE_SRC: JSON.stringify(pieces) },
  build: {
    outDir: tmp,
    emptyOutDir: true,
    minify: true,
    lib: { entry: `${here}preview.ts`, formats: ['iife'], name: 'vfxPreview', fileName: () => 'vfx.js' },
  },
});
const js = readFileSync(`${tmp}vfx.js`, 'utf8').replaceAll('</script', '<\\/script');
const page = readFileSync(`${here}page.html`, 'utf8').replace('<!-- SCRIPT -->', `<script>${js}</script>`);
writeFileSync(`${here}index.html`, page);
rmSync(tmp, { recursive: true, force: true });
