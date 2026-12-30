# Milestone 4.3 CP4-G-R1 — Hostile attack animation refinement

Implemented on the existing `milestone-4.3` working tree, using the reviewed CP4-F-R5 / CP4-G source as the foundation. Everything remains uncommitted and unpushed. No CP5 work, reset, clean, stash, merge, discarded prior work or new worktree.

Evidence: `_playtest/m43/cp4/gr1-20261115/` (original reference: `_playtest/m43/cp4/gr1-20261115/`). The incoming HTML/README and Git inventory are retained in `baseline/`. The motion review gallery (original reference: `_playtest/m43/cp4/gr1-20261115/INDEX.html`) combines before/after timestamped poses, detail views, per-shot Drone captures and roughly 55-second live reels. `gr1-only.patch` compares product code against the incoming uncommitted source, rather than the older committed branch.

## What changed and why

The CP4-G silhouettes, palette, merged model kit, shared materials and limb layout remain the foundation. The earlier animation used a smoothed `attackPose` value for both preparation and recoil. That value could outlast a cancelled wind-up and did not distinguish a successful release from ordinary state recovery. Support also expanded its aura and announced a repair on every cooldown tick, even when no ally gained health. Drone bullets had no independent muzzle cue, making closely spaced burst shots harder to read.

R1 separates visual preparation from a real release event. Preparation reads the existing attack/heal clock. `noteInfestedRelease` is called immediately after an actual projectile is created, or after Support's unchanged healing loop increases at least one ally's HP. No attack delay, cooldown, range, velocity, targeting condition or damage value was changed.

## Animation changes by family

| Family | Preparation | Real release / recoil | Recovery and model impact |
|---|---|---|---|
| **Spitter** | Sac swells up to 20% over its existing 4% breathing motion. Neck lifts/aims within a restrained angular range; maw opens and extends slightly. | Sac contracts, maw retracts, head follows through and upper body absorbs the discharge. | Recoil decays from the actual release, with a smooth body settle. The existing `cfHead` pivot moves to the neck root and carries the original neck geometry, so lifting keeps it attached. Existing mouth primitives become one shared merged `cfMaw` mesh: **6→7 meshes**, no extra polygons or redesigned silhouette. |
| **Artillery** | Gait amplitude reduces by up to 65% while bracing, without stopping its gait clock. Barrel elevates by up to 0.22 rad; existing ammunition sacs brighten. | Barrel recoils 0.22 template units **along its currently elevated axis**, rather than a fixed world vector. Body settles under the impulse; ammunition glow discharges. | Barrel and stance return to rest during the existing cooldown. **6 meshes unchanged.** Projectile birth point, velocity, targeting, range and splash rules are untouched. |
| **Support** | In the last0.4 s of its existing healing timer, crown narrows/lifts, the central organ brightens and the body takes a casting posture. | Only an actual HP increase triggers the outward crown pulse and aura radius 1.6. Partial healing counts; full-health, dead, out-of-range and occluded allies do not produce a success cue. | Crown/organ relax; aura stays horizontal and grounded despite body pitch/bob. Aura thickness stays constant and the aura hides during death. **7 meshes unchanged.** Healing remains 20 HP, the same 2.2 s cooldown and the same range/LOS/ally selection loop. |
| **Drone** | Small ready tilt during the existing wind-up; a restrained ready posture holds between burst shots. | Every actual projectile resets its own recoil impulse and emits an 85 ms muzzle discharge using the projectile's **actual position and velocity**. Local body recoil is 4.5 cm before model scale; tilt is only a few degrees. | After the final shot it settles into the existing hover. Rotor timing now uses the passed simulation `dt` (same 42 rad/s in normal gameplay). **6 meshes unchanged.** R5 burst length, probabilities, spacing, recovery and evasion are unchanged. |
| **Screecher** | Beak/head rears within the existing wind-up. | Head and body discharge once per actual ring projectile. | Returns smoothly while the original wing flap, hover and wing pivots remain intact. **5 meshes unchanged.** |
| **Harvester ranged glob** | Head/body adopts a restrained casting posture. | Actual glob release drives head recoil; scythes stay relaxed instead of performing a melee slash for a ranged cast. | Melee scythe attacks retain the CP4-G motion. **8 meshes unchanged.** No extra head hit sphere or other hitbox change. |

Other melee families retain their existing anticipation, strike, gait, idle, stun and death motion. Their model template regions are byte-identical to the incoming source. Carrier radius and Harvester hitbox proposals remain explicitly deferred.

The Spitter maw's maximum opening is limited to 35% in Z and 25% in Y, with a 4.5 cm extension; it is a small mouth part, not deformation of the whole creature. The neck root stays fixed inside the body. Artillery recoil and Support crown motion use the existing named pivots. There is no animation-driven translation of an actor's gameplay position.

## Event synchronization and animation architecture

- `fireDroneShot`, the acid/mortar/ring/glob branches and successful Support healing emit visual-only events. Generic `attackPose` remains available to the existing melee presentation; it is no longer a substitute for a priority ranged release.
- Each instance has numeric transient fields for release age/kind/serial, charge and bounded aim offsets. A fresh event is presented at age0 in the same simulation update. Recoil uses a 0.095 s exponential decay; the body follow-through peaks around 0.13 s. These are visual envelopes inside existing gameplay recovery, not added attack delays.
- Charge derives from remaining `attackWindupT` / the existing role wind-up, or Support's existing `specialT`. Drone retains a small ready value while `droneBurst` is pending. Failed/cancelled preparation relaxes without a discharge event.
- Death, stun, scatter, sky/bay spawning and other interrupted visual states clear the new transient pose. Per-part rest transforms are cached once per instance. New instances and checkpoint restores start neutral; visual events are not serialized and do not create callbacks.
- The existing gait clock keeps running while attacking. Artillery braces by reducing gait amplitude, not by stopping/restarting legs. Wing animation still uses the engine's existing simulation clock; added motion uses simulation `dt`, not wall-clock offsets.
- Support's aura counter-rotates against body pitch and compensates for body bob. Its measured world normal remains `(0,0,1)` throughout the captured cast; it is anchored at the existing terrain-height convention rather than tilted with the torso.

### Shared effect budget

One boot-allocated `InstancedMesh` (`InfestedActionGlows`) draws all organ/ammunition glows and Drone muzzle discharges. It has one shared additive material, one eight-triangle octahedron geometry, fixed scratch matrices/vectors/colour, 72 muzzle slots (the hostile cap) and 216 instance capacity. It adds **at most one draw call for the entire scene**. No new point lights, per-actor effect materials or per-frame geometry/material allocations were introduced. Existing projectile/impact allocation behaviour is unchanged.

Flashes expire in simulation time and use the emitted projectile's data; the render batch ignores dead, dying, destroyed or stunned owners. World/mission cleanup clears the pool. Seventy-two simultaneous real Drone emissions were tested: all 72 obtain a slot; all expire after 0.1 s; geometry and material identity remain unchanged.

## Before/after evidence

Use the gallery (original reference: `_playtest/m43/cp4/gr1-20261115/INDEX.html`) to select a family, phase and normal/detail view. It contains100 referenced pose images, with timestamps and actual effect counts, plus before (original reference: `_playtest/m43/cp4/gr1-20261115/edge-before-final/live-attacks.webm`) and final-source after (original reference: `_playtest/m43/cp4/gr1-20261115/edge-live-reviewed/live-attacks.webm`) live reels. The reels show Spitter → Artillery → Support → Drone → Screecher → Harvester, each performing multiple actual attacks. Drone cycles1/2/3-shot attacks. Recordings are silent and retain real gameplay timing.

`final/*-attacks/attacks.json` stores transforms at rest, wind-up, release, recoil and recovery. Drone also has separate second/third release captures. Normal-distance inspection cameras are roughly 16 m away; detail cameras are roughly 8.5 m away. Neutral test-only fill lighting helps inspect attachment and silhouettes. Actors are held stationary to isolate attack presentation; gait and live-wing behaviour are checked separately. These are not static idle-only comparisons or animation-only synthetic projectile effects.

The independent emission comparison (original reference: `_playtest/m43/cp4/gr1-20261115/emission-comparison.json`) verifies **exactly equal first-three factory emission traces** before/after for all six families: timestamps, origins, initial velocities and factory snapshots match. Examples:

| Family | First three release times in the controlled fixture |
|---|---|
| Spitter | 0.433 / 2.217 / 4.050 s |
| Artillery | 0.667 / 3.633 / 6.717 s |
| Support | 0.417 / 2.633 / 4.850 s; ally HP50→70→90→110 |
| Drone triple | 0.300 / 0.483 / 0.667 s |
| Screecher | 0.433 / 2.367 / 4.367 s |
| Harvester glob | 0.767 / 3.817 / 6.950 s |

The glob's existing post-construction damage assignment is unchanged; the trace's factory snapshot precedes that assignment. Product projectile origins remain fixed actor-space combat points. Moving the visual neck/barrel does not move those points or alter ballistics.

## Performance comparisons

Browser runs are separate, 1280×720, with 24 live priority attackers (six each of Spitter/Artillery/Support/Drone), stationary targets and normal real projectile/heal updates. After warm-up, a 10-second live sample is followed by a 6-second paused attack-pose render sample with projectiles/impacts cleared. The latter separates rendering cost from variation in active effects and AI. Detailed counters are retained in the reports.

| Browser / sample | Average ms before→after | p95 ms before→after | p99 ms before→after |
|---|---|---|---|
| Edge live, first pair | 19.4→19.1 | 33.4→33.4 | 33.5→33.5 |
| Edge live, repeat / final pool | 19.8→19.7 | 33.4→33.4 | 33.5→33.5 |
| Firefox live, first pair | 30.3→32.4 | 50→50 | 50→66.7 |
| Firefox live, repeat / final pool | 30.3→30.3 | 50→50 | 50→66.7 |
| Edge isolated pose render | 16.7→17.3 | 16.8→16.9 | 16.8→33.4 |
| Firefox isolated pose render | 26.8→26.3 | 50→50 | 50→66.7 |

Static attack-scene draw calls are exactly **1188→1195**: six extra Spitter maw draws plus one global glow batch, about **+0.59%** of the scene total. Live mean calls change 1464→1468 in Edge and 1412→1421 in the repeated Firefox run; live effects vary. Existing CP4-G draw measurements remain **7.0 per Skitter** and **7.5 per enemy in the twelve-family mixture** (incoming CP4-G mixed reference≈7.42). This does not approach the old≈17 calls per creature.

Isolated transform-update median cost in the repeat is **0.96→1.19 µs per enemy in Edge**, **0.63→0.83 µs in Firefox**. For 24 creatures, the additional CPU work is roughly 5–6 µs per update. The new glow geometry is shared; the Spitter split retains the original primitive polygon count.

**Qualification:** no sustained average slowdown is reproduced by the repeat, and draw/transform costs remain small. Firefox p99 is variable and higher in these headless measurements; Edge's paused-render sample also has more33 ms outliers. These local headless measurements do not certify a real interactive GPU. Review first-use shader warm-up and crowded combat on the user's normal browser before accepting performance.

## Validation and regressions

| Focused check | Edge | Firefox |
|---|---|---|
| `cp4gr1-attack-presentation`:actual emissions, per-family poses, recovery and1/2/3-shot cues | PASS | PASS |
| Full/absent/dead/occluded healing targets: no false successful release | PASS | PASS |
| Wind-up cancellation, stun/death before and after release; checkpoint-neutral visuals | PASS | PASS |
| Barrel own-axis recoil and0.4 s recovery at 120/60/30/20 Hz | PASS | PASS |
|72 simultaneous pooled discharges; shared geometry/material; expiry | PASS | PASS |
| Rotor42 rad/s at all four step rates; live wing flap and attached roots | PASS | PASS |
| Harvester glob→melee transition: new melee pose takes precedence over prior ranged recovery | PASS | PASS |
| Existing `cp4g-creature-models`:all structural audits, gait registration, attack return, death pose, captures and draw calls | PASS | PASS |
| `cp4fr5-combat`:100,000 burst rolls, timing/cancellation, real damage, ARC clock, checkpoint, M4/Endless single shots | PASS | PASS |
| `cp4fr4-pressure`:paired launches, stage caps, both groups' turret reaction | PASS | PASS |
| `cp4fr5-defence`:full90 seconds, all stages, relocated routes, real squad/turret/projectile updates | PASS | PASS |
| Before/after live and isolated performance samples | measured twice | measured twice |

Node tests passed: `combat-state`, `enemy-tactics-state`, `progression-state`, `endless-director-state`, `endless-economy-state`, `squad-support-state`.

`compare-source.mjs` independently verifies unchanged R5 bay/balance configuration, turrets, stats, AI, LOS/navigation, ARC/evasion, burst odds, projectile/collision implementations, director, Endless/upgrade/economy systems, squad behaviour/sectors and checkpoint serialization. Removing only visual event calls yields the exact incoming attack-method source. All non-Support `Infested.update` logic is exact; Support's unchanged healing loop is wrapped only to detect an HP increase and gate feedback. Non-Spitter model template regions are unchanged. See preservation receipt (original reference: `_playtest/m43/cp4/gr1-20261115/preservation.json`).

### Investigated failures and fixture changes

- The first existing model-animation run failed its **Support synthetic generic wind-up** assertion. Support does not perform a normal `updateAttack` attack. The fixture now sets Support's real `specialT` charge/recovery clock for those two pose samples; structural/gait/death assertions and thresholds remain intact. The new test separately executes real successful and unsuccessful healing rather than fabricating a success pose.
- A first pooling probe referenced a private module function from page-global JavaScript. It was moved into the existing injected module-scope scene helper. This was a test-binding error; the final72-slot probe passes on both browsers.
- The first Firefox performance pair was slower on average. It was retained and investigated with a second sequential pair and an isolated render sample, rather than omitted or explained away without measurement.
- Broader historical whole-source gates and the inherited ARC test expecting0.75 movement instead of accepted0.60 are documented in CP4-G/R5. They were not rewritten or counted as passing here. ARC/evasion bytes are unchanged and the relevant R5 combat regression passes.

The shared browser helper adds an optional `recordVideo` argument (default false). Existing callers retain the same behaviour. No product testing hooks or new game dependencies were required.

Reproduce with an installed `PLAYWRIGHT_PACKAGE` and a fresh `CF_ARTIFACT_DIR`:

```text
node tests/cp4gr1-attack-presentation.mjs --quick
node tests/cp4gr1-attack-presentation.mjs firefox --quick
node tests/cp4gr1-attack-presentation.mjs --video --live-only
node tests/cp4gr1-attack-presentation.mjs --before --video
node tests/cp4g-creature-models.mjs [firefox]
node tests/cp4gr1-perf.mjs [firefox] [--before]
node _playtest/m43/cp4/gr1-20261115/compare-source.mjs
node _playtest/m43/cp4/gr1-20261115/make-review.mjs
```

The bracketed browser/flag tokens above denote optional arguments. Source hashes, versions (Edge 157 / Firefox 159), detailed assertions and video paths are in each `report.json`. Local browser tests used approved execution outside the filesystem sandbox, as in R5.

## Manual acceptance and limitations

1. Review Spitter at ordinary FPS distance while stationary and moving: sac expansion, attached neck, mouth opening, one contraction per acid release and smooth recovery. Check close-up clipping around the mouth.
2. Watch several Artillery shots from the side and front: bracing, elevated barrel, ammunition charge, immediate axial recoil and body settle. Existing projectile birth coordinates are intentionally preserved; animated part tips are cosmetic pivots, not new physical muzzle origins.
3. Damage an eligible ally near Support; verify one cast pulse per successful healing tick. Repeat with full-health, dead, distant and wall-occluded allies. Check the aura against sloping terrain and during stun/death. It retains the existing horizontal terrain-height convention, not terrain-normal bending.
4. Watch Drone 1/2/3-shot bursts with normal hover/evasion: one muzzle flash and small impulse per projectile, ready posture between shots, final recovery, unchanged rotor spin. Interrupt with stun, target loss and death; Retry/Continue must not replay a visual release.
5. Briefly review Screecher flight/rings and Harvester glob versus melee attacks. Verify ordinary melee gait/strike/death still reads naturally. The extra Harvester head hit sphere and Carrier radius changes remain deferred.
6. Play a crowded Campaign/Endless encounter on the real GPU, including a cold first cast and framebuffer/FPS checks. Headless Firefox tail-latency variation remains a manual-review qualification. Videos are silent, inspection cameras are elevated and actors in the controlled scene are stationary; a full M1–M4/Endless human playthrough and listening pass were not performed.

R5's balance qualifications, including concentrated early fire against unsupported turrets, remain in its report. This animation layer does not retune that encounter or compensate with operator HP.

## Git handoff

GR1 product edits: `chargefront.html`, `README.md`. Existing test edits: optional video recording in `tests/helpers/cp4d-session.mjs` and the two Support-clock setup inputs in `tests/cp4g-creature-models.mjs`. New tests: `tests/cp4gr1-attack-presentation.mjs`, `tests/cp4gr1-perf.mjs`, `tests/helpers/cp4gr1-scene.js`. New report and review evidence are local/untracked. `src/*` modules were not edited. The full final Git inventory and baseline-preservation check are saved in the evidence root. Branch remains `milestone-4.3`, ahead 2; nothing staged, committed or pushed. Stop here for manual review.
