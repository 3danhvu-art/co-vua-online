"""Recreate 5.6 in a scratch directory and compare with the archived runs."""
import argparse
from concurrent.futures import ThreadPoolExecutor
import gzip
import json
from pathlib import Path
from subprocess import run
import sys

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[3]


def pack(rows, name, folder):
    path = folder/name
    data = ''.join(json.dumps(row, separators=(',', ':'))+'\n' for row in rows).encode()
    path.write_bytes(gzip.compress(data, mtime=0))
    assert gzip.decompress((HERE/name).read_bytes()) == data, f'Data mismatch in {path}'
    return path


def collect(folder):
    rows = []
    for name, source, count in [('openings','openings',16), ('arena','roots',384)]:
        manifest = json.loads((folder/(source+'.json')).read_text())
        assert len(manifest) == count
        for item in manifest:
            path = folder/name/(str(item['id'])+'.json')
            pair = json.loads(path.read_text())
            assert all(pair[k] == v for k,v in item.items()), path
            rows.append(pair)
    assert len(set(r['seed'] for r in rows)) == len(rows)
    return pack(rows, 'games.jsonl.gz', folder)


def reproduce(folder, jobs):
    folder.mkdir(parents=True, exist_ok=True)
    pool = folder/'pool.cjs'
    run([ROOT/'node_modules/.bin/esbuild', HERE/'pool.ts', '--platform=node',
         '--bundle', '--outfile='+str(pool)], cwd=ROOT, check=True)

    def batch(i):
        with (folder/f'pool{i}').open('wb') as out:
            run(['node', pool, str(i), '4', '640'], check=True, stdout=out)

    with ThreadPoolExecutor(jobs) as threads:
        list(threads.map(batch, range(4)))
    run([sys.executable, HERE/'select_roots.py', folder], check=True)
    # Independent seeds for standard openings, split 1:1:2 by climate.
    offsets = [0, 1, 2, 5]
    openings = [dict(id=2*(4500 + 6*(i//4) + offsets[i%4]) + (i//4)%2,
                     group='opening', nodes=96, prefix=[]) for i in range(16)]
    (folder/'openings.json').write_text(json.dumps(openings))
    for name, source in [('openings','openings'), ('arena','roots')]:
        run(['node', HERE/'run.mjs', folder/(source+'.json'), folder/name, str(jobs)], check=True)
    games = collect(folder)
    run(['node', HERE/'run.mjs', games, folder/'probes', str(jobs), 'probe'], check=True)
    rows = [json.loads(p.read_text()) for p in sorted((folder/'probes').glob('*.json'))]
    assert len(set(r['id'] for r in rows)) == len(rows) == 384
    pack(rows, 'probes.jsonl.gz', folder)


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('folder', type=Path)
    parser.add_argument('--jobs', type=int, default=4)
    args = parser.parse_args()
    reproduce(args.folder.resolve(), args.jobs)
