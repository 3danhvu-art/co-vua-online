"""Replay the paired data and compute results at the seed (paired) level."""
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
from hashlib import sha256
from math import comb
from pathlib import Path
from statistics import median
from subprocess import run
from tempfile import TemporaryDirectory
import argparse
import gzip
import json
import random

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[3]
HARD = ('check', 'single', 'limited', 'cardOnly')


def read_back(folder, jobs):
    audit = folder/'audit.cjs'
    run([ROOT/'node_modules/.bin/esbuild', HERE/'audit.ts', '--platform=node',
         '--bundle', '--log-override:empty-import-meta=silent', '--outfile='+str(audit)],
        cwd=ROOT, check=True)

    def shard(i):
        result = run(['node', audit, HERE/'games.jsonl.gz', HERE/'probes.jsonl.gz', str(i), str(jobs)],
                     check=True, cwd=ROOT, stdout=-1)
        return [json.loads(line) for line in result.stdout.splitlines()]

    with ThreadPoolExecutor(jobs) as threads:
        rows = sorted((row for chunk in threads.map(shard, range(jobs)) for row in chunk), key=lambda r:r['id'])
    assert len(rows) == len(set(r['id'] for r in rows)) == 400
    assert Counter(r['group'] for r in rows) == dict(opening=16, fog=40, reinforce=40,
                                                     single=51, cardOnly=13, check=152, limited=88)
    assert Counter(r['climate'] for r in rows) == dict(ice=100, lava=100, disaster=200)
    return rows


def duel(rows):
    counts = Counter(g['outcome'] for r in rows for g in r['details'])
    assert counts['cap'] == 0
    points = {'win':1,'draw':.5,'loss':0}
    scores = [sum(points[g['outcome']] for g in r['details'])/2 for r in rows]
    return dict(pairs=len(rows), **counts, scorePct=round(100*sum(scores)/len(scores),3),
                better=sum(s>.5 for s in scores), tied=scores.count(.5), worse=sum(s<.5 for s in scores))


def uncertainty(rows):
    # Resample whole pairs within each climate/group. Keep the selected mix fixed.
    strata = {}
    for r in rows:
        value = sum({'win':2,'loss':0,'draw':1}[g['outcome']] for g in r['details'])
        strata.setdefault((r['climate'],r['group']),[]).append(value)
    rng = random.Random(5600)
    scores = sorted(sum(sum(rng.choices(block, k=len(block))) for block in strata.values())
                    for _ in range(10000))
    pct = [round(25*scores[i]/len(rows),3) for i in [249,9749]]
    results = duel(rows)
    a,b = results['better'],results['worse']
    p = min(1,2*sum(comb(a+b,i) for i in range(min(a,b)+1))/2**(a+b))
    return dict(bootstrap95Pct=pct, pairedSignP=round(p,4))


def defense(rows, current):
    games = [(r,g) for r in rows for g in r['details'] if (g['current']==r['side'])==current]
    def risks(key):
        return Counter(g[key]['kind'] if g[key] else 'hiddenRoot' for r,g in games)
    return dict(won=sum(g['winner']==r['side'] for r,g in games),
                drawn=sum(not g['winner'] for r,g in games),
                lost=sum(g['winner'] not in (None,r['side']) for r,g in games),
                lostWithinTwoPlies=sum(g['winner'] not in (None,r['side']) and g['plies']<=2 for r,g in games),
                firstCard=Counter(a['card'] for _,g in games for a in g['first'] if 'card' in a),
                changedAt384=sum(g['first']!=g['deep'] for _,g in games),
                risk96=risks('regular'),risk384=risks('deeper'),
                avoidable={key:[r['id'] for r,g in games if r.get('safe') and g[key]['kind']=='exposed']
                           for key in ['regular','deeper']})


def spells(rows):
    games = [g for r in rows for g in r['details']]
    matched = [g for g in games if g['held']]
    live = [g for g in matched if g['used']['outcome']==g['held']['outcome']=='live'
            and g['used']['deltaPly']==g['held']['deltaPly']==0]
    net = [g['used']['net']-g['held']['net'] for g in live]
    return dict(roots=len(rows),matched=len(matched),
                casterFinal=Counter('draw' if not g['winner'] else 'win' if g['owner']==g['winner']
                                    else 'loss' for g in games),
                shortOutcomes=Counter(g['used']['outcome']+' vs '+g['held']['outcome'] for g in matched),
                comparableMaterial=len(net),medianNetChangeCp=median(net) if net else None,
                bumps=sum(g['used']['bumps'] for g in games),
                gamesWithBumps=sum(g['used']['bumps']>0 for g in games),
                fakeTurns=sum(g['used']['fake'] for g in games),
                revealed=sum(g['used']['revealed'] for g in games),
                lostBeforeReveal=sum(g['used']['lostBeforeReveal'] for g in games))


def summary(rows):
    hard = [r for r in rows if r['group'] in HARD]
    cases = []
    for r in hard:
        g = next(g for g in r['details'] if g['current']==r['side'])
        if g['regular'] and g['regular']['kind']=='exposed' and (r.get('safe') or g['deep']!=g['first']):
            cases.append(dict(id=r['id'],group=r['group'],climate=r['climate'],side=r['side'],
                              first=g['first'],response=g['regular'],deep=g['deep'],afterDeep=g['deeper']))
    events = Counter()
    for r in rows:
        for g in r['details']:
            events.update(g['events'])
    return dict(sha256={p.name:sha256(gzip.decompress(p.read_bytes())).hexdigest()
                        for p in [HERE/'games.jsonl.gz',HERE/'probes.jsonl.gz']},
                prefixActions=sum(r['prefix'] for r in rows),
                botActions=sum(g['actions'] for r in rows for g in r['details']),
                overall={**duel(rows), **uncertainty(rows)},
                reasons=Counter(g['reason'] for r in rows for g in r['details']),
                byGroup={k:duel([r for r in rows if r['group']==k]) for k in HARD+('opening','fog','reinforce')},
                byWeather={k:duel([r for r in rows if r['climate']==k]) for k in ['ice','lava','disaster']},
                hard={**duel(hard), **uncertainty(hard), 'check':sum(r['check'] for r in hard),
                      'visible':sum(r['visible'] for r in hard), 'paidAvailable':sum(r['paid'] for r in hard),
                      'differentFirst':sum(r['details'][0]['first']!=r['details'][1]['first'] for r in hard)},
                defense={k:{name:defense([r for r in hard if k in ('all', r['group'], r['climate'])],new)
                            for name,new in [('current',True),('baseline',False)]}
                         for k in ('all',*HARD,'disaster')},
                cardWindows={k:spells([r for r in rows if k in (r['group'],r.get('piece'))])
                             for k in ('fog','reinforce','p','n','b','r','q')},
                cardEscapes={str(r['id']):r['escape'] for r in hard if 'escape' in r},
                critical=cases, events=events)


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--jobs',type=int,default=4)
    parser.add_argument('--write',action='store_true')
    args = parser.parse_args()
    with TemporaryDirectory() as temp:
        data = summary(read_back(Path(temp), args.jobs))
    path = HERE/'summary.json'
    if args.write:
        path.write_text(json.dumps(data, indent=2, sort_keys=True)+'\n')
    else:
        assert data == json.loads(path.read_text()), 'Unexpected change in replay or metrics'
    print(data['overall'],data['hard'])
