# CP4-B evidence index

Functional validation passed; manual gameplay acceptance remains pending. Firefox frame pacing remains unaccepted: repeated 12/24-enemy headless frame p95 is worse than baseline, despite small measured navigation CPU cost. Native facility samples also exceed the provisional CPU targets in some windows.

- [Implementation report](../../../../MILESTONE-4.3-CP4-B.md)
- [Machine summary](summary.json)
- [Nine final state/source checks](checks.json) and [raw check output](final-checks.log)
- [Original file/stash/index preservation](preservation.json)
- [Final Git status](final-status.txt)
- [Initial full matrix](final/runs.json)
- [Final-source review matrix](review/runs.json)
- [Corrected Endless matrix](endless-final/runs.json)

22 successful browser jobs include baseline observations; 2 invalid arena setup attempts are retained and superseded by the corrected Endless matrix. Those attempts applied an arena fixture before the normal unload save and were overwritten. The game was not changed to accommodate the test. Earlier development directories retain the sandbox launch failure, a rejected locked-mission fixture, the temporary-waypoint fix, and a standalone/persistent-checkpoint fixture correction.

## Before/after and native receipts

- [Pinned wall baseline](final/edge-before-fixtures/report.json) / [final Edge fixtures](review/edge-after-fixtures/report.json) / [final Firefox fixtures](review/firefox-after-fixtures/report.json)
- [Baseline M3 ingress](final/edge-before-native/report.json) / [final Edge facility traversal](review/edge-after-native/report.json) / [Firefox facility traversal](final/firefox-after-native/report.json)
- [Edge commands/combat/abilities/ammo/Continue](final/edge-after-protected/report.json) / [Firefox](final/firefox-after-protected/report.json)
- [Edge all three Endless arenas](endless-final/edge-after-endless/report.json) / [Firefox](endless-final/firefox-after-endless/report.json)
- [M3 inner-door screenshot](review/edge-after-native/sample_zero-inner.png) / [M4 emergency route](review/edge-after-native/break_contact-ingress.png) / [Endless Ridges](endless-final/edge-after-endless/endless-ridges.png)

## Performance receipts

- [Edge baseline](final/edge-before-perf/report.json) / [final source](review/edge-after-perf/report.json)
- [Firefox coarse-clock baseline](final/firefox-before-perf/report.json) / [candidate](final/firefox-after-perf/report.json)
- Precise Firefox alternating order: [before 1](review/firefox-perf-repeat-before-1/report.json), [after 1](review/firefox-perf-repeat-after-1/report.json), [after 2](review/firefox-perf-repeat-after-2/report.json), [before 2](review/firefox-perf-repeat-before-2/report.json). Precise clock preference applies only to isolated Firefox test profiles.

All browser tests use local HTTP with accepted cached runtime modules and isolated profiles. Fixtures pause simulation and supply deterministic navigation time. Native sections use real input and normal actor updates after disclosed regional setup. No follower relocation occurs during native traversal. Automated checks and screenshots do not establish visual, gameplay, listening, full-Campaign or long-run Endless acceptance.
