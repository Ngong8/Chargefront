# CP4-B-P evidence index

Read [the report](../../../../MILESTONE-4.3-CP4-B-P.md) first. Manual gameplay review is pending.

Final sources (all `final/` receipts record these hashes): `final-source-sha256.txt`
— `chargefront.html` `7021c909…f18e`, `src/render-visibility.js` `0848bb3e…95bc`.

## Baselines and preservation

- `prepatch/`: exact CP4-B-R candidate before any rendering change (HTML, navigation and
  facility modules) plus `source-sha256.txt` of every source module. This is cohort C.
  Cohorts A (accepted) and B (incoming CP4-B) are served from `../b-r-20261108/`.
- `baseline-git.json`, `baseline-untracked.json`, `git-identity-before.txt`,
  `git-status-before.txt`: Git identity, index/stash hashes and SHA-256 of all 2,289
  pre-existing untracked files, recorded before work began (`baseline-manifest.mjs`).
- `verify-preservation.mjs` → `preservation.json`, `git-status-after.txt`: final receipt.

## Final receipts (`final/`, one serialized chain, `final/chain.log`)

| Directory | What it proves |
| --- | --- |
| `leak/` | Culling ON vs OFF rendered in the same paused frame must be pixel-identical: Edge/Firefox × M2/M3/M4 × natural/all-open/closed doors × 1,808 camera poses (rings at 1.7–70 m height around the facility, interior/doorway/partition viewpoints in 12 directions × 3 pitches). 32,544 pairs, 0 differing pixels. |
| `walk/` | Native W-key traversal with automatic doors opening/closing and 360° spins; paired ON/OFF check at the live camera every ~120 ms. 970 checks, 0 differing pixels. |
| `minimap/` | Original `drawMinimap` (injected from `prepatch/`) vs fast path into the same cleared canvas at 557 player positions, Campaign and Endless, both browsers: 0 mismatches. |
| `regression/` | 18 CP4-B/CP4-B-R behavioral suites: HOLD→ASSIST, facing, protected combat/ammo/abilities/Continue, native M2/M3/M4 traversal, Endless, fixtures. All exit 0. |
| `bench/`, `bench-supplement/` | 48 interleaved prepatch/candidate profiles (5 scenes × 2 browsers, 2–3 repeats). `r1-edge-prepatch-m4` started in mission phase 1 (12 enemies, not 15) and is excluded by `summarize.mjs`; `bench-supplement/r3-edge-prepatch-m4` replaces it. |
| `baseline/` | Accepted and CP4-B cohorts (M2, M3, Endless, both browsers). |
| `long/` | 30 s normal-speed samples of the heaviest M2/M3 views, 2 interleaved runs per cohort, with no-3D pacing controls. |
| `endless-hud-control/` | HUD-hidden control explaining Edge Endless `render()` timing (GPU backpressure). |
| `inventory/` | Draw-list attribution, render-cell statistics and pass counts per view. |
| `shots/`, `visual-diff/` | Pinned-camera screenshots (prepatch, prepatch repeat, candidate) and pixel diffs; HUD canvas PNGs and minimap hashes. 3D diffs include same-build run-to-run noise. |
| `state/` | 11 node checks; the two CP4-B whole-source gates fail by design and pass on the stripped source inside `render-performance-preservation`. |
| `performance-summary.{json,csv}`, `performance-table.md`, `report-tables.md` | Aggregates (`summarize.mjs`, `report-tables.mjs`). |

## Superseded / exploratory (retained, not acceptance evidence)

- `prefinal/`: receipts from earlier candidate revisions. `prefinal/final-v1-two-blocks` is a
  complete chain for the two-block visibility graph (sources `db03e3c7…`/`fecc8eca…`);
  `prefinal/final-v2-aborted-doc-fix` was stopped to correct a stale module comment.
  `prefinal/walk-leak/edge-m3` is the 1-pixel leak (door 0.1 mm from closed) that led to the
  exact-closure rule. `prefinal/bench` etc. are pre-final measurements; batching ablations are
  in `scratch/ablation1`, `scratch/ablation2`.
- `rejected/render-batching.js`, `rejected/chargefront-with-batching.html`: the implemented and
  rejected static batching layer.
- `scratch/`: exploratory probes (CPU profiles `cpu1`, GL counts `gl2`, GPU timer/viewport
  diagnostics `gpu1`, Firefox pacing `ffview1`, `edgepace1`, early leak runs). Some early probes
  used intermediate harness versions; they informed decisions but are not final measurements.
- `superseded-*` inside `prefinal/`: setup attempts with harness errors (no results).

## Reproduce

```
node tests/render-performance-preservation.mjs
node tests/render-performance-run.mjs --suite=leak --out=FRESH_DIR
node tests/render-performance-run.mjs --suite=walk --out=FRESH_DIR
node tests/render-performance-run.mjs --suite=minimap --out=FRESH_DIR
node tests/render-performance-run.mjs --suite=bench --out=FRESH_DIR
node tests/render-performance-run.mjs --suite=long --out=FRESH_DIR
node tests/render-performance-run.mjs --suite=shots --out=FRESH_DIR
node _playtest/m43/cp4/b-p-20261108/regression-run.mjs FRESH_DIR
```

Run nothing else in a browser during measurements. Firefox is the Playwright build
(`ms-playwright/firefox-1572`), not the user's installed Firefox.
