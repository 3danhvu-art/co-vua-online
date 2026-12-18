import csv
import datetime
import json
import os
from pathlib import Path
import subprocess
import sys
import time

w, node = (Path(x).resolve() for x in sys.argv[1:])
utc = lambda: datetime.datetime.now(datetime.timezone.utc).isoformat(timespec='milliseconds')
env = {
    'PATH': os.environ['PATH'], 'HOME': str(w / 'home'), 'XDG_CACHE_HOME': str(w / 'home/cache'),
    'TZ': 'UTC', 'LC_ALL': 'C.UTF-8', 'TERM': 'dumb', 'NO_COLOR': '1',
}
rows = list(csv.DictReader((w/'publish/plan.tsv').open(),delimiter='\t'))
assert len(rows) == 4 and len({r['tree'] for r in rows}) == 4
for row in rows:
    name, tree = row['run'], row['tree']
    repo = w/'repos'/name
    pinned = subprocess.check_output(['git','write-tree'], cwd=repo).decode().strip()
    assert pinned == tree, (name,pinned)
    dest = w/'raw'/name
    dest.mkdir()  # Fail closed if previously run.
    cmd = ['unshare','--user','--map-root-user','--net','python3',str(w/'qa/loopback-only.py'),str(node),
           '../node_modules/vitest/vitest.mjs','run','--maxWorkers=4','--reporter=default']
    start, load_in, tick = utc(), os.getloadavg(), time.monotonic()
    print(f'START {name} {start}', flush=True)
    with (dest/'vitest.full.log').open('wb') as log:
        p = subprocess.run(cmd, cwd=repo/'web', stdout=log, stderr=subprocess.STDOUT, env=env, check=False)
    elapsed = time.monotonic()-tick
    end, load_out = utc(), os.getloadavg()
    tracked_clean = subprocess.run(['git','diff','--exit-code'], cwd=repo, stdout=subprocess.DEVNULL, check=False).returncode == 0
    meta = {**row,'start_utc':start,'end_utc':end,'wall_seconds':round(elapsed,3),'exit':p.returncode,
            'load_start':load_in,'load_end':load_out,'tracked_matches_index_after':tracked_clean}
    (dest/'run.json').write_text(json.dumps(meta, indent=2)+'\n')
    print(f'DONE {name} exit={p.returncode} wall={elapsed:.3f}s tracked_clean={tracked_clean}', flush=True)
