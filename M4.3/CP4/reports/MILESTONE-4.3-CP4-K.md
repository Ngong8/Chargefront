# Charge Front — Milestone 4.3 CP4-K

27 November 2026 · Asia/Kuala Lumpur · `milestone-4.3`

Gameplay and visual review gallery (original reference: `_playtest/m43/cp4/k-20261127/INDEX.html`)

## Mission 3

**Containment entrance.** During `sample_zero`, `lab_security` at (360, 735) stays unlocked. Commander, squad and hostile proximity drive the original sliding leaves and collision threshold. The retrieval console authorizes the sample interaction, and the leaves can close when the doorway clears during approach, defence or transfer. The M3 state takes precedence over older saved seal flags. When the party clears the threshold, the M4 handoff applies the existing seal and releases the east escape route. The M4 legacy ingress recovery is still available.

**Drone Bay approach.** The separate `lab_access` door at (360, 690) seals after authorization and once the party is through. Both bay exits are on its containment side. Both Drone routes still converge on `lab_security`. Launch timing, bursts, active caps and the 85-second cutoff use the CP4-J rules. Defence still runs for 90 seconds.

**Squad.** ROOK, VEX and KADE keep their west, staggered center and east sectors behind both turrets. Sector x-midpoints are 347.5, 360 and 377.5, down from a 34.5 m outer spread to 30 m. The west and east slots retain different depths. The solver still checks footprint, reachability and member spacing, and the operators face the ingress while idle. HOLD takes priority. The 30 m leash and Drone targeting bonus carry forward without additional pressure tuning.

**Handoff.** The native transition continues directly into Break Contact, retains a living Drone in the fixture, archives the M3 chapter and writes the M4 checkpoint. The native handler took 2.6 ms in the isolated Edge trace and 4.0 ms in Firefox, with zero offscreen ending renders. Both traces peaked at a 116.7 ms frame interval. Edge peaked at 250.2 ms when other browser checks ran concurrently, with the same zero offscreen passes. Isolated Edge trace (original reference: `_playtest/m43/cp4/k-20261127/isolated-edge-handoff/report.json`) · Concurrent Edge trace (original reference: `_playtest/m43/cp4/k-20261127/release-edge-handoff/report.json`) · Firefox handoff trace (original reference: `_playtest/m43/cp4/k-20261127/final-firefox-cp4j-handoff/report.json`).

## Endless

**Parked transport.** The existing site scorer selects the patch. The four skids sample the same rendered terrain used by actors. Each pitches with the local grade and its strut telescopes at a fixed upper mount. A fuselage-height check preserves clearance under the troop bay. A hull collider follows the parked hull height. The same transport, site and fitted gear carry forward into extraction and Play Again. The landing beam and thrusters stay off while parked. Gear retraction and the moving debrief crossfade use the shared ending controller.

| Terrain | Site at seed 430012 | Nearest gap per foot | Largest sampled gap |
|---|---:|---:|---:|
| Lumen Valley | (400, 366) | 1.5 cm | 4.9 cm |
| Impact Crater | (368, 400) | 1.5 cm | 1.9 cm |
| Shattered Ridges | (368, 400) | 1.4–1.5 cm | 2.3 cm |

The nearest gap measures where each rigid skid comes closest to the ground. The largest gap includes the raised end where a curved surface departs from the skid's plane. Grounding measurements (original reference: `_playtest/m43/cp4/k-20261127/release-edge/report.json`).

**Emergency recovery.** The Survival Debrief shows **DNA OBJECTIVE ACHIEVED — COMMANDER LOST** in the amber recovery state when confirmed Commander death follows extraction eligibility. It uses the same immutable failure payload semantics, saved totals and Play Again behavior. Voluntary extraction still reads **EXTRACTION SECURED**. A pre-threshold defeat still reads **GAME OVER — COMMANDER DOWN**.

## Visual refinement

- Rocks now use continuous faceted strata with tilted mineral growth. Overlapping spore canopies, hanging pods, tapered stalks and squat cap forms share muted mauve and slate, with turquoise on selected bulbs. The same seeded placement, collider footprints, instance limits and light budgets support Campaign and all Endless variants.
- The four viewmodels share pale armor and dark frames. BUL-117 uses a long receiver, a cyan side strip and a three-bar cell. CRW-8 has a broad face with eight cyan emitters and three cooling slots. ARC-9 has an open rear stock and two cyan energy windows. PX-4 has a broad amber chamber, octagonal emitter and low top rail.
- The first-person rig adds shaped gloves, cuffs and thumbs. Idle movement eases down during travel, sighting and switching. The existing shot kick, reload paths, support-hand targets and switch timing drive the updated models. PX-4 keeps its one-handed ready pose and brings the support hand in during reload.
- Squad operators have faceted helmets, pale chest protection, colored role plates and distinct equipment profiles. Their sleeves and gloves follow grip points as the weapon lifts, settles and recoils. The support hand follows the cartridge on reload. The sight-alignment check and projectile origin remain the original combat values.

## Weapon boards

Four 1240 × 900 PNGs show the refined game meshes in a three-quarter view, side profile and silhouette. The art generator rejected the attempted render, so the boards use the game's Three.js geometry and materials. The supplied references are retained alongside these outputs. `ARC-8_concept_art.png` shows **ARC-9** on the board, matching the game catalog.

- BUL-117 (original reference: `Images/CP4-K/BUL-117-model-board.png`)
- CRW-8 (original reference: `Images/CP4-K/CRW-8-model-board.png`)
- ARC-9 (original reference: `Images/CP4-K/ARC-9-model-board.png`)
- PX-4 (original reference: `Images/CP4-K/PX-4-model-board.png`)

## Validation

- Ten Node regressions passed, covering combat, saves, debriefs, squad tactics, Endless composition, economy and ending selection. Node inventory (original reference: `_playtest/m43/cp4/k-20261127/node-regressions.json`).
- All seven earlier browser jobs passed in each browser. These cover the handoff, full defence, cutoff, squad controls, Drones, turrets and results flow. Browser inventory (original reference: `_playtest/m43/cp4/k-20261127/browser-regressions.json`).
- The legacy-save fixture restored an old M3 seal flag, checked both sides of the proximity threshold and exercised the entrance during transfer. The fixed-seed defence suite observed both native bay launches and checked crossings for all three support configurations. Edge defence (original reference: `_playtest/m43/cp4/k-20261127/final-edge-cp4fr5-defence/defence.json`) · Firefox defence (original reference: `_playtest/m43/cp4/k-20261127/final-firefox-cp4fr5-defence/defence.json`).
- The gameplay review passed 19 checks in each browser. It checks skid contact on all three terrain variants, captures the same ship beginning emergency recovery and verifies the debrief's recovery state. All four weapons are fired, switched in the two deployment pairs, and reloaded, including cartridge return and reserve consumption. Edge review (original reference: `_playtest/m43/cp4/k-20261127/release-edge/report.json`) · Firefox review (original reference: `_playtest/m43/cp4/k-20261127/final-firefox-cp4k-review/report.json`).
- The existing ending matrix passed 20 checks per browser. It covers voluntary and emergency extraction, ship reuse, pulse ownership, gear, crossfade, payload isolation and Play Again. The CP4-J M3 gallery fixture's historical forced-open assertions remain in place, and the CP4-K review validates the newly requested door behavior. Edge ending matrix (original reference: `_playtest/m43/cp4/k-20261127/final-edge-cp4j-endings/report.json`) · Firefox ending matrix (original reference: `_playtest/m43/cp4/k-20261127/final-firefox-cp4j-endings/report.json`).
- All 20 gallery images decoded at desktop and mobile widths with no horizontal overflow. Gallery verification (original reference: `_playtest/m43/cp4/k-20261127/gallery-qa.json`).

| Browser | Squad + turrets, passive Commander | HOLD · unattended | Commander actively supporting |
|---|---:|---:|---:|
| Edge | 56 Drone shots · 31 crossings | 64 Drone shots · 25 crossings | 3 Drone shots · 33 crossings · 84 / 120 turret HP |
| Firefox | 64 Drone shots · 30 crossings | 71 Drone shots · 27 crossings | 3 Drone shots · 33 crossings · 84 / 120 turret HP |

Both turrets survived active support and both fell in the passive and unattended fixtures. The active Commander fired 214 rounds in each run. The test recorded no invalid doorway crossings. The earliest review run sampled the center operator before he finished reaching his slot and tried to access a module binding directly from the page. The fixture now waits for all three operators to settle and calls the terminal state through its browser test hook.

| Browser | Calls with ship hidden → visible | Mean CPU render time | Mean of sample p95s |
|---|---:|---:|---:|
| Edge | 306 → 345 | 12.8 → 13.0 ms | 16.2 → 16.3 ms |
| Firefox | 306 → 345 | 15.1 → 11.9 ms | 25.5 → 19.5 ms |

The 24-enemy fixture alternates ship visibility in a fixed camera view and measures CPU render time and draw submissions. The timings vary with platform load, especially in Firefox. These traces cover the current scene and ship cost. GPU frame pacing, weapon clipping at extreme camera motion and material brightness remain manual acceptance checks. The designated model changes were unavailable within this session, so gameplay, visual implementation and validation ran here in sequence. CP5 was outside this pass. Edge render measurements (original reference: `_playtest/m43/cp4/k-20261127/perf-edge/report.json`) · Firefox render measurements (original reference: `_playtest/m43/cp4/k-20261127/perf-firefox/report.json`).

## Changed files and Git status

Implementation files are `chargefront.html` and `src/results.js`. `README.md` links this report and the gallery. The review fixture is `tests/cp4k-review.mjs`, the boards are under `Images/CP4-K/` and the gallery and receipts are under `_playtest/m43/cp4/k-20261127/`.

The branch remains at `314d45a1785bb1501e1199c24a94bb1e95a4cf43`. All 10,176 paths listed in the CP4-J final Git status are still present. The four incoming references and the CP4-J evidence archive also remain in place. Work remains uncommitted and unpushed. Exact changed paths (original reference: `_playtest/m43/cp4/k-20261127/changed-files.txt`) · Final Git status (original reference: `_playtest/m43/cp4/k-20261127/final-status.txt`).
