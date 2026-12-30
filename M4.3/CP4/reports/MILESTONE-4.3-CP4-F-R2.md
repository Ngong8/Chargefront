# Milestone 4.3 CP4-F-R2 — Gameplay, audio, facility and creature-model review

Branch `milestone-4.3`, layered on the uncommitted CP4-F-R1 work. Nothing committed, pushed, reset, cleaned, stashed or merged; no CP5 work. Evidence: `_playtest/m43/cp4/fr2-20261114/` (screenshots, `audit.json`, per-run `report.json`).

## 1. Implementation summary (all `chargefront.html` unless noted)
- **Medic Pulse = 1 Medikit.** `executeOperatorAbility` checks `craft.medkits > 0` before healing anything (the single existing shared inventory — no second medical inventory), consumes exactly 1 only after the pulse actually benefited someone, then starts the unchanged 24 s cooldown. Rejections (no Medikit, nobody hurt, still on cooldown) cost nothing and start no cooldown. Manual (`Z/X/Y`) and autonomous use share this path; the autonomy loop additionally skips VEX when there are no Medikits. HUD shows `READY (1 MEDKIT)` / `NO MEDKIT`; guide text and README updated. Medikits persist through checkpoint/Continue (verified).
- **ESG craft yield 2 → 1.** `CRAFT_GRENADE_YIELD = 1` in `craftGrenade` (cost unchanged: 1 power cell). Full inventory or no cell consumes nothing. Same function serves Campaign and Endless. Guide text/README updated.
- **Ability SFX.** New `abilitySfx()` plays a dedicated cue only after an ability really activates (positional at the caster, local for the Commander); the old `command`/`revive` ZzFX placeholders are no longer used for abilities.
- **Weapons/projectiles.** ARC-9 trim 0.4 → 0.6 (+3.5 dB), PX-4 trim 0.6 → 0.85 (+3.0 dB) in `SFX_TRIM` (applies to player and squad playback; the per-key voice caps 3/2 and the bus limiter are unchanged). `explodePlasmaShot` now plays `plasmaBurst` (radius/damage code untouched). Acid spit re-rendered and made positional.
- **Facility (see §4).** Second turret moved; one drone-bay block relocated.
- **Creature audit (§5):** investigation only; no model, animation or gameplay change.

## 2. Resource economy, before → after
| Item | Before | After |
|---|---|---|
| Medic Pulse activation | free, 24 s cooldown | 1 Medikit + same 24 s cooldown; refused (no cost, no cooldown) without a Medikit |
| ESG craft (1 power cell) | +2 grenades (capped) | +1 grenade |
| Cost per grenade | 0.5 power cell | 1 power cell |
| Grenade/Medikit caps, Medikit craft (6 scrap), heal values | unchanged | unchanged |

Verified (`tests/cp4fr2-state.mjs`): Medic Pulse success -1 Medikit + cd 24; repeat on cooldown, no Medikit (manual and autonomous), and full-health squad all cost 0 and leave cd 0; checkpoint restore keeps the spent Medikit; ESG 1 cell → +1, cap-1 → full, full/no-cell → no consumption, two crafts → 2 grenades/1 cell left, in both Campaign and Endless.

## 3. Audio (generator `tools/generate-sfx.mjs`, deterministic, 48 kHz mono)
| Cue | File | Level (peak/rms dBFS) | Notes |
|---|---|---|---|
| ARC-9 fire | existing `LightningArcGun.wav` | -0.5 / -18.6 (24-bit source) | trim 0.4 → 0.6 |
| PX-4 fire / reload | existing `PlasmaGun0-2`, `PlasmaGunReload0-1` | -10 / -22 | fire trim 0.6 → 0.85 (source ident.: PX-4, not PX-9) |
| Plasma explosion | new `PlasmaBurst.wav` | -5.2 / -21.2 | ESG blast high-passed, x1.3 pitch, truncated + falling FM zap, dense crackle, sizzle tail; request 0.8 |
| Acid spit | `AcidSpit0-1.wav` (regenerated) | -9.8 / -25.5 | lip-pop transient, irregular liquid spray, small bubble pops; no tonal gloop; trim 1.3; positional via a wrapper |
| ROOK Bulwark | `AbilityBulwark.wav` | -8.2 / -16.2 | plate clank x2 + rising low field hum + ring; trim 0.6 |
| VEX Medic Pulse | `AbilityMedic.wav` | -8.9 / -18.4 | low whump + expanding airy ring + two soft bell partials; trim 0.8 |
| KADE Designator | `AbilityDesignate.wav` | -9.4 / -19.9 | scanner ticks + rising sweep + two sine locking pings; trim 0.8 |
| Commander SURGE | `AbilitySurge.wav` | -7.5 / -17.0 | charge whoosh, sub boom, crackling shockwave; trim 0.65 |
Playback routing verified in Edge and Firefox (`cp4fr1-audio-routing`, `cp4fr2-state`): ability cues fire only on real activation, plasma uses `plasmaBurst` (no `explode`), spit is requested with the spitter's distance. Protected-source note: the Spitter attack code is byte-protected (`cp2r-state`), so positional spit uses a wrapper around `Infested.prototype.updateAttack` that exposes the current attacker to the existing `playSnd(sfx.spit)` remap (no source edit).
**Not verifiable automatically:** how any of these sound or sit in the mix. Everything above was checked only by peak/RMS and gain arithmetic; ARC/PX loudness and the "wet creature spit" character need a listening pass.

## 4. Facility changes (coordinates in world units)
Screenshot interpretation (please confirm): in both annotated images the player looks toward the emergency door; the yellow box marks the second turret and the red box + arrow marks the east-wall drone bay, with the arrow pointing along the room towards the south-wall/centre side.
- **Second turret:** (402.5, 762) → **(396, 771)**. Distance to the emergency door centre (410, 752) 10.6 m → 23.6 m; 36 m from the DNA container (360, 774) (outside its ~12 m clear annulus); clear of the equipment cabinet at (404, 776); same restoration objective; fires with LOS (verified: restored, fires on a target at (380, 752); inactive before restoration). Collision footprint 1.8 x 1.8 m, 1.0 m high.
- **Drone bay:** the east-wall block (x 409.3, y 737.9–743.1, facing -x) → a second **south-wall** block `southEast` at x 394.0 / 396.7 / 399.4, y 735.7 (facing +y), beside the existing `south` block (x 372.5–377.9). 12 cradles, 3 x 2 per block, tier heights, limits 3/4/5, pacing and launch code unchanged; launch outs land at y 740.9 (not inside geometry; test: 0 of 12 inside a solid); both blocks launched drones in the run; the emergency doorway and east wall are now clear. Screenshots: `bays-both-south-wall.png`, `emergency-door-view.png`, `turret2-new-position.png`, `bays-southeast-south-view.png`.

## 5. Hostile-creature model structural audit (no changes made; `tests/cp4fr2-creature-audit.mjs`, 12 types x 4 angles, `audit.json`)
Per-model draw cost = one draw per Mesh, because templates are cloned (geometry/material shared, geometry not merged): skitter/shielded 15 meshes / 355 tris, runner 8 / 264, tunneler 10 / 300, spitter 8 / 327, support 9 / 647, artillery 9 / 359, screecher 6 / 268, brute 18 / 540, carrier 22 / 820, drone 28 / 662, boss 22 / 501. A far LOD (single dodecahedron) already exists.

**A. Actual defects**
1. **Skitter / Shielded legs are detached.** The 6 legs are placed at x = -1.1/0/+1.1 (x1.8 scale = ±1.98 m) while the body is ±0.42 (x1.8) long, so four legs stand 1.2 m clear of the body (floating, side-view screenshot `skitter-side.png`); audit: 4 floating parts, 5 disconnected clusters.
2. **Runner (4) and Tunneler (2) legs float** 0.4-0.5 m outside the thin body footprint (legs at x ±0.55, body ends at ±0.6 only at its tip) — audit floating parts; lower severity.
3. **Leg animation is dead for every creature.** `buildInfestedTemplate` never names its leg pivots `infestedLeg` (only the squad soldier does), so `model.userData.legs` is empty and the gait code in `animateInfestedVisuals` has nothing to move. (Wing flap works: wings are named.)
4. **Brute / Carrier spikes are not radial.** The 9 ring spikes share one `rotation.x = -0.7` regardless of their ring angle, so their axes are scattered (axis·radial from +0.75 to -0.75) and the spikes on one side point into the body or down; Skitter spikes have the equivalent tangential-offset bug (cos radial 0.01 to -0.95).
5. **Support aura ring is vertical and half underground.** `supportAura` is a torus rotated by `rotation.x = π/2` in a Z-up scene, so it stands on edge (centre z 0.18, radius 0.85 x1.8) and reaches z = -1.31 below the terrain; a flat ring (no rotation) was probably intended.
**B. Intentional low-poly choices:** faceted spheres/dodecahedra, cone spikes and flat colours with strong emissive, a ground threat ring, a very small part count; the silhouettes (round skitter, flat runner, winged screecher, mantis-like boss) read clearly at distance.
**C. Visual-quality improvements:** no head/neck distinction on Skitter, Shielded (one sphere + single eye), Spitter (sac sphere intersecting the body sphere by design), Support/Artillery are recolours of the Spitter (plus aura / cannon); Carrier = Brute plus four pods; no ground contact shadows besides the ring; materials are emissive-heavy (little shading variation).
**D. Performance:** about 6-28 draw calls per creature; with 25 mixed creatures that is roughly 250-400 extra draws; merging per-type static parts into one geometry per material (or instancing) would cut that ~3-6x, and the LOD already hides far models. Triangle counts (≤ 820) are not a problem. Not measured live in this layer.
**E. Scale / hitboxes:** hit radii (+0.4 tolerance) are deliberately larger than the visible bodies (skitter 1.7 m vs ~0.8 m body; spitter 2.0 vs ~1.2; drone 1.6 vs 1.4 with rotors; screecher 1.7 vs ±2.6 wingspan); brute 2.8 vs ~2.3 is the tightest, and the boss (3.4 vs a model extent of about ±7 m including claws/mandibles) is the one clearly smaller than its model. These generous radii are documented as intentional ("hit radii match the big models").

**Prioritised proposal (needs approval; not performed)**
| # | Change | Complexity | Regression risk |
|---|---|---|---|
| 1 | Re-seat Skitter/Shielded legs under the body (x ±0.25), fix spike orientation (radial) | Low (≈20 lines) | Low: visual only; hit radii/AI untouched |
| 2 | Name leg pivots so the existing gait animates (tune amplitude per type) | Low | Low-medium: new visible motion on all creatures, shadows/perf unchanged |
| 3 | Fix Brute/Carrier spike orientation, Runner/Tunneler leg seating, flatten the Support aura ring | Low | Low |
| 4 | Merge static parts per type (mergeGeometries / instancing) to cut draw calls | Medium | Medium: touches template cloning, per-part colour/emissive animations (shield, aura, rotors) |
| 5 | Head/neck/limb redesign per family with distinct silhouettes (Spitter vs Support vs Artillery) | High | Medium-high: scale/hitbox review, art direction, all tests that sample models |
I suggest doing 1-3 together as one small visual-defect layer, then deciding on 4-5.

## 6. Validation
| Test | Edge | Firefox |
|---|---|---|
| `cp4fr2-state` (Medic Pulse, ESG in Campaign + Endless, ability/plasma/acid SFX, layout) | PASS | PASS |
| `cp4fr1-state` (bays, turret 2, M4 4-drone wave, shields) | PASS | PASS |
| `cp4fr1-audio-routing`, `cp4fr1-transition-audio`, `cp4fr1-m3-hud` | PASS | PASS |
| `cp4fr2-creature-audit` | ran, evidence captured | not run |
Node suite `m43-suite`: 18/21 direct pass (all functional `*-state` tests, `endless-terrain-state` included); the same 3 direct + 6 superseded exact-source/hash gates fail as before this layer (not edited or removed; `cp2r-state` already differed from HEAD before CP4-F-R1). Not run in this layer: a Campaign M1-M4 full playthrough, an Endless wave regression and live FPS/draw-call/voice-count measurements; the effect on squad navigation of the new 1.8 m turret footprint and the moved bay block is covered only by the launch/clear-of-geometry checks above (the `m43-suite` navigation state tests pass).
**Retained regression (unchanged, unresolved):** `cp4er1-relay-pressure` is intermittent on the current build (1/4 pass vs 3/4 on the pre-R3-R snapshot; squadmates end up to 23 m from their relay positions), originating in the R3-R period; no responsible hunk was identified and no squad AI was touched. Historical boundary/hash tests were kept.

## 7. Git summary
Modified (tracked): `chargefront.html`, `Credits.txt`, `README.md` plus the earlier-layer test edits (unchanged here). Untracked additions this layer: `SFX/{PlasmaBurst,AbilityBulwark,AbilityMedic,AbilityDesignate,AbilitySurge}.wav` (+ regenerated `AcidSpit0-1.wav`), `tests/cp4fr2-state.mjs`, `tests/cp4fr2-creature-audit.mjs`, this report, `_playtest/m43/cp4/fr2-20261114/`. Nothing deleted, committed or discarded; `src/world/facility.js` unchanged.
