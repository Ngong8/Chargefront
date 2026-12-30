# Milestone 4.3 CP4-F2 — SFX audit, missing-playback audit and credits / information audit

14 November 2026 (audit date). Read-only investigation plus the small, documented source/doc changes listed in §3.4 and §4.4. Nothing was committed, staged, stashed, merged, pushed, reset or cleaned.
Companion implementation/validation report: [`MILESTONE-4.3-CP4-F.md`](MILESTONE-4.3-CP4-F.md).

> **Method and limits.** Inventory built from `chargefront.html` (`SFX_FILES`, `sfx` ZzFX table, every `playFileSfx` / `playSnd` / `playIntroSfx` call site with its enclosing function), `SFX/` and `SFX/original/`, `Credits.txt`, `README.md` and the in-game credits/guide panels. Loudness numbers come from `node tools/generate-sfx.mjs --measure` (16-bit PCM peak/RMS). **Nothing here is a listening judgement**: "fit" columns for Soundly files are carried from the earlier accepted mixes; they were not re-auditioned. Origin of a file is recorded as *Soundly (per Credits.txt)* only where Credits.txt names it; everything else is flagged *unknown*, never guessed.

## 1. Complete SFX inventory

Priority = recommended priority for **replacement/further work**, not for playback correctness.

### 1.1 File-based SFX (`SFX/*.wav` via `SFX_FILES`)

| Key / purpose | Gameplay event | Source (call sites) | Origin | Placeholder? | Plays? | Volume/character fit | Replace? | Priority |
|---|---|---|---|---|---|---|---|---|
| `laserShot` (LaserGun0-3) | BUL-117 fire; **also ARC-9 and PX-4 fire (see §3 #1)**; squad rifle; lab turret (pitch 1.3); Endless relay turrets; Drone laser | `fireWeapon`, squad fire, `updateLaboratoryTurret`, `updateEndlessTurrets`, `updateAttack` | Soundly per Credits.txt, **but no 24-bit original in `SFX/original/`** | no | yes | accepted | no | — |
| `scatterShot` (LaserScatterGun0-2) | CRW-8 fire (player + squad) | `fireWeapon`, squad fire | **unknown** (not in Credits.txt, no original) | no | yes | accepted | provenance review | **High (credits)** |
| `arcShot` (LightningArcGun) | intended ARC-9 fire | **never requested** | **unknown** (not in Credits.txt, no original) | no | **never played** | n/a | wire-up decision (§3 #1) | High |
| `plasmaShot` (PlasmaGun0-2) | intended PX-4 fire | **never requested** | **unknown** | no | **never played** | n/a | wire-up decision (§3 #1) | High |
| `plasmaReload` (PlasmaGunReload0-1) | intended PX-4 reload | **never requested** (`startReload` always plays `reload`); only listed in SFX priority table | **unknown** | no | **never played** | n/a | wire-up decision (§3 #2) | Medium |
| `reload` (LaserGunReload0-2) | reload start (all guns) | `startReload`, squad update | Soundly | no | yes | accepted | no | — |
| `empty` (LaserGunEmpty) | dry fire | `fireWeapon` | Soundly | no | yes | accepted | no | — |
| `laserSparks` | bolt impact | `boltImpactSfx` | Soundly per Credits.txt, no original | no | yes | accepted | no | — |
| `unitHit` (UnitHit0-2) | player/squad damaged | `playerTakeDamage`, squad `takeDamage` | Soundly | no | yes | accepted | no | — |
| `armorHit` (UnitArmorHit) | shielded enemy hit | `Infested.takeDamage` | Soundly | no | yes | accepted | no | — |
| `enemyDie`, `creature`, `bossRoar`, `unburrow` | enemy death / aggro / Harvester roar / emerge | `die`, `perceive`/`takeDamage`, `playHarvesterSpawnRoar`, `update` | Soundly | no | yes | accepted | no | — |
| `screech` (AlienCreatureScreech) | Screecher attack | `updateAttack` | file present with original, **not listed in Credits.txt** | no | yes | accepted | credits fix | Medium (credits) |
| `wingFlap` (AlienCreatureWingFlap0-1) | flyer sky-spawn | `beginSkySpawn` | **unknown** (no original, not in Credits.txt) | no | yes | accepted | provenance review | Medium (credits) |
| `acidPool` (AlienAcidPool0-1) | spitter pool | enemy constructor | original present, **not in Credits.txt** | no | yes | accepted | credits fix | Medium (credits) |
| `droneHit` (DroneHit0-2) | drone damaged | `takeDamage` | Soundly | no | yes | accepted | no | — |
| `droneAlert` (DroneAlert, 6.6 s) | M4 facility alarm at M3→M4 | `beginCampaignChapterTransition` | original present, **not in Credits.txt** | no | yes (once per M4 start) | accepted | credits fix | Medium (credits) |
| `explode` (GrenadeExplosion) | grenade/drone/runner/mortar/plasma blasts | 6 sites | Soundly | no | yes | accepted | no | — |
| `step` / `stepMetal` | footsteps, jump-off, landing | movement | Soundly | no | yes | accepted | no | — |
| `accessOk` (AccessValid, peak −15.9 dBFS) | **24 call sites**: crafting, command buttons, equip, objective completions, survey drone, Harvester down, turret restore, chapter start | many | Soundly | **overloaded generic confirm** | yes | quiet but clear | **differentiated variants** (§1.3) | Medium |
| `accessDeny` (AccessInvalid, peak −3.2 dBFS) | **25 call sites**: every refusal | many | Soundly | overloaded | yes | **loudest file in the game (−3.2 dBFS peak vs −8…−16 for most others)** | lower gain at call sites or re-level | Medium |
| `uiClick` (InterfaceButtonPressed) | menu button press | `boot` | original present, **not in Credits.txt** | no | yes (menu only) | peak −2.9 dBFS | re-level | Low |
| `slidingDoor` (SlidingDoor0-1) | facility doors **and now the drone-bay shutter** | `updateDroneBays` (new); door code in `src/world/facility.js` | original present, **not in Credits.txt** | no | yes | accepted | credits fix | Medium (credits) |
| `resultCount` (ResultCount) | results-screen counting | **never requested** | original present, **not in Credits.txt** | no | **never played** | n/a | wire-up (§3 #3) | Low |
| `relayOnline`, `sampleOnline`, `bayHatch`, `droneLaunch` | relay start/online, DNA sample/vial/bank, bay hatch, drone launch | CP4-F1 (new) | **Generated locally** (`tools/generate-sfx.mjs`, original, procedural) | no | yes (see validation) | RMS −25 dBFS, peak −10…−13 dBFS | see §2 | — |
| `SpaceshipLandingLoop`, `SpaceshipLanded` | intro/outro ship | `playIntroSfx` (HTMLAudio) | Soundly | no | yes | accepted | no | — |

### 1.2 ZzFX (in-browser synthesised) SFX — the `sfx` table

| Key | Event | Call sites | Placeholder? | Status | Recommendation | Priority |
|---|---|---|---|---|---|---|
| `relayDone` | former relay start/online | **none after CP4-F1** (kept as fallback entry; still in `HIGHLIGHT_SYNTH_SFX`) | yes — square/noise 8-bit | replaced by `relayOnline` | delete in a later cleanup | Low |
| `vial` | former sample/vial/DNA bank | **none after CP4-F1** | yes | replaced by `sampleOnline` | delete in a later cleanup | Low |
| `pickup` | pickups, locker, loot | `applyPickup`, `updateInteract`, locker | **yes — 8-bit blip**, 3 sites, frequent | plays | improve procedurally (soft chime) | **Medium** |
| `command` | squad ammo give, Harvester trigger | `giveSquadAmmo`, `triggerHarvesterAmbush` | yes — 8-bit blip | plays; **issuing squad commands (4/5/6) plays `accessOk`, not this** | consider dedicated radio-click | Low |
| `revive` | revive complete / Endless revive | `updateRevives`, `updateEndless` | yes — 8-bit | plays | improve procedurally | Medium |
| `spit` | Spitter / mortar shot | `updateAttack` | yes — noise burst | plays | acceptable placeholder | Low |
| `impact` | enemy shot impact | `EnemyShot.update` | yes | plays (gain 0.3) | acceptable | Low |
| `grenade` | player grenade throw | `throwGrenade` | yes | plays | improve (whoosh) | Low |
| `runnerArm` | Runner arming beep | `updateArming` | **intentionally** a short beep (gameplay telegraph); R3-R spatial gain | plays | keep | — |
| `wind` | looping ambience | `sfx.wind.play` directly (bypasses `playSnd`/sound mode) | yes | plays once | acceptable | Low |
| `jump`, `screech` (synth) | — | **no call sites** (dead code; `screech` superseded by file) | — | unused | delete later | Low |

### 1.3 Shared-activation analysis (F1-D)

Before CP4-F1 the 8-bit ZzFX `relayDone` (relay *start* **and** relay *completion*) and `vial` (Endless DNA bank, M3 sample activation, vial pickup) were each shared by distinct events at very different importance. After CP4-F1: relay start = `relayOnline` at 0.85× pitch / gain 0.6, relay online = `relayOnline` at 1.1× pitch / gain 0.75, M3 sample activation / vial pickup = `sampleOnline` (gain 0.7), Endless DNA bank = `sampleOnline` at 1.12× pitch / gain 0.5 (it fires many times per run). Remaining overload: `accessOk` (24 uses) and `accessDeny` (25 uses) carry unrelated meanings — see priority table in §2.

### 1.4 Intentionally silent / other observations

Player damage uses `unitHit`; there is **no distinct shield-break/shield-recharge cue**, no downed-squadmate cue (only a text notification), no grenade-pickup/medkit-use cue beyond `accessOk`.

## 2. Replacement candidates and comparison

Compared options: (1) improve existing procedural implementation, (2) generate original non-8-bit audio locally, (3) third-party assets. **No third-party asset was downloaded or added.** None is recommended until a source, author, licence and attribution requirement can be verified; CC0 packs would be the preferred class (no attribution burden) and would need a recorded URL + licence text at the time of adoption.

| Priority | Item | Recommended path | Why / cost |
|---|---|---|---|
| High | Weapon-sound provenance (`scatterShot`, `arcShot`, `plasmaShot`, `plasmaReload`, `wingFlap`, LaserGun*) | **Documentation/provenance review**, not replacement | Files have no originals and are absent from / ambiguous in Credits.txt; a licence gap is worse than a sound gap |
| High | ARC-9 / PX-4 fire and PX-4 reload sounds | **Decision**: wire shipped `arcShot` / `plasmaShot` / `plasmaReload` (option 0: zero new audio) after a listening pass | §3 #1/#2; changes accepted weapon audio, therefore not auto-fixed |
| Medium | `accessDeny` loudness | re-level the call sites (gain 0.4 → ~0.25) or ship a −8 dBFS copy | Peak −3.2 dBFS is the loudest asset; trivial but a mix change |
| Medium | `accessOk` overload | locally generated short variants (`confirmCraft`, `objectiveDone`, `commandAck`) using the same generator | option 2; generator infrastructure now exists (`tools/generate-sfx.mjs`) |
| Medium | `pickup`, `revive` ZzFX blips | option 1/2: soft procedural chime built like the new power-up (filtered, no square) | 8-bit character remains in frequently-heard events |
| Low | `command`, `grenade`, `spit`, `impact`, `wind` | leave; acceptable placeholders | rarely the focus; wind is ambient |
| Low | dead `relayDone` / `vial` / `jump` / `screech` ZzFX entries | delete | housekeeping only |

## 3. Missing / non-playing audio

| # | Finding | Class | Source reference | Recommendation |
|---|---|---|---|---|
| 1 | **ARC-9 and PX-4 player fire play the BUL `laserShot` sample.** `arcShot`/`plasmaShot` WAVs are registered, have mixer caps and priority entries (`SFX_MAX_ACTIVE`, `sfxPriority`, remote-gun logic) but **no code path requests them** | Audio exists but never selected | `fireWeapon` — `playFileSfx(w.kind === 'scatter' ? 'scatterShot' : 'laserShot', …)`; squad fire uses `pellets > 1 ? scatterShot : laserShot` | One-line mapping `arc → arcShot`, `plasma → plasmaShot` (player and squad). **Not applied**: it changes accepted weapon audio and ARC-9 resistance/slow behaviour tests key on the current path; needs a listening decision |
| 2 | `plasmaReload` never requested; every reload plays `reload` | Audio exists but never selected | `startReload`, squad reload | Same decision as #1 |
| 3 | `resultCount` never requested; results screens are silent | Audio exists but never plays | `resultCount` appears only in `SFX_FILES` and `HIGHLIGHT_FILE_SFX` | Request it from the results-screen count-up once that animation is confirmed (not located during this audit); Low |
| 4 | No shield-break / shield-recovered cue | Could benefit from optional new SFX | `playerTakeDamage` plays only `unitHit` | optional (generator) |
| 5 | Downed squadmate is text-only | Could benefit | `takeDamage` → `notify('… is DOWN')` | optional |
| 6 | Squad command buttons use `accessOk`, distinct `sfx.command` is used only for ammo/Harvester | Audio plays but is inappropriate (overloaded) | `issueCommand` | optional |
| 7 | Facility doors play `slidingDoor` through `src/world/facility.js:2239` (0.55 gain); the new drone-bay shutter reuses the same key at 0.35 gain / 0.8 pitch | works / by design | `updateDroneBays` | none |
| 8 | Harvester spawn roar is receipt-logged and admitted through `playFileSfx` | works (CP4-E-R2) | `playHarvesterSpawnRoar` | none |
| 9 | `sfx.wind` starts via `sfx.wind.play` directly, so *highlights* sound mode does not suppress it | Intentional/legacy | menu boot | none |
| 10 | Weapon fire `sfxLastStart` / 16-voice limit drop remote fire under heavy combat | **known accepted limitation** (heavy-combat crackle) | `sfxAdmit` | out of scope |

Only low-risk fixes inside CP4-F scope were made: the new generated keys are registered in `SFX_FILES`, in the *highlights* set (relay/sample cues), and exercised by `tests/cp4f-audio.mjs`.

## 4. Credits and information accuracy audit

### 4.1 Verified corrections applied

| File | Change | Verification |
|---|---|---|
| `Credits.txt` | Intro described the pre-4.x game ("power 3 relays … then extract"); now names the four Campaign missions and Endless | mission names/objectives from `chargefront.html` mission table |
| `Credits.txt` | SFX list: relay/DNA/drone-bay sounds are now locally generated (new bullet, generator path); ZzFX remainder list corrected (screech is a file; relay power and vial no longer ZzFX; `impact`, `runnerArm` added; unused `jump` removed) | `SFX_FILES`, `sfx` table and call sites |
| `README.md` | Mission 4 text said "request extraction, hold the LZ for two minutes"; now matches the Harvester finale (return to LZ, defeat The Harvester + elite escort, board) | objective strings `P.M4_*`, CP4-E-R2 report |
| `README.md` | RELAY TURRET text (single 24-scrap turret at wave 10) → three turrets at waves 10/18/30, 24 / 50+3 / 80+5 | `ENDLESS_TURRET_COSTS`, `ENDLESS_TURRET_WAVES` |
| `README.md` | Shield capacity: Campaign 80 / Endless 100 added | `COMMANDER_VITALS`, `CAMPAIGN_SHIELD_CAPACITY_SCALE` |
| `README.md` | SFX credit line, project-structure entry for `tools/generate-sfx.mjs` | files exist |
| in-game CREDITS panel and CONTROLS & GUIDE | see §4.4 | |

### 4.2 Unresolved — needs the project owner (not rewritten)

1. **SFX provenance gap.** Credits.txt says "Extracted from Soundly" for the listed files. `SFX/original/` (24-bit backups) exists for the Soundly files but **not** for: `LaserGun0-3`, `LaserGunSparks0-1`, `LaserScatterGun0-2`, `LightningArcGun`, `PlasmaGun0-2`, `PlasmaGunReload0-1`, `AlienCreatureWingFlap0-1`. Of these, `LaserScatterGun`, `LightningArcGun`, `PlasmaGun*`, `PlasmaGunReload*` and `AlienCreatureWingFlap*` are **not named in Credits.txt at all**. Whether they are Soundly, generated, or from elsewhere cannot be determined from the repository. Credits.txt was *not* changed to claim an origin.
2. Files present with originals (so probably Soundly) but **not listed**: `AlienAcidPool0-1`, `AlienCreatureScreech`, `DroneAlert`, `InterfaceButtonPressed`, `ResultCount`, `SlidingDoor0-1`. Likely a list omission; needs confirmation before adding to the list.
3. Soundly's licence terms for redistributing extracted sounds in a shipped game are not stated in Credits.txt; recommend recording the licence/plan under which they were obtained.
4. `Images/`: the three `game-icons.net` icons are credited; `menu_bg.svg`, `purple_spot_terrain_texture.png` and `purple_spot_terrain_texture_irregular.png` have no recorded origin in Credits.txt/README (README says terrain artwork is inlined). Whether they are project-authored cannot be determined from the repository; owner confirmation needed.
5. `Credits.txt` credits "LittleJS (MIT)" / "Three.js (MIT)" without the MIT notices; whether the notices ship with the vendored `littlejs`/`three` copies is outside this audit.
6. README milestone narrative sections (CP0–CP3, "CP1/CP2 tactical review") are historical change notes; they are accurate for their checkpoints but no longer a description of current behaviour in places (e.g. "90-second Drone defence retain their accepted configuration"). Left unchanged; a README restructure is a documentation task of its own.
7. The title screen shows no version label; there is no in-game version string to audit.

### 4.3 New attribution requirements

None. The four new SFX are original, locally generated procedural audio with no third-party source (no attribution or licence obligation), and no external dependency was added.

### 4.4 In-game strings changed

`chargefront.html` CREDITS panel: SFX line now also states that power-up and drone-bay sounds are generated for the project; CONTROLS & GUIDE "Survival systems" now states the Campaign/Endless shield capacities. (No contributor, licence term, asset author or history was invented.)
