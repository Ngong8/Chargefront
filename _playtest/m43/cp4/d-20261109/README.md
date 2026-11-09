# CP4-D evidence index (9 November 2026)

Baseline: `milestone-4.3` @ `a8ec528e45f813223972b2f1836e6564424c96f1` plus the uncommitted CP4-B, CP4-B-R, CP4-B-P and CP4-C work.
"Before" = `prepatch/chargefront.html` (that uncommitted source, snapshotted before any CP4-D edit). "After" = working copy.

| Path | Content |
|---|---|
| `prepatch/` | pre-change HTML, formation/navigation modules, SHA-256 of every source file |
| `baseline-git.json`, `baseline-untracked.json` | starting Git state; SHA-256 of all 4,393 pre-existing untracked files |
| `preservation.json` | final comparison (`node preservation.mjs verify`) |
| `final-v3/` | **final-source** matrix (serialized): `<browser>-{before,after}-{fire,select,ammo,support}`, `<browser>-perf-{before,after}-{1,2}` (alternating), `runs.txt`, `tables.md`. The `before-*` functional runs were copied from `final/` (baseline source is unchanged by CP4-D) |
| `endless/` | real Endless wave measurements (waves 12/24/40, default and all-rifle squads): Edge before/after unsupplied, Edge after supplied, Firefox wave-24 spot checks; `tables.md` |
| `regression-v2/` | existing CP4-B/CP4-B-R suites and the CP4-C simulation/native suites against the final candidate, both browsers |
| `final/`, `regression/` | earlier runs, superseded (see below). Kept for transparency |
| `superseded-final-v2-overlapped-runs/` | a matrix taken while two harness processes overlapped by mistake (script edited while running); outcomes passed except a test-accounting issue, but timings are unreliable. Superseded by `final-v3/` |
| `scratch-*` | development receipts (not acceptance evidence) |

Why `final/` and `regression/` are superseded: they were taken before the last product change (HOLD back-off: a HOLD member no longer treats itself as "walking to a clear-lane spot"). `final/edge-after-fire` and `firefox-after-fire` recorded the unbounded HOLD blocked-attempt counter that led to that fix (plus a cumulative-counter accounting flaw in the test itself, corrected to per-run deltas). Their logs for the later `after-*` jobs were overwritten by a failed relaunch; their `report.json` files are intact.

Endless receipts record the HTML hash taken before that last change; the change cannot influence those runs (HOLD was not used, and the change only affects the HOLD blocked-attempt counter).

Selection screenshots (with the old 34 px box and the new region overlaid) are in `final-v3/edge-after-select/select-*.png`.
Reproduce: `node tests/squad-support-browser.mjs [firefox] [--baseline] --section=fire|select|ammo|support|perf`; `node tests/squad-support-endless.mjs [firefox] [--baseline] --mode=unsupplied|supplied --waves=12,24,40` with a fresh `CF_ARTIFACT_DIR`.
