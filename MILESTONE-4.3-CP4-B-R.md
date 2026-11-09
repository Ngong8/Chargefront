# Milestone 4.3 CP4-B-R — navigation and Firefox corrections

Review candidate; manual acceptance is pending. The reproduced HOLD → ASSIST
doorway failure and zero-velocity facing defect are corrected. Firefox facility
rendering remains expensive, including in the accepted baseline. These changes
do not establish that the user's Firefox performance complaint is resolved.

## Baseline and scope

- Branch: `milestone-4.3`; HEAD: `a8ec528e45f813223972b2f1836e6564424c96f1`.
- Compared accepted HEAD, the exact incoming uncommitted CP4-B, and this candidate.
  Incoming HTML/navigation snapshots and hashes are retained in
  `_playtest/m43/cp4/b-r-20261108/`.
- CP4-B-R began with 2,144 untracked files, including the original 2,026 and the
  CP4-B artifacts. Existing evidence is not rewritten. The prior CP4-B report is
  historical and is not an acceptance statement for this correction.
- No combat, command, ammunition, progression, geometry, rendering-quality,
  save-ownership or audio implementation is changed by this correction.

## Confirmed failure and correction: facility routing

The native headed Edge reproduction used HOLD (`6`), ordinary `W` movement
through the front and inner doors, then ASSIST (`4`) with the player deep in the
lab. These are the existing bindings; weapons retain `1/2`, and commands retain
`4/5/6`. Initial fixture placement is explicit; followers are not relocated during
the native traversal.

In the incoming CP4-B, all three followers ended outside the east wall around
`x=391.4, y=697–701`. They were in FOLLOW with no combat target, empty partial
paths, 29–32 planning attempts and 16.4–18.3 seconds of blocked time. The command
was honored. The local graph did not discover the complete sequence of openings
between the exterior and a deep indoor goal. Retrying a bounded local graph
selected partial progress toward the wrong side of the facility. Evidence:
`repro-cp4b-edge-02/report.json`.

The correction adds connectivity for seven existing indoor regions plus the
exterior. Eight links describe the existing front, vault, decon, research,
containment and service openings. Seven use canonical `ChargefrontFacility.PORTALS`;
the always-open research threshold at `y=704` is described explicitly. Coordinates
describe the existing structure; no walls, doors, props or terrain are moved.

The router provides the next approach/crossing waypoint to the existing bounded
local planner. It caches room-pair chains and clears them when live lock/access
restrictions change. A signed crossing test preserves progress past an approach
point rather than repeatedly selecting the point behind the actor. Locked links
are excluded. Closed unlocked automatic doors remain physical obstacles until
their existing activation/opening code permits passage. Every walking segment
still requires the existing collision and terrain checks. No door flag is written.

The local planner still owns prop avoidance, projected goals, cached steering,
door collision invalidation and retry behavior. Tactical state/command selection
is unchanged. Diagnostics now expose the original requested destination,
portal/chain, local path and last planning effort, plus failed/partial counters.

### Why this approach

| Approach | Evidence and decision |
| --- | --- |
| Existing bounded visibility graph alone | Useful for local props and door approaches; confirmed incomplete for this multiroom exterior-to-lab request. Enlarging it globally would raise collision-query and candidate costs. |
| Small room/portal graph plus local detours | Chosen. Eight regions/eight links make room connectivity explicit while preserving live physical authorization and existing local recovery. |
| Full NavMesh | Not introduced. No evidence warrants generation/rebaking, door-link maintenance and another world representation for this small authored structure. It would still need live door and terrain validation. |

The graph is intentionally facility-specific. Region bounds and the research
threshold must be reviewed if geometry changes. It does not solve arbitrary new
multiroom maps or introduce the CP4-C corridor-formation system.

### Native regression result

Four final-source, normal-speed headed runs pass: M2 and M3 on Edge and Firefox.
M3 includes the player continuing from `y≈710` to `y≈724` after ASSIST.
All three followers entered and rejoined. The longest stationary streak while
far from formation was 1.35 seconds; none reached the three-second stall limit.
All 36 sampled opening crossings fall inside the existing `x=352–368` aperture.
The trace sampling is 250 ms; continuous physical authorization remains the
movement code's responsibility. See `hold/runs.json` and
`hold-trace-validation.json`. Final M3 Firefox plans were 18/18/16, with zero
remaining blocked time; incoming CP4-B had 32/29/30 plans and remained outside.

## Confirmed failure and correction: facing

Incoming `moveToward()` computed `atan2(0,0)` when the planner returned the actor's
current position. It immediately replaced the prior heading and issued an
east-facing turn, even though no walking occurred. A rejected movement step could
also issue a facing change before collision authorization.

Facing now uses accepted walking displacement, after the physical step succeeds.
Queued, blocked and zero-displacement calls retain their heading. Pure collision
correction is not treated as walking. The existing rotation interpolation is
unchanged; there is no added rotation delay. Combat calls with
`faceMovement=false` retain ownership of aiming.

| Native ordinary-follow trace | Incoming CP4-B stationary turn commands | Candidate |
| --- | ---: | ---: |
| Edge | 94 | 0 |
| Firefox | 130 | 0 |

Neither candidate run recorded a movement-facing command opposing accepted
walking direction. State tests reproduce the old zero-vector defect and protect
blocked movement, real walking and combat-facing ownership. This diagnoses a
specific visual conflict; legitimate combat turns, idle looking and route
reversals remain allowed. See `review/*-facing/report.json`.

## Firefox performance investigation

All performance profiles use headed Edge 157.0.4341.42 and Firefox 159.0 at
1280×720, pixel ratio 1, with default graphics and Firefox timer settings.
Browsers run serially. The accepted Three/LittleJS files are served locally for
repeatability; production library URLs are unchanged. Performance diagnostics are
off in these profiles. Lightweight measurement and all isolation switches are
injected only into the served test copy.

Edge uses the installed executable; Firefox uses the available Playwright
Firefox executable, headed with a fresh profile. This does not reproduce the
user's installed Firefox profile, extensions or settings. Reported GL renderer
strings differ between browsers; Firefox can mask that string, and physical GPU
selection was not independently established. These results do not isolate a
hardware/driver difference between browsers.

The primary frozen comparisons have identical camera, actor pose, enemy state
and solid-placement fingerprints across all three versions and browsers. M2 has
12 actual enemies; M3 has 15 (12 fixture actors plus three authored drones).
The frozen pose is a controlled rendering cohort. Live stages resume normal
updates and mesh/detail changes, so live results are descriptive, not a claim
that every rendered frame has identical actor transforms. Spawning and hostile
attacks are suppressed to hold workload stable. Native traversal and protected
combat are tested separately.

Each stage has two seconds of warmup and five seconds of measurement. These are
short samples on one machine, subject to scheduling, driver and thermal variation.
They are not a universal browser ranking or a statistically established speedup.

### Matched primary results

Whole-frame p95, milliseconds. Each cell is accepted / incoming CP4-B / candidate.

| Browser/chapter | Frozen full scene | Live simulation and rendering | Live simulation, 3D render suppressed |
| --- | --- | --- | --- |
| Firefox M2 | 50.02 / 66.68 / 50.02 | 50.00 / 50.02 / 33.34 | 16.68 / 16.68 / 16.68 |
| Firefox M3 | 50.02 / 33.34 / 33.34 | 54.38 / 50.02 / 33.36 | 16.68 / 16.68 / 16.68 |
| Edge M2 | 33.50 / 33.40 / 33.50 | 50.00 / 33.50 / 50.00 | about 16.8 in all three |
| Edge M3 | 33.40 / 33.50 / 16.80 | 33.50 / 33.40 / 17.10 | about 16.8 in all three |

Raw p99, maximum, frame counts, >50 ms and >100 ms counts, draw calls,
triangles, query/LOS/update timings, scene inventories and heap samples are in
`profile/*/report.json` and `review/*-candidate-{power_through,sample_zero}/report.json`.

Firefox live renderer p95 was approximately 31/39/25 ms in M2 and 35/32/27 ms
in M3 (accepted/CP4-B/candidate). `renderer.render()` includes CPU submission and
driver/GPU waiting; these are not GPU timer-query measurements. Live draw calls
were about 916–917 in M2 and 587–588 in M3. Primary frozen draws were about 737
and 407–408 respectively. No rendering implementation changed in the candidate.

### Isolation findings

- Expensive frames occur with squad/enemy updates frozen and zero navigation
  plans. Removing 3D rendering while retaining simulation/HUD returns p95 to
  roughly 16.68 ms in Firefox. Rendering-path work is the dominant isolated cost.
- Whole simulation generally averaged about 0.4–2.3 ms per rendered frame in
  these cohorts. Sampled navigation/collision costs are far below the observed
  renderer time. Timings overlap by nesting; do not add every operation bucket.
- Firefox live HUD drawing also costs about 3.0–6.4 ms per rendered frame in
  these samples. Live LOS averages about 0.01–0.05 ms and door updates about
  0.08–0.27 ms. The no3D control retains HUD work, so rendering suppression is
  not a claim that the remaining frame has no other significant costs.
- Holding automatic door updates does not consistently improve frame p95.
  Door simulation is not established as the cause. Turning shadows off gives
  mixed results, so there is no justified shadow-quality fix in this patch.
- An additional M3 Firefox geometry isolation hides only facility-section
  renderables in the served test copy. Draw calls fall from 407–408 to 216–217.
  Accepted renderer p95 falls 17→8 ms; candidate 21→17 ms. Whole-frame p95 improves
  33.34→16.68 in the accepted run but stays about 33.34 in the candidate run.
  Facility rendering contributes substantially, but it is not the only cost and
  this ablation does not isolate a specific material, draw submission or driver
  stall. No geometry/visibility change is shipped.
- A matched 15-enemy Endless control gives live Firefox p95 of 33.34 / 33.34 /
  16.68 ms (accepted/CP4-B/candidate), with about 564 draw calls versus about
  916–917 in M2. Its frozen workload fingerprints also match across versions.
  The no3D stages are about 16.68 ms. This is consistent with scene-dependent
  rendering pressure, not proof that enemy count alone predicts performance;
  actors are non-aggressive in this controlled comparison.
- The exterior/deep-goal fixed-pose diagnostic reduces worst graph work from
  230 edges/52 nodes/26 expansions to 106/44/16. Its watchdog deliberately sees
  no progress because profiling restores poses; its blocked counts are not
  gameplay stalls. Candidate failed/partial plan counters are zero in that
  diagnostic. Native HOLD traces are the recovery evidence.
- Edge provides a coarse heap-size proxy; Firefox does not expose that API.
  Direct GC event observation is unavailable in these browser profiles. No
  measured GC-pause or allocation-root-cause claim is made. Bounded graph scratch
  arrays/objects and diagnostic snapshots remain allocation risks.

There is no consistent navigation-specific whole-frame regression across M2/M3:
incoming CP4-B is slower in one frozen Firefox scene and faster in the other,
with navigation disabled in both. Candidate live Firefox samples improved, but
that cannot be attributed solely to these navigation fixes. Persistent Firefox
Campaign lag is **isolated to substantial rendering-path cost and remains
unresolved**. A follow-up rendering/driver profile, longer repeated samples and
the user's normal gameplay setup are needed before claiming performance acceptance.

## Implementation and performance bounds

- `chargefront.html`: room/link adapter, live lock filtering, accepted-motion
  facing and expanded navigation diagnostics. Total tracked diff against HEAD:
  127 additions / 8 deletions, including the earlier CP4-B implementation.
  CP4-B-R alone changes 38 lines in / 5 out relative to the incoming CP4-B.
- `src/squad-navigation.js`: cached connectivity router and failed/partial/last
  plan diagnostics, 48 lines in / 2 out relative to incoming CP4-B. This was an
  untracked CP4-B file and is intentionally updated.
- `tests/squad-navigation-state.mjs`: fixture supplies the facility portal API
  now used by the helper region; assertions are retained. Original copy preserved.
- New tests: `squad-navigation-correction-state.mjs`,
  `squad-navigation-corrections.mjs`, `squad-navigation-corrections-run.mjs`.
- New report and evidence directory; prior reports and artifacts are retained.

Local searches retain 80 nodes, 640 directed edge checks, 64 expansions and 12
discovered blockers. At most one local planning job runs per render frame.
Connectivity BFS runs only on an uncached region pair or changed gate mask,
across eight regions/eight links; cached chains are reused. There is no per-frame
full path search or enemy tactical-policy reuse. Movement still performs local
swept collision authorization. The existing 0.8-second watchdog, staggered retries
and 0.25-second path validation remain.

The provisional combined navigation p95 ≤0.5 ms / p99 ≤1 ms targets are not
guaranteed. Firefox's default coarse timing and short samples limit precision;
diagnostic native Firefox M3 ingress recorded p95 1 ms / p99 3 ms / maximum 7 ms.
These include the full movement/collision work, with existing diagnostic hooks
enabled, and exceed the provisional targets. Raw costs and native timing receipts
are retained rather than treating planner CPU alone as a gameplay performance gate.

## Validation and limits

`state-checks.json` records ten passing commands: new correction state tests,
CP4-B navigation state/source preservation/audio, combat, progression, enemy
tactics, results, relay routing and CP3-E-A4. The preservation test compares every
pre-existing source module and all HTML outside the narrow CP4-B ownership
regions to accepted HEAD. Commands, targeting/LOS, ammunition, abilities,
economy, Director, results/save ownership and CP3-E audio remain outside those
regions.

Normal headed Edge/Firefox native tests cover the HOLD regression and ordinary
following. Protected browser checks pass for command keys, finite one-cartridge
T transfer, player and all three squad weapons, F/Z/X/Y abilities, and Campaign
Continue preserving magazines, reserves and command. M4 east ingress/reversal
uses its existing emergency openings and locked restrictions. Detailed final
run receipts, corrected setup failures and remaining coverage limits are indexed
in `_playtest/m43/cp4/b-r-20261108/README.md`.

Native key-driven tests use deterministic regional fixtures and selected phases;
they are not full unaided Campaign playthroughs. Automated state/trace results do
not establish visual, gameplay or listening acceptance. Manual review should
repeat HOLD→deep entry→ASSIST with combat interruptions, observe facing in normal
play, and assess Firefox frame pacing on the user's usual hardware/settings.

Final receipts: **39 successful serial browser suite jobs**, including baseline
observations, and **10 passing state/source/audio commands**. All **25 candidate
browser receipts** match the final HTML and navigation-module hashes. M2/M3/M4
entry and reverse exit pass in both headed browsers; both also pass native
Endless travel in valley/crater/ridges, and all seven physical fixture cases.
The three failed Endless profile setups are retained and superseded by passing
normal-unlock runs, as explained in the evidence index. An earlier invalid probe
setup and two exploratory HOLD runs are separate from the 39-job suite count.
See `final-verification.json`, `summary.json` and `followup/runs.json`.

SHA-256 preservation checks confirm all **2,026 original untracked files** are
unchanged. All **2,144 incoming CP4-B files** remain present; only the authorized
navigation module and its state-test fixture differ, with original snapshots
retained. The index and existing stash match the incoming receipt. Nothing is
staged; `chargefront.html` is the sole tracked modification.
Final Git status contains 2,289 untracked files: the incoming 2,144 plus three
new test files, this report and 141 fresh evidence files. Correction-only source
patches are included in the evidence directory. HEAD remains exactly
`a8ec528e45f813223972b2f1836e6564424c96f1` on `milestone-4.3`.

Advanced corridor formation and crowd behavior remain CP4-C. Combat pursuit,
ammo economy and transfer design remain outside CP4-B-R. No collision bypass,
teleport recovery, locked-door authorization or proximity refill is introduced.

No commit, push, merge, reset, clean or stash operation is performed. Final
preservation and Git receipts are in the evidence directory. Stop for manual review.
