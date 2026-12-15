"""Run from the repository root with Python 3.11+ and Node 24."""
from argparse import ArgumentParser
from collections import Counter, defaultdict
from concurrent.futures import ThreadPoolExecutor
from hashlib import sha256
from pathlib import Path
from subprocess import run
from tempfile import TemporaryDirectory
import gzip
import json

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[3]
COUNT = 5000
CARDS = 'cool shorten weaken cleanse breakTile shiftTile stun expose reinforce fog revive'.split()
SPECIAL = 'ghost paused choice recapture skip castle'.split()


def plan(games, audits):
    # Reproduce the 48 original horizon checks in their discovery order.
    probes = []
    for j in sorted(range(1000), key=lambda i: (i % 4, i)):
        i = next((i for i, a in enumerate(games[j]['actions']) if 'revive' in a), -1)
        if i >= 3:
            probes.append(dict(id=j, i=i - 2, kind='horizon'))
        if len(probes) == 48:
            break
    assert len(probes) == 48
    # Different seeds for the stratified sample. Pick a position per side and climate.
    groups = defaultdict(list)
    for j in range(1000, COUNT):
        for kind, side, i in audits[j]['samples']:
            groups[kind, side, games[j]['climate']].append((j, i))
    used = set()
    for kind in SPECIAL + CARDS + ['board']:
        for side in 'wb':
            for climate in ['ice', 'lava', 'disaster']:
                pool = groups[kind, side, climate]
                needed = 8 if kind == 'board' else 1
                for j, i in sorted(pool, key=lambda x: sha256(str(x).encode()).digest()):
                    if j // 2 in used:
                        continue
                    used.add(j // 2)
                    probes.append(dict(id=j, i=i, kind=kind))
                    needed -= 1
                    if needed == 0:
                        break
                assert needed == 0
    return probes


def encode(records):
    return ''.join(json.dumps(r, separators=(',', ':')) + '\n' for r in records).encode()


def decode(data):
    return list(map(json.loads, data.splitlines()))


def write(path, data):
    path.write_bytes(gzip.compress(data, compresslevel=6, mtime=0))


def execute(name, directory, args, jobs):
    js = directory / (name + '.cjs')
    run([ROOT / 'node_modules/.bin/esbuild', HERE / (name + '.ts'), '--bundle', '--platform=node',
         '--outfile=' + str(js)], cwd=ROOT, check=True)

    def shard(first):
        command = ['node', '--v8-pool-size=1', js, *args(first, jobs)]
        return decode(run(list(map(str, command)), stdout=-1, check=True, cwd=ROOT).stdout)

    with ThreadPoolExecutor(jobs) as pool:
        return [row for part in pool.map(shard, range(jobs)) for row in part]


def summarize(games, audits, results):
    assert [g['id'] for g in games] == [a['id'] for a in audits] == list(range(COUNT))
    assert len({g['seed'] for g in games}) == COUNT // 2
    for a, b in zip(games[::2], games[1::2]):
        assert a['seed'] == b['seed'] and a['climate'] == b['climate']
        assert (a['white'], a['black'], a['wDeck']) == (b['black'], b['white'], 1 - b['wDeck'])
    reasons = Counter(g['reason'] for g in games)
    assert not reasons['blocked']
    events = Counter()
    for row in audits:
        events.update(row['events'])
    assert all(events['card.' + c] for c in CARDS)
    assert all(events['placed.' + p] for p in 'pnbrq')
    assert events['revive'] and events['skipTurn'] and events['pause'] and events['resume']
    assert [{k: r[k] for k in ('id', 'i', 'kind')} for r in results] == plan(games, audits)
    cards = [r for r in results if 'hold' in r]
    assert {r['kind'] for r in cards} == set(CARDS)
    assert all(r['depth'] == 1 for r in results if r['kind'] == 'horizon')
    live = [r['live'] for r in results if 'live' in r]
    assert live and any('top' in r for r in results)
    return {
        'games': len(games), 'actions': sum(len(g['actions']) for g in games),
        'rejectedCandidates': sum(g['rejected'] for g in games),
        'climates': Counter(g['climate'] for g in games), 'reasons': reasons,
        'completed': Counter(g['winner'] or 'draw' for g in games if g['reason'] != 'cap'),
        'events': events, 'sha256': {k: sha256(encode(v)).hexdigest() for k, v in
                                     [('games', games), ('probes', results)]},
        'probes': {
            'total': len(results), 'byKind': Counter(r['kind'] for r in results),
            'byDepth': Counter(str(r['depth']) for r in results),
            'bySide': Counter(r['side'] for r in results),
            'byClimate': Counter(r['climate'] for r in results),
            'top': Counter(r['top'] for r in results if 'top' in r),
            'grades': Counter(r['grade'] for r in results if 'grade' in r),
            'cardComparison': Counter('cast' if r['playedScore'] > r['hold'] else 'keep'
                                      if r['playedScore'] < r['hold'] else 'tie' for r in cards),
            'publicDepth': Counter(str(r['depth']) for r in live),
            'previews': sum(r['preview'] for r in live),
        },
    }


def main():
    parser = ArgumentParser()
    parser.add_argument('--jobs', type=int, default=4)
    parser.add_argument('--build', type=Path, help='Regenerate all games into a new directory')
    args = parser.parse_args()
    if args.jobs < 1:
        parser.error('jobs must be positive')
    dest = (args.build or HERE).resolve()
    file = dest / 'games.jsonl.gz'
    with TemporaryDirectory() as temp:
        directory = Path(temp)
        if args.build:
            dest.mkdir(parents=True, exist_ok=False)
            generated = execute('generate', directory, lambda i, n: [i, COUNT, n], args.jobs)
            write(file, encode(sorted(generated, key=lambda r: r['id'])))
        data = gzip.decompress(file.read_bytes())
        games = decode(data)
        assert encode(games) == data
        rows = execute('replay', directory, lambda i, n: [file, i, n], args.jobs)
        audits = sorted(rows, key=lambda r: r['id'])
        probes = plan(games, audits)
        path = directory / 'plan.json'
        path.write_text(json.dumps(probes))
        rows = execute('probe', directory, lambda i, n: [file, path, i, n], args.jobs)
        order = {(p['id'], p['i']): i for i, p in enumerate(probes)}
        results = sorted(rows, key=lambda r: order[r['id'], r['i']])
        summary = summarize(games, audits, results)
        if args.build:
            write(dest / 'probes.jsonl.gz', encode(results))
            (dest / 'summary.json').write_text(json.dumps(summary, indent=2, sort_keys=True) + '\n')
        else:
            assert gzip.decompress((dest / 'probes.jsonl.gz').read_bytes()) == encode(results)
            assert json.loads((dest / 'summary.json').read_text()) == summary
        print(json.dumps(summary, indent=2, sort_keys=True))


if __name__ == '__main__':
    main()
