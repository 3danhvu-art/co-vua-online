import { build } from 'esbuild';
import { execFileSync, spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';
import { gzipSync } from 'node:zlib';
import assert from 'node:assert/strict';

const here = fileURLToPath(new URL('.', import.meta.url));
const root = join(here, '../../../..');
const base = 'c69f99465caceb1cdca181770fa5722c5765a34d';
const [pairs, nodes, jobs] = process.argv.slice(2).map(Number);
assert([pairs, nodes, jobs].every(n => Number.isInteger(n) && n > 0), 'run.mjs pairs nodes jobs [output-directory]');
const dest = process.argv[5] ?? here;
const folder = mkdtempSync(join(tmpdir(), 'weird55-'));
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

async function shard(index) {
  const child = spawn(process.execPath, [join(folder, 'arena.cjs'), index, jobs, pairs, nodes], { stdio: ['ignore', 'pipe', 'inherit'] });
  let text = '';
  child.stdout.on('data', chunk => { text += chunk; });
  await new Promise((resolve, reject) => {
    child.on('error', reject);
    child.on('exit', code => code === 0 ? resolve() : reject(Error('shard ' + index + ' failed')));
  });
  return text.trim().split('\n').filter(Boolean).map(line => JSON.parse(line));
}

function stats(values) {
  values.sort((a,b) => a-b);
  const p = f => +values[Math.ceil(values.length * f) - 1].toFixed(2);
  return { count: values.length, medianMs: p(0.5), p95Ms: p(0.95) };
}
const tally = games => Object.fromEntries(['win','loss','draw','cap'].map(k => [k, games.filter(g => g.outcome === k).length]));
try {
  await bundle(join(root, 'shared/src/weird/bot/levels.ts'), 'baseline.cjs', { plugins: [old] });
  await bundle(join(here, 'arena.ts'), 'arena.cjs', { external: ['./baseline.cjs'] });
  const games = (await Promise.all(Array.from({length: jobs}, (_, i) => shard(i)))).flat()
    .sort((a,b) => a.id - b.id || a.current.localeCompare(b.current));
  assert.equal(games.length, pairs * 2);
  const paired = { better: 0, worse: 0, tied: 0, incomplete: 0 };
  for (let i = 0; i < games.length; i += 2) {
    const a = games[i], b = games[i+1];
    assert(a.id === b.id && a.current !== b.current);
    const points = { win: 1, loss: -1, draw: 0 };
    const delta = points[a.outcome] + points[b.outcome];
    paired[Number.isNaN(delta) ? 'incomplete' : delta > 0 ? 'better' : delta < 0 ? 'worse' : 'tied']++;
  }
  const timing = current => stats(games.flatMap(g => g.times[current ? g.current : (g.current === 'w' ? 'b' : 'w')]));
  const summary = { base, revision: execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim(),
    node: process.version, pairs, nodes, jobs, actions: games.reduce((n,g) => n + g.actions.length,0),
    outcomes: tally(games), paired,
    climate: Object.fromEntries(['ice','lava','disaster'].map(c => [c,tally(games.filter(g => g.climate === c))])),
    timing: { baseline: timing(false), current: timing(true) } };
  console.log(JSON.stringify(summary));
  writeFileSync(join(dest,'summary.json'),JSON.stringify(summary,null,2)+'\n');
  writeFileSync(join(dest,'games.jsonl.gz'),gzipSync(games.map(({times, ...g}) => JSON.stringify(g)).join('\n')+'\n'));
} finally {
  rmSync(folder, { recursive: true });
}
