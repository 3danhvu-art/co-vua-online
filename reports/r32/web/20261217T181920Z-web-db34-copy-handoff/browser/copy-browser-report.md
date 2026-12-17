# DB34 Shop notice: focused browser acceptance

**10/10 cases passed in real Chromium with synthetic loopback RPC; build and runner exited 0.** Node TAP counts 11/11 including the suite parent, with no failures or skips. This is QA for proposal `f020bb3376b4ba57ae4f26dbdf2d5847630b8d26` on frozen Web `9488e6029a32b4801474292bf529146c6e0e7b11`, not a deployment or a change to Gate 01.

Read GitHub coordinator [46460d4](https://github.com/3danhvu-art/co-vua-online/blob/46460d42f9280e3cb5c497abc96f62cf12f7a9d7/reports/r32/coordinator/db34-independent-review.md). Independently checked the proposal changes only the value of `shopv2.modeUnknown`: one replacement in each of vi, en-US, de, zh-CN, and zh-TW. The proposal patch SHA-256 is `6ce38e2625b790fd3815f9d2044a30fc5384698536805baeeb95220dbd0c074f`. No logic, prior migration, original test, or older log was changed. The [previous browser results, including original failures](https://github.com/3danhvu-art/co-vua-online/blob/e03d3ce66580206155f1d52415dd73186126080c/reports/r32/web/20261217T174943Z-web-db34-browser-recheck/browser/report.md), remain separate.

| Case | Observed |
| --- | --- |
| Network capability request fails | Chromium aborts the request without issuing an HTTP call; vi/en-US/de/zh-CN/zh-TW display the exact new copy. English (UK) keeps `en-GB` as the document language and displays the updated en-US fallback. |
| Capability RPC missing | A distinct synthetic HTTP 404 carrying `PGRST202` displays the unchanged update-required notice in Vietnamese and English, not the network notice. |
| Shop paused | The valid paused response shows the unchanged pause notice in Vietnamese and English, not the network or update-required notices. |
| Existing pending chest, vi and en-US | The fixture seeds one account-scoped intent. The initial lookup, an explicit check, and reload after completion are read-only. “Not now” / “Để sau” closes the explicit-resolution dialog without a resolver call or a new read. A separate explicit confirmation sends one resolver call with the matching owner and request; the fixture returns the exact terminal-cancelled response. |

In all 10 cases bundle, single-item, and chest purchase controls stayed disabled with sufficient mock funds. There were **8 browser capability aborts, 4 HTTP capability responses, 6 matching receipt reads, 2 explicit resolver calls, and 0 quote, v2, or legacy write calls**. Every case retained mock wallet 60,000, zero ledger rows, and zero grants. The two resolver writes are only fixture cancellation flags, not economy writes. The [English](network-en-US.png) and [Vietnamese](network-vi.png) banner crops were inspected and show no account information, address bar, keys, or request IDs.

[Matrix](copy-browser-matrix.tsv) · [TAP](copy-browser.tap) · [Exit](copy-browser-exit.txt) · [Observations](copy-browser-results.json) · [Provenance](copy-browser-provenance.txt)

## Reproduce in disposable loopback

1. Build from the exact proposal tree using Node 22.24.0 and the original dependency lock SHA-256 recorded in provenance. In a clean environment set `VITE_SUPABASE_URL=http://127.0.0.1:43962`, `VITE_SERVER_URL=http://127.0.0.1:43962`, and a dummy `VITE_SUPABASE_PUBLISHABLE_KEY` for `npm run build -w web`. Use local dependencies and writable temporary storage.
2. Use Chromium 158.0.8127.0, Playwright 1.65.2, and local serve-handler. Set `QA_CHROMIUM` to that executable, `QA_PLAYWRIGHT` and `QA_STATIC` to the local modules, and `QA_WEB_DIST` to the built Web directory. Run `unshare --user --map-root-user --net python3 loopback-only.py "$NODE22" --test copy-browser.cjs` with the namespace wrapper pinned in provenance. Keep the wrapper exit separately from TAP. The runner requires loopback only/no IPv4 route and rejects browser requests outside its two fixture loopback origins.
3. Compare the matrix and per-case counts, not timestamps. The runner generates its fixture UUIDs afresh and never prints them.

**Not run here:** real PostgreSQL, GoTrue/PostgREST, cross-version transfer of saved request state, or target-environment pause/drain. The synthetic preseed only proves behavior of the patched Web client when a matching request exists, not that any legacy version can retain one. App/CLI owns that separate test. Gate 01 stays BLOCKED.
