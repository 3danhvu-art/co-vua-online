"""Replay a stratified set of card games, checking the UI labels against the engine."""
import argparse
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
import gzip
from hashlib import sha256
import json
from pathlib import Path
from subprocess import run
from tempfile import TemporaryDirectory

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[3]
CORPUS = HERE.parent / 'phase51'


def execute(entry, folder, jobs, *args):
    script = folder / (entry + '.cjs')
    run([ROOT / 'node_modules/.bin/esbuild', HERE / (entry + '.ts'), '--bundle', '--platform=node',
         '--outfile=' + str(script)], cwd=ROOT, check=True)

    def shard(i):
        cmd = ['node', '--v8-pool-size=1', script, CORPUS / 'games.jsonl.gz', *args, str(i), str(jobs)]
        return list(map(json.loads, run(cmd, cwd=ROOT, check=True, stdout=-1).stdout.splitlines()))
    with ThreadPoolExecutor(jobs) as pool:
        return [row for batch in pool.map(shard, range(jobs)) for row in batch]


def select(pool):
    plan = []
    used = set()
    for kind in ('escape', 'skip', 'loss', 'offered'):
        count = 0
        for r in sorted(pool, key=lambda x: x['id']):
            pair = r['id'] // 2
            if r['kind'] == kind and pair not in used:
                plan.append(r)
                used.add(pair)
                count += 1
                if count == 36:
                    break
        assert count == 36
    with gzip.open(CORPUS / 'probes.jsonl.gz') as f:
        plan.extend({k: r[k] for k in ('id', 'i', 'kind')} for r in map(json.loads, f)
                    if r['id'] >= 1000 and r['kind'] != 'skip')
    assert len({row['id'] // 2 for row in plan}) == len(plan) == 288
    return plan


def summarize(rows, plan):
    assert sorted((r['id'], r['i'], r['kind']) for r in rows) == sorted(
        (r['id'], r['i'], r['kind']) for r in plan)
    assert all(r['depth'] > 0 for r in rows)
    board = [r for r in rows if 'grade' in r]
    cards = [r for r in rows if 'hold' in r]
    assert len(cards) == 66 and len({r['kind'] for r in cards}) == 11
    assert all('label' not in r and 'grade' not in r for r in rows if r.get('specialActions'))
    assert all(r.get('topLabel') in (None, 'best', 'brilliant') for r in board)
    return dict(total=len(rows), depths=Counter(str(r['depth']) for r in rows),
                grades=Counter(r['grade'] for r in board), top=Counter(r['top'] for r in board),
                topLabels=Counter(r.get('topLabel', 'withheld') for r in board),
                labels=Counter(r.get('label', 'withheld') for r in board),
                events={key: sum(key in r for r in board) for key in ['weatherLoss', 'escaped', 'skipped']},
                cards=dict(total=len(cards), better=sum(r['playedScore'] > r['hold'] for r in cards),
                           equal=sum(r['playedScore'] == r['hold'] for r in cards),
                           worse=sum(r['playedScore'] < r['hold'] for r in cards),
                           gain=sum(r['playedScore'] > 0 > r['hold'] for r in cards),
                           loss=sum(r['playedScore'] < 0 < r['hold'] for r in cards)))


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--jobs', type=int, default=4)
    parser.add_argument('--save', type=Path, help='Save rows in a new folder instead of verifying the archive.')
    args = parser.parse_args()
    if args.jobs < 1:
        parser.error('jobs must be positive')
    hashes = json.loads((CORPUS / 'summary.json').read_text())['sha256']
    for source in ('games', 'probes'):
        content = gzip.decompress((CORPUS / (source + '.jsonl.gz')).read_bytes())
        assert sha256(content).hexdigest() == hashes[source]
    with TemporaryDirectory() as temp:
        folder = args.save.resolve() if args.save else Path(temp)
        if args.save:
            folder.mkdir(parents=True)
        plan = select(execute('select', folder, args.jobs))
        path = folder / 'plan.json'
        path.write_text(json.dumps(plan))
        rows = sorted(execute('probe', folder, args.jobs, path), key=lambda r: r['id'])
        summary = summarize(rows, plan)
        if args.save:
            data = ''.join(json.dumps(r, separators=(',', ':')) + '\n' for r in rows)
            (folder / 'samples.jsonl.gz').write_bytes(gzip.compress(data.encode(), mtime=0))
        else:
            with gzip.open(HERE / 'samples.jsonl.gz') as stream:
                assert rows == list(map(json.loads, stream))
            assert summary == json.loads((HERE / 'summary.json').read_text())
        print(json.dumps(summary, indent=2, sort_keys=True))
