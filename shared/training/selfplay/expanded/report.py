"""Fixed-policy comparisons for the 2,000-game follow-up."""
from collections import Counter, defaultdict
from pathlib import Path
from random import Random
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from analyze import share, summarize  # noqa: E402

LIMIT = 35  # selected on the previous corpus only
GROUPS = ('control', 'boom', 'mobility', 'early')
SPLITS = ('train', 'validation', 'test')


def errors(row, key):
    reference = row['deep']['score']
    return abs(share(row[key]['score']) - share(reference))


def paired_interval(rows):
    """Resample whole seed pairs to preserve dependence between games."""
    clusters = defaultdict(list)
    for r in rows:
        if r['deep']['depth'] == 3:
            clusters[r['seed']].append(errors(r, 'more') - errors(r, 'base'))
    pairs = [(sum(v), len(v)) for v in clusters.values()]
    if not pairs:
        return None
    rng = Random(92504)
    draws = []
    for _ in range(2000):
        sample = rng.choices(pairs, k=len(pairs))
        draws.append(sum(v for v, _ in sample) / sum(n for _, n in sample))
    draws.sort()
    return {'pairs': len(pairs), 'low': round(draws[49], 4), 'high': round(draws[1949], 4)}


def outcomes(games):
    events = Counter()
    for g in games:
        events.update(g['events'])
    attempts = [d for g in games for d in g['attempts']]
    budget = [d for d in attempts if d['small']['reason'] == 'budget']
    rejected = [d for d in attempts if d['small']['reason'] != 'budget']
    draws = [g['repetition'] for g in games if g['repetition']]
    actions = sum(len(g['moves']) for g in games)
    decisions = actions - 4 * len(games)
    return {
        'games': len(games), 'actions': actions, 'decisions': decisions,
        'end': Counter(g['reason'] for g in games),
        'wins': Counter(g['winner'] for g in games if g['winner']),
        'climates': Counter(g['climate'] for g in games),
        'events': dict(sorted(events.items())),
        'repetition': {
            'different_forecasts': sum(any(f != d['forecasts'][0] for f in d['forecasts']) for d in draws),
            'other_move': sum(d['otherMove'] for d in draws),
            'last_cycle_length': Counter(d['visits'][-1] - d['visits'][-2] for d in draws),
        },
        'affected_games': sum(bool(g['attempts']) for g in games),
        'budget': len(budget), 'rejected': len(rejected),
        'budget_per_1000': round(1000 * len(budget) / decisions, 3),
        'rejected_per_1000': round(1000 * len(rejected) / decisions, 3),
        'errors': Counter(d['small']['reason'] for d in rejected),
        'hidden_on_target': Counter(a for d in rejected for a in d['hidden']),
        'budget_imminent': Counter(s for d in budget for s in d['imminent']),
        'budget_emergency': sum(d['emergency'] for d in budget),
        'budget_retry_768': Counter(d['medium']['reason'] for d in budget),
        'budget_retry_2048': Counter(d['hint']['reason'] for d in budget),
        'lost_again_at_2048': sum(d['medium']['reason'] == 'ok' and d['hint']['reason'] == 'budget' for d in budget),
        'rejected_retry_2048': Counter(d['hint']['reason'] for d in rejected),
        'reserve_tried': sum(d['hint']['reason'] == 'budget' for d in attempts),
        'reserve_legal': sum(d['accepted'] is True for d in attempts),
    }


def results(games, previous):
    # Never use outcomes, unfiltered boards or private skills as public score targets.
    seen = set(previous)
    rows = []
    skipped = Counter()
    for g in games:
        p = g['probe']
        if not p:
            skipped['short'] += 1
        elif p['hash'] in seen:
            skipped['pilot' if p['hash'] in previous else 'duplicate'] += 1
        else:
            seen.add(p['hash'])
            rows.append(dict(p, id=g['id'], group=g['group'], split=g['split'], seed=g['seed']))
    by_split = {}
    for name in (*SPLITS, 'all'):
        sample = [r for r in rows if r['split'] == name or name == 'all']
        by_split[name] = summarize(sample, LIMIT)
        by_split[name]['bar_delta_768_minus_384_ci95'] = paired_interval(sample)
    # Preserve varied failure modes without mining test examples.
    training = [r for r in rows if r['split'] == 'train' and r['deep']['depth'] == 3]
    top = {}
    for group in GROUPS:
        pool = [r for r in training if r['group'] == group and r['base']['best'] != r['deep']['best']]
        pool.sort(key=lambda r: -errors(r, 'base'))
        top[group] = [{'id': r['id'], 'ply': r['ply'], 'bar_gap': round(errors(r, 'base'), 3)}
                      for r in pool[:6]]
    return {
        'all_games': outcomes(games),
        'groups': {k: outcomes([g for g in games if g['group'] == k]) for k in GROUPS},
        'skipped_probes': skipped, 'threshold': LIMIT, 'scores': by_split,
        'hard_examples': top,
    }
