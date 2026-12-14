"""Run from repo root. No modifications to the original games, labels or application."""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from subprocess import run
from tempfile import TemporaryDirectory
import argparse
import gzip
import json
from build import HERE, ROOT, build
from measurement import report, require

PREVIOUS = HERE.parent / 'expanded/phase4-2000.jsonl.gz'


def pack(paths, target):
    rows = sorted((json.loads(line) for path in paths for line in path.open()), key=lambda r:r['id'])
    raw = ''.join(json.dumps(row, separators=(',', ':')) + '\n' for row in rows).encode()
    target.write_bytes(gzip.compress(raw, compresslevel=6, mtime=0))


def output(folder):
    return json.dumps(report(folder), ensure_ascii=False, indent=2, sort_keys=True) + '\n'


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--jobs', type=int, default=4)
    parser.add_argument('--build', type=Path, help='Generate all games and probes in a fresh directory')
    args = parser.parse_args()
    if not 1 <= args.jobs <= 32:
        parser.error('Use 1 to 32 workers')
    with TemporaryDirectory() as tmp:
        work = Path(tmp)
        build('check', work/'check.cjs')
        run(['node', work/'check.cjs'], check=True)
        if not args.build:
            require(output(HERE) == (HERE/'summary.json').read_text(), 'Summary mismatch')
            print('Matched games, probes, comparison, recoveries and summary.')
            return
        folder = args.build.resolve()
        folder.mkdir(parents=True, exist_ok=False)

        def task(name, target, inputs, sharded=True, lab=True):
            bundle = work/(name+'.cjs')
            if lab:
                build(name, bundle)
            else:
                run([ROOT/'node_modules/.bin/esbuild', HERE/(name+'.ts'), '--bundle', '--platform=node',
                     '--outfile='+str(bundle)], check=True)
            def worker(i):
                path = work/f'{name}{i}.jsonl'
                params = [str(i),str(args.jobs)] if sharded else []
                if name == 'generate':
                    params.append('5000')
                with path.open('w') as out:
                    run(['node',bundle,*inputs,*params], stdout=out, check=True)
                return path
            with ThreadPoolExecutor(args.jobs) as pool:
                pack(list(pool.map(worker, range(args.jobs if sharded else 1))), folder/(target+'.jsonl.gz'))

        games = folder/'games.jsonl.gz'
        task('generate','games',[])
        task('inspect','recovery',[games],sharded=False)
        task('probe','probes',[games])
        task('benchmark','benchmark',[PREVIOUS],lab=False)
        task('verify','verification',[PREVIOUS, folder/'benchmark.jsonl.gz'],lab=False)
        (folder/'summary.json').write_text(output(folder))


if __name__ == '__main__':
    main()
