# CP4-E evidence — integrated validation and release candidate (9 Nov 2026)

Report: [`MILESTONE-4.3-CP4-E.md`](../../../../MILESTONE-4.3-CP4-E.md). Open [`INDEX.html`](INDEX.html) for a linked index.
Source under test: `chargefront.html` raw SHA-256 `2afa46b6acdfe2b22eab6bdb20d428f03ae78a089a17084e61c93397e4dc5606` (+ `src/*` in `final/source-sha256-*-matrix.txt`; identical before and after the matrix).

| Path | Content |
|---|---|
| `node-baseline/` | first Node run against the integrated source (7 of 24 failing) with raw failure output |
| `node-final.txt`, `node-final/results.json` | `tests/m43-suite.mjs` final classification (21 direct pass, 6 superseded, exit 0) |
| `test-compat-prepatch/` | pre-edit copies of the two tracked tests changed for harness compatibility (local only) |
| `final/` | serialized browser matrix on the final source: `runs.txt` (exit codes), `perf-*` (candidate vs pre-CP4-D), `supply-*` (16 checks each), `economy-*`, `endless-*`, `audio-unlock-*`, `render-leak-out/`, `render-minimap-out/`; `*-patched` = Firefox build-path workaround copies |
| `perf-summary.md/json`, `endless-summary.md`, `render-summary.md`, `aim-geometry.json` | derived tables |
| `receipt-audit.json` | receipts per evidence group whose `sourceHashes` equal the final hashes |
| `preservation.mjs`, `preservation.json`, `baseline-git.json`, `baseline-untracked.json` (local only), `git-status-before.txt`, `stash-before.txt` | Git/untracked preservation (E-start + CP4-B/B-R/B-P/C/D manifests) |
| `commit-list.txt`, `commit-list.pathspec.txt`, `exclude-list.txt`, `commit-plan.mjs` | recommended explicit commit list / exclusions (nothing staged) |
| `final-matrix.sh`, `run-node.sh`, `*-summary.mjs`, `receipt-audit.mjs`, `aim-geometry.mjs` | reproduction scripts |
