# CP4-B-R evidence index

Read [the correction report](../../../../MILESTONE-4.3-CP4-B-R.md) first.
Manual acceptance is pending. Firefox facility rendering cost remains unresolved.

## Baselines and preservation

- `accepted.html`: accepted HEAD source, extracted without changing the checkout.
- `cp4b-chargefront.html`, `cp4b-src-squad-navigation.js`: exact incoming CP4-B.
- `cp4b-tests-squad-navigation-state.mjs`: original fixture before its portal-API addition.
- `baseline-git.json`, `baseline-untracked.json`: incoming Git identity/index/stash
  and SHA-256 manifest of 2,144 pre-existing untracked files.
- `cp4b-to-candidate-{html,navigation,fixture}.patch`: exact correction-only diffs.
- `preservation.json`, `git-status.txt`: final preservation/Git receipts.

The HTML copies are evidence inputs, not standalone deployed builds. The browser
harness serves their corresponding module variants from the working repository.

## Actual native controls and behavior

- `repro-cp4b-edge-02/report.json`: successful reproduction of incoming failure.
  HOLD→native facility entry→ASSIST leaves all three followers outside east wall.
- `hold/runs.json`, `hold/*/report.json`: four final-source headed HOLD tests on
  Edge/Firefox × M2/M3. M3 continues deeper after ASSIST. Native 6/4/W inputs;
  deterministic initial regional placement, no follower relocation during travel.
- `hold-trace-validation.json`: all 36 sampled opening crossings inside existing
  apertures; longest stationary far-from-formation streaks and final plans/poses.
- `hold/*/after-assist.png`: final headed frame. This camera faces ahead; actor
  traces/minimap, rather than direct visibility of every follower, establish arrival.
- `review/*-facing/report.json`: four incoming/candidate × Edge/Firefox native
  ordinary-follow traces. Incoming 94/130 stationary facing commands; candidate0/0.
- `review/{edge,firefox}-protected/report.json`: native command, ammo T transfer,
  firing, F/Z/X/Y support abilities and menu-driven Continue preservation.
- `review/{edge,firefox}-m4-native/report.json`: headed M4 emergency-side ingress,
  reversal/exit, live locks/collision and combined movement timings.
- `review/firefox-endless-native/report.json`: all three Endless arenas, native
  walking/formation recovery and unchanged ammo inventories.
- `followup/*-native/report.json`: final M2/M3 ingress, deep travel and reversal
  coverage plus Edge Endless; `followup/*-fixtures/report.json`: bounded static
  wall/prop/inside-goal/corridor/door-change/three-interruption regressions.

The reused CP4-B harness enables existing diagnostics and the explicitly labelled
Endless test fixture. Those receipts are behavioral evidence, not default-profile
performance measurements. Edge's old harness permits SwiftShader fallback; the
new normal headed performance harness does not request it.

## Matched performance and isolation

- `profile/runs.json`: eight accepted/incoming CP4-B × Edge/Firefox × M2/M3 jobs.
- `review/*-candidate-{power_through,sample_zero}/report.json`: four candidate jobs.
- `performance-summary.csv`, `performance-summary.json`: all primary stage frame,
  render, navigation, collision and simulation aggregates. Complete raw operation
  timing, p99/max/long-frame counts and heap proxies remain in individual reports.
- `review/firefox-*-deep/report.json`: equal-camera exterior-actor fixed-pose
  navigation cost isolation. Restoring poses is profiling-only; watchdog blocks
  here are artificial. Use native HOLD traces for gameplay recovery evidence.
- `review/firefox-*-geometry/report.json`: facility renderables masked only in
  served test copy. No shipped geometry, visibility or graphics quality changes.
- `followup/firefox-*-endless-profile/report.json`: accepted/incoming/candidate
  default-profile headed 15-actor Endless controls, with normal unlock completion.
- `summarize.mjs`: asserts primary frozen camera/actor/enemy/world fingerprints
  match and produces CSV/JSON plus `summary.json`. Live stages allow ordinary
  actor/LOD changes and are not claimed to have identical per-frame poses.

Primary stages: frozen full; frozen no3D; frozen no shadows; fixed-pose navigation;
live; live no3D; live fixed-door updates. Two-second warmup + five-second capture,
1280×720, ratio1. Default Firefox timers are intentionally coarse. Browser render
submission timing includes driver/GPU waiting and is not a GPU timer query.
Direct GC event profiling is unavailable. Operation buckets are nested/overlapping.
First profile no3D rows retain stale renderer metadata; `ops.render` absence is
authoritative. Summary normalizes those renderer values to zero.

## Automated checks and reproducibility

`state-checks.json` contains ten passing state/source/audio commands and outputs.
`final-verification.json` verifies 39 successful browser suite jobs, all 25
candidate source identities, and the three documented superseded setup failures.
`review/commands.json`, `followup/commands.json`, suite `runs.json` and logs record
the exact serial browser work. New top-level tests:

```
node tests/squad-navigation-correction-state.mjs
node tests/squad-navigation-corrections-run.mjs --suite=hold --out=FRESH_DIRECTORY
node tests/squad-navigation-corrections-run.mjs --suite=facing --out=FRESH_DIRECTORY
node tests/squad-navigation-corrections-run.mjs --suite=profile --out=FRESH_DIRECTORY
node tests/squad-navigation-corrections-run.mjs --suite=final-profile --out=FRESH_DIRECTORY
node tests/squad-navigation-corrections-run.mjs --suite=geometry-profile --out=FRESH_DIRECTORY
node tests/squad-navigation-corrections-run.mjs --suite=endless-profile --out=FRESH_DIRECTORY
```

Use a fresh directory for every run. Product source hashes appear in reports.
The new harness is headed by default and deliberately avoids the old performance
overlay. Do not run another browser workload during measurements.

## Retained unsuccessful setup attempts

- `edge-cp4b-hold-sample_zero`: early renderer probe installed before renderer
  initialization; superseded by `repro-cp4b-edge-02` with deferred installation.
- `review/firefox-*-endless-profile`: three rejected fixture setups because the
  new harness correctly had diagnostics off and had completed only three chapters;
  the normal Endless unlock had not been earned. No performance result exists
  for these attempts. Corrected harness completes all four chapters before
  creating the saved boundary. `followup/` holds the replacement runs.

These failures are retained and are not counted as passing game tests. Automated
traces, fixtures and source preservation do not establish visual/gameplay/audio
acceptance or a complete unaided Campaign playthrough.
