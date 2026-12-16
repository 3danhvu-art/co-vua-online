"""Evaluate the live card meter at the integer resolution actually rendered by the UI."""
from collections import Counter
from pathlib import Path
import gzip
import json
import numpy as np

BASE = 350
GRID = [BASE, 500, 650, 800, 1000, 1200, 1500]


def meter(cp, scale):
    # Math.round on a positive value, including scores favouring Black.
    return np.floor(50.5 + 47 * np.tanh(cp / scale)) / 100


def scored(rows):
    return [r for r in rows if r.get('score') is not None and r['reason'] != 'cap']


def target(rows):
    return np.array([{'w': 1, 'b': 0, None: .5}[r['winner']] for r in rows])


def losses(rows, scale):
    cp = np.array([r['score'] for r in rows])
    return (meter(cp, scale) - target(rows)) ** 2


def grid(rows):
    return {str(k): round(float(losses(rows, k).mean()), 7) for k in GRID}


def compare(rows, scale, bootstrap=False):
    a, b = losses(rows, BASE), losses(rows, scale)
    out = dict(n=len(rows), old=round(float(a.mean()), 7), new=round(float(b.mean()), 7))
    if bootstrap:
        # Both colours of a seed must travel together, even when only one game ended.
        pairs = np.array([r['id'] // 2 for r in rows])
        nums = np.bincount(pairs)
        delta = np.bincount(pairs, weights=b-a)
        ids = np.flatnonzero(nums)
        samples = np.random.default_rng(53).choice(ids, (4000, len(ids)))
        gains = delta[samples].sum(axis=1) / nums[samples].sum(axis=1)
        out['pairs'] = len(ids)
        out['delta95'] = np.quantile(gains, [.025, .975]).round(7).tolist()
    return out


def summarize(rows, scale):
    live = [r for r in rows if r.get('score') is not None]
    finished = scored(rows)
    previews = [r for r in live if r.get('preview') is not None]
    end = [r for r in finished if abs(r['score']) >= 50000]
    def jumps(k):
        a = meter(np.array([r['score'] for r in previews]), k)
        b = meter(np.array([r['preview'] for r in previews]), k)
        diff = np.rint(abs(a-b)*100)
        return dict(mean=round(float(diff.mean()), 3), tenPoints=int((diff >= 10).sum()))
    groups = {}
    for field in ('climate', 'side'):
        for name in sorted(set(r[field] for r in finished)):
            groups[name] = compare([r for r in finished if r[field] == name], scale)
    return dict(games=len(rows), eligible=sum('i' in r for r in rows), live=len(live),
                capped=sum(r['reason'] == 'cap' for r in rows),
                depths=dict(Counter(str(r['depth']) for r in rows if 'depth' in r)),
                maxNodes=max(r['nodes'] for r in live),
                incompletePreviews=sum(r.get('previewDepth') == 0 for r in rows),
                previews=len(previews), signChanges=sum(r['score']*r['preview'] < 0 for r in previews),
                jumpsBefore=jumps(BASE), jumpsAfter=jumps(scale),
                decisive=len(end), decisiveWon=sum(r['winner'] == ('w' if r['score'] > 0 else 'b') for r in end),
                outcomes=compare(finished, scale, True), groups=groups)


def report(rows):
    assert [r['id'] for r in rows] == list(range(5000))
    train, validate, test = rows[:3000], rows[3000:4000], rows[4000:]
    fit = grid(scored(train))
    scale = int(min(fit, key=fit.get))
    return dict(scale=scale, train=fit, validation=compare(scored(validate), scale, True),
                test=summarize(test, scale), all=summarize(rows, scale))


def archived():
    with gzip.open(Path(__file__).with_name('samples.jsonl.gz')) as stream:
        return list(map(json.loads, stream))


if __name__ == '__main__':
    print(json.dumps(report(archived()), indent=2, sort_keys=True))
