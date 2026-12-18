import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const vite = join(dirname(require.resolve('vite/package.json')), 'bin', 'vite.js');
const web = fileURLToPath(new URL('../', import.meta.url));
// The normal app is built first with its own config. Don't inherit its endpoints.
const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => !key.startsWith('VITE_')));
for (const args of [
  [vite, 'build', '--config', 'vite.beta.config.ts', '--base=/beta-khach/', '--outDir', 'dist/beta-khach'],
  ['scripts/package-guest-beta.mjs', 'public'],
]) execFileSync(process.execPath, args, {cwd:web, env, stdio:'inherit'});
