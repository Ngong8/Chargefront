# Milestone 4.3 CP4-F-R1 — Manual playtest refinements

Branch `milestone-4.3`, layered on the uncommitted R1…R3-R and CP4-F work. Nothing committed, pushed, reset, cleaned or discarded. Evidence: `_playtest/m43/cp4/fr1-20261114/`.

## Changes (all in `chargefront.html` unless noted)
1. **Menu / audio init** — removed the "CLICK OR PRESS ANY KEY TO ENABLE SOUND" element + CSS and the bottom attribution footer. Attribution remains in the Credits panel and `Credits.txt`. The existing autoplay attempt + capture-phase first-gesture unlock (no overlay, no swallowed clicks, no duplicate music) is unchanged.
2. **M3 Drone Bays** — hangar room, partitions, lintel and roll-up shutter removed. 12 cradles built into the Containment walls: 6 on the south wall east of the security door (faces +y), 6 on the east wall south of the emergency doorway (faces -x); 3 columns x 2 tiers each, interleaved so launches alternate. Drones emerge from the cradle, pass the "front", and are released 5.2 m into the room. Per-block collision footprint, amber trim, sign; no new lights. Hatch animation, `bayHatch`/`droneLaunch` sounds, stage limits 3/4/5 and cooldowns unchanged.
3. **Second security turret** — `buildSecondLabTurret` (in the HTML; `src/world/facility.js` is a protected module and is untouched) places a turret at (402.5, 762), east doorway/DNA side. It stays inactive until the existing optional "Restore Laboratory Security Turret" is done, then fires with the same stats. Low collision footprint (below the 1.25 m sight line).
4. **M3 -> M4 bays** — both cabinets launch together: 4 drones in one wave, live cap 4, total 4 (the old 6-drone/trickle budget was dropped), persisted via `worldState.m4BayLaunched`. Finale and extraction unchanged.
5. **M3 HUD** — removed the 0/30/60 s stage messages and the "stabilization complete" / "transfer complete — rally squad" toasts; objective text is "Sample transfer in progress". Countdown/transfer bar, director stages and the M4 hand-off toast unchanged.
6. **M2 -> M3 root cause** — the authored INTERNAL CONTACT (`spawnLaboratoryConflict`: Runner vs Drone) spawned the moment M3 started, 59-71 m from the player. Repro (`repro-before-105530`): `laserShot` @3.0 s and 4.2 s at 58.9 m, `explode` + `enemyDie` @4.8 s at 62 m. R3-R only silenced the arming beeps. It now starts when the player is within 30 m of (366, 719) (`updateLaboratoryConflict`); verified silent for 14 s at the terminal and still occurs on approach.
7. **Audio** (generator `tools/generate-sfx.mjs`, deterministic):
   - Relay: `PowerUpRelay.wav` re-rendered peak 0.22 -> 0.40 (+5.2 dB, rms -24.9 -> -19.7 dBFS); play gains unchanged.
   - ARC-9 -> `LightningArcGun.wav` (`arcShot`, trim x0.4: source is ~11 dB hotter than the laser set); PX-4 -> `PlasmaGun0-2.wav` (`plasmaShot`, trim x0.6) and `PlasmaGunReload0-1.wav`; BUL-117/scatter unchanged. Squad weapons route the same way.
   - Screecher: unchanged 0.55 request x trim 1.55 = 0.85 (+3.8 dB); wing flaps untouched.
   - Drone destruction -> `DroneBurst.wav` (ESG blast high-passed, pitched x1.5, truncated + metallic pings/crackle; no ESG explosion, no alien death cry). Runner detonation -> `RunnerBurst.wav` (ESG pitched x0.82, low-passed, sub thump, wet splatter). `Infested.die/detonate` sit in the byte-protected enemy-attack source, so their sounds are redirected through a scoped `withSfxRemap` instead of editing them; timing/damage events untouched.
   - Pickup/revive -> `PickupSoft.wav`/`ReviveSoft.wav` (same `playSnd` call sites remapped, highlight mode preserved). ESG throw -> `GrenadeThrow.wav`. Acid spit -> `AcidSpit0-1.wav` (the `spit` playSnd call, still non-positional, is remapped; the attack code is protected).
8. **Campaign shields** — `CAMPAIGN_MAX_SHIELD` Commander 56 / ROOK 60 / VEX 50 / KADE 54 replace the x0.8 scale. Regen, absorption, damage, AI and Endless (100; 104/80/88) unchanged. Verified at start, after M3->M4 and in Endless.

## Tests (new): `cp4fr1-state`, `cp4fr1-transition-audio`, `cp4fr1-m3-hud`, `cp4fr1-audio-routing`, `cp4fr1-relay-pressure-variant`
| Test | Edge | Firefox |
|---|---|---|
| cp4fr1-state (layout, both blocks launch, 2nd turret idle/restored/fires, restore mid-launch, 4-drone M4 wave, shields) | PASS | PASS |
| cp4fr1-transition-audio | PASS (repro FAIL before) | PASS |
| cp4fr1-m3-hud | PASS | PASS |
| cp4fr1-audio-routing (all keys decoded, weapon/explosion/pickup/revive/spit/screech routing) | PASS | PASS |
| audio-unlock (`--noassert`, real autoplay policy, file://) | music + contexts running after first click/key, 1 music instance | not run: the script resolves Firefox 1538, which is not installed |

Node suite `m43-suite`: 18/21 direct pass (all functional `*-state` tests, incl. `endless-terrain-state`). Failing: `cp2r-state` (its protected `attack` section already differed from HEAD before this layer — earlier-layer `flyingEvasion` lines; this layer adds no diff there), `squad-support-preservation`, `m43-integrated-preservation` and the 6 SUPERSEDED whole-source hash gates. These are exact-source gates pinned to earlier boundaries, not functional regressions; none were deleted or edited. `tests/cp4f-state.mjs` still contains the CP4-F assertions (hangar, shutter, shield 80) and is superseded by `cp4fr1-state`. The R1..R3-R `--candidate` boundary chain has not been rebuilt for F/F-R1.

## Relay-pressure bisect
`cp4er1-relay-pressure` (4 runs each, same harness): current build 1/4 pass (final squad position errors 22.6, 23, 9.8 m vs the 12 m limit), pre-R3-R (R3 snapshot) 3/4 (its one failure was a different assertion). Attack counts are identical. So it is a real, intermittent squad-positioning difference introduced in the R3-R period (not by F or this layer — it fails the same way on the pre-change HTML), not an obsolete assertion; I did not bisect to a hunk and did not change accepted gameplay or the assertion. A single earlier run passed with 11.3 m, i.e. the build sits close to the limit.

## Not verified / needs manual playtest
- All audio character and relative loudness by ear (levels were checked by RMS/peak and gain arithmetic only), including the ARC/PX trims and the +5 dB relay.
- Visual acceptance of the open bay layout, turret placement and room readability (the Containment room is dark in the capture harness).
- Whether 56/60/50/54 shields create fair pressure — no balance playthrough was done.
- Firefox audio-unlock; performance: no new lights and the bays remain 3 instanced meshes plus a few slabs, but frame time/draw calls were not re-measured for this layer.
- A Spitter's launch sound stays non-positional (as before).

## Files
`chargefront.html`, `Credits.txt`, `README.md`, `tools/generate-sfx.mjs`, new `SFX/{DroneBurst,RunnerBurst,PickupSoft,ReviveSoft,GrenadeThrow,AcidSpit0,AcidSpit1}.wav` (`PowerUpRelay.wav` regenerated; it and the other CP4-F files were already untracked), new tests above, this report. `src/world/facility.js` unchanged. `_playtest/m43/cp3/d/seeded.json` was restored after the suite rewrote it.
