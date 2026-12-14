"""Check the phase 4.2.2 archive or rebuild it from the histories at 4.2.1."""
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
OLD = HERE.parent / 'phase421'
sys.path.insert(0, str(OLD))
from compare import LAB, PREVIOUS, ROOT, build, compare, pack, read, require


def output(folder):
    hashes = {}

    def load(name, ids):
        path = folder / (name + '.jsonl.gz')
        rows = read(path)
        require([r['id'] for r in rows] == ids, 'Incomplete or duplicate results in ' + name)
        require(all(0 < r['nodes'] <= 4096 and 1 <= r['depth'] <= 3 for r in rows), 'Invalid budget')
        hashes[name] = sha256(gzip.decompress(path.read_bytes())).hexdigest()
        return rows

    def stats(rows):
        result = compare(rows)
        result['above_3072'] = [r['id'] for r in rows if r['more']['nodes'] > 3072]
        result['lost_depth'] = [r['id'] for r in rows if r['more']['depth'] < r['base']['depth']]
        return result

    def paired(games, baseline, seen, label, point):
        rows = []
        data = load(label, [b['id'] for b in baseline])
        for b, r in zip(baseline, data):
            i = r['id']
            key, old, deep = point(b, i)
            if key in seen:
                continue
            seen.add(key)
            rows.append(dict(id=i, base=old, more=r, deep=deep, seed=games[i]['seed']))
        return rows

    games = read(PREVIOUS)
    seen = {p['hash'] for g in read(HERE.parent / 'phase4.jsonl.gz') for p in g['probes']}
    legacy = paired(games, read(OLD/'benchmark.jsonl.gz'), seen, 'benchmark',
                    lambda b, i: (games[i]['probe']['hash'], b, games[i]['probe']['deep']))
    cross = folder/'crosscheck.jsonl'
    audit_rows = [json.loads(line) for line in cross.read_text().splitlines()]
    old = read(OLD/'benchmark.jsonl.gz')
    current = read(folder/'benchmark.jsonl.gz')
    changes = [r for b, r in zip(old, current, strict=True)
               if b['best'] != r['best'] and games[r['id']]['probe']['deep']['depth'] < 3]
    for r, a in zip(changes, audit_rows, strict=True):
        require(a['id'] == r['id'] and a['depth'] == 4 and a['selected']['score'] == a['best']['score'] == r['score'],
                'Bot disagrees at ' + str(r['id']))
    hashes['crosscheck'] = sha256(cross.read_bytes()).hexdigest()
    games = read(LAB/'games.jsonl.gz')
    points = [r['point'] for r in read(LAB/'probes.jsonl.gz')]
    seen = set()
    panel = paired(games, read(OLD/'panel.jsonl.gz'), seen, 'panel',
                   lambda b, i: (points[i]['hash'], b['more'], b['deep']))
    for records, audit in [(legacy, LAB/'verification.jsonl.gz'), (panel, OLD/'audit.jsonl.gz')]:
        by_id = {r['id']: r['more'] for r in records}
        for row in read(audit):
            require(by_id[row['id']]['score'] == row['best']['score'], f"Miss in game {row['id']}")
    extended = [dict(r, deep=r['more'].get('extra', r['deep'])) for r in panel]
    require(all(r['deep']['depth'] == 3 for r in extended), 'Incomplete reference')
    ids = [g['id'] for g, p in zip(games, points, strict=True) if g['split'] == 'validation'
           and p and p['stage'] == 'ending' and 900 <= p['base']['score'] < 50000]
    validation = []
    for r in load('validation', ids):
        i = r['id']
        p = points[i]
        if p['hash'] not in seen:
            seen.add(p['hash'])
            validation.append(dict(id=i, base=p['base'], more=r, deep=r['extra'], seed=games[i]['seed']))
    # Same per-game results as 4.2.1, so keep just one copy in the repository.
    cards = read(OLD/'cards.jsonl.gz')
    require(len(cards) == 1000 and sum(r['blocked'] for r in cards) == 5, 'Invalid card histories')
    if folder != HERE:
        require(read(folder/'cards.jsonl.gz') == cards, 'Different card replay or outcome')
    hashes['cards'] = sha256(gzip.decompress((OLD/'cards.jsonl.gz').read_bytes())).hexdigest()
    extension = folder/'extended.jsonl'
    extended_games = [json.loads(line) for line in extension.read_text().splitlines()]
    require([r['id'] for r in extended_games] == [r['id'] for r in cards if r.get('resumed', {}).get('reason') == 'cap'],
            'Incomplete continuations')
    require(all(192 < r['length'] <= 512 and r['reason'] != 'blocked' for r in extended_games),
            'Blocked continuation')
    hashes['extended'] = sha256(extension.read_bytes()).hexdigest()
    result = dict(legacy=stats(legacy), panel=stats(panel), completed_panel=stats(extended),
                  validation_vs_768=stats(validation), sha256=hashes)
    return json.dumps(result, indent=2, sort_keys=True) + '\n'


def generate(folder, jobs):
    folder.mkdir(parents=True, exist_ok=False)
    with TemporaryDirectory() as tmp:
        work = Path(tmp)
        def task(name, entry, *inputs):
            bundle = work / (name + '.cjs')
            if entry:
                build(entry, bundle)
            else:
                run([ROOT/'node_modules/.bin/esbuild', OLD/'benchmark.ts', '--bundle',
                     '--platform=node', '--outfile='+str(bundle)], check=True)

            def worker(i):
                path = work / f'{name}{i}.jsonl'
                with path.open('w') as out:
                    run(['node', bundle, *inputs, str(i), str(jobs)], stdout=out, check=True)
                return path

            with ThreadPoolExecutor(jobs) as pool:
                pack(list(pool.map(worker, range(jobs))), folder / (name + '.jsonl.gz'))

        games, probes = LAB/'games.jsonl.gz', LAB/'probes.jsonl.gz'
        task('benchmark', None, PREVIOUS)
        task('cards', 'recheck421', games)
        task('panel', 'panel422', games, probes, OLD/'panel.jsonl.gz')
        task('validation', 'panel422', games, probes, 'validation')
        run([ROOT/'node_modules/.bin/esbuild', HERE/'crosscheck.ts', '--bundle',
             '--platform=node', '--outfile='+str(work/'cross.cjs')], check=True)
        with (folder/'crosscheck.jsonl').open('w') as out:
            run(['node', work/'cross.cjs', PREVIOUS, OLD/'benchmark.jsonl.gz', folder/'benchmark.jsonl.gz'],
                stdout=out, check=True)
        build('extend422', work/'extend.cjs')
        with (folder/'extended.jsonl').open('w') as out:
            run(['node', work/'extend.cjs', folder/'cards.jsonl.gz'], stdout=out, check=True)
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
        require(output(HERE) == (HERE/'summary.json').read_text(), 'Archive mismatch')
        print('Verified phase 4.2.2 scores, references, IDs and hashes.')
