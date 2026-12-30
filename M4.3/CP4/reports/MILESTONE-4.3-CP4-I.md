# Charge Front — Milestone 4.3 CP4-I

26 November 2026 · Asia/Kuala_Lumpur · `milestone-4.3`

Gameplay review gallery (original reference: `_playtest/m43/cp4/i-20261126/INDEX.html`) · Evidence and baseline (original reference: `_playtest/m43/cp4/i-20261126/`)

## Mission 3 doors and formation

The request referred to two screenshots that were not included. The door identities below come from the facility geometry, the current mission state machine, and both accepted Drone Bay routes.

| Door | Geometry and state |
|---|---|
| A · `lab_security` | At **(360, 735)**, spanning x352–368. It opens for Commander, squad, and hostile proximity from M3 entry through sample defence and the transfer rally. The security console authorizes sample retrieval. Both Drone Bay lanes cross this opening. Once transfer is complete and the party is clear, the existing M4 emergency seal closes before handoff. Legacy M4 checkpoints still allow emergency ingress for party members stranded on the far side. |
| B · `lab_access` | At **(360, 690)**, spanning x352–368. Once the local security override is done and every party member has cleared the approach threshold, it closes, blocks movement and shows the locked seams and a specific denial message. The west cradles are on its north side at y691.2, with exits at y696.4. The east group exits at y710.2. Both routes continue toward y735. The M4 snapshot restores its existing lab-access rule. |

ROOK, VEX and KADE use the bounded defence sector resolver with a per-encounter randomized bearing and the containment doorway as the sight reference. Valid points sit at least 2.5 m behind the rear turret, remain on the ingress side of the vial, provide a clear line toward the inside of the doorway and separate assigned squadmates by at least 3 m. The authored turret positions, **(355, 762)** and **(372, 764)**, provide that reference even when power is off. The squad faces the lane while moving into position and while waiting. Where ordinary range and sight checks admit a target, an incoming Drone gets a modest scoring preference. A close or high-priority threat can still draw fire. During engagements, operators return toward the assigned rear position instead of roaming toward a preferred range. HOLD takes priority over sector movement.

The defence remains 90 seconds with the accepted 85-second Drone Bay cutoff. Bay positions, launch routes, active caps, burst distributions, weapon behavior and the Scrap/economy modules are carried forward.

## Native M3 → M4 handoff

The earlier preparation rendered up to three full offscreen departure views immediately after switching chapters. Timing hooks measured synchronous handoff calls, shader compile, offscreen and main renders, RAF intervals and persistence. The long blocked interval came from rendering a new distant view, with additional work in compile and initial preparation. Mission/world state application, cleanup and save were much shorter. The raw samples show CPU-side elapsed time. They cannot separate driver work from shader/geometry preparation inside the render call.

Campaign now prepares the shared Commander and camera at direct M4 deployment or when the native run reaches its return-to-LZ phase. It uses the existing parked ship and normal visible-frame rendering, removing the distant full-world offscreen renders from the Campaign path. The handoff builds one M4 checkpoint after sanitizing the incoming party, retaining chapter counters, living enemies and equipment. The native door-close/rally sequence and released east exit still gate the handoff. Endless retains its separate deployment preparation.

| Browser | Native handoff before → after | Longest offscreen render before → after | Longest measured frame interval before → after |
|---|---:|---:|---:|
| edge | 52.7 → 5.3 ms | 4115.8 ms → 0 passes | 4151.0 → 133.4 ms |
| firefox | 45.0 → 3.0 ms | 5644.0 ms → 0 passes | 6751.5 → 133.4 ms |

The frame interval probe runs for approximately five seconds. A timer can return immediately after a longer blocked render and miss that render’s trailing RAF interval. The separately instrumented render duration remains authoritative for that block. The first baseline found 5.65 s in Edge and 17.33 s in Firefox inside `renderer.render` on an offscreen target. No later Campaign offscreen passes were moved to a different phase.

| Extraction browser / mode | First render before → after | Render p95 before → after | Worst render before → after |
|---|---:|---:|---:|
| edge / campaign | 7.2 → 10.6 ms | 24.9 → 26.4 ms | 44.6 → 91.5 ms |
| edge / endless | 6.2 → 6.3 ms | 8.6 → 14.3 ms | 10.2 → 20.1 ms |
| firefox / campaign | 16.0 → 14.0 ms | 41.0 → 49.0 ms | 86.0 → 146.0 ms |
| firefox / endless | 4.0 → 5.0 ms | 8.0 → 10.0 ms | 17.0 → 38.0 ms |

The candidate still has individual Campaign departure spikes and higher p95 in these measured samples. Limiting submissions outside the fog envelope improved the earlier CP4-I Campaign p95 from 43.7 to 26.4 ms in Edge and from 60 to 49 ms in Firefox. Short single-run timings vary with renderer state and concurrent system load. The final controller never waits for a second cinematic resource build on the extraction input frame.


## Shared extraction sequence

All three extraction presentations enable their transport at the pickup site immediately. Campaign reuses its parked spacecraft. Endless uses its terrain-selected clear site. The camera moves from the gameplay view to the transport while the living party moves toward its troop bay. Downed or dead squad members are absent. The Commander mesh appears only on a living success. The emergency variant evacuates surviving operators or leaves empty after a total wipe.

At **3.2 seconds**, after boarding, the transport emits two expanding cyan rings and plays a suppression cue. The controller applies the existing stun timer once to every active hostile, including distant actors outside the visible ring. The simulation is already isolated by the terminal state. The pulse makes no damage, kill, loot or progression calls. Outcome and statistics remain the original immutable debrief payload.

The transport lifts from **3.55 seconds**. The camera also eases its far plane to 320 m during the cinematic. The world is fully fogged by 280 m. The transport’s four existing strut and skid groups retract over **1.55 seconds** as it climbs. Results opacity starts rising at **6.05 seconds**, using the same bounded presentation clock as the ship. The ship continues accelerating through the **1.15-second** crossfade. At **7.2 seconds**, the controller releases the debrief controls and restores the existing focus/replay behavior. Ordinary Game Over retains its short fade. The original five result classifications, retry and continuation ownership, and DNA eligibility rules still apply.

## Validation and remaining acceptance

Node **9/9**. Node suite inventory (original reference: `_playtest/m43/cp4/i-20261126/regressions-node.json`).

Edge 158.0.4370.33. M3 door/formation pass, ending matrix pass (12 checks), native handoff pass, gallery pass. Existing browser suites **6/8**. Regression inventory (original reference: `_playtest/m43/cp4/i-20261126/verified-edge.json`), Ending trace (original reference: `_playtest/m43/cp4/i-20261126/endings-camera-edge/report.json`), M3 receipt (original reference: `_playtest/m43/cp4/i-20261126/m3-release-edge/report.json`), Gallery receipt (original reference: `_playtest/m43/cp4/i-20261126/gallery-release-edge/report.json`).

The `cp4fr5-defence` run failed. Raw log (original reference: `_playtest/m43/cp4/i-20261126/reg-edge-cp4fr5-defence.log`).

The `facility-e0` run failed. Raw log (original reference: `_playtest/m43/cp4/i-20261126/reg-edge-facility-e0.log`).

Firefox 159.0. M3 door/formation pass, ending matrix pass (12 checks), native handoff pass, gallery pass. Existing browser suites **7/8**. Regression inventory (original reference: `_playtest/m43/cp4/i-20261126/verified-firefox.json`), Ending trace (original reference: `_playtest/m43/cp4/i-20261126/endings-camera-firefox/report.json`), M3 receipt (original reference: `_playtest/m43/cp4/i-20261126/m3-release-firefox/report.json`), Gallery receipt (original reference: `_playtest/m43/cp4/i-20261126/gallery-release-firefox/report.json`).

The `facility-e0` run failed. Raw log (original reference: `_playtest/m43/cp4/i-20261126/reg-firefox-facility-e0.log`).

Both full-duration FR5 runs reached transfer in each scenario. The fixture recorded 33/26/33 doorway crossings in Edge and 33/26/33 in Firefox, with zero invalid crossings. All three operators fired in the separate doorway-contact check.

The incoming Edge FR5 supported case emitted 100 Drone projectiles. The revised Edge case emitted 0, so the original assertion requiring at least one projectile fails. The same revised Firefox case emitted 2. Both candidate unattended cases still emitted 62 and 90 projectiles. The original assertions are intact. The more concentrated supported defence is a material balance change to review. Incoming FR5 data (original reference: `_playtest/m43/cp4/i-20261126/fr5-incoming-edge/defence.json`).

The old Edge facility E0 suite expects 301 colliders. Both the incoming build and the candidate report 306 in the same M3 entry path. The assertion stops that suite before its later gameplay checks. Its Firefox launcher also requires an absent Playwright build (1538). The maintained browser suites used the installed Firefox executable. Incoming collider receipt (original reference: `_playtest/m43/cp4/i-20261126/legacy-geometry-incoming/report.json`).

A duplicate Firefox regression runner briefly reused the output directory. Its launch was rejected by the fresh-directory assertion. The verified inventory uses the completed browser report for those jobs and retains the raw launch logs.

The gallery uses silent, controlled in-game recordings. The squad engagement close-up stages a Drone just inside the ingress so the firing lanes are readable. The full 90-second regression separately exercises both actual launch routes. Manual acceptance should check the door descriptions against the intended screenshots, the ease of reaching the rear formation under a full defence, the pulse sound, and the Campaign first departure view on a normal visible browser and GPU. The browser traces measure CPU render duration and frame intervals, not display latency.

## Changed files and Git status

Product files changed in this milestone are `chargefront.html` and `README.md`. New validation scripts are named `tests/cp4i-*.mjs`. The report and gallery evidence complete the handoff. All incoming changes remain in the working tree. `milestone-4.3` is at `314d45a1785bb1501e1199c24a94bb1e95a4cf43`. The inventory contains 9718 incoming paths with 0 missing. Nothing was staged, committed or pushed.

Exact task file inventory (original reference: `_playtest/m43/cp4/i-20261126/changed-files.txt`) · Full final Git status (original reference: `_playtest/m43/cp4/i-20261126/final-status.txt`) · Preservation receipt (original reference: `_playtest/m43/cp4/i-20261126/git-preservation.json`)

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
