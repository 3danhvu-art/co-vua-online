"""Paired comparison on the exact same histories, sampled by sample.ts."""
import gzip
import json
from pathlib import Path
import numpy as np

HERE = Path(__file__).resolve().parent
CORPUS = HERE.parent / 'phase51'
GAME, STEP, CARD, RESULT, FOUR, EIGHT, PUBLIC, SCORE, MATERIAL, MOBILITY, RESTRICTION, RESERVE, INITIATIVE, EXTRA, TEMPO, RISK, WEATHER, ACTIVE, DEBT, SKIP = range(20)


def data(directory, prefix):
    files = sorted(directory.glob(prefix + '[0-9]*'))
    rows = np.loadtxt((line.replace('NA', 'nan') for f in files for line in f.open()), delimiter=',')
    return rows[np.lexsort((rows[:, PUBLIC], rows[:, STEP], rows[:, GAME]))]


def share(cp):
    return .5 + .47 * np.tanh(cp / 350)


def compare(rows, before, after, bootstrap=False):
    # The UI curve is a meter, not a calibrated win probability.
    # Give every sampled position the same weight. Resample whole seed pairs.
    out = {}
    for field, key in [(FOUR, 'mae4'), (EIGHT, 'mae8'), (RESULT, 'meterMSE')]:
        valid = rows[:, field] >= 0 if field == RESULT else np.isfinite(rows[:, field])
        values = np.column_stack((before[valid], after[valid]))
        target = rows[valid, field, None]
        loss = (share(values) - target)**2 if field == RESULT else abs(values - target)
        record = {'n': len(loss), 'old': round(float(loss[:, 0].mean()), 7),
                  'new': round(float(loss[:, 1].mean()), 7)}
        if bootstrap:
            seed = (rows[valid, GAME] // 2).astype(int)
            sums = np.bincount(seed, weights=loss[:, 1] - loss[:, 0])
            counts = np.bincount(seed)
            pairs = np.flatnonzero(counts)
            indices = np.random.default_rng(52).choice(pairs, (2000, len(pairs)))
            diff = sums[indices].sum(axis=1) / counts[indices].sum(axis=1)
            record['delta95'] = np.quantile(diff, [.025, .975]).round(7).tolist()
        out[key] = record
    return out


def screening(rows):
    # Initial sensitivity analysis on the original score, before per-piece rounding.
    adjustments = {
        'mobility': -.25 * rows[:, MOBILITY], 'reserve': -.25 * rows[:, RESERVE],
        'extra': -.25 * rows[:, EXTRA], 'initiative': .25 * rows[:, INITIATIVE],
        'restriction': .25 * rows[:, RESTRICTION], 'risk': -.1 * rows[:, RISK],
        'weather': .15 * rows[:, WEATHER], 'active': 34 * rows[:, ACTIVE],
        'skip': 34 * rows[:, SKIP], 'waitingHalf': 17 * rows[:, DEBT].clip(-3, 3),
        'waitingFull': 34 * rows[:, DEBT].clip(-3, 3),
    }
    out = {}
    for key, delta in adjustments.items():
        if not np.any(delta):
            continue
        stats = compare(rows, rows[:, SCORE], rows[:, SCORE] + np.rint(delta))
        out[key] = {name: round(val['new'] - val['old'], 7) for name, val in stats.items()}
    return out


def report(directory):
    old, new = (data(directory, prefix) for prefix in ['row', 'new'])
    assert np.array_equal(old[:, :SCORE], new[:, :SCORE], equal_nan=True)
    assert np.array_equal(old[:, MATERIAL], new[:, MATERIAL])
    assert len(np.unique(old[:, [GAME, STEP, PUBLIC]], axis=0)) == len(old)
    out = {}
    for name, lo, hi in [('train', 0, 3000), ('validation', 3000, 4000), ('test', 4000, 5000),
                         ('fresh', 5000, 5400)]:
        mask = (old[:, GAME] >= lo) & (old[:, GAME] < hi)
        assert len(np.unique(old[mask, GAME])) == hi - lo
        out[name] = {}
        for public, view in enumerate(['review', 'public']):
            take = mask & (old[:, PUBLIC] == public)
            a, b = old[take], new[take]
            stats = compare(a, a[:, SCORE], b[:, SCORE], name in ('test', 'fresh'))
            stats.update(rows=len(a), changedWeather=int((a[:, WEATHER] != b[:, WEATHER]).sum()))
            if name in ('train', 'validation'):
                stats['sensitivity'] = screening(a)
                if not public:
                    mask_ghost = (a[:, ACTIVE] != 0) | (a[:, DEBT] != 0)
                    subset = a[mask_ghost]
                    # Reconstruct the initial candidate with a larger future-turn cost.
                    costs = subset[:, DEBT].clip(-3, 3)
                    stats['ghostPenalty'] = {str(cp): compare(subset, subset[:, SCORE],
                        b[mask_ghost, SCORE] + (cp - 4) * costs) for cp in [0, 4, 8, 17]}
            else:
                for key, subset in [('afterCard', a[:, CARD] == 1), ('weather', a[:, WEATHER] != 0),
                                    ('ghost', (a[:, ACTIVE] != 0) | (a[:, DEBT] != 0)),
                                    ('skip', a[:, SKIP] != 0)]:
                    if subset.any():
                        stats[key] = compare(a[subset], a[subset, SCORE], b[subset, SCORE])
            out[name][view] = stats
    with gzip.open(CORPUS / 'probes.jsonl.gz') as source:
        baseline = list(map(json.loads, source))
    results = [json.loads(line) for f in directory.glob('probe[0-9]*') for line in f.open()]
    assert sorted((r['id'], r['i'], r['kind']) for r in results) == sorted(
        (r['id'], r['i'], r['kind']) for r in baseline)
    assert all(r['depth'] > 0 for r in results)
    out['checks'] = dict(total=len(results), cards=sum('hold' in r for r in results),
                         top=sum(r.get('top') == 'best' for r in results),
                         public=sum('live' in r for r in results))
    def key(row):
        return row['id'], row['i']
    before = {key(r): r for r in baseline}
    live = [(before[key(r)]['live'], r['live']) for r in results if 'live' in r]
    cards = [(before[key(r)], r) for r in results if 'hold' in r]
    assert all(a['score'] is not None and b['score'] is not None for a, b in live)
    out['checks'].update(
        liveDepthDecreased=sum(b['depth'] < a['depth'] for a, b in live),
        liveDepthIncreased=sum(b['depth'] > a['depth'] for a, b in live),
        liveChanged=sum(b['score'] != a['score'] for a, b in live),
        castPreferenceChanged=sum((a['playedScore'] > a['hold']) != (b['playedScore'] > b['hold'])
                                  for a, b in cards),
    )
    # These are worker scores after search. Convert from the mover to White.
    targets = np.genfromtxt(directory / 'targets.csv', delimiter=',', missing_values='NA')
    targets = targets[targets[:, PUBLIC] == 1]
    after = {key(r): r for r in results}
    assert len(targets) == len(live)

    def worker_scores(index):
        samples = [index[row[GAME], row[STEP]] for row in targets]
        return np.array([r['live']['score'] * (1 if r['side'] == 'w' else -1) for r in samples])

    a, b = worker_scores(before), worker_scores(after)
    # Mate distances aren't material in centipawns. Keep them only for the meter.
    mate = (abs(a) > 50000) | (abs(b) > 50000)
    targets[mate, FOUR:EIGHT + 1] = np.nan
    out['checks']['liveMateExcludedFromMAE'] = int(mate.sum())
    out['worker'] = compare(targets, a, b, True)
    return out


if __name__ == '__main__':
    import sys
    print(json.dumps(report(Path(sys.argv[1])), indent=2, sort_keys=True))
