"""Select one v3 root per seed using position metadata, without consulting winners."""
import json
from collections import Counter
from pathlib import Path
from statistics import median
import sys

folder = Path(sys.argv[1])
pool = sorted((json.loads(line) for i in range(4) for line in (folder/f'pool{i}').read_text().splitlines()), key=lambda g:g['id'])
assert len(pool) == len(set(g['id'] for g in pool)) == 640
taken = set()
roots = []
picked = []
for climate, k in [('ice', 1), ('lava', 1), ('disaster', 2)]:
    def select(groups, count, piece=None):
        candidates = []
        for g in pool:
            if g['id'] in taken or g['climate'] != climate:
                continue
            for x in g['options']:
                if x['group'] not in groups:
                    continue
                if piece and g['actions'][x['cut']-2].get('piece') != piece:
                    continue
                # Keep emergency positions and scarce card-only defenses. Prefer active
                # weather and small but nontrivial endings, mixing material levels.
                target = 6 + (g['id']//12 % 5)
                rank = (x['group'] != 'cardOnly', not x['emergency'], not x['weather'],
                        abs(x['pieces'] - target), -x['ply'], g['id'])
                candidates.append((rank, g, x))
        candidates.sort(key=lambda row: row[0])
        balances = Counter()
        for _ in range(count):
            _, g, x = min((row for row in candidates if row[1]['id'] not in taken),
                          key=lambda row: (row[0][:2], balances[row[2]['turn']], row[0][2:]))
            balances[x['turn']] += 1
            taken.add(g['id'])
            roots.append(dict(id=g['id'], group=x['group'], nodes=96, prefix=g['actions'][:x['cut']]))
            picked.append(x)

    select(['cardOnly','single'], 16*k)
    for p in 'pnbrq':
        select(['reinforce'], 2*k, p)
    select(['fog'], 10*k)
    select(['limited'], 22*k)
    select(['check'], 38*k)
assert len(roots) == 384
roots.sort(key=lambda x: x['id'])
(folder/'roots.json').write_text(json.dumps(roots, separators=(',',':')))
for group in sorted(set(x['group'] for x in picked)):
    rows = [x for x in picked if x['group']==group]
    print(group,len(rows), 'pieces/ply',median(o['pieces'] for o in rows),median(o['ply'] for o in rows),
          'hidden',sum(o['hidden'] for o in rows),'paid',sum(o['card'] for o in rows),'danger',sum(o['emergency'] for o in rows))
