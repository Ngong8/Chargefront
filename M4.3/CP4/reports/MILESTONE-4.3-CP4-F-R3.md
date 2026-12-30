# Milestone 4.3 CP4-F-R3 — Encounter, turret defence, squad formation, ability VFX and UI polish

Branch `milestone-4.3`, on top of the uncommitted CP4-F-R2 candidate. Nothing committed, pushed, reset, cleaned, stashed or merged; no CP5 work. Evidence: `_playtest/m43/cp4/fr3-20261114/`.

**Note on the annotated screenshots:** the "five annotated screenshots" were not attached to this request (no images reached the session), so turret positions were derived from the actual room geometry and your text ("closer to the DNA vial", "away from the emergency exit"), not from the yellow marks. Please check the result visually and tell me if a different spot was meant.

## 1. M3 initial population — root cause and fix
**Root cause (three separate sources):**
1. A direct Mission Select start of M3 builds the campaign world with `activeMissionId === 'sample_zero'`, and `spawnInitialFacilityDrones()` treats every mission other than `dead_signal`/`power_through` as "4 garrison drones". Those are created through the normal `Infested` constructor, i.e. with the **sky drop-in** (`beginSkySpawn`) at four spots in the facility front — the "drones falling from above". (The normal M2 → M3 path never builds the world again, so it never showed this.)
2. The authored Runner-vs-Drone "INTERNAL CONTACT" (`spawnLaboratoryConflict`) added two further drones plus the scripted Runner, and its gunfire/explosion.
3. CP4-F-R1 had only deferred (proximity-triggered) that contact.

**Fix:** `ensureLabGarrison()` (called every frame from `updateFinalCampaignEncounter`) places exactly **four** idle drones directly in the lab (`spawnIndoorEnemy`: no sky drop, ambient patrol): the two originals at (372, 708) and (349, 728) plus two beside the turret terminal at (336, 716) and (348, 706). The generic garrison is disabled for `sample_zero`; the Runner, the INTERNAL CONTACT and `labConflictSpawned` are removed. One persisted flag `worldState.labGarrisonSpawned` makes all entry paths idempotent, and a legacy-checkpoint guard skips the spawn when drones already stand in the research wing. The 12-cradle Drone Bays (source `m3_stabilization`) are untouched. Runner enemies in other missions/Endless are untouched (test: Runner still spawns).
**Verified (`cp4fr3-state`, Edge + Firefox):** Mission Select, immediate Retry, Continue with one drone killed (restores exactly the 3 survivors), and the real M2 → M3 transition each give 4 drones (`ambient`, `skySpawnT` never > 0 over the whole sample), 0 Runners, 4 enemies total.

## 2. Turret positions
| | Before | After |
|---|---|---|
| Turret 1 | (342, 744) | **(355, 762)** — protected `facility.js` untouched; moved at build time in `buildSecondLabTurret` |
| Turret 2 | (396, 771) | **(372, 764)** |
Both sit 13.0 / 15.6 m from the vial (360, 774), i.e. just outside the 12 m specimen annulus, in front of it on the entrance side; ≥ 29 m from the emergency door (410, 752); clear of the pods, crates and the vial. Unit 1 covers the security door and south bays, unit 2 the east doorway and bays (verified: both fire at a target in the room). Collision footprint 1.8 m, height 1.0 m (below the 1.25 m sight line). Squad sectors keep ≥ 3 m from each turret. The restoration objective/console is unchanged.

## 3. Turret combat, HP and balance
- **HP 120 each** (`LAB_TURRET.hp`), stored in `worldState.labTurretHp` (checkpoint-persisted; fresh run → 120). Damage only arrives through the existing `EnemyShot`/`takeDamage` path, so friendly bolts, grenades and blasts cannot hurt a turret.
- **Output reduced:** 14 damage per 1.1 s (was 22 per 0.72 s): about 12.7 dps vs about 30 dps each, ~5 % of the BUL-117's output; two turrets together are a support, not a replacement. Range/LOS unchanged. (Measured: 12 shots, all 14, killed ~200 of a 400-HP drone in 6 s.)
- **Feedback:** hit flash on the lamp, sparks, flickering below 60 % HP, spark bursts below 35 %, then on destruction: big impact + sparks, explosion sound, "SECURITY TURRET DESTROYED", dark lamp and a drooping barrel. A destroyed turret never fires or reactivates (`restoreLabTurret` on a destroyed unit does nothing; no repair mechanic exists). Persisted through checkpoint/Continue (test).
- **Drone targeting:** `updateDroneTurretTargeting` (every 0.5 s) points a non-launching hostile drone at the nearest *active, visible* turret within 30 m (`focus`/`target`); it keeps close-range squad/player fights (< 8 m), drops the turret target when it is destroyed/unreachable/out of sight (with a 1.5 s re-evaluation grace) and the normal perception resumes — no permanently passive drones (test: drone focused a turret, turrets lost HP; after destruction the drone no longer focuses it and the other turret stays active).
- **Kill accounting/economy:** turret kills use the same `takeDamage` path as before (unchanged scrap/kill/chapter accounting). Not separately re-measured.

## 4. M3 squad defensive sectors
Adapted from the relay sectors (`createRelayDefense`, new optional `accept(p)` filter; HOLD handled before it): during `M3_STABILIZE`/`defence` the three squadmates get separate sectors with preferred bearings ROOK → bays, VEX → security door, KADE → east doorway; every candidate must be on the entrance side of the vial (dot with the mean approach direction > 2 m), ≥ 5.5 m from it, ≥ 3 m from either turret, off solids, with the existing bounded reachable-route check; blocked/stalled members are reassigned by the shared resolver. Assist/Spread/Hold priority unchanged (HOLD returns the hold anchor, verified).
**Result in a live 26 s defence:** sectors 15 / 12 / 7 m from the vial, all on the entrance side (side distance +4.7…+10 m), mutual distance ≥ 5 m, actual positions ≥ 4.2 m apart, nobody behind the vial, none downed; blocking one member re-resolves its slot. Screenshot `m3-defence-formation-south.png`.

## 5. Ability VFX (pooled, light-free, max 14 live)
Spawned only after a successful activation, at the same point as the new sound; a failed/rejected activation spawns nothing (test).
| Ability | Effect |
|---|---|
| ROOK Bulwark | green ground burst ring (0.5 s) + fading dome (0.9 s); a faint halo ring follows the armoured operator for the 9 s armour window |
| VEX Medic Pulse | pink expanding pulse (0.8 s) + a rising "+" cross and soft sparks over each ally actually healed |
| KADE Designator | scan beam caster → target (0.4 s) + contracting reticle ring at the target (0.7 s); no persistent marker |
| Commander Surge | cyan + white double shockwave (11 m / 7.5 m, 0.4-0.55 s) with 6 jagged electric arcs |
Effects follow their caster/ally while alive; all expire (test: none left in the scene after 1.8 s, halo removed when the armour ends, `clearAbilityFx` on mission reset). Screenshots `vfx-bulwark/medic-pulse/designator/surge.png`. Mechanics, cooldowns and the 1-Medikit cost are unchanged (`cp4fr2-state` still passes).

## 6. Upgrade panel
`drawEndlessUpgradeMenu` now has fixed card rows (key + level/rarity | tier / title / description / price), real-font text measurement with word-wrap and shrink-to-fit (title ≤ 2 lines, description ≤ 3 lines, ellipsis as a last resort), cards 164 x 124 and a panel scaled down on small viewports (1920x1080 … 640x400 tested). Colours, `[1/2/3]`/`[U]` shortcuts and purchase logic unchanged. Before/after: `ui-before-155803/` and `ui-after-155821/` (`compare-1280x720.png`, `compare-640x400.png`). The old layout let the title collide with the level/rarity row; automated overflow measurement shows no text outside any card at all five sizes (after).

## 7. Regression notes
`cp4er1-relay-pressure` (intermittent R3-R squad-positioning failure) was not re-run or modified; the shared `createRelayDefense` got only an optional `accept` filter that is inert for relays/Endless (no `accept` → identical behaviour). `m43-suite`: 18/21 direct tests pass (all functional `*-state` tests, `endless-terrain-state` included); the same 3 direct + 6 superseded exact-source gates fail as before this layer (`cp2r-state` still differs only in the earlier-layer `flyingEvasion` lines of the protected attack section; no historic gate deleted or edited).

## 8. Test results
| Test | Edge | Firefox |
|---|---|---|
| `cp4fr3-state` (population x4 paths, turret layout/restore/HP/balance/priority/destruction/persistence) | PASS | PASS |
| `cp4fr3-sectors-vfx` (sectors, HOLD, blocked recovery, VFX spawn/expiry/cleanup) | PASS | PASS |
| `cp4fr3-upgrade-ui` (overflow at 5 sizes) | PASS | PASS |
| `cp4fr2-state`, `cp4fr1-state` (bays, M4 4-drone wave, shields), `cp4fr1-m3-hud` | PASS | PASS |
| `cp4fr1-audio-routing`, `cp4fr1-transition-audio` | PASS | not re-run |
Earlier tests were updated where this layer intentionally changed their subject (turret coordinates, retired Runner contact). Not run: a full M1-M4 / Endless playthrough, live FPS/draw-call/voice-count measurement, Firefox `audio-unlock` (needs an uninstalled Firefox build).

## 9. Remaining limitations
- Turret destroy rate vs a lone drone is roughly even; real balance (and drone-vs-turret feel) needs a playtest. A drone can destroy a turret in ~9 s if nothing kills it.
- VFX visuals and the upgrade panel were checked from screenshots only; effect "feel" (size, brightness) and ability-sound sync by ear need manual review.
- The top-down formation screenshot is not usable (ceiling); the south-view one is.
- Squad kill/scrap accounting from turret kills was not re-measured.

## 10. Git
Modified (tracked): `chargefront.html`, `README.md` (plus earlier layers). New (untracked): `tests/cp4fr3-state.mjs`, `tests/cp4fr3-sectors-vfx.mjs`, `tests/cp4fr3-upgrade-ui.mjs`, this report, `_playtest/m43/cp4/fr3-20261114/`. `src/world/facility.js` unchanged; nothing deleted, committed or discarded.

## Addendum — CP4-F-R4 (pressure and turret reaction)
- **Investigation.** (1) The M3 bays launched one drone per tick (every 4.2/3.6/4.5 s) with live limits 3/4/5. (2) Drones only commit to a turret within `LAB_TURRET.focusRange` = 30 m; the south-east bay block (cradles at x 394-399, y 735.7, the one next to the emergency exit) launches 31-35 m from turret 2 and 39-49 m from turret 1, so those drones never qualified and kept hunting the player/squad; the other block (23 m from turret 2) did qualify.
- **Changes** (`chargefront.html`): bay launches are waves of 2 / 2 / 3 drones (stages 0/1/2, alternating between both blocks), interval 4.8 / 4.2 / 4.2 s, live limits 4 / 6 / 8 (director source cap 8 unchanged); turret focus range 30 -> 48 m (keep range 54).
- **Measured** (`tests/cp4fr4-pressure.mjs`, squad and player waiting in the far corner, 17 drones): max 3 launching together, live 4 / 6 / 8 per stage; 8 of 8 drones from each block focused a turret (median 0.25 s after leaving the cradle). With nobody defending, turret 2 fell to 12 HP and turret 1 stayed at 120, so the turrets are now genuinely under threat — expect to need the squad's support; tune `burstByStage`/`activeLimitByStage` or turret HP if it is too much.
- Edge + Firefox results as noted above; Medic/ESG/ability tests unchanged.
