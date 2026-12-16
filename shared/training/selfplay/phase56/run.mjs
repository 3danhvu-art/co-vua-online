import { build } from 'esbuild';
import { execFileSync, spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { mkdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import assert from 'node:assert/strict';

const here = fileURLToPath(new URL('.', import.meta.url));
const root = join(here, '../../../..');
const base = 'c69f99465caceb1cdca181770fa5722c5765a34d';
const [source, folder, n, mode = 'arena'] = process.argv.slice(2);
const jobs = Number(n);
assert(['arena','probe'].includes(mode) && source && folder && Number.isInteger(jobs) && jobs > 0);
mkdirSync(folder, { recursive: true });
const old = {
  name: 'phase51-evaluation',
  setup(builder) {
    builder.onLoad({ filter: /weird\/(evaluate|factors|tactics|weather\/forecast)\.ts$/ }, ({ path }) => ({
      contents: execFileSync('git', ['show', base + ':' + relative(root, path)], { cwd: root, encoding: 'utf8' }),
      loader: 'ts',
    }));
  },
};
const bundle = (entry, output, config) => build({ entryPoints: [entry], outfile: join(folder, output),
  platform: 'node', bundle: true, logOverride: { 'empty-import-meta': 'silent' }, ...config });

await bundle(join(root, 'shared/src/weird/bot/levels.ts'), 'baseline.cjs', { plugins: [old] });
await bundle(join(here, mode + '.ts'), mode + '.cjs', { external: ['./baseline.cjs'] });
await Promise.all(Array.from({length: jobs}, (_, i) => new Promise((resolve,reject) => {
  const child = spawn(process.execPath, [join(folder, mode + '.cjs'),source,folder,i,jobs], { stdio: 'inherit' });
  child.on('error',reject);
  child.on('exit',code => code === 0 ? resolve() : reject(Error('Shard ' + i + ' failed')));
})));
