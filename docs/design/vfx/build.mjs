// Bundle preview.ts into vfx.js so index.html works from a static server.
// Run from the repo root: node docs/design/vfx/build.mjs
import { fileURLToPath } from 'node:url';
import { build } from 'vite';

const here = fileURLToPath(new URL('.', import.meta.url));
await build({
  configFile: false,
  logLevel: 'warn',
  build: {
    outDir: here,
    emptyOutDir: false,
    minify: false,
    lib: { entry: `${here}preview.ts`, formats: ['es'], fileName: () => 'vfx.js' },
  },
});
