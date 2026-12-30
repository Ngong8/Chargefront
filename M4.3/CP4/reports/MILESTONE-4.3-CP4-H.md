# Charge Front — Milestone 4.3 CP4-H

Work started 15 November 2026; final checks continued on 16 November (Asia/Kuala_Lumpur). The evidence directory retains the start date.

Candidate on the existing uncommitted `milestone-4.3` tree after CP4-G-R2 / CP4-F-R6. No commit, push, merge, reset, stash, clean, branch switch or CP5 work. Incoming HTML, README, progression module, results-flow test and Git inventory are retained in baseline/ (original reference: `_playtest/m43/cp4/h-20261115/baseline/`).

Visual review gallery (original reference: `_playtest/m43/cp4/h-20261115/INDEX.html`). Evidence root (original reference: `_playtest/m43/cp4/h-20261115/`). Diagnostic failures and prototype measurements are retained alongside verified runs; they are not final passes.

## 1. Mode-specific Scrap economy

Every Campaign chance is multiplied by **1.15**, capped at 100%; every Endless chance is multiplied by **0.85**, including the late fodder table, boss and Carrier brood. Only probabilities change. Campaign's guaranteed boss remains guaranteed. Family bundle ranges are identical to the incoming candidate, so stronger families retain their reward distinctions. Previously saved pickup quantities and inventories are not rerolled or migrated.

| Family | Campaign before → after | Endless before → after | Endless wave 12+ before → after |
|---|---:|---:|---:|
| skitter | 26% → 29.9% | 32% → 27.2% | 26% → 22.1% |
| runner | 26% → 29.9% | 32% → 27.2% | 32% → 27.2% |
| spitter | 34% → 39.1% | 45% → 38.25% | 38% → 32.3% |
| screecher | 34% → 39.1% | 45% → 38.25% | 45% → 38.25% |
| drone | 34% → 39.1% | 45% → 38.25% | 38% → 32.3% |
| shielded | 40% → 46% | 50% → 42.5% | 50% → 42.5% |
| tunneler | 48% → 55.2% | 60% → 51% | 60% → 51% |
| support | 44% → 50.6% | 55% → 46.75% | 55% → 46.75% |
| brute | 52% → 59.8% | 65% → 55.25% | 65% → 55.25% |
| artillery | 52% → 59.8% | 65% → 55.25% | 65% → 55.25% |
| carrier | 56% → 64.4% | 70% → 59.5% | 70% → 59.5% |
| boss | 100% → 100% | 100% → 85% | 100% → 85% |

Endless Carrier-spawn Skitters use the separate **20% → 17%**, one-Scrap brood table. Campaign world Scrap, Power Cells, ammo, crafting, upgrade prices, DNA chances/dividends, pickup limits and late-wave safeguards are unchanged. Ordinary effective Power Cell probabilities remain **1.6% Campaign** / **2.56% Endless** (`0.32 × 0.05/0.08`); Refinery and corrosive modifiers retain their existing probabilities. Because loot draws share a stream, changing the Scrap branch can change individual seeded subsequent drops; their probability rules remain exact.

Expected generated Scrap (full collection; illustrative Campaign rosters and 200 seeded actual director rosters per Endless wave):

| Encounter | Before | After |
|---|---:|---:|
| m1 | 2.0200 | 2.3230 |
| relay | 7.4300 | 8.5445 |
| m3 | 10.2000 | 11.7300 |
| m4 | 17.8300 | 18.7045 |
| wave1 | 6.4000 | 5.4400 |
| wave6 | 39.7629 | 33.7984 |
| wave12 | 50.7532 | 43.1402 |
| wave20 | 78.6725 | 66.8716 |
| wave30 | 79.6541 | 67.7059 |
| wave40 | 92.2485 | 78.4112 |
| wave60 | 80.6403 | 68.5443 |

Campaign examples are a four-hostile M1 contact, a mixed six-hostile relay group, twelve security Drones, and a boss/elite/Drone M4 group. These are representative rosters, not complete human playthroughs. The M3 example increases from 10.2 to 11.73 Scrap, giving modestly more supply/equipment opportunity without changing any purchase price.

The real shop/bank/drop ledger runs **80 paired 40-wave cases** (five collection/loadout scenarios × sixteen seeds). Mean generated Scrap falls **2669.225 → 2290.263** and mean final unspent Scrap **1827.075 → 1396.075**. Mean DNA dividends remain effectively flat (**1271.1 → 1271.813**, stream/sample variation; the formula is identical). Modelled supply shortfall rises **91.163 → 155.825 Scrap across forty waves**, especially in low-collection scenarios. These ledger assumptions include explicit collection, accuracy and spending policies; they are not a promise of player difficulty or automatic collection. Details: economy.json (original reference: `_playtest/m43/cp4/h-20261115/economy.json`), economy-ledger.json (original reference: `_playtest/m43/cp4/h-20261115/economy-ledger.json`).

## 2. Turret horizontal aiming

The incoming R2 candidate did **not** reproduce an unbounded yaw teleport in the inspected transforms. It did turn the rendered head at **6 rad/s**, starting/stopping that velocity immediately: 90° in about 0.27 s, 180° in about 0.52 s. Its world barrel matrices followed the logical yaw. No hidden parent `lookAt` or second direct horizontal assignment was found. That rapid, hard-edged motion explains the visible snap in this snapshot; this report does not invent a bypass that was not observed.

Both laboratory pivots and Endless heads now use eased angular velocity and shortest-arc error, with **2.4 rad/s yaw** and the existing **4 rad/s pitch ceiling**. Internal substeps keep low-rate behaviour bounded. Lost targets coast to rest; reacquisition/switching starts from the current rendered pivot. Endless logical yaw is read back from that pivot, removing a separate authority. The Endless pedestal/collar is attached to the stationary root, while the head/barrel turn.

The existing angle gate is supplemented with a **world-matrix bore/target dot-product** gate (0.075 rad). Laboratory cylinders use their local +Y bore after the authored −π/2 rotation; Endless box barrels use +X. Endless pitch now uses the same species-specific target height as the fired projectile. Existing damage, cooldown, range, nearest-visible targeting and LOS checks remain, including a final muzzle LOS check.

Fixed-step tests cover 120/60/30/20 Hz, ground-height and airborne targets, 90°/180° changes, moving targets and interrupted targeting. The gallery probe also records `barrel.matrixWorld` in the real mesh `onBeforeRender`, together with logical yaw, pitch, shots and the base quaternion. This is actual rendered-frame evidence, beyond an internal angular-state test. The incoming fixed-step maximum yaw step at 20 Hz is **0.30 rad**; the candidate is bounded at **0.12 rad**, with gradual acceleration/settling.

## 3. Drone lifecycle

| Stage | Refinement |
|---|---|
| Sky arrival | Existing arrival/rotor update retained; endpoint is the stable hover height, then blends into normal hover |
| Physical bay launch | Accepted cradle coordinates and exact polyline control points retained; segment easing and bounded turning remove abrupt corner/endpoint changes |
| Hover / movement | Independent 2-rad/s hover clock, 0.18 m amplitude and eased altitude; no gait-clock frequency jump when movement begins |
| Acceleration / deceleration / turning | Smoothed visual forward lean and lateral bank follow existing movement, without changing navigation routes or evasive steering |
| Burst preparation / shots / recovery | Existing charge/pitch preparation retained; each real release drives a short eased recoil pulse rather than an instant displacement, then settles |
| Evasion / ARC | Existing evasion decisions, cooldowns, movement path and ARC factors retained; visual bank follows those movements |
| Damage | Short smooth mechanical tilt layered on the normal pose |
| Fatal damage | Immediate dead/accounting state and small sparks; instability, rotor spin-down, delayed loss of lift, gravity fall, one impact burst, eased cleanup |

The previous moving hover combined `LJS.time*3` with an animation phase advancing at 16 rad/s, producing a much faster altitude oscillation during movement. The independent hover clock removes that discontinuity. The previous Drone death exploded, expanded, moved to ground and disappeared in ~0.18 s. The replacement keeps its actual position/altitude and current body pose, then falls in place; no lateral corpse motion can carry it through a wall.

Terrain and nearby solid tops are sampled under the footprint once at death. A Drone killed inside an upper charging cradle uses the actual merged shelf height, rather than falling through the shelf to terrain. Its hatch stays open/busy until visual cleanup, then releases. A raised floor is respected. A 52 m arrival death remains airborne initially and falls continuously. Tests include low hover, ordinary hover, 10 m, 52 m, raised platforms and an upper-cradle fatal hit.

Death rewards/kill accounting still occur immediately and once. A dying Drone is removed immediately from `enemies` and active family counts, kept in a separate visual list, and cannot attack. Destruction avoids decrementing the population twice. Visual corpses are capped at 24, use the original shared mesh/materials and existing pooled sparks/impact effects, and are cleared at explicit world resets. No damaging death blast, repeated loot, extra kill or timer callback is introduced. M3's **50/40/10% bursts, 0.18 s intra-burst interval, recovery and 85 s cutoff** remain unchanged; M4/Endless retain single-shot policy. No sky-drop M3 garrison is restored.

## 4. Campaign survivors after defence

- Alpha, Beta and Gamma completion stop their defence scheduling and advance the normal objectives without calling `scatterHorde`.
- M3 still runs all **90 seconds**, stops new bay authorization at **85 seconds**, and enters its existing sample-transfer phase. Survivors keep normal movement, perception, pursuit and attacks.
- The native M3 → M4 chapter handoff formerly called unconditional enemy cleanup. That boundary now preserves surviving enemies while clearing transient combat effects and resetting the director; the accepted transfer, checkpoint, doors, operator/resource handling and emergency route remain.
- Harvester completion still requires the boss's defeat, then permits boarding. Surviving escorts are no longer scattered because that gate ends. Boarding freezes gameplay only after the player accepts terminal extraction.

No Endless director or species-specific evasion policy is changed. Other intentional Campaign world transitions retain their existing cleanup. All three relay timers and the M3 boundary are checked, including the same living actor surviving into M4. The live gallery additionally shows a relay survivor continuing pursuit and melee after the relay goes online.

## 5. Extraction stutter diagnosis and preparation

Instrumented real boarding separates activation, rendering, shader linking, audio, completion/save work and results layout. In the incoming Edge sample, boarding took **1.2 ms**, the first departure render **117.4 ms**, completion accounting **0.1 ms**, and later results entry **136.3 ms**, including **100.9 ms** in DOM construction/focus. No shader program linked during that measured activation window. The dominant observed work was the abruptly changed view's rendering/first use and later forced debrief layout, not synchronous statistics aggregation. These measurements do not identify every possible real-GPU stall on every machine.

Resources are prepared at direct M4 deployment **and the native M3 → M4 handoff**, and at Endless deployment. The existing Campaign spacecraft is reused; Endless caches one copy of that same model. The Commander reuses the existing shared soldier geometry/materials. A small offscreen target warms the actual departure-view uploads, with asynchronous shader preparation limited to the relevant frustum. Work is yielded between prepared views. There is no mass actor cleanup/disposal on the extraction input frame.

Rapid world changes also exposed Three r160’s `compileAsync` timer polling a disposed material. Ending preparation now requests the same shader compilation and owns a generation-aware readiness poll, so cancellation cannot throw from that stale timer. A rejected prototype rendered cold views before waiting for compilation and showed a **6511 ms** headless-rendered stall. That diagnostic is retained; the candidate waits for async preparation, cancels obsolete generations, and never lets stale callbacks restore/hide an active cinematic's ship. An intermediate prepared-view measurement reduced first render **117.4 → 61.5 ms**, with no shader links. Final matched measurements are recorded below; the remaining machine/driver limits are stated rather than hidden by a black screen.

The camera now blends from its actual gameplay transform and FOV into a 58° cinematic lens, including an ADS starting pose. Existing actor/viewmodel lights are temporarily retained at zero intensity outside hidden parents, preserving shader light counts as operators board. The visual Commander copy contains no additional lights; the originals return to their exact parents/local transforms on reset. This avoids cold shader variants during the sequence. Results are built while the short cinematic plays, without forcing heading focus on extraction; the prepared panel is revealed/faded afterward. Completion/reward persistence happens at accepted boarding, independently of whether the cinematic is watched or skipped.

## 6–10. Shared terminal presentation

| Resolved gameplay outcome | Presentation | Success / rewards |
|---|---|---|
| Campaign valid successful boarding | DNA recovery epilogue; live operators board, existing ship departs | Existing Campaign completion/unlocks, once |
| Endless voluntary eligible extraction | Distinct battlefield withdrawal, terrain-selected pickup, departure | Existing successful extraction outcome only |
| Final Commander death after DNA eligibility | Emergency recovery of remaining live operators, or abandoned recovery if none live | **Failure**; no extraction bonus |
| Campaign terminal failure | HUD hidden, short cinematic fade | Existing failure outcome |
| Endless terminal failure before eligibility | HUD hidden, short cinematic fade | Existing failure outcome |

`endingPresentation` selects the path. `enterResultScreen` captures the existing deeply immutable `ChargefrontResults` payload once, before presentation. The original phase/result guard rejects duplicate processing; extraction phase/distance/wave/DNA guards remain. Mission completion, profile persistence and resume invalidation keep their existing owners. Successful Campaign completion is now durable at acceptance, including the canonical departed state, rather than waiting for a visual ship callback.

`beginEndingTransition`, `renderEndingTransition`, `drawEndingTransition`, `revealResultScreen` and `resetEndingTransition` share one lifecycle. Simulation/input are paused, pending input is cleared, terminal damage/death/update paths are isolated, and backgrounds cannot add statistics. The full gameplay HUD takes an early render exit: crosshair, minimap, health, ammunition, squad, objectives, prompts, dialogue and viewmodel are absent. The HUD canvas is also cleared immediately in the acceptance frame. The existing result layout and controls are retained.

Only members with positive HP who are neither downed nor dead appear as survivors. A Commander body appears only for a successful living Commander. Eligible death never shows that body. Total squad wipe uses a hover/search/withdrawal with no boarding operators and an aborted-recovery subtitle. Campaign has its own sample-recovery conclusion; Endless has no DNA-story epilogue. The existing spacecraft geometry, engine glows, lighting and audio are reused.

Nominal extraction cinematics are **7.2 seconds**; ordinary defeat fade is **0.9 seconds**, then the Results Screen fades in over **0.55 seconds**. Space/Enter may skip after 0.8 s through a short fade; Escape pauses/resumes. The presentation clock stops for a hidden document, bounds unusually long frame deltas, and does not consume gameplay simulation time. Paused/hidden presentation cannot alter a captured outcome. Input listeners, visual actor transforms, camera/FOV, viewmodel and audio are restored/cleared before Retry, fresh deployment or menu teardown. Campaign Retry retains its existing reload/checkpoint mechanism; Endless Play Again reuses its existing reset path.

The incoming game has **no Commander downed/revive stage**: zero HP is its final death event. This work does not introduce an earlier failure event or change squad downing/revival, Medic or Bastion rules. Downing squad members while the Commander is alive does not end a run. DNA eligibility is still milestone 50 (150 banked in the current ladder), and voluntary extraction still requires the relay and an intermission.

## Validation and performance

**Node:** 14/14 focused and existing suites pass: combat, progression, results, tactics, squad navigation/formation/support, Endless director/replayability, objective HUD, relay routing, CP4-H economy/preservation and 32 terminal-selection combinations. Node run inventory (original reference: `_playtest/m43/cp4/h-20261115/verified/summary-node.json`). The separate 80-pair economy ledger and ten protected-source-region checks also pass.

**Combat browsers:** all 17 requested/current regression jobs pass in each browser after the explicit reruns below. Coverage includes actual turret matrices/bore alignment, Drone death/hover/bay shelves, post-defence survivors, GR2 aiming/arrival/death/origins/mortar/close-combat/rings, GR1 attack presentation, FR5 combat/entry paths/defence, FR6 cutoff, sector VFX and squad support fire. Original 34-job inventory (original reference: `_playtest/m43/cp4/h-20261115/verified/summary-combat.json`), Firefox controls rerun (original reference: `_playtest/m43/cp4/h-20261115/controls-final-firefox/report.json`), Firefox GR2 aim rerun (original reference: `_playtest/m43/cp4/h-20261115/aim-retest-firefox/report.json`).

**Edge 157.0.4341.46 endings:** nine clean-world cases, 53 passing checks, zero page errors. All five ending paths, three Endless terrains, active-wave eligible death and total squad wipe use production handlers. Each fixture asserts exactly one terrain mesh. Eight Retry/Play Again cases restore a living Commander and clear the result/cinematic state. Full ending receipt (original reference: `_playtest/m43/cp4/h-20261115/presentation-clean-edge/report.json`).

**Firefox 159.0 endings:** nine clean-world cases, 53 passing checks, zero page errors. All five ending paths, three Endless terrains, active-wave eligible death and total squad wipe use production handlers. Each fixture asserts exactly one terrain mesh. Eight Retry/Play Again cases restore a living Commander and clear the result/cinematic state. Full ending receipt (original reference: `_playtest/m43/cp4/h-20261115/presentation-clean-firefox/report.json`).

**Results and controls:** the existing results-flow suite passes in both Edge and Firefox, including 11 states and 15 layout checks per browser. Continue/menu/retry behaviour and unchanged debrief layout remain covered. Edge results log (original reference: `_playtest/m43/cp4/h-20261115/verified/01-edge-cp4h-results-flow.log`), Firefox results log (original reference: `_playtest/m43/cp4/h-20261115/results-retest-firefox.log`). Pause, hidden-document clock freeze, skip, voluntary extraction guards and squad-downing behaviour pass separately in both browsers.

**Recorded review:** Live motion checks (original reference: `_playtest/m43/cp4/h-20261115/motion-clean-edge-gallery/report.json`) and the single gallery (original reference: `_playtest/m43/cp4/h-20261115/INDEX.html`) cover the eight requested subjects, with additional Endless turret, arena and wipe examples. Gallery decoding, seeking, playback and desktop/mobile overflow checks pass in both browsers. The source recordings and exact clip marks remain in the manifest.

### Matched extraction measurements

1280×720 headless browser, reported AMD/ANGLE Direct3D11 adapter. Timings below are CPU-side render calls and RAF samples; they are not GPU timestamps or visible-window latency. The comparison swaps the saved incoming HTML for the candidate HTML while serving the same current support modules. Economy before/after uses the separately saved progression module. Each timing run has its own fresh browser/profile; these short samples show workload removal rather than a statistical guarantee.

| Persistent Campaign completion | First render ms | Worst render in first second ms | Boarding ms | Save ms | Debrief construction ms | First-second buffer uploads |
|---|---:|---:|---:|---:|---:|---:|
| edge before | 41.00 | 41.00 | 0.90 | 0.50 | 108.40 | 268 |
| edge after | 4.40 | 7.00 | 3.20 | 0.60 | 0.80 | 0 |
| firefox before | 40.00 | 40.00 | 0.00 | 1.00 | 2.00 | 268 |
| firefox after | 9.00 | 9.00 | 4.00 | 0.00 | 1.00 | 0 |

First four seconds of departure, mean/p95 CPU render milliseconds: persistent-edge-before 16.12/18.20; persistent-edge-after 12.60/18.80; persistent-firefox-before 20.10/25.00; persistent-firefox-after 12.84/19.00.

All four runs record zero shader links during the measured terminal window. Save calls execute once per persistent completion. The candidate boards durably before presentation; the old flow saved after its departure callback. No mass disposal is introduced. Persistent profiling and final Firefox reruns (original reference: `_playtest/m43/cp4/h-20261115/followup.json`). An additional Mission Select pair records first-render improvements of 82.6→10.3 ms in Edge and 106→8 ms in Firefox; these are separate samples without persistent-save work.

### Crowded combat and animation cost

24 live priority attackers (six each Spitter, Artillery, Support and Drone), identical inspection camera, then a paused effect-cleared attack pose. Endless uses one native valley world with seed **430012** in all four final runs.

| Browser / mode | Live mean ms before→after | p95 ms | p99 ms | Frozen draw calls | Frozen mean ms | Drone animation µs/update |
|---|---:|---:|---:|---:|---:|---:|
| edge / campaign | 28.8→32.9 | 47.9→49.5 | 49.2→53.1 | 1141.00→1141.00 | 22.8→23.9 | 2.72→3.93 |
| edge / endless | 17.7→17.7 | 18.4→18.5 | 18.8→18.7 | 337.00→337.00 | 17.7→17.7 | 1.13→1.53 |
| firefox / campaign | 41.3→42.4 | 62.8→65 | 93.4→94.2 | 1141.00→1141.00 | 33.7→33.9 | 1.79→2.42 |
| firefox / endless | 31.6→27.3 | 60.7→31.9 | 63.2→61.3 | 337.00→337.00 | 30.8→25.4 | 0.79→1.08 |

Live effects and event timing vary over a five-second sample. Campaign means increased slightly in these runs; the work does not claim zero frame-time regression. Isolated Drone transform cost remains measured in single-digit microseconds, with no extra per-Drone render mesh. Campaign frozen draw calls are identical. Original performance inventory (unmatched Endless pairs excluded) (original reference: `_playtest/m43/cp4/h-20261115/verified/summary-performance.json`), Clean fixed-world measurements and recordings (original reference: `_playtest/m43/cp4/h-20261115/clean-validation.json`).

### Investigated failures and rejected evidence

- The original Firefox controls navigation exceeded a 30-second page-load wait before assertions. The helper now waits for DOM readiness and its existing renderer predicate with 120 seconds; the final rerun passes.
- A Firefox aim run exposed the new preparation path using Three's disposed-material async compiler poll. Generation-aware program polling fixes the product race; the original aim assertions remain intact and the rerun passes without page errors.
- The Firefox results wrapper initially resolved an absent default browser build. It now uses the installed Firefox executable through the existing override; all original assertions pass.
- The first multi-arena presentation fixture rebuilt terrain over an existing world. Those occluded recordings and unmatched/random-arena Endless timing pairs are diagnostic only. Fresh page per ending and native one-world fixed-seed setup correct the fixture; production terrain is unchanged.
- One intermediate live recording timed out after its turret segment. The first fresh-scene recording then hit an unqualified test-only player reference while collecting post-defence metrics; it now reads the public __cf hook. Both failed receipts remain. The final motion master starts Drone and Endless subjects in fresh scenes; its checks and gallery playback must pass before this report is generated.
- Firefox gallery decoding exposed black first-use setup frames in the turret recordings. The final two turret excerpts wait for thirty actual rendered frames, reset the pivots, then record the same switches; the other live clips are unchanged.
- Initial gallery cutting exposed a non-range local-server seek issue. Loading the complete original as a Blob and asserting the requested seek fixes packaging; VP9 clip frames are decoded separately for inspection. Native browser encoding and lossless WebM metadata remux preserve normal playback timing.
- The old CP3-C exact-probability/seed-stream assertion intentionally conflicts with the requested probability change. Its adapted preservation run and replacement exact table checks are documented above. No inherited gameplay failure is being relabelled as a pass.



## Remaining manual acceptance

1. Review all gallery recordings at ordinary viewing distance; confirm turret starts/stops, airborne pitch, Drone per-shot recoil and shelf/floor death clearance. The gameplay render callbacks and fixed-step matrices are retained for numerical inspection.
2. Play the full Campaign ending with genuine equipment/squad losses and try Endless extraction in each terrain. Confirm the story, survivor identities, composition and camera corridors. The test fixtures seed bounded real gameplay state and call actual handlers; they are not human campaign playthroughs.
3. Try Escape, window/tab focus loss, skip, Continue, Retry and main-menu navigation in a normal visible browser. Browser recordings are silent: listen to the original music, engine, bay, hit and destruction audio in the game.
4. Measure on the user's real GPU in crowded play, including a cold application start. Headless CPU-side render/RAF timings are comparative evidence, not a measurement of normal visible-window display latency or GPU timestamps. The measured adapter is reported with the performance receipts. Cold preparation may still be noticeable during deployment; it is scheduled before extraction, not concealed at extraction.
5. Evaluate the lower Endless Scrap supply with low collection/accuracy. The deterministic ledger records increased modelled shortfalls; existing costs/dividends are deliberately unchanged.

## Changed files and Git handoff

Product: `chargefront.html`, `src/progression.js`. Documentation: `README.md`, this report. The existing `tests/results-flow.mjs` receives an optional local-server URL, an explicit installed-Firefox path override, and a wait for the terminal presentation before its unchanged debrief assertions. The shared browser helper waits for DOM readiness plus the existing renderer-ready predicate with a 120-second navigation budget, avoiding an unrelated 30-second media-load timeout. It also serves WebM byte ranges so the local review gallery can seek correctly; existing text/game responses retain their original handling. All prior edits to that file are retained in the incoming copy.

New CP4-H test/fixture/runner files and evidence are listed in the exact final manifests below. The incoming CP3-C economy test is left untouched: its assertion that old probabilities/seeded streams remain exact is intentionally obsolete for CP4-H. `cp4h-economy-preservation.mjs` saves and runs an explicit adapted copy, retaining its power, dividend, bank-batching, prior-balance, call-site and syntax assertions; the new probability/bundle tests replace the obsolete part with exact before/after checks. No assertion is silently weakened.

<!-- CP4H_GIT_START -->
**milestone-4.3**, HEAD `314d45a1785bb1501e1199c24a94bb1e95a4cf43`. Nothing staged, committed or pushed. All **8954 incoming inventory paths** remain; **zero missing**. The final inventory contains 9717 entries, including preserved prior work and new evidence.

```text
 M Credits.txt
 M README.md
 M _playtest/m43/cp3/b/composition.json
 M chargefront.html
 M src/progression.js
 M tests/endless-director-state.mjs
 M tests/endless-hud.mjs
 M tests/helpers/cp4d-session.mjs
 M tests/helpers/endless-economy-model.mjs
 M tests/helpers/squad-support-scenarios.js
 M tests/m43-suite.mjs
 M tests/results-flow.mjs
 M tests/squad-support-browser.mjs
```

Exact task file manifest (original reference: `_playtest/m43/cp4/h-20261115/changed-files.txt`) · Full final porcelain inventory (original reference: `_playtest/m43/cp4/h-20261115/final-git-status.txt`) · Preservation receipt (original reference: `_playtest/m43/cp4/h-20261115/git-preservation.json`). The candidate-only patches compare against the saved incoming working copies, not against the older committed branch.

Stop here for manual review. No CP5 work was started.
<!-- CP4H_GIT_END -->
