"""Re-evaluate phase 4 positions with the current live search. Keep the old games and labels fixed."""
from collections import Counter
import argparse
import gzip
import json
from pathlib import Path
from subprocess import run
from tempfile import TemporaryDirectory
from concurrent.futures import ThreadPoolExecutor

from run import HERE, ROOT, NAME, PILOT, indexed, read, require
from report import SPLITS, paired_interval
from analyze import measure, base, more


def compare(folder):
    games = read(gzip.decompress((HERE / NAME).read_bytes()))
    previous = read(gzip.decompress(PILOT.read_bytes()))
    seen = {p['hash'] for game in previous for p in game['probes']}
    rows, attempts, control = [], [], Counter()
    for game, result in zip(games, indexed(folder.glob('b*.jsonl')), strict=True):
        require(game['id'] == result['id'], 'Game mismatch')
        for old, new in zip(game['attempts'], result['attempts'], strict=True):
            require(old['ply'] == new['ply'], 'Retry mismatch')
            attempts.append((old, new))
        if result['sample']:
            control[result['sample']['reason']] += 1
        p = game['probe']
        if p and p['hash'] not in seen:
            seen.add(p['hash'])
            rows.append(dict(p, seed=game['seed'], split=game['split'], more=result['bar']))
    scores = {}
    for split in (*SPLITS, 'all'):
        sample = [r for r in rows if split == 'all' or r['split'] == split]
        scores[split] = dict(positions=len(sample), reference=sum(r['deep']['depth'] == 3 for r in sample),
                             before=measure(sample, base), after=measure(sample, more),
                             bar_delta_ci95=paired_interval(sample))
    retries = {}
    for name, subset in [('all', attempts),
                         ('boom', [(a, b) for a, b in attempts if a['small']['reason'] == 'effect']),
                         ('weather_budget', [(a, b) for a, b in attempts
                                             if a['small']['reason'] == 'budget' and b['upcoming']])]:
        retries[name] = {mode: {label: Counter(row[i][mode]['reason'] for row in subset)
                                for i, label in enumerate(('before', 'after'))} for mode in ('small', 'hint')}
    return dict(scores=scores, retries=retries, other_small=control)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--jobs', type=int, choices=range(1, 33), default=4)
    jobs = parser.parse_args().jobs
    with TemporaryDirectory() as tmp:
        folder = Path(tmp)
        bundle = folder / 'benchmark.cjs'
        run([ROOT / 'node_modules/.bin/esbuild', HERE / 'benchmark41.ts', '--bundle', '--platform=node',
             f'--outfile={bundle}'], check=True)

        def shard(i):
            with (folder / f'b{i}.jsonl').open('w') as out:
                run(['node', bundle, HERE / NAME, str(i), str(jobs)], stdout=out, check=True)

        with ThreadPoolExecutor(max_workers=jobs) as pool:
            list(pool.map(shard, range(jobs)))
        print(json.dumps(compare(folder), sort_keys=True, indent=2))


if __name__ == '__main__':
    main()
