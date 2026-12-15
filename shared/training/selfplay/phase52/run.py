"""Regenerate the pairs, replay the v2 corpus through both versions and audit review labels."""
import argparse
import gzip
import json
from concurrent.futures import ThreadPoolExecutor
from hashlib import sha256
from pathlib import Path
from shutil import copyfile
from subprocess import run
from tempfile import TemporaryDirectory

from report import CORPUS, HERE, report

ROOT = HERE.parents[3]
BASE = 'c69f99465caceb1cdca181770fa5722c5765a34d'


def build(entry, output):
    run([ROOT / 'node_modules/.bin/esbuild', entry, '--bundle', '--platform=node',
         '--outfile=' + str(output)], cwd=ROOT, check=True)


def experiment(folder, jobs):
    archive = run(['git', 'archive', BASE, 'shared/src', 'shared/training/selfplay/kits.ts',
                   'shared/training/selfplay/phase51/games.ts', 'shared/training/selfplay/phase51/generate.ts'],
                  cwd=ROOT, check=True, stdout=-1)
    run(['tar', '-xf', '-', '-C', folder], check=True, input=archive.stdout)
    old = folder / HERE.relative_to(ROOT)
    old.mkdir()
    copyfile(HERE / 'sample.ts', old / 'sample.ts')
    build(old / 'sample.ts', folder / 'row.cjs')
    build(HERE / 'sample.ts', folder / 'new.cjs')
    build(old.parent / 'phase51/generate.ts', folder / 'extra.cjs')
    build(CORPUS / 'probe.ts', folder / 'probe.cjs')

    def batch(name, args):
        def shard(i):
            cmd = ['node', '--v8-pool-size=1', folder / (name + '.cjs'), *args(i, jobs)]
            with (folder / (name + str(i))).open('wb') as stream:
                run(list(map(str, cmd)), stdout=stream, cwd=ROOT, check=True)
        with ThreadPoolExecutor(jobs) as pool:
            list(pool.map(shard, range(jobs)))

    # The first holdout exposed sensitivity to the ghost penalty. Keep a second,
    # untouched set of seeds, with the original rollout policy and frozen rules.
    batch('extra', lambda i, n: [5000 + i, 5400, n])
    extra = [json.loads(line) for i in range(jobs) for line in (folder / f'extra{i}').read_bytes().splitlines()]
    assert sorted(g['id'] for g in extra) == list(range(5000, 5400))
    assert len({g['seed'] for g in extra}) == 200
    assert all(g['reason'] != 'blocked' and g['seed'] >= 10600000 for g in extra)
    source = CORPUS / 'games.jsonl.gz'
    combined = folder / 'combined.jsonl.gz'
    original = gzip.decompress(source.read_bytes())
    hashes = json.loads((CORPUS / 'summary.json').read_text())['sha256']
    assert sha256(original).hexdigest() == hashes['games']
    assert sha256(gzip.decompress((CORPUS / 'probes.jsonl.gz').read_bytes())).hexdigest() == hashes['probes']
    with gzip.open(combined, 'wb', compresslevel=1) as stream:
        stream.write(original)
        for g in sorted(extra, key=lambda game: game['id']):
            stream.write(json.dumps(g, separators=(',', ':')).encode() + b'\n')
    for name in ['row', 'new']:
        batch(name, lambda i, n: [combined, i, n])
    with gzip.open(CORPUS / 'probes.jsonl.gz') as stream:
        plan = [{key: row[key] for key in ('id', 'i', 'kind')} for row in map(json.loads, stream)]
    path = folder / 'plan.json'
    path.write_text(json.dumps(plan))
    with (folder / 'targets.csv').open('wb') as stream:
        run(['node', folder / 'new.cjs', source, '0', '1', path], cwd=ROOT, stdout=stream, check=True)
    batch('probe', lambda i, n: [source, path, i, n])


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--jobs', type=int, default=4)
    parser.add_argument('--save', type=Path, help='Write measurements to a new directory instead of verifying.')
    args = parser.parse_args()
    if args.jobs < 1:
        parser.error('jobs must be positive')
    with TemporaryDirectory() as temp:
        folder = args.save or Path(temp)
        if args.save:
            folder.mkdir(parents=True, exist_ok=False)
        experiment(folder.resolve(), args.jobs)
        result = report(folder)
        if not args.save:
            assert result == json.loads((HERE / 'summary.json').read_text())
        print(json.dumps(result, indent=2, sort_keys=True))
