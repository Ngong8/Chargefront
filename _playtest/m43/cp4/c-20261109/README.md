# CP4-C evidence index (9 November 2026)

Baseline: `milestone-4.3` @ `a8ec528e45f813223972b2f1836e6564424c96f1` plus the uncommitted CP4-B / CP4-B-R / CP4-B-P work.
"Before" = `prepatch/chargefront.html` (that uncommitted source, snapshotted before any CP4-C edit). "After" = working copy.

| Path | Content |
|---|---|
| `prepatch/` | pre-change HTML, navigation module, SHA-256 of every source file |
| `baseline-git.json`, `baseline-untracked.json`, `git-status-before.txt` | starting Git state; SHA-256 of all 4,168 pre-existing untracked files |
| `preservation.json` | final comparison (`node preservation.mjs verify`) |
| `final/` | **final-source** matrix: `<browser>-{before,after}-{sim,native}`, `<browser>-perf-{before,after}-{1,2}` (alternating order), `runs.txt`, `summary.json`, `tables.md`, `state-checks.txt`, `final-source-sha256.txt` |
| `regression/` | existing CP4-B/CP4-B-R suites run against the candidate (nav-fixtures/protected/native/endless, corr-hold/facing) |
| `facility-repeat/`, `facility-repeat-ff/` | 3 paired repeats of the HOLD→ASSIST facility scenario (Edge, Firefox) |
| `reversal-check/` | reversal scenario, both browsers |
| `superseded-gap-1.4/` | first full matrix, taken with a 1.4 m minimum slot gap; superseded by a 2.0 m gap after it showed slightly more doorway crowding. Kept for transparency |
| `runs/`, `scratch-*`, `edge-before-sim/` | development receipts (not acceptance evidence) |

Every candidate browser receipt records the final HTML hash `89f23d3f…8487ffa` and, for the sim/native/perf harness, formation module hash `f214f1e8…a4710`.
Reproduce: `node tests/squad-formation-browser.mjs [firefox] [--baseline] --section=sim|native|perf` with `CF_ARTIFACT_DIR` set to a fresh directory.
