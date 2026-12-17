# Gate 01 R3.2 Phase B · Independent cloud regression

**Gate 01 remains BLOCKED. No release approval, P04, Windows changes, commit, push, merge or deploy by this track.**

## Provenance

- Coordinator's reports branch read at `d11fa5cd731ae7515b4e1e4a097662ac9a938824`.
- Verified clean detached R3 `6ba0e71b3dfab25d5df29201c4aead58c51c7d82`, tree `490357e7dd05c1a23489ae17b627cb2bed5b096b`.
- GitHub blob verified as 46,115 bytes, SHA-256 `4962eadfd17e96aaab315862a6cb269061c15ae26fd5363f70b97214f9bea44a`. Independently ran `git apply --check --index`, `git apply --index`, `git diff --cached --check`, and `git write-tree` = `da0c1119c77e6cb381c0a1ec07481c92220bf996`. No unstaged product edits.
- Linux, Node v22.24.0, npm 11.21.3, Chromium headless shell 159.0.8154.6. All stateful tests were isolated and synthetic; no production source or credentials consulted.

## Evidence

| Group | Result | Boundary |
| --- | --- | --- |
| Lockfile install and build | exit 0, exit 0 | All workspaces. |
| Shared unit | 411 passed (411) | Original workspace run. |
| Server unit | 124 passed (124) | Original 123/124 with inherited restrictive umask 077: original `outbox.test.ts:191` needs mkdir(0755) to remain 0755; filesystem created 0700 instead. Full server rerun with normal umask 022 under the same private parent. Test, code, and timeout unchanged. |
| Web unit | 1062 passed (1062) | Original workspace run. |
| R3.1 result-boundary / R3.2 capability unit subset | Tests  32 passed (32) | GameBoard, OnlineGame, useOnline. Subset, detached from full browser verification. |
| Root frontend startup | 1/1 | Entry point, deep-route reload, static asset 404 and private QA headers. |
| Gate disposable DB + recovery | 34/34, 0 skips | Real disposable PostgreSQL + app + Socket.IO + Stockfish; synthetic HTTP adapter supplies Auth/REST, not GoTrue/PostgREST. |
| Chromium `@pr-smoke` | 11/11 in 1.1m | Actual Chromium, Vite, fixture authentication. Not online play across versions. |
| POSIX app `SIGUSR2` | 1/1 | Actual backend entrypoint, only spawned child signaled, disposable PostgreSQL / HTTP adapter. |

The process-level drain test started a live private game, a queued player and a separate room. Signal closed admissions without interrupting live play; a replacement reclaimed the same match and another replacement reclaimed saving state. There was one committed casual row while the adapter held its response; neither player received a result or an advancing clock. A second signal did not release it. Receipt released exactly one result per player with identical frozen clocks; only then did readiness report `drained`. Casual ledger count 0. The distinct ranked disposable suite exercised 19/20-ply eligibility, 10+0 and 5+3, recovery before/after commit, repeat same ID, Stockfish WASM at depth 18 across 14 positions, and two ledger rows for one settled eligible game.

## Not established here

No official GoTrue/PostgREST app path or true two-browser backend-version matrix on this cloud track; those are tracked separately on Windows. No production rollout or target engine validation, physical failure test, full manual UX run, or cross-process live match restore. Drain status is not proof the review backlog, legacy outbox or settlement ledger is empty.

To reproduce: verify the patch and staged tree before running `npm ci`, `npm run build`, `npm test --workspaces -- --maxWorkers=2` (standard test umask 022 under private parent), `node --test scripts/gate01-r3-frontend-smoke.cjs`, `node --test --test-concurrency=1 supabase/tests/*.test.cjs` with pinned disposable fixtures, and `npm run test:e2e -w web -- --grep @pr-smoke --workers=2 --forbid-only`.
