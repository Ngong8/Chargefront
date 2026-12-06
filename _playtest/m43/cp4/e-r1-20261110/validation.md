# CP4-E-R1 validation receipts

10 November 2026. Final candidate source and harness hashes: [audit](final-source-and-harness.json).

Node: **20/20 direct passes, 3/3 labeled RC projections, 6/6 historical supersession gates**. See [final suite](node-final-reviewed/results.json) and [exact source boundary](source-boundary-final.log). No RC manifest was overwritten.

The initial combined Edge support run completed fire/selection/ammunition checks, then Continue reloaded away `__sim` before the combat-support section. The corrected harness reinstalls test-only helpers before that section; all original assertions remain. The complete rerun passes. This diagnostic remains below as superseded, not a product pass.

| Browser job | Result | Seconds |
|---|---|---:|
| [r1-firefox-before](regression/r1-firefox-before.log) | PASS | 44.9 |
| [r1-firefox-final](regression/r1-firefox-final.log) | PASS | 38.2 |
| [formation-edge](regression/formation-edge.log) | PASS | 22.6 |
| [support-edge](regression/support-edge.log) | SUPERSEDED — helper reload failure | 136.0 |
| [economy-edge](regression/economy-edge.log) | PASS | 20.7 |
| [supply-edge](regression/supply-edge.log) | PASS | 54.5 |
| [audio-edge](regression/audio-edge.log) | PASS | 27.7 |
| [minimap-edge](regression/minimap-edge.log) | PASS | 36.5 |
| [formation-firefox](regression/formation-firefox.log) | PASS | 30.2 |
| [support-firefox](regression/support-firefox.log) | PASS | 221.0 |
| [economy-firefox](regression/economy-firefox.log) | PASS | 48.0 |
| [supply-firefox](regression/supply-firefox.log) | PASS | 67.4 |
| [audio-firefox](regression/audio-firefox.log) | PASS | 19.6 |
| [minimap-firefox](regression/minimap-firefox.log) | PASS | 56.6 |
| [support-edge-reloaded](final-browser/support-edge-reloaded.log) | PASS | 192.2 |
| [drone-edge](final-browser/drone-edge.log) | PASS | 13.4 |
| [perf-edge-before](final-browser/perf-edge-before.log) | PASS | 24.0 |
| [perf-edge-after](final-browser/perf-edge-after.log) | PASS | 24.2 |
| [drone-firefox](final-browser/drone-firefox.log) | PASS | 22.1 |
| [perf-firefox-before](final-browser/perf-firefox-before.log) | PASS | 30.7 |
| [perf-firefox-after](final-browser/perf-firefox-after.log) | PASS | 31.7 |

All 14 intended regression workloads pass using the documented complete Edge retry; seven final browser jobs pass. Final R1 runs each pass 12 scenario assertions. Real Drone displacement is exactly 0.75× the unslowed displacement in both browser probes; real ARC hitscan primary and secondary damage retain their 0.72 chain ratio.

The additional native [Edge relay-pressure probe](pressure/edge/report.json) and [Firefox probe](pressure/firefox/report.json) run actual enemy attacks from multiple relay approaches for 14 seconds, exercising combat adjustment and hazard evasion rather than only stationary target acquisition. Both pass.

| Bounded Alpha workload | Frames | Frame mean / p95 / p99 (ms) | Squad mean / p95 (ms) | Enemy mean / p95 (ms) |
|---|---:|---|---|---|
| edge before | 476 | 16.8 / 16.8 / 17.2 | 0.232 / 0.500 | 0.238 / 0.400 |
| edge after | 478 | 16.7 / 16.8 / 17 | 0.255 / 0.500 | 0.225 / 0.400 |
| firefox before | 278 | 28.7 / 50 / 50 | 0.297 / 1.000 | 0.308 / 1.000 |
| firefox after | 269 | 29.6 / 50 / 66.7 | 0.404 / 1.000 | 0.281 / 1.000 |

These are one eight-second sample per source/browser, 1280×720, identical Alpha defence with 12 durable stationary contacts and original attacks disabled. Runs are serial, with 2.5 seconds of warm-up. Use them as focused smoke evidence, not a confidence interval or normal-profile performance guarantee. The development Edge sample containing a ~5.98-second frame gap is retained in `browser-edge-v3/report.json`; its cause is not established and its aggregate pacing is inconclusive. No repeated benchmark search was performed.

Edge and Firefox minimap references: 557 points at each of three M2 poses, zero mismatches. Audio first-click/first-key autoplay/unlock checks pass in both browsers. Audible crackling remains an open user-reported issue; no listening correlation or cause was established. CP3-E audio and accepted render/minimap source remain unchanged.

Manual acceptance, long sessions, natural progression/encounter feel and audible quality still require the report checklist. All original untracked evidence and ZIPs are independently checked in [Git preservation](git-preservation.json).
