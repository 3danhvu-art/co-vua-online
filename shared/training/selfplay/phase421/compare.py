"""Reproduce the 4.2.1 comparison from frozen histories, never changing the application."""
from concurrent.futures import ThreadPoolExecutor
from hashlib import sha256
from pathlib import Path
from subprocess import run
from tempfile import TemporaryDirectory
import argparse
import gzip
import json
import sys

HERE = Path(__file__).resolve().parent
LAB = HERE.parent / 'phase42'
sys.path.insert(0, str(LAB))
from experiment import PREVIOUS, ROOT, build, pack
from measurement import SPLITS, base, measure, more, paired_interval, read, require


def compare(rows):
    refs = [r for r in rows if r['deep']['depth'] == 3]
    def disputed(key):
        return [r['id'] for r in refs if abs(r[key]['score']) >= 50000
                and r[key]['score'] * r['deep']['score'] < 50000 ** 2]
    return dict(positions=len(rows), reference=len(refs), before=measure(rows, base),
                after=measure(rows, more), interval=paired_interval(rows),
                extra_budget=sum(r['more']['nodes'] > 2048 for r in rows),
                disputed_before=disputed('base'), disputed_after=disputed('more'))


def output(folder):
    hashes = {}
    def load(name, ids):
        path = folder / (name + '.jsonl.gz')
        hashes[name] = sha256(gzip.decompress(path.read_bytes())).hexdigest()
        rows = read(path)
        require([r['id'] for r in rows] == ids, 'Missing or duplicate records in ' + name)
        return rows

    games = read(PREVIOUS)
    old = read(LAB / 'benchmark.jsonl.gz')
    data = load('benchmark', [g['id'] for g in games if g['probe']])
    seen = {p['hash'] for g in read(HERE.parent / 'phase4.jsonl.gz') for p in g['probes']}
    rows = []
    for before, after in zip(old, data, strict=True):
        g = games[after['id']]
        require(before['id'] == g['id'], 'Baseline order changed')
        p = g['probe']
        if p['hash'] in seen:
            continue
        seen.add(p['hash'])
        rows.append(dict(id=g['id'], seed=g['seed'], split=g['split'], deep=p['deep'],
                         base=before['more'], more=after))
    legacy = {s: compare([r for r in rows if s == 'all' or r['split'] == s]) for s in (*SPLITS, 'all')}
    checked = read(LAB / 'verification.jsonl.gz')
    missed = [r for r in rows if abs(r['deep']['score']) >= 50000 and r['deep']['depth'] == 3
              and abs(r['base']['score']) < 50000]
    require(len(checked) == len(missed) == 16, 'Baseline changed')
    for v, r in zip(checked, missed):
        require(v['id'] == r['id'] and v['reference'] == v['best']['score'] == r['more']['score'],
                'Unconfirmed result in game ' + str(v['id']))

    games = read(LAB / 'games.jsonl.gz')
    cards = load('cards', [g['id'] for g in games if g['group'] == 'cards'])
    resumed = []
    for c in cards:
        blocked = games[c['id']]['reason'] == 'blocked'
        require(blocked == c['blocked'] and c['same'] != blocked, 'Unexpected replay difference')
        if blocked:
            require(c['allowed'] and c['resumed']['added'] > 0 and c['resumed']['reason'] != 'blocked',
                    'Could not resume game ' + str(c['id']))
            resumed.append(c)
    require(len(cards) == 1000 and len(resumed) == 5, 'Card sample changed')

    points = [r['point'] for r in read(LAB / 'probes.jsonl.gz')]
    panel = load('panel', [g['id'] for g in games if g['split'] == 'test' and points[g['id']]])
    misses = [r for r in panel if r['deep']['depth'] == 3 and abs(r['deep']['score']) >= 50000
              and r['deep']['score'] * r['more']['score'] < 50000 ** 2]
    audit = load('audit', [r['id'] for r in misses])
    for a, m in zip(audit, misses):
        require(a['ply'] == points[a['id']]['ply'] and a['best']['score'] == m['deep']['score'],
                'Bot disagrees in game ' + str(a['id']))
    sample = []
    unique = set()
    for item in panel:
        i = item['id']
        p = points[i]
        if p['hash'] in unique:
            continue
        unique.add(p['hash'])
        sample.append(dict(item, seed=games[i]['seed'], base=p['adaptive']))
    require(all(0 < r['more']['nodes'] <= 3072 for r in rows + sample), 'Budget exceeded')
    report = dict(legacy=legacy, test42=compare(sample), confirmed=len(checked), audit=audit,
                  cards=dict(unchanged=len(cards)-len(resumed), resumed=resumed), sha256=hashes)
    return json.dumps(report, indent=2, sort_keys=True) + '\n'


def generate(folder, jobs):
    folder.mkdir(parents=True, exist_ok=False)
    with TemporaryDirectory() as tmp:
        work = Path(tmp)
        def task(name, entry, *inputs):
            bundle = work / (name + '.cjs')
            if entry:
                build(entry, bundle)
            else:
                run([ROOT/'node_modules/.bin/esbuild', HERE/'benchmark.ts', '--bundle',
                     '--platform=node', '--outfile='+str(bundle)], check=True)
            def worker(i):
                path = work / f'{name}{i}.jsonl'
                with path.open('w') as out:
                    run(['node', bundle, *inputs, str(i), str(jobs)], stdout=out, check=True)
                return path
            with ThreadPoolExecutor(jobs) as pool:
                pack(list(pool.map(worker, range(jobs))), folder / (name + '.jsonl.gz'))
        task('benchmark', None, PREVIOUS)
        task('cards', 'recheck421', LAB/'games.jsonl.gz')
        task('panel', 'panel421', LAB/'games.jsonl.gz', LAB/'probes.jsonl.gz')
        task('audit', 'panel421', LAB/'games.jsonl.gz', LAB/'probes.jsonl.gz', folder/'panel.jsonl.gz')
    (folder/'summary.json').write_text(output(folder))


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--jobs', type=int, default=4)
    parser.add_argument('--build', type=Path, help='Recompute in a new directory')
    args = parser.parse_args()
    if not 1 <= args.jobs <= 32:
        parser.error('Use 1 to 32 workers')
    if args.build:
        generate(args.build.resolve(), args.jobs)
    else:
        require(output(HERE) == (HERE/'summary.json').read_text(), 'Summary mismatch')
        print('Verified histories, replay outcomes, comparisons and summary.')
