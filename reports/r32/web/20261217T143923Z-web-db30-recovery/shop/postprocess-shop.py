"""Summarize TAP, exact fixture guards and external receipts independently."""
import json
import pathlib
import re

def load(name):
    return pathlib.Path(name).read_text(encoding="utf-8")

def tap(text):
    terms = re.findall(r"^# (tests|suites|pass|fail|cancelled|skipped|todo) (\d+)$", text, re.M)
    if len(terms) != 7:
        raise ValueError(f"Incorrect TAP summary cardinality: {len(terms)}")
    summary = {key: int(num) for key, num in terms}
    if len(summary) != 7:
        raise ValueError("Repeated TAP summary fields")
    if not re.search(r"^1\.\.15$", text, re.M):
        raise ValueError("Expected single TAP 15-test plan")
    cases = [(int(n), name) for n, name in re.findall(r"^ok (\d+) - (.+)$", text, re.M)]
    if [n for n, _ in cases] != list(range(1, 16)) or re.search(r"^not ok ", text, re.M):
        raise ValueError("Subtests missing, duplicated, misnumbered, or failed")
    return summary, cases

before, old_cases = tap(load("prior-db30-shop-full.tap"))
stdout = load("shop-run.tap")
after, new_cases = tap(stdout)
if after != {"tests":15,"suites":0,"pass":15,"fail":0,"cancelled":0,"skipped":0,"todo":0}:
    raise ValueError(f"Unexpected TAP outcomes: {after}")
if new_cases != old_cases:
    raise ValueError("New/old run case names and order differ")
guard = "shop fixture=original assertion bytes; migrations=30; effective trigger required per fixture; original-file-sha256=f63706a1e0ebdb8a68c43b7fa9e855dd2ae2c33597b41bee34080f3cd1b6f90a original-git-blob=a43ae4d2119f7b3bf6292111c5c68cec4bd62e8c migration30-sha256=314eeb546f2f5cdb7b9a6b6b8e2602c3d00b3b14ba327444d91c2a59d811fbee"
if stdout.splitlines().count(guard) != 1:
    raise ValueError("Missing exact DB30 guard")
if stdout.splitlines().count("qa_network=loopback-only; ipv4_routes=0; self_connect=ok") != 1:
    raise ValueError("Missing loopback namespace receipt")
lines = re.findall(r"^shop_child_receipt=(.+)$", load("shop-run.stderr"), re.M)
if len(lines) != 1:
    raise ValueError("Missing unique child process receipt")
observed_child = json.loads(lines[0])
if observed_child != {"test_command":"node --test","status":0,"signal":None,"spawn_error":None}:
    raise ValueError(f"Nonzero child exit or unexpected receipt: {observed_child}")
outer = load("process-exit.txt").strip()
if outer != "namespace_runner_exit=0":
    raise ValueError(f"Nonzero outer exit or missing receipt: {outer}")
print(json.dumps({
    "historical_aggregate_value": 15,
    "historical_tap_summary": before,
    "historical_exit_observed": False,
    "new_runner_status": 0,
    "new_child": observed_child,
    "new_tap_summary": after,
    "new_same_case_names_and_order": True,
    "new_all30_and_effective_function_guard": True,
    "new_loopback_namespace_receipt": True,
}, indent=2))
