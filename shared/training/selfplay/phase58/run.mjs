import { execFileSync, spawn } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import assert from 'node:assert/strict';

const here = fileURLToPath(new URL('.', import.meta.url));
const root = resolve(here, '../../../..');
const jobs = Number(process.argv[3] ?? 4);
assert(process.argv[2] && Number.isInteger(jobs) && jobs > 0, 'run.mjs scratch-directory [jobs]');
const folder = resolve(process.argv[2]);
mkdirSync(folder, { recursive: true });
const phase = process.argv[4] ?? '58';
const base = { '58':'89f69b6', '581':'055dd89', '59':'b5c8fac', '591':'d2f8042592b728ad130084a854db28d57c04fcb1' }[phase];
assert(base && typeof base === 'string', 'Expected phase 58, 581, 59 or 591');
const old = {
  name: 'reference-engine',
  setup(builder) {
    builder.onLoad({ filter: /shared\/src\/.*\.ts$/ }, ({ path }) => ({
      contents: execFileSync('git', ['show', base + ':' + relative(root, path)], { cwd: root, encoding: 'utf8' }),
      loader: 'ts',
    }));
  },
};
const bundle = (entry, output, config) => build({ entryPoints: [entry], outfile: join(folder, output),
  platform: 'node', bundle: true, logOverride: { 'empty-import-meta': 'silent' }, ...config });
await bundle(join(root,'shared/src/weird/engine.ts'), 'baseline.cjs', { plugins: [old] });
await bundle(join(here, '../phase' + phase, 'audit.ts'), 'audit.cjs', { external: ['./baseline.cjs'] });
await Promise.all(Array.from({length: jobs}, (_, i) => new Promise((ok, fail) => {
  const child = spawn(process.execPath, [join(folder,'audit.cjs'),join(here,'../phase571/games.jsonl.gz'),folder,i,jobs], {stdio:'inherit'});
  child.on('error',fail);
  child.on('exit',code => code === 0 ? ok() : fail(Error('Shard ' + i + ' failed')));
})));
const rows = Array.from({length:jobs},(_,i) => readFileSync(join(folder,i+'.jsonl'),'utf8'))
  .join('').trim().split('\n').map(line => JSON.parse(line)).sort((a,b) => a.id-b.id);
assert.equal(new Set(rows.map(r => r.id)).size,400);
writeFileSync(join(folder,'samples.jsonl'),rows.map(r=>JSON.stringify(r)).join('\n')+'\n');
