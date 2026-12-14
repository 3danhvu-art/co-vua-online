"""Reproduce, validate or replay the frozen follow-up corpus."""
import argparse
from concurrent.futures import ThreadPoolExecutor
import gzip
from hashlib import sha256
import json
from pathlib import Path
from subprocess import run
from tempfile import TemporaryDirectory

from report import results

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[3]
PILOT = HERE.parent / 'phase4.jsonl.gz'
NAME = 'phase4-2000.jsonl.gz'
COUNT = 2000


def require(ok, message):
    if not ok:
        raise ValueError(message)


def read(data):
    return [json.loads(line) for line in data.splitlines()]


def indexed(paths):
    rows = sorted((row for path in paths for row in read(path.read_bytes())), key=lambda r: r['id'])
    require([r['id'] for r in rows] == list(range(COUNT)), 'Missing, duplicate or invalid IDs')
    return rows


def validate(games, plan):
    require(len(games) == COUNT and len(plan) == COUNT // 2, 'Unexpected game count')
    for i, g in enumerate(games):
        pair = plan[i // 2]
        require(g['id'] == i and pair['pair'] == i // 2, f'Wrong pair at {i}')
        require(all(g[k] == pair[k] for k in ['seed', 'group', 'split', 'climate']), f'Schedule differs at {i}')
        require(g['moves'][:4] == pair['opening'], f'Opening differs at {i}')
        sides = (pair['a'], pair['b'])
        require((g['white'], g['black']) == (sides[::-1] if i % 2 else sides), f'Kits differ at {i}')
        require(len(g['moves']) <= 192 and (g['reason'] != 'cap' or len(g['moves']) == 192), f'Cap at {i}')
        require([d['ply'] for d in g['attempts']] == sorted(g['fallback'] + g['rejected']), f'Retries at {i}')
        p = g['probe']
        require((p is None) == (len(g['moves']) <= 8), f'Missing or unexpected probe at {i}')
        if p:
            require(8 <= p['ply'] < len(g['moves']), f'Invalid probe at {i}')
            for key, nodes, depth in [('base', 384, 2), ('more', 768, 2), ('deep', 4096, 3)]:
                require(1 <= p[key]['nodes'] <= nodes and 0 <= p[key]['depth'] <= depth, f'Budget at {i}')
    require(len({g['seed'] for g in plan}) == COUNT // 2, 'Repeated seed')
    require(len({json.dumps(g['opening']) for g in plan}) == COUNT // 2, 'Repeated opening')


def summary(games, plan, raw):
    validate(games, plan)
    prior = read(gzip.decompress(PILOT.read_bytes()))
    previous = {p['hash'] for g in prior for p in g['probes']}
    stats = results(games, previous)
    stats['sha256_uncompressed'] = sha256(raw).hexdigest()
    return json.dumps(stats, indent=2, sort_keys=True) + '\n'


def pack(work, dest):
    games = indexed(work.glob('g[0-9]*.jsonl'))
    labels = indexed(work.glob('x[0-9]*.jsonl'))
    records = [{**game, **label} for game, label in zip(games, labels)]
    raw = ''.join(json.dumps(game, separators=(',', ':')) + '\n' for game in records).encode()
    text = summary(records, json.loads((work / 'plan.json').read_bytes()), raw)
    dest.mkdir(parents=True, exist_ok=True)
    (dest / NAME).write_bytes(gzip.compress(raw, mtime=0))
    (dest / 'summary.json').write_text(text, encoding='utf8')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--jobs', type=int, default=4)
    parser.add_argument('--build', type=Path, help='Generate all games and labels under a new directory')
    parser.add_argument('--verify', type=Path, help='Read an existing dataset from this directory')
    parser.add_argument('--replay', action='store_true', help='Also replay all games and recheck every retry')
    args = parser.parse_args()
    if not 1 <= args.jobs <= 1000 or (args.build and (args.verify or args.replay)):
        parser.error('Choose one action and 1..1000 jobs')
    with TemporaryDirectory() as folder:
        work = Path(folder)
        for src in ('simulate', 'check'):
            run([ROOT / 'node_modules/.bin/esbuild', HERE / (src + '.ts'), '--bundle', '--platform=node',
                 '--outfile=' + str(work / (src + '.cjs'))], cwd=ROOT, check=True)

        def execute(name, out, *args):
            with out.open('wb') as output:
                run(['node', work / (name + '.cjs'), *map(str, args)], stdout=output, cwd=ROOT, check=True)

        schedule = work / 'plan.json'
        execute('simulate', schedule, PILOT)
        if args.build:
            def generate(i):
                src = work / f'g{i}.jsonl'
                execute('simulate', src, schedule, i, args.jobs)
                execute('check', work / f'x{i}.jsonl', schedule, src)
            with ThreadPoolExecutor(args.jobs) as pool:
                list(pool.map(generate, range(args.jobs)))
            pack(work, args.build)
            print(f'Generated {COUNT} games in {args.build}')
        else:
            source = args.verify or HERE
            raw = gzip.decompress((source / NAME).read_bytes())
            data = raw.splitlines(keepends=True)
            expected = summary(read(raw), json.loads(schedule.read_bytes()), raw)
            require(expected == (source / 'summary.json').read_text(encoding='utf8'), 'Summary or hash mismatch')
            print('Schedule, pairings, digest and summary match.')
            if args.replay:
                def verify(i):
                    src = work / f'games{i}.jsonl'
                    src.write_bytes(b''.join(data[i::args.jobs]))
                    execute('check', work / f'log{i}', schedule, src, 'verify')
                with ThreadPoolExecutor(args.jobs) as pool:
                    list(pool.map(verify, range(args.jobs)))
                print(f'All {COUNT} games, events and retries replayed successfully.')


if __name__ == '__main__':
    main()
