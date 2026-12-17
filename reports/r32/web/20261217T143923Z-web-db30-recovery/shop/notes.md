# Full-DB30 Shop exit correction (AI Web)

Scope: ordinary Shop tests on a disposable, loopback-only PGlite environment. No backend, worker, stockfish, browser, active target, deadlock reproduction, or production dependency. Coordinator input b73a2dccb136ed398f52a5c290b5c1c13ed77b9e; historical Web evidence e5b2e69e70f711cce5d00ea3f8ba964720e84547.

**Historical record:** the original aggregate field `full_db30_shop=15` was mislabeled. Its collector, as confirmed by the original Web operator, counted `grep '^# pass' ... | awk '{print $3}'`. Repeating that extraction on the checksum-verified original TAP returns 15. It is not a recorded child or shell exit status. The original launcher gathered a wait status separately but it was not retained in the final artifact; original exit unverified. The original files remain unchanged.

**Independent new run:** Node 22.24.0, PGlite 0.6.3, pinned fixture-only and SQL-only composition, SQL-QA tree `48fdd2ff4c8f5f39ec7cc9c6d68189a0ba02d6ca`. The SHA-256 manifest pinned all 30 ordered migrations. Original Shop source and published supplemental runner, lineage manifest, and namespace helper matched published file digests. The runner required the final settlement trigger to be enabled, security-definer, and contain the narrowed row lock in every fixture while preserving exact original assertion bytes. All 15 test names and order match the original log. The test process had only loopback in a separate OS network namespace.

| Measurement | Value |
|---|---:|
| Namespace launcher / unmodified Shop wrapper exit | 0 |
| Direct `node --test` child exit | 0, no signal or spawn error |
| Independent TAP/receipt parser exit | 0 |
| TAP | 15 PASS, 0 FAIL, 0 skipped, 0 canceled or TODO |

The monitor observes only the result of the existing `spawnSync` call, writes a separate child receipt, then returns the result unmodified. It does not alter the runner, source or tests. The parser verifies the terminal summary, test numbering and names, exact DB30 and loopback guards, plus child and launcher statuses; its own shell status is captured after it returns. These measurements do not change W04 or establish recovery or release readiness.

## Reproduction

1. On Linux with unprivileged user+network namespaces and utilities `unshare`, `python3`, `git`, `sha256sum`, construct the exact DB30 `supabase/` scratch tree from pinned R3 and the two Shop SQL + Shop test at #110, applying the two exact historical review-only fixture and SQL patches to that DB29 composition. Verify the tree shown above and exactly 30 SQL hashes using the published `db30.sha256`. Do not use an existing DB connection.
2. At the scratch root, place the unchanged `loopback-only.py`, `shop-full-chain.qa.cjs`, and manifest from the historical release; put the composed tree at `db30/supabase/`. Copy the original published TAP as `prior-db30-shop-full.tap`. The SHA-256 receipts and inputs used here are in `input-check.txt` and `input-supplement.sha256`; the latter expects the old names shown there.
3. Set `NODE22` to an absolute Node 22.24.0 executable, `PGLITE063` to an absolute directory of the verified PGlite 0.6.3 package, and place `observe-shop-child.cjs` and `postprocess-shop.py` at scratch root. Run in Bash:

```sh
set +e
env -i PATH=/usr/bin:/bin LANG=C.UTF-8 EVENT_TEST_PGLITE_PATH="$PGLITE063" \
  unshare --user --map-root-user --net /usr/bin/python3 loopback-only.py \
  "$NODE22" --require "$PWD/observe-shop-child.cjs" shop-full-chain.qa.cjs \
  >shop-run.tap 2>shop-run.stderr
outer=$?
printf 'namespace_runner_exit=%s\n' "$outer" >process-exit.txt
/usr/bin/python3 postprocess-shop.py >shop-results.json 2>shop-postprocess.stderr
post=$?
printf 'tap_postprocessor_exit=%s\n' "$post" >>process-exit.txt
grep '^shop_child_receipt=' shop-run.stderr >shop-child-receipt.txt
```

Do not pipe the test itself to another process when collecting its status.
