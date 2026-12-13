"""Build or verify the WeirdChess phase 4 corpus. Only needs Python stdlib and npm ci."""
import argparse
from concurrent.futures import ThreadPoolExecutor
import gzip
import hashlib
import json
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory

from analyze import report

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
COUNT = 432
NAME = 'phase4.jsonl.gz'


def lines(path):
    with path.open(encoding='utf8') as stream:
        for line in stream:
            yield json.loads(line)


def index(paths):
    result = {}
    for path in paths:
        for item in lines(path):
            if item['id'] in result:
                raise ValueError(f"Duplicate game {item['id']}")
            result[item['id']] = item
    if set(result) != set(range(COUNT)):
        raise ValueError(f'Expected games 0..{COUNT-1}, found {len(result)} games')
    return result


def validate(games):
    seeds = set()
    openings = {}
    for i in range(0, COUNT, 2):
        a, b = games[i:i+2]
        if (a['seed'] in seeds or a['seed'] != b['seed'] or a['split'] != b['split']
                or a['moves'][:4] != b['moves'][:4] or (a['white'], a['black']) != (b['black'], b['white'])):
            raise ValueError(f'Invalid pair at {i}')
        seeds.add(a['seed'])
        opening = json.dumps(a['moves'][:4], sort_keys=True)
        if openings.setdefault(opening, a['split']) != a['split']:
            raise ValueError(f'Opening repeated across splits at {i}')
    for i, g in enumerate(games):
        expected = min(4, max(0, len(g['moves']) - 8))
        if (g['id'] != i or len(g['probes']) != expected or
                len({r['ply'] for r in g['probes']}) != expected):
            raise ValueError(f'Invalid probe coverage in {i}')
        for row in g['reviews'] + g['probes']:
            if not 0 <= row['ply'] < len(g['moves']):
                raise ValueError(f'Invalid action index in {i}')


def write_outputs(games, out):
    validate(games)
    stats = report(games)
    data = ''.join(json.dumps(g, separators=(',', ':')) + '\n' for g in games).encode()
    stats['sha256_uncompressed'] = hashlib.sha256(data).hexdigest()
    out.mkdir(parents=True, exist_ok=True)
    (out / NAME).write_bytes(gzip.compress(data, mtime=0))
    (out / 'summary.json').write_text(json.dumps(stats, indent=2) + '\n', encoding='utf8')
    print(f"{len(games)} games, {stats['all_positions']['positions']} distinct probes, {out}")


def combine(work, out):
    games, audits, labels = (index(sorted(work.glob(prefix + '*.jsonl'))) for prefix in ('games', 'audit', 'probe'))
    write_outputs([{**games[i], **audits[i], **labels[i]} for i in range(COUNT)], out)


def compile_ts(work, name):
    subprocess.run([ROOT / 'node_modules/.bin/esbuild', HERE / (name + '.ts'), '--bundle', '--platform=node',
                    '--outfile=' + str(work / (name + '.cjs'))], cwd=ROOT, check=True)


def run(work, name, shard, *args):
    path = work / f'{name}{shard}.jsonl'
    with path.open('w') as output:
        subprocess.run(['node', work / (name + '.cjs'), *map(str, args)], stdout=output, cwd=ROOT, check=True)
    return path


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--jobs', type=int, default=4)
    parser.add_argument('--build', type=Path, help='Generate a fresh dataset in this directory')
    parser.add_argument('--verify', type=Path, help='Replay and verify an existing dataset directory')
    args = parser.parse_args()
    if not 1 <= args.jobs <= COUNT // 2 or (args.build and args.verify):
        parser.error('Use 1..216 jobs and a single operation')
    with TemporaryDirectory() as folder:
        work = Path(folder)
        compile_ts(work, 'audit')
        if args.build:
            compile_ts(work, 'generate')
            compile_ts(work, 'probe')

            def process(shard):
                games = run(work, 'generate', shard, shard, args.jobs)
                run(work, 'audit', shard, games)
                run(work, 'probe', shard, games)
            with ThreadPoolExecutor(args.jobs) as pool:
                list(pool.map(process, range(args.jobs)))
            combine(work, args.build)
        else:
            source = args.verify or HERE
            data = gzip.decompress((source / NAME).read_bytes())
            games = [json.loads(line) for line in data.splitlines()]
            if len(games) != COUNT:
                raise ValueError('Unexpected game count')
            write_outputs(games, work)
            if (work / 'summary.json').read_bytes() != (source / 'summary.json').read_bytes():
                raise ValueError('Unexpected data checksum or summary')
            raw = work / 'raw.jsonl'
            raw.write_bytes(data)
            audit = index([run(work, 'audit', 0, raw)])
            for g in games:
                if any(audit[g['id']][key] != g[key] for key in ('events', 'diagnostics')):
                    raise ValueError(f"Audit changed in game {g['id']}")
            print('All games replayed successfully. Events, diagnostic retries and summary match.')


if __name__ == '__main__':
    main()
