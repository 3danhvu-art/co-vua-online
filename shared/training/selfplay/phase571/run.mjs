import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gunzipSync, gzipSync } from 'node:zlib';
import { build } from 'esbuild';

const here = fileURLToPath(new URL('.', import.meta.url));
const root = resolve(here, '../../../..');
const jobs = Number(process.argv[3] ?? 4);
assert(process.argv[2] && Number.isInteger(jobs) && jobs > 0, 'run.mjs scratch-directory [jobs]');
const folder = resolve(process.argv[2]);
mkdirSync(folder, { recursive: true });
assert.equal(readdirSync(folder).length, 0, 'Use an empty directory to avoid stale game results');
const base = '6bc8276';
const pairs = gunzipSync(readFileSync(join(here, '../phase56/games.jsonl.gz'))).toString().trim().split('\n').map(s => JSON.parse(s));
assert.equal(new Set(pairs.map(p => p.rootHash)).size, 400);
const source = join(folder, 'roots.json');
writeFileSync(source, JSON.stringify(pairs.map(({ id, group, nodes, prefix }) => ({ id, group, nodes, prefix }))));
// Pin the entire opposing planner. The common rules and application of both
// plans come from this checkout, with the same seeds and node limits as 5.6.
const old = {
  name: 'bot56',
  setup(builder) {
    builder.onLoad({ filter: /shared\/src\/.*\.ts$/ }, ({ path }) => ({
      contents: execFileSync('git', ['show', base + ':' + relative(root, path)], { cwd: root, encoding: 'utf8' }),
      loader: 'ts',
    }));
  },
};
const bundle = (entry, output, config) => build({ entryPoints: [entry], outfile: join(folder, output),
  platform: 'node', bundle: true, logOverride: { 'empty-import-meta': 'silent' }, ...config });
await bundle(join(root,'shared/src/weird/bot/levels.ts'), 'baseline.cjs', { plugins: [old] });
await bundle(join(here,'../phase56/arena.ts'), 'arena.cjs', { external: ['./baseline.cjs'] });
await Promise.all(Array.from({length: jobs}, (_, i) => new Promise((ok, fail) => {
  const child = spawn(process.execPath, [join(folder,'arena.cjs'),source,folder,i,jobs], {stdio:'inherit'});
  child.on('error',fail);
  child.on('exit',code => code === 0 ? ok() : fail(Error('Shard ' + i + ' failed')));
})));
const data = pairs.map(p => {
  const pair = JSON.parse(readFileSync(join(folder,p.id+'.json'),'utf8'));
  assert.equal(pair.rootHash, p.rootHash);
  assert.equal(pair.seed, p.seed);
  assert.deepEqual(pair.games.map(g => g.current), ['w','b']);
  return JSON.stringify(pair);
}).join('\n')+'\n';
writeFileSync(join(folder,'games.jsonl.gz'), gzipSync(data));
