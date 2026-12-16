"""Replay the archived 5.1 histories with the web meter budget, without touching the archive."""
import argparse
from concurrent.futures import ThreadPoolExecutor
import gzip
from hashlib import sha256
import json
from pathlib import Path
from subprocess import run
from tempfile import TemporaryDirectory

from report import archived, report

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[3]
CORPUS = HERE.parent / 'phase51'


def replay(folder, jobs):
    source = CORPUS / 'games.jsonl.gz'
    expected = json.loads((CORPUS / 'summary.json').read_text())['sha256']['games']
    assert sha256(gzip.decompress(source.read_bytes())).hexdigest() == expected
    bundle = folder / 'meter.cjs'
    run([ROOT / 'node_modules/.bin/esbuild', HERE / 'meter.ts', '--bundle', '--platform=node',
         '--outfile=' + str(bundle)], check=True, cwd=ROOT)

    def shard(i):
        with (folder / f'raw{i}').open('wb') as stream:
            run(['node', '--v8-pool-size=1', bundle, source, str(i), str(jobs)], check=True, stdout=stream)
    with ThreadPoolExecutor(jobs) as pool:
        list(pool.map(shard, range(jobs)))
    rows = [json.loads(line) for i in range(jobs) for line in (folder / f'raw{i}').read_text().splitlines()]
    return sorted(rows, key=lambda r: r['id'])


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--jobs', type=int, default=4)
    parser.add_argument('--save', type=Path, help='Keep raw rows in a new directory instead of verifying.')
    args = parser.parse_args()
    if args.jobs < 1:
        parser.error('jobs must be positive')
    with TemporaryDirectory() as tmp:
        folder = args.save.resolve() if args.save else Path(tmp)
        if args.save:
            folder.mkdir(parents=True)
        rows = replay(folder, args.jobs)
        results = report(rows)
        if not args.save:
            assert rows == archived()
            assert results == json.loads((HERE / 'summary.json').read_text())
        print(json.dumps(results, indent=2, sort_keys=True))
