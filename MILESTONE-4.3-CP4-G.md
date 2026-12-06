# Milestone 4.3 CP4-G — Hostile creature 3D model overhaul

Branch `milestone-4.3`, layered on the uncommitted CP4-F-R3 candidate (worked in place, no worktree: the accepted gameplay candidate exists only as uncommitted changes). The pre-G source is preserved byte-for-byte at `_playtest/m43/cp4/g-20261114/pre-g-snapshot/chargefront.html` (sha256 `b86434d6…6ce7`) and is what every "before" capture/measurement loads. Nothing committed, pushed, reset, cleaned, stashed or merged; no CP5 work.

Evidence: `_playtest/m43/cp4/g-20261114/` — `edge-before/`, `firefox-before/`, `edge-after-final/`, `firefox-after-final/` (per-type front/side/back/high-¾ + mid-stride captures, lineups, `models.json`), `compare/<type>.png` (before row over after row, same camera/distance/lighting; after row adds a mid-stride frame) and `compare/all-{side,high34}-{before,after}.png`, `perf-{before,after}-{1,2}/`, `regress/`, `m43-suite/`.

## 1. What changed (one code region in `chargefront.html`, nothing else in product source)
- `makeInfested` / `buildInfestedTemplate` (the creature model builder) replaced by the **CP4-G model kit**; `animateInfestedVisuals` rewritten; new `animateInfestedDeath` + a small `Infested.prototype.update` wrapper (death pose only). No gameplay function, stat, hit radius, AI, attack, director or spawn code was edited. All byte-protected sections (`cp2r-state` fixture: perception, search, **attack**, pickup, crafting, results, profile gate, Endless reset/spawn/wave/bank) are byte-identical to the pre-G snapshot (checked section by section).
- **Kit:** each type is built once from low-poly primitives (faceted spheres, dodecahedron plates, tapered limbs, cones). Every rigid part — the static body and each animated leg pair / limb / head / sac / cannon / drill / fronds / scythe / wing / rotor — is merged into **one vertex-coloured mesh**: vertex RGB = albedo, vertex alpha = that primitive's emissive strength, applied with a one-line `onBeforeCompile` patch on a single shared `MeshStandardMaterial` (`flatShading`, one shader program `cfCreatureGlow`; a `metal` variant for the drone). Instances remain template clones sharing geometry and material. Spikes are built base→tip along the surface normal, so orientation is correct by construction; limb chains run joint→joint with joint spheres, so attachment is structural.
- Kept intentionally: palettes, per-type template scales (1.5 / 1.7 / 1.8 / 2.2 / 3.0 / 1.6), threat rings (carrier ring 0.78 → 1.3 to match its new footprint), the transparent shield bubble, the far-LOD dodecahedron, the object names other code uses (`threatRing`, `enemyShield`, `supportAura`, `rotors`/`rotor`, `infestedWing` with an offset blade child, `infestedLeg`).

## 2. Structural corrections (CP4-F-R2 audit items)
| Defect | Fix | Verified by |
|---|---|---|
| Skitter/Shielded legs detached (±1.98 m, 4 floating parts) | 3 jointed leg pairs rooted inside the cephalothorax/abdomen (hips y ±0.12), feet on the ground | `structure`: 0 detached limbs, 0 leg pivots outside a body solid, feet within 8 cm of ground |
| Runner/Tunneler legs outside the body footprint | Runner: digitigrade legs under the torso (feet x ±0.3 inside body x −0.46…+0.44); Tunneler: short scuttling legs from the segment sides | same |
| Leg animation dead (pivots never named) | every leg pivot is named `infestedLeg` and carries its own gait record; `userData.legs` now 2–4 pivots per walker | `leg_registration`, `animation` (leg motion 0.04–0.49 rad over 20 frames, all walkers) |
| Brute/Carrier spikes non-radial | Brute: 8 spikes placed on the hump/torso ellipsoid normals; Carrier no longer has a spike ring (brood dome + pods) | `structure`: 0 inward / 0 buried / 0 detached spikes, all types |
| Skitter spike orientation (tangential offset) | 6 dorsal spikes on the abdomen normals | same |
| Support aura vertical and below ground | torus left in the XY plane (flat on Z-up ground) at z 0.05; the heal pulse (scale 1.6, previously never reset) now relaxes back to 1 | `structure.aura`: minZ +0.012 m, height 0.156 m |
| (found here) body tilt rotated about the **world** X axis (root `rotation.x` with Euler XYZ is applied after yaw, so creatures facing ±y rolled sideways instead of pitching) | pitch now on the template's own lateral axis; root X tilt fixed at 0 | `animation.rootTiltX` = 0 for all types |

## 3. Model overhaul by family (before → after; `compare/<type>.png`)
- **Skitter** — round blob + 7 random cones + 6 floating posts → spider-tick: abdomen with glowing dorsal band and radial spikes, cephalothorax, head with paired mandibles and 4 eyes, 6 jointed legs with high knees.
- **Shielded** — recolour of Skitter → heavier armoured variant: faceted shell, frontal ram plate, short ridge spikes, single bright eye, thicker legs, slower gait; the bubble now hides when its shield is depleted (visual only; damage absorption unchanged).
- **Runner** — sphere + cone tail + 4 floating sticks → lean hound: long low torso with glowing spine, chest, low-slung jaw with fangs and crest, digitigrade legs, segmented stinger tail that sways; bounding gallop.
- **Tunneler** — Runner + 2 cones → burrower: three armoured segments with plates, spade digging claws, a single spinning drill head (spins faster when moving / winding up), short scuttling legs, spiked tail.
- **Spitter** — sphere + intersecting sac + cone → acid bloat: low body, ribbed glowing acid sac that pulses, swells on wind-up and contracts on the spit, arched neck, toothed glowing maw.
- **Support** — Spitter recolour + vertical ring → tall stilt-legged healer: exposed glowing heart, slowly turning crown of six glowing tendrils, small beaked head, flat ground aura.
- **Artillery** — Spitter recolour + forward tube → siege beetle: wide armoured body with glowing ammo sacs, braced legs with toe claws, long ribbed bio-mortar raised 40° that lifts on wind-up and recoils along its axis when firing.
- **Screecher** — kept wing pivots/flap (accepted CP4-E test), replaced cone wings with boned membrane wings (two membrane panels, leading-edge bone, wrist claw), beak, crest, finned tail, tucked talons.
- **Brute** — sphere + cubes → hunched knuckle-walker: shoulder hump, massive forearms planted on fists, hind legs, tusked low head with brow plate, radial back spikes; diagonal trot.
- **Carrier** — Brute + 4 pods → distinct brood hauler: low wide six-legged chassis with side armour, ribbed glowing brood dome studded with 7 egg pods (pulses), small head with mandibles, 4 eyes and feelers, rear ovipositor.
- **Drone** — same design (consistency), merged: 29 meshes → 6 (body + 4 rotor units + ring); camera eye moved to the facing side, small strike prong added. Rotor spin, hover and the accepted evasion behaviour untouched.
- **Harvester (boss)** — segmented abdomen with glowing fissures, plated thorax, cone head with skull, mandibles, three eyes and crest, two scythe forelimbs (raise on wind-up, slash on strike), six jointed legs rooted under the body.

## 4. Animation (lightweight, transform-only, fixed-step dt, no per-frame allocation)
- Gait phase advances with each type's stride rate × its actual speed ratio (Endless speed boosts speed up the stride). Leg pivots: **yaw** (contralateral pair alternates; neighbouring pairs in opposite phase ⇒ insect tripod), **pitch** (runner bound, brute limb swing — feet always lift, never sink), small **roll** lift on the forward-swinging side. Per-type amplitudes: skitter 0.30, shielded 0.30 slower, runner 0.42 bound, carrier/support 0.22, artillery 0.18, boss 0.20.
- Body: pitch sway and vertical bob while moving, slow breathing when idle, idle head sway.
- Attack: **anticipation** while `attackWindupT > 0` (body rears back, head lifts, sac swells, cannon raises, scythes cock), **strike** on the hit (lunge/bite, sac contracts, cannon recoil, scythe slash), **recovery** = the existing `attackPose` decay. Armed runner crouches and trembles; stunned creatures wobble and twitch.
- Death (after the unchanged 0.9 s shrink / drone pop): ground creatures topple onto a side, legs go limp, head droops; flyers fold their wings.

## 5. Performance (Edge 1280×720, same scenarios, before = pre-G snapshot; two runs each)
Static per-model draw meshes (`models.json`): skitter 16→6, shielded 17→7, runner 9→6, tunneler 11→6, spitter 9→6, support 10→7, artillery 10→6, screecher 7→5, brute 19→7, carrier 23→7, drone 29→6, boss 23→8 (all include the threat ring). Live view, 24 skitters: **17.0 → 7.0 draw calls per creature**; 12 mixed: 16.25 → 7.42.

| Scenario | Mean draw calls before → after | Frame avg / p95 / p99 ms before → after | frames > 33 ms before → after |
|---|---|---|---|
| Campaign M1, 30 mixed converging | 650 / 650 → 532 / 534 | 16.9/17/33.3, 16.7/17/17.2 → 16.7/17/17.3, 16.7/16.9/17.1 | 8, 0 → 2, 0 |
| Endless, 40 mixed converging | 752 / 749 → 628 / 526 | 17.6/33.2/33.5, 17.5/33.1/33.4 → 16.8/16.8/17.2, 16.7/16.8/17.0 | 33, 29 → 4, 2 |
| Endless wave 16 (Harvester, director spawns) | 490 / 474 → 514 / 424 | ≈16.7/16.9/17.2 both | 4, 3 → 2, 0 |

Triangles per creature rose (≈300–850 → ≈650–1950: rounder segments, joints) — scene triangles +2–3 % in the horde scenes, outweighed by the draw-call cut. Caveat: headless Edge renders with SwiftShader on a 60 Hz-capped loop, so the frame-time numbers show a *relative* trend (the horde's >33 ms frames disappear), not real-GPU frame times. Wave 16 is director-driven and not identical between runs. A real-GPU check in the user's browser is still recommended.

## 6. Hitbox compatibility (no hit radius changed)
Max horizontal reach of the visible model from its centre vs `hitRadius` (m):
| type | hitRadius | reach before | reach after | note |
|---|---|---|---|---|
| skitter / shielded | 1.3 | 2.04 | 1.18 / 1.13 | now fits inside the radius (old reach came from the floating legs) |
| runner | 1.1 | 2.23 | 2.13 | reach = tail tip; body core ±0.7 m inside |
| tunneler | 1.1 | 2.23 | 1.37 | better fit |
| spitter / support / artillery | 1.6 | 1.89 / 1.89 / 2.38 | 1.46 / 0.97 / 1.28 | fit |
| screecher | 1.3 | 2.70 | 2.54 | wingtips (unchanged by design) |
| brute | 2.4 | 2.70 | 2.82 | arms/fists slightly beyond, similar to before |
| carrier | 2.4 | 2.70 | 3.24 | feelers and ovipositor tips; chassis ±2.2 m inside |
| drone | 1.2 | 1.38 | 1.38 | unchanged |
| boss | 3.0 | 7.87 | 7.80 | pre-existing: head/mandibles/claws far outside the radius |
**Proposed minimal correction (not applied — needs your approval and regression coverage):** the boss mismatch predates CP4-G (CP4-F-R2 audit) — a second hit sphere on the head (≈ r 1.6 m at +3.8 m forward) would make head shots register without enlarging the body radius. Carrier: optionally shorten the feelers by ~30 % if the visual/hit gap is noticeable in play. No change made to combat.

## 7. Validation
New tests: `tests/cp4g-creature-models.mjs` (structure from the build-time audit: limb roots inside body solids, spike bases attached and tips outside/pointing outward, feet on the ground, leg pivots inside the body, flat aura; leg registration; gait/attack wind-up/strike/recovery; death pose with the real update; captures; live draw calls) and `tests/cp4g-perf.mjs` (before/after performance).

| Test | Edge | Firefox |
|---|---|---|
| `cp4g-creature-models` (structure, legs, animation, death, captures, draw calls) | PASS | PASS |
| `cp4g-perf` before ×2 / after ×2 | ran (§5) | not run |
| `screecher-wings` (wing roots, mirrored, flap, turn stability) | PASS | PASS |
| `cp4fr3-state` (M3 garrison, turrets, sectors, ability VFX) | PASS | PASS |
| `cp4fr2-state` | PASS | PASS |
| `cp4fr1-state` (bays, M4 4-drone wave, shields, drone removal) | PASS | PASS |
| `cp4er1-drone-browser` (drone motion + ARC) | FAIL | FAIL |
| `m43-suite` (Node, default mode) | 18/21 direct, 0/6 superseded | — |

- `cp4er1-drone-browser` fails at `ratio ≈ 0.60` (expects 0.75 ARC slow) and fails **identically on the pre-G snapshot** (`regress/edge-drone-snapshot`, run via `regress/drone-on-snapshot.mjs`): pre-existing, from an earlier layer's drone-slow tuning; CP4-G touches no drone movement or ARC code.
- `m43-suite`: exactly the same 3 direct (`cp2r-state`, `squad-support-preservation`, `m43-integrated-preservation`) + 6 superseded exact-source gates fail as at CP4-F-R3; every `cp2r` protected section is byte-identical to the pre-G snapshot.
- Not run: full M1–M4 / Endless playthroughs, the squad-AI browser suites, and a listening/feel pass. Squad and mission code were not edited.

## 8. Unresolved / for manual review
- Look and feel are judged from captures only; please review the creatures in motion in a real browser (gait speed, attack read, death topple), especially Brute arms and the boss legs at close range.
- Boss/Carrier hit-radius vs model mismatch (§6) — proposal only.
- Creatures do not cast shadows (unchanged: only the root group was flagged `castShadow`); the far-LOD mesh exists but `Infested.update` always shows the detail model (unchanged, pre-existing).
- The CP4-E `--candidate` exact-boundary chain in `m43-suite` was already broken before this layer (R3-R edit `08-turret-waves` missing in the pre-G snapshot too); the default suite run is reported instead, as in CP4-F-R3.
- Still open from earlier layers: intermittent relay-pressure regression, user confirmation of the F-R3 turret spots.

## 9. Files and Git status
Modified (tracked): `chargefront.html` (creature model builder + animation region only). New (untracked): `tests/cp4g-creature-models.mjs`, `tests/cp4g-perf.mjs`, this report, `_playtest/m43/cp4/g-20261114/`. Earlier-layer modifications unchanged. `src/world/facility.js` and all `src/*` modules unchanged. Nothing deleted, committed or discarded. (The `m43-suite` run rewrites the tracked evidence file `_playtest/m43/cp3/d/seeded.json` through `endless-replayability-state`; it was unmodified before this layer and was restored to its committed content afterwards.)
