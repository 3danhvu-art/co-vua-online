"""Evaluate the public bar on disjoint pairs. Never use post-game review as its target."""
from collections import Counter
from math import tanh
from statistics import mean

SPLITS = ('train', 'validation', 'test', 'challenge')


def avg(values):
    values = list(values)
    return round(mean(values), 4) if values else None


def share(cp):
    # UI before rounding, relative to the player to move. Absolute errors are color-independent.
    return 50 + 47 * tanh(cp / 350)


def measure(rows, policy):
    # Compare like for like, only with completed depth 3. Keep incomplete probes in coverage.
    ref = [r for r in rows if r['deep']['depth'] == 3]
    finite = [r for r in ref if max(abs(r[k]['score']) for k in ('base', 'more', 'deep')) < 50000]
    return {
        'depth': dict(sorted(Counter(policy(r)['depth'] for r in rows).items())),
        'nodes': avg(policy(r)['nodes'] for r in rows),
        'matches': sum(policy(r)['best'] == r['deep']['best'] for r in ref),
        'bar_mae': avg(abs(share(policy(r)['score']) - share(r['deep']['score'])) for r in ref),
        'cp_mae': avg(abs(policy(r)['score'] - r['deep']['score']) for r in finite),
        'finite': len(finite),
        'missed_decisive': sum(abs(r['deep']['score']) >= 50000 and
                               r['deep']['score'] * policy(r)['score'] < 50000 ** 2 for r in ref),
    }


def base(r):
    return r['base']


def more(r):
    return r['more']


def selective(limit):
    # The number of legal actions is available before the search, without hidden information.
    return lambda r: more(r) if r['choices'] >= limit else base(r)


def summarize(rows, limit):
    ref = [r for r in rows if r['deep']['depth'] == 3]
    quiet = [r for r in ref if abs(r['deep']['score']) < 50000]
    return {
        'positions': len(rows),
        'reference_depth': dict(sorted(Counter(r['deep']['depth'] for r in rows).items())),
        'reference_complete': len(ref),
        'static': {
            'finite': len(quiet),
            'changed': sum(r['previous'] != sum(r['factors'].values()) for r in quiet),
            'mae_042': avg(abs(r['previous'] - r['deep']['score']) for r in quiet),
            'mae_100': avg(abs(sum(r['factors'].values()) - r['deep']['score']) for r in quiet),
        },
        '384': measure(rows, base), '768': measure(rows, more),
        'selective': measure(rows, selective(limit)),
    }


def report(games):
    groups = {split: [] for split in SPLITS}
    seen = set()
    skipped = 0
    for g in games:
        for row in g['probes']:
            if row['hash'] in seen:
                skipped += 1
                continue
            seen.add(row['hash'])
            groups[g['split']].append(dict(row, id=g['id'], climate=g['climate']))
    # Lock a threshold on train, then inspect validation, test and the custom kits separately.
    train = groups['train']
    ceiling = 1.30 * measure(train, base)['nodes']
    candidates = {k: measure(train, selective(k)) for k in [10, 15, 20, 25, 30, 35, 40, 1000]}
    eligible = [k for k, v in candidates.items() if v['nodes'] <= ceiling]
    limit = min(eligible, key=lambda k: (candidates[k]['bar_mae'], -candidates[k]['matches'], candidates[k]['nodes']))
    rows = [r for group in groups.values() for r in group]
    output = {'duplicates': skipped, 'choice_threshold': limit, 'training_candidates': candidates,
              'splits': {key: summarize(group, limit) for key, group in groups.items()}}
    output['cohorts'] = {}
    for name, cohort in [('standard', [g for g in games if g['split'] != 'challenge']),
                         ('challenge', [g for g in games if g['split'] == 'challenge'])]:
        events = Counter()
        for g in cohort:
            events.update(g['events'])
        diags = [d for g in cohort for d in g['diagnostics']]
        reviews = [r for g in cohort for r in g['reviews']]
        output['cohorts'][name] = {
            'games': len(cohort), 'actions': sum(len(g['moves']) for g in cohort),
            'results': Counter(g['reason'] for g in cohort),
            'wins': Counter(g['winner'] or g['reason'] for g in cohort),
            'weather': Counter(g['climate'] for g in cohort),
            'events': dict(sorted(events.items())),
            'exceptions': Counter(d['small']['reason'] for d in diags),
            'retried_2048': Counter(d['hint']['reason'] for d in diags if d['small']['reason'] == 'budget'),
            'reviews': Counter(r.get('review', {}).get('kind', 'incomplete') for r in reviews),
            'motifs': Counter(r['review']['motif'] for r in reviews if 'motif' in r.get('review', {})),
        }
    output['all_positions'] = summarize(rows, limit)
    output['weather'] = {c: summarize([r for r in rows if r['climate'] == c], limit)
                         for c in ('ice', 'lava', 'disaster')}
    # Only development cases are extracted as regression examples.
    difficult = [r for r in train if r['deep']['depth'] == 3 and r['base']['best'] != r['deep']['best']]
    difficult.sort(key=lambda r: -abs(share(r['base']['score']) - share(r['deep']['score'])))
    output['cases'] = [{k: r[k] for k in ('id', 'ply', 'climate', 'base', 'more', 'deep')} for r in difficult[:12]]
    return output
