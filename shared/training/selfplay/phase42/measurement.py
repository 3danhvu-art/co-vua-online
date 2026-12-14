"""Statistics from completed labels, admissible public snapshots and paired game histories."""
from collections import Counter, defaultdict
from hashlib import sha256
from math import tanh
from pathlib import Path
from statistics import mean
from random import Random
import gzip
import json
import sys

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / 'expanded'))
from report import paired_interval, SPLITS
from analyze import base, more, measure, avg, share


def read(path):
    return [json.loads(line) for line in gzip.decompress(path.read_bytes()).splitlines()]


def require(value, detail):
    if not value:
        raise ValueError(detail)


def restriction_check(pairs):
    # The selected static weight must also generalize to deeper internal labels.
    def error(change):
        return avg(abs(share(sum(f.values()) + change * (f['mobility'] + f['restriction'])) - share(score))
                   for f, score in pairs)
    return dict(n=len(pairs), baseline=error(0), reduced=error(-0.25))


def legacy(records):
    seen = {p['hash'] for g in read(HERE.parent / 'phase4.jsonl.gz') for p in g['probes']}
    before = json.loads((HERE.parent / 'expanded/phase41.json').read_text())['scores']
    rows = []
    games = read(HERE.parent / 'expanded/phase4-2000.jsonl.gz')
    require([r['id'] for r in records] == [g['id'] for g in games if g['probe']], 'missing benchmark')
    for r in records:
        g = games[r['id']]
        p = g['probe']
        if p['hash'] not in seen:
            rows.append(dict(p, seed=g['seed'], split=g['split']) | r)
            seen.add(p['hash'])
    results = {}
    for split in (*SPLITS, 'all'):
        sample = [r for r in rows if split == 'all' or r['split'] == split]
        old = measure(sample, base)
        new = measure(sample, more)
        for k in ['nodes', 'matches', 'bar_mae', 'missed_decisive']:
            require(old[k] == before[split]['after'][k], '4.1 baseline changed: ' + k)
        ref = [(r['factors'],r['deep']['score']) for r in sample if r['deep']['depth'] == 3]
        results[split] = dict(positions=len(sample), reference=len(ref), limits=restriction_check(ref),
                              baseline=old, adaptive=new, interval=paired_interval(sample))
    return results


def calibration(points, key):
    # Keep every cap visible, especially in the +3 bin. Score from the advantaged side.
    bins = defaultdict(Counter)
    for p in points:
        cp = p[key]['score']
        label = next(label for bound, label in [(50,'0-49'), (150,'50-149'), (250,'150-249'),
                     (350,'250-349'), (500,'350-499'), (900,'500-899'), (50000,'900+'), (100001,'decisive')]
                     if abs(cp) < bound)
        if p['reason'] in ['blocked','cap']:
            result = p['reason']
        elif not p['winner']:
            result = 'draw'
        else:
            result = 'win' if (p['side'] == p['winner']) == (cp >= 0) else 'loss'
        bins[label][result] += 1
    out = {}
    for k, c in bins.items():
        n = c['win'] + c['loss'] + c['draw']
        out[k] = dict(c, complete=n, win_pct=round(100*c['win']/n, 2) if n else None)
    return out


def abilities(points):
    groups = defaultdict(list)
    spent = Counter()
    for p in points:
        spent.update(p['spent'])
        for skill in p['skills']:
            key = skill['code']
            groups[key].append(skill)
            if '+' not in key:
                for tag in (p['stage'], 'weather' if p['weather'] else 'clear',
                            'cards' if p['group'] == 'cards' else 'no_cards'):
                    groups[f'{key}/{tag}'].append(skill)
    out = {}
    for k, rows in groups.items():
        out[k] = dict(n=len(rows), cp=avg(r['cp'] for r in rows), extra_moves=avg(r['moves'] for r in rows),
                      interaction=avg(r['interaction'] for r in rows if 'interaction' in r),
                      factors={f: avg(r['factors'].get(f,0) for r in rows)
                               for f in set().union(*(r['factors'] for r in rows))})
    return dict(spent=spent, removal=out)


def panel(points):
    pool = [p for p in points if p['deep']]
    rows = [p for p in pool if p['deep']['n16384']['depth'] == 3]
    def compare(key):
        def trial(p):
            return p['base'] if key == 'n768' else p['adaptive'] if key == 'adaptive' else p['deep'][key]
        return dict(nodes=avg(trial(p)['nodes'] for p in pool),
                    depth=Counter(trial(p)['depth'] for p in pool),
                    matches=sum(trial(p)['best'] == p['deep']['n16384']['best'] for p in rows),
                    bar_mae=avg(abs(share(trial(p)['score']) - share(p['deep']['n16384']['score'])) for p in rows))
    special = [p['deep'] for p in pool if p['deep']['n65536']]
    complete = [p for p in special if p['n65536']['depth'] == 4 and p['n16384']['depth'] == 3]
    ref = [(p['factors'],p['deep']['n16384']['score']) for p in rows]
    return dict(sample=len(pool), reference=len(rows), limits=restriction_check(ref),
                levels={k:compare(k) for k in ['n768','adaptive','n2048','n4096','n16384']},
                n65536=dict(n=len(special), depth=Counter(r['n65536']['depth'] for r in special),
                            compared=len(complete), matches=sum(r['n65536']['best']==r['n16384']['best'] for r in complete)))


def weights(points):
    # Exploratory, only the static evaluation. Avoid using the same engine as a win label.
    eligible = [p for p in points if p['reason'] not in ('cap','blocked') and abs(p['base']['score']) < 50000]
    groups = dict(tempo=['extra','tempo'], limits=['mobility','restriction'], risk=['risk'],
                  skills=['initiative','cost','reserve'], weather=['weather'])
    def loss(p, fields, weight):
        cp = sum(p['factors'].values()) + (weight-1)*sum(p['factors'][k] for k in fields)
        predicted = (1 + tanh(cp / 700)) / 2
        actual = 0.5 if not p['winner'] else float(p['winner'] == p['side'])
        return (predicted - actual)**2

    def metric(rows, fields, weight):
        return round(mean(loss(p, fields, weight) for p in rows), 7)

    def interval(rows, fields, weight):
        pairs = defaultdict(list)
        for p in rows:
            pairs[p['id']//2].append(loss(p,fields,weight) - loss(p,fields,1))
        pool = [(sum(group), len(group)) for group in pairs.values()]
        rng = Random(4283)
        deltas = []
        for _ in range(2000):
            sample = rng.choices(pool, k=len(pool))
            deltas.append(sum(s for s, _ in sample)/sum(n for _, n in sample))
        deltas.sort()
        return [round(deltas[i], 7) for i in (49,1949)]
    splits = {s:[p for p in eligible if p['split']==s] for s in SPLITS}
    results = {}
    for group, fields in groups.items():
        choices = [1,0.75,1.25]
        selected = min(choices, key=lambda v: metric(splits['train'], fields, v))
        results[group] = dict(candidate=selected, test_delta_ci95=interval(splits['test'],fields,selected), **{
            s:dict(n=len(rows), baseline=metric(rows,fields,1), proposed=metric(rows,fields,selected))
            for s,rows in splits.items()})
    return results


def report(path):
    games = read(path/'games.jsonl.gz')
    probes = read(path/'probes.jsonl.gz')
    require([g['id'] for g in games] == [r['id'] for r in probes] == list(range(5000)), 'missing games')
    require(len({g['seed'] for g in games}) == 2500, 'seeds')
    require(Counter(g['group'] for g in games) == {k:1000 for k in ('control','weather','combo','cards','special')}, 'groups')
    seen, points, events = set(), [], Counter()
    blocked = []
    for g, r in zip(games, probes):
        partner = games[g['id'] ^ 1]
        require(all(g[k]==partner[k] for k in ['split','seed','group','stage','climate']), 'pair')
        require(g['actions'][:4] == partner['actions'][:4], 'opening')
        require(len(g["actions"]) <= 192 and (g["reason"] != "cap" or len(g["actions"]) == 192), 'cap')
        require(not any(a.get('card')=='ghost' for a in g['actions']), 'obsolete ghost card')
        require((g['reason'] == 'blocked') == bool(r['blocked']), 'blocked')
        if r['blocked']:
            blocked.append(g['id'])
        events.update(r['events'])
        p = r['point']
        if p:
            require(8 <= p['ply'] < len(g['actions']), 'sample ply')
            require(p['base']['nodes'] <= 768 and p['adaptive']['nodes'] <= 2048, 'budget')
            if p['deep']:
                for k, row in p['deep'].items():
                    require(not row or row['nodes'] <= int(k[1:]), 'reference budget')
        if p and p['hash'] not in seen:
            points.append(p | {k:g[k] for k in ('id','reason','winner','split','group')})
            seen.add(p['hash'])
    require(blocked == [x['id'] for x in read(path/'recovery.jsonl.gz')], 'stuck positions')
    verify = read(path/'verification.jsonl.gz')
    prior = legacy(read(path/'benchmark.jsonl.gz'))
    require(len(verify) == prior['all']['adaptive']['missed_decisive'], 'missing decisive crosscheck')
    return dict(hashes={s:sha256(gzip.decompress((path/(s+'.jsonl.gz')).read_bytes())).hexdigest()
                        for s in ['games','probes','benchmark','recovery','verification']},
                events=events, actions=sum(len(g['actions']) for g in games),
                reasons=Counter(g['reason'] for g in games), blocked=blocked,
                groups={k:Counter(g['reason'] for g in games if g['group']==k) for k in {g['group'] for g in games}},
                live_depth=Counter(p['adaptive']['depth'] for p in points),
                positions=len(points), splits=Counter(p['split'] for p in points),
                calibration={key:{s:calibration([p for p in points if s=='all' or p['split']==s], key)
                                  for s in (*SPLITS,'all')} for key in ('base','adaptive')},
                crosscheck=dict(depth=Counter(v['depth'] for v in verify),
                                exact=sum(v['best']['score']==v['reference'] for v in verify)),
                weights=weights(points), panel=panel(points), abilities=abilities(points),
                legacy=prior)
