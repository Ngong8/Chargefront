# Charge Front — Milestone 4.3 CP4-J

27 November 2026 · Asia/Kuala_Lumpur · `milestone-4.3`

Gameplay review gallery (original reference: `_playtest/m43/cp4/j-20261127/INDEX.html`) · Evidence and incoming snapshots (original reference: `_playtest/m43/cp4/j-20261127/`)

## Containment entrance and bay approach

The containment entrance is **`lab_security`**, centered on **(360, 735)** and spanning x352–368. Both relocated bays enter via this portal. CP4-I allowed the leaves to open on approach but still applied the M4 seal while the transfer remained in M3. It also let a saved seal flag take precedence over the active M3 mission.

The door now derives its lock and open request from the current chapter. It opens by proximity before console authorization. Once the console authorizes sample retrieval, the leaves remain open during acquisition, defence, and the transfer rally. An old seal flag cannot lock the door during M3. Once the party is clear, the handoff enters M4, and the M4 seal closes the leaves at their normal speed. The east M4 escape route and legacy M4 ingress recovery keep their own logic.

The separate **`lab_access`** door at **(360, 690)** keeps the CP4-I seal. It closes after authorization when the party is past the threshold. The west and east bay exits are already on its containment side, at y696.4 and y710.2 respectively. The launch cutoff remains **85 seconds**, and defence still runs for **90 seconds**.

## Squad pressure

The M3 sector resolver now samples within three authored rectangles behind the turret mounts at (355, 762) and (372, 764). ROOK holds the west wing, VEX holds a deeper center slot, and KADE holds the east wing. Candidates still require a clear footprint and bounded route. Cover and distance to a sampled point influence the choice. Sight to the threshold gives no placement bonus. The squad faces the ingress while settling and while idle, and considers other targets through its usual line-of-sight, threat and commitment checks. HOLD still takes priority.

The M3 defence leash is **30 m** from the sample, down from **44 m**. The ingress Drone target bonus is **+4**, down from **+18**. This gives a Drone room to get through the doorway before the entire squad can fire along that lane. Beyond that doorway, the separated operators remain able to engage. No additional Drone pressure tuning was needed. Bay count, positions, routes, stage caps, spawn timing, burst distribution, weapon damage and accepted attack animations retain their CP4-I behavior.

| Browser | Squad + turrets, passive Commander | HOLD / unattended | Commander actively supporting |
|---|---|---|---|
| edge | 64 shots, 31 valid crossings, 0/0 turret HP | 85 shots, 26 valid crossings, 0/0 turret HP | 6 shots, 8 valid crossings, 48/120 turret HP |
| firefox | 63 shots, 31 valid crossings, 0/0 turret HP | 61 shots, 28 valid crossings, 0/0 turret HP | 9 shots, 7 valid crossings, 24/120 turret HP |

CP4-I measured **0 / 2** supported Drone shots in Edge / Firefox, with the Edge assertion requiring at least one shot failing there. The original FR5 assertions pass in both CP4-J runs. Both turrets can be lost in passive defence and both survived the tested actively supported cases. Both Commander support fixtures spent all 250 available rounds. A playthrough may differ with ammunition, abilities, squad condition and player accuracy.

edge 90-second fixture (original reference: `_playtest/m43/cp4/j-20261127/tuning-edge/defence.json`) · firefox 90-second fixture (original reference: `_playtest/m43/cp4/j-20261127/tuning-firefox/defence.json`)

## Handoff

The handoff still writes the single M4 checkpoint and keeps surviving enemies alive. The revised door logic leaves the opening usable during any rally wait and starts the normal door close when the mission has switched. The transition continues without offscreen extraction warm-up.

| Browser | Native M3 → M4 handler before → after | Worst measured frame interval before → after | Ending offscreen renders before → after |
|---|---:|---:|---:|
| edge | 2.5 → 2.6 ms | 116.7 → 150.1 ms | 0 → 0 |
| firefox | 3.0 → 3.0 ms | 116.7 → 133.4 ms | 0 → 0 |

The matched harness forces the existing 90-second defence and transfer boundaries, then uses the native handler to switch chapters. Each candidate retained the same living Drone, archived the M3 chapter and persisted `break_contact`. edge candidate trace (original reference: `_playtest/m43/cp4/j-20261127/handoff-after-edge/report.json`) · firefox candidate trace (original reference: `_playtest/m43/cp4/j-20261127/handoff-after-firefox/report.json`)

## Extraction and parked Endless transport

Campaign success and voluntary Endless extraction board and depart without a stun timer, pulse effect, pulse sound or pulse subtitle. Boarding, liftoff at **3.55 s**, retraction of the four existing landing gear groups, and the **1.15 s** moving crossfade retain the shared controller. Both ordinary Game Over paths retain their short fade.

Emergency recovery freezes combat outcomes at Commander death. During boarding it advances the visible enemy rigs on terrain- and solid-checked paths toward the pickup area, with stride, hover and facing changes. This is presentation movement on the actual rigs. It touches no authoritative hostile position and produces no attacks, damage, kills, loot or rewards. At **3.2 s**, after boarding, the expanding ship pulse applies the existing stun timer once to every active hostile. Visible enemies stop advancing, recoil and sag while the ship lifts away. The Commander never boards this path. Total wipe shows the empty recovery departure, and both emergency paths retain a failed result.

Endless builds one transport during deployment, after the terrain and scene props are placed. The site scorer favors a level, clear pad outside the relay interaction and deployment area, with a wider search when nearby positions are obstructed. The grounded hull is solid. Thruster glows and the landing beam stay dark in normal combat. Both extraction paths fly the same already-parked mesh, and Play Again resets that object and its gear to the saved pad. A continued deployment rebuilds the same terrain-determined site from its saved arena and world seed.

The parked model is rendered through ordinary gameplay. This replaces the prior offscreen full-world warm-up in Endless. The normal-play benchmark toggles only this model's visibility in the same arena and fixed 24-enemy view to isolate its render cost. Gameplay geometry and the camera stay fixed across samples.

| Browser | Mean draw calls hidden → visible | CPU render mean hidden → visible | Mean of sample render p95s |
|---|---:|---:|---:|
| edge | 373.0 → 412.0 | 5.5 → 5.5 ms | 7.1 → 7.4 ms |
| firefox | 373.0 → 412.0 | 6.6 → 6.6 ms | 9.0 → 8.0 ms |

The ship incurs the expected extra mesh submissions while in view. These are short, warmed 1280×720 headless samples across two passes per visibility setting. They do not measure user hardware, GPU completion latency or AI update cost. edge samples (original reference: `_playtest/m43/cp4/j-20261127/ship-perf-edge/report.json`) · firefox samples (original reference: `_playtest/m43/cp4/j-20261127/ship-perf-firefox/report.json`)

| Browser | Campaign success render p95 / max | Endless voluntary render p95 / max | Crater recovery render p95 / max |
|---|---:|---:|---:|
| edge | 26.6 / 106.1 ms | 15.5 / 19.1 ms | 12.7 / 16.1 ms |
| firefox | 21.0 / 115.0 ms | 13.0 / 37.0 ms | 8.0 / 19.0 ms |

These ending samples measure the updated presentations as captured. Campaign still shows isolated high-cost departure frames.

## Validation and manual acceptance

**node** passed 10/10 existing regression jobs. Suite inventory (original reference: `_playtest/m43/cp4/j-20261127/regressions-node.json`).

**edge** passed 6/6 existing regression jobs. Suite inventory (original reference: `_playtest/m43/cp4/j-20261127/regressions-edge.json`).

**edge m3** passed 7 focused checks. Browser receipt (original reference: `_playtest/m43/cp4/j-20261127/m3-edge/report.json`).

**edge endings-final** passed 20 focused checks. Browser receipt (original reference: `_playtest/m43/cp4/j-20261127/endings-final-edge/report.json`).

**edge gallery-release** passed 10 focused checks. Browser receipt (original reference: `_playtest/m43/cp4/j-20261127/gallery-release-edge/report.json`).

The edge emergency trace recorded up to 11.8 m of pre-pulse movement, 6 hostiles stunned with no operators left outside, and 32.0 m of climb during the crossfade.

**firefox** passed 6/6 existing regression jobs. Suite inventory (original reference: `_playtest/m43/cp4/j-20261127/regressions-firefox.json`).

**firefox m3** passed 6 focused checks. Browser receipt (original reference: `_playtest/m43/cp4/j-20261127/m3-firefox/report.json`).

**firefox endings-final** passed 20 focused checks. Browser receipt (original reference: `_playtest/m43/cp4/j-20261127/endings-final-firefox/report.json`).

**firefox gallery-release** passed 10 focused checks. Browser receipt (original reference: `_playtest/m43/cp4/j-20261127/gallery-release-firefox/report.json`).

The firefox emergency trace recorded up to 11.7 m of pre-pulse movement, 6 hostiles stunned with no operators left outside, and 30.3 m of climb during the crossfade.

The edge active-wave recovery remained a defeat on wave 18 with only 17 waves cleared. Active-wave receipt (original reference: `_playtest/m43/cp4/j-20261127/active-recovery-edge/report.json`).

The firefox active-wave recovery remained a defeat on wave 18 with only 17 waves cleared. Active-wave receipt (original reference: `_playtest/m43/cp4/j-20261127/active-recovery-firefox/report.json`).

The original CP4-I ending assertions expected a pulse on both voluntary outcomes. The CP4-J suite replaces that obsolete expectation with a direct assertion of zero stun timers and zero suppression events for success. Both failure results, the total wipe, the immutable payload, Play Again ship reuse and both normal continuations are exercised. Fresh wave-one recording receipt (original reference: `_playtest/m43/cp4/j-20261127/parked-final-edge/report.json`).

Ten protected source regions match the incoming CP4-I file byte for byte after newline normalization. They cover enemy stats, bay positions/config and launch routes, Drone burst and attack rules, upgrade prices, the DNA ladder, crafting, reward emission and results CSS. Preservation checks (original reference: `_playtest/m43/cp4/j-20261127/preservation.json`).

The first ending probe tried to call an unexported module function from the page during Retry. The final probe clicks the real Play Again button and checks the restored parked model. Both final matrices pass.

The gallery records actual game renders with test camera positions. The pressure excerpt uses native spawning and real Drone projectiles. The controlled emergency setup places several ordinary enemies near the pad so their motion and stun reaction are readable. Captures are silent. Manual review should verify the pressure curve with the player's usual supplies and abilities, approach and departure framing on additional arena seeds, and pulse audio in a visible browser. Frame timings come from CPU-side render and animation frame samples.

## Changed files and Git status

This milestone edits `chargefront.html` and `README.md` and adds this report, `tests/cp4j-*.mjs` and the evidence directory. All **9949** incoming paths are present. Branch `milestone-4.3` remains at `314d45a1785bb1501e1199c24a94bb1e95a4cf43`. Nothing was staged, committed or pushed.

Exact changed files (original reference: `_playtest/m43/cp4/j-20261127/changed-files.txt`) · Final Git status (original reference: `_playtest/m43/cp4/j-20261127/final-status.txt`) · Preservation receipt (original reference: `_playtest/m43/cp4/j-20261127/git-preservation.json`)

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
