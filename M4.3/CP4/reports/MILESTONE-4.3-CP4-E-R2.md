# Milestone 4.3 CP4-E-R2 — Mission 4 Harvester finale and Endless Harvester roar

10 November 2026. Local candidate for manual review on `milestone-4.3`, parent/unchanged HEAD `314d45a1785bb1501e1199c24a94bb1e95a4cf43`, layered on the preserved **uncommitted CP4-E-R1 candidate**. Nothing staged, committed, pushed, merged or tagged; the single pre-existing stash and every pre-existing untracked file are intact.

Evidence: `INDEX.html` (original reference: `_playtest/m43/cp4/e-r2-20261110/INDEX.html`), `summary.json` (original reference: `_playtest/m43/cp4/e-r2-20261110/summary.json`), `git-preservation.json` (original reference: `_playtest/m43/cp4/e-r2-20261110/git-preservation.json`). Automated fixture results support this candidate; they are not final human gameplay acceptance.

## 1. Mission 4: old versus new progression

| Step | R1 / RC (old) | R2 (new) |
|---|---|---|
| Escape the containment wing | `M4_BREAK_CONTACT` | unchanged |
| Reach the LZ | `M4_REACH_LZ`; entering 20 m of the beacon advances | unchanged, and 38 m of the ship now also advances (see §3) |
| `M4_CALL_EXTRACTION` | "Initiate the transport perimeter purge": stand within 4.5 m of the beacon and **hold E for 1.6 s** | **"Approach the transport — spores have sealed the ship."** Marker on the spore-blocked ship. No interaction |
| `M4_HOLD_LZ` | Eight guardians spawn at four infestation nodes; HUD "INFESTATION PURGE x / 4"; a node clears when its two guardians die | **"Defeat The Harvester to break the spore lock."** One Harvester plus three elites erupt around the ship; HUD shows the boss's health bar |
| Gate to boarding | all four nodes cleared → `extractionInfestationCleared` | the Harvester dies → the same `extractionInfestationCleared` flag |
| Board / depart / results | `M4_BOARD` → `M4_DEPART` → complete | unchanged |

Saved phase ids are unchanged. Mission-select text, the campaign objective list and the briefing hook now describe the spore blockade and the Harvester. The spore growth, red lock ring and red pad remain while the ship is blocked, then hide and turn the pad green when the boss dies.

Removed: the beacon hold-E purge control and prompt, the "CLEAR INFESTATION NODES" prompt, the node HUD bar and node waypoints, node guardians and the all-nodes-cleared completion rule. Node geometry, `makeInfestedTree` and the node/zone placement circles are retained as storytelling dressing; no other mission uses the removed functions (`startExtractionHoldout`, `updateExtractionInfestation`, `spawnExtractionInfestationDefenders`, `completeExtractionInfestation`).

## 2. Root cause of the old gate

The old finale was a pure spawn-and-count machine. `startExtractionHoldout()` (beacon hold-E) spawned two defenders per node through `findSpawnPoint(node.pos,3,8,…)`. `updateExtractionInfestation()` marked a node cleared when no live enemy carried `extractionInfestationNode === node.id`, and only when all four were cleared did `completeExtractionInfestation()` set `extractionInfestationCleared` and enter `M4_BOARD`. Four separate waypoints, a four-segment HUD and a beacon interaction therefore all fed that single gate, which is what the player experienced as cleansing nodes. R2 keeps the one boarding gate and replaces what satisfies it.

## 3. Exact proximity trigger and spawn behaviour

State machine `harvesterAmbush.state`: `idle → active → defeated`. Only `triggerHarvesterAmbush()` makes the `idle → active` transition, and only while `activeMissionId==='break_contact' && phase===M4_CALL_EXTRACTION`. State is written before anything spawns, so no reentrant call or later frame can create a second encounter.

- **Arming.** `M4_REACH_LZ → M4_CALL_EXTRACTION` when the player is within 20 m of the beacon *or* within 38 m of the ship centre (`EXTRACTION_BOARD`, 450,80). The second clause stops a player from approaching from the west/south and reaching the trigger without the approach phase.
- **Trigger.** The **player** being within **15 m of `EXTRACTION_BOARD`** (the edge of the spore ring). Squad position, downed or recovering state and tether are not consulted. 15 m was chosen from the real geometry: the emergency ammo cache is 20 m from the board and its 3.5 m interaction disc therefore stays outside the trigger, while the 12–13.2 m pad ring is inside it.
- **Player-death guard.** A dead player cannot fire it. If it cannot place the group, or the encounter is refused, it retries every 0.5 s and counts `failures`; it never half-spawns.
- **Native proof.** Edge and Firefox walk the commander with real held-**W** input from 70 m out at the real 60 Hz loop. Armed at 37.3–37.96 m with the new objective text; triggered at 14.82–15.00 m. No test hook is involved; `startExtraction()` is retained only as a compatible test entry point to the same function.
- **Spawn authority.** Everything goes through the existing `Infested` constructor, `requestEncounter({essential:true})`, `recordEncounterSpawn`, `setSpawnScale` (the normal burrow-eruption) and the Mission 4 checkpoint. No new combat or boss system.
- **Authored sites** (`M4_AMBUSH`): boss `(450,46) (424,58) (476,58) (450,38)`; elites `(430,90) (472,60) (428,62) (480,92) (450,42)`, all 20–45 m from the ship centre. A site must satisfy: inside world bounds; `isInsideSolid(radius)` false (boss radius 3.4, elite 2.2); finite terrain height ≤ 55 (the LZ pad is flat at ≈0 m, so there is deliberately no lower bound); outside the fuselage footprint plus the actor radius; ≥ 12 m + radius from the player and every living squadmate; clear of already placed ambushers and live enemies. If no authored site is valid, a deterministic outward sweep (radii 28, 32, 24, 36, 40 m, alternating angular steps starting on the far side of the ship from the player) is used.
- **Approach angles.** The trigger circle was sampled at 12 bearings in Edge and Firefox: all 12 produce one active encounter with 1 boss + 3 elites, valid sites and an authored boss site every time.
- **Observed.** Boss `(450,46)`, 48.8 m from the player; elites `(430,90)`, `(472,60)`, `(428,62)` at 21–41 m. Zero solids, zero hull overlaps, ≥ 18 m from the nearest squadmate.

## 4. Enemy archetypes and counts

| Actor | Count | Cost | Notes |
|---|---:|---:|---|
| The Harvester (`boss`) | 1 | 12 | Authored stats unchanged (4200 HP, no Endless scaling); death handling, ARC resistance (5% / 3 s gate) and combat unchanged; roars once at the ambush |
| brute | 2 | 4 | heavy assault flankers |
| shielded | 1 | 3 | armoured assault |
| **Total** | **4** | **23** | within the 72-enemy hard cap via an essential request |

Drones, screechers, supports and artillery were deliberately excluded (heals/stand-off/flyers on top of the boss would be spam, not a purposeful group). The test squad (invulnerable commander, ASSIST) removes the elites within seconds, so **elite survivability and overall difficulty need human balance review**; nothing else was tuned. A replacement Harvester (never elites) is the only respawn: at most two, and only if the live boss is genuinely missing.

## 5. Boss defeat and extraction unlock

`boss.dead` (set synchronously by `Infested.die()`) is the only completion signal. Two damage sources in the same tick, plus an explicit `die()`, resolve once with no softlock; elites alive at that moment are **not** a gate. On resolve (`resolveHarvesterAmbush()`): `state='defeated'`, `extractionInfestationCleared=true`, node visuals cleared, `campaignRun.mainIndex=4`, `phase=M4_BOARD`, spacecraft `LANDED_EXTRACTION_READY`, beacon alert off, `scatterHorde()` so surviving ambushers withdraw as the old purge completion did, safe music, checkpoint. `boardExtraction()` still requires `phase===M4_BOARD` and the cleared flag, so extraction cannot happen earlier (verified: `boardExtraction()` during the fight leaves `M4_HOLD_LZ`). Boarding, departure and `completeCampaignMission()` are untouched: the receipts show `M4_DEPART → DONE`.

## 6. Save/Continue and retry

`createContinuedMission4Snapshot()` adds `extraction.harvester.state` (version stays 4; the field is additive). Live ambushers already travel in the existing `hostiles` list, with `source:'m4_harvester_ambush'`, HP and position.

| Case | Result (Edge and Firefox) |
|---|---|
| Save before the approach, restore | `idle`, approach phase, no ambushers |
| Save after trigger / during the fight, restore twice | `active`, same 1 boss + 3 elites, boss HP identical, **no new roar receipt, 0 respawns** |
| Real UI **Continue** after page reload during the fight | `M4_HOLD_LZ`, 1 boss + 3 elites, HP identical, `triggers:0` (restore is not a trigger), 0 roars |
| Save after the boss is defeated | `M4_BOARD`, extraction allowed, 4 node visuals cleared, no boss |
| Legacy node-purge checkpoint (phase 27, no `harvester` block) | becomes the armed approach, legacy node defenders discarded; the ambush then occurs once |
| Player death + Retry | the product's Retry is a fresh mission start (`fresh:true`): idle, no ambusher, nodes uncleared |
| Mission Select re-entry during the fight | idle, no ambusher, 0 triggers |
| M3 → M4 chapter transition | idle, 0 ambushers, 0 triggers |

If a snapshot is `active` but its hostile list lacks the boss, `relinkHarvesterAmbush()` attaches the living boss (never a second one) or spawns one validated replacement; restored actors are marked as already announced.

## 7. Endless Harvester roar: before and after

**What the code did.** The unconditional `playFileSfx('bossRoar', 0.5, …)` at the end of `startEndlessWave()` ran at **every** wave start; it was unrelated to boss existence. The Director authors a Harvester only when `wave % 8 === 0` (`src/endless-director.js`), and the boss spawn itself played nothing. I could not reproduce a literal "every five waves" cadence in this source: the interception shows a roar *request* at all of waves 1–17. In the time-compressed sweep the mixer admitted only the first three (the `bossRoar` concurrency limit of 3, because the fast-forwarded clips never finish), so that admission pattern is a test artifact, not an explanation of the cadence you heard; the cause of the five-wave perception remains unestablished. The M1 finale Harvester's eruption roar (`waitingForExit` path) is a different, campaign-only call and is unchanged.

**The fix.** The wave-start request is removed. `spawnEndlessGroup()` calls `playHarvesterSpawnRoar(e,'endless_spawn',0.75,relay)` only after `new Infested('boss')` exists. The helper roars at most once per actor (`enemy.harvesterRoared`), only for `type==='boss'`, through the unchanged `playFileSfx` admission/unlock path (nothing queued or replayed), and writes a receipt `{context,wave,actor,t,admitted}`. The relay position is kept for audibility because Endless bosses spawn 58–160 m away. `restorePersistentHostiles()` builds actors directly and never calls it.

| Wave | Harvester? | Elite units in that wave's queue | R1 requests: wave start / total | R2 requests: wave start / total |
|---:|:--:|:--|---:|---:|
| 1–4, 6, 7, 9, 11–15, 17 | no | none to many (seeded) | 1 / 1 | **0 / 0** |
| 5 | no | 2–3 | 1 / 1 | **0 / 0** |
| 10 | no | 5–7 | 1 / 1 | **0 / 0** |
| 8 | yes (queue slot 7) | 11–14 | 1 / 1 (before the boss exists) | 0 / **1** (at the boss spawn, waveT 6.0) |
| 16 | yes | 9–10 | 1 / 1 | 0 / **1** |

Edge and Firefox give identical request counts (the Director's per-run seed varies the elite mix, which is why elite counts differ between the two columns of runs). The Node gate repeats waves 1–40 against the real Director and the real `spawnEndlessGroup`/helper source: one roar per Harvester, wave 40 (a multiple of 5) included, waves 5 and 10 silent, elite waves without a Harvester silent.

Edge cases (browser + Node): a Harvester spawned at wave 7 by a plan override (not a multiple of 5 or 8) still roars once; a second boss in one wave gives two instances, two roars; the same instance never roars twice across 600 repeated calls or across waves 9–11 while it lives; its death, waves 12–15 and the wave-16 boss give exactly one fresh roar (2 total); Continue from the wave-8 boundary is silent until the queued boss actually spawns, then roars once; restoring an existing boss logs zero requests and zero receipts; with the mixer path unavailable at spawn, there is one request, `admitted:false`, and none after availability returns.

## 8. Edge / Firefox results

Edge 157.0.4341.42, Playwright Firefox 159.0, 1280×720, fresh profiles.

| Suite | Edge | Firefox |
|---|---|---|
| M4 finale (`cp4er2-browser.mjs`: native trigger, dither, extraction block, defeat/unlock, completion, Continue ×4, legacy, retry, re-entry, chapter) | 13/13 checks | 13/13 checks |
| M4 approach angles (12 bearings) | pass | pass |
| Endless roar (`cp4er2-endless-browser.mjs`: sweep 1–17, receipts, alive/death/later boss, Continue boundary, restore, audio unavailable) | 6/6 (+ R1 baseline sweep) | 6/6 (+ R1 baseline sweep) |
| R1 browser regression (`cp4er1-browser.mjs`: relay sectors, flyers, ARC) | 12/12 | 12/12 |
| Existing: results-flow, endless-unlock, campaign-tactics, campaign-economy (M4 purge→board hooks, cache, retry) | pass | not run |

Node: integrated candidate suite `node tests/m43-suite.mjs --candidate` → 21/21 direct, 3/3 RC projections, 6/6 superseded gates; `cp4er2-state` (boundary, protected regions, M4 authoring/contract, Endless roar on real code) and `cp4er2-preservation` pass. Initial (pre-correction) Endless receipts are kept under `initial-receipts/`; the second pass only corrected a test counter that counted a dead corpse as a live boss.

## 9. Performance and source boundary

No rendering, minimap, audio mixer, stats, relay, ARC or Director code changed. `updateHarvesterAmbush` is O(4) per frame and instrumented. Bounded finale workload (Alpha-style standing squad, 8 s armed approach then 10 s encounter):

| | Edge R1 | Edge R2 | Firefox R1 | Firefox R2 |
|---|---|---|---|---|
| Armed idle avg / p95 ms | 16.7 / 17.1 | 16.7 / 17.1 | 18.4 / 33.3 | 18.0 / 33.3 |
| Encounter avg / p95 / worst ms | 16.7 / 17.0 / 17.5 | 16.7 / 17.0 / 17.4 | 21.5 / 33.4 / 66.7 | 20.4 / 33.3 / 66.7 |

Headless Firefox is software-rendered and noisy; the comparison shows no regression, not a normal-profile frame-pacing result.

**Boundary.** `tests/fixtures/m43/cp4er2-boundary.json` lists 25 exact before/after edits from the R1 candidate. Reversing them reproduces the preserved R1 candidate (hash `5a77b92b…` = the R1 manifest) and reversing R1's own edits reproduces the committed RC. All 18 `src/` modules equal the RC manifest. Protected regions (audio mixer and `playFileSfx`, `ENEMY_STATS`, ARC/flying policies, relay defence and spawn lanes, `updateRelays`, the encounter director, `updateEndlessWaves`) are byte-identical to R1. `tests/fixtures/m43/cp4er2-candidate-manifest.json` pins the 19 candidate files for review; the RC manifest, R1 boundary and R1 manifest are unmodified. `cp4er2-preservation.mjs` re-runs R1's whole gate (which runs the original six-section RC gate) on the exact-reverted R1 candidate. Product edits are confined to the objective copy, Endless wave start/boss spawn, the M4 objective/interaction/HUD/marker/persistence/test-hook regions and one audio helper; test wiring is `tests/m43-suite.mjs` (R2 classification and exact-RC view) plus new R2-only files.

Commands (repository root; use a fresh directory for each browser run):

```powershell
node tests/cp4er2-state.mjs
node tests/cp4er2-preservation.mjs
node tests/m43-suite.mjs --candidate --out=<fresh-directory>
$env:CF_ARTIFACT_DIR = '<fresh-directory>'
node tests/cp4er2-browser.mjs [firefox] [--baseline]            # --baseline = preserved R1 candidate
node tests/cp4er2-endless-browser.mjs [firefox] [--baseline]
node tests/cp4er2-perf.mjs [firefox] [--baseline]
```

## 10. Git preservation

Branch `milestone-4.3`, HEAD `314d45a1…` unchanged, index empty, stash `stash@{0}` unchanged. `verify-preservation.mjs` (original reference: `_playtest/m43/cp4/e-r2-20261110/verify-preservation.mjs`) re-hashed all 4,943 pre-R1 untracked files recorded by R1 (including the three checkpoint evidence ZIPs): zero changed or missing. No R1 deliverable (evidence directories, report, tests, fixtures) was modified during R2 (mtime check), the R1-modified helper files `cp4d-session.mjs` and `squad-support-browser.mjs` are byte-equal to the preserved snapshots, and tracked changes are still exactly R1's four files. The R1 candidate is preserved byte-for-byte in `r1-candidate-snapshot/`. No reset, clean, merge, push, tag, stage or commit was used.

## 11. Limits and remaining manual acceptance

Clips were not recorded: stills (old gate, native approach, trigger, live ambush, defeat) are in `INDEX.html`, and audio is proven by request/receipt logs, not video. The boss spawns behind the ship, so its eruption is occluded by the hull from the north approach until it rounds the pad. One brute site `(430,90)` lies on the beacon approach lane (21 m from the trigger point) by design. Fixture runs never measure real hearing, balance or long-session feel.

- [ ] Edge and Firefox, normal profile: play M3 → M4 from the lab through the east breach. Confirm the objective reads correctly, the cache can still be taken before the ambush, and the ambush fires when you reach the spore ring from the beacon, west and south approaches.
- [ ] Leave the player's squad scattered/downed at the trigger; confirm the ambush still fires once and does not repeat when you step in and out.
- [ ] Fight: boss + 2 brutes + 1 shielded; check spawn placement, pop-in, difficulty, boss health bar, marker, music, and that extraction is refused until the Harvester dies.
- [ ] Kill the boss with two sources at once and with a squad ability; check release, pad colour, spore removal, surviving elites withdrawing, boarding and results.
- [ ] Save/Continue before the ring, mid-fight (boss hurt) and after the kill; die and Retry; re-enter from Mission Select; confirm no duplicate Harvester and no stale node UI.
- [ ] Endless: play waves 1–10 with sound on and listen for silence at wave starts, including waves 5 and 10; confirm one roar at the Harvester at wave 8 and 16 only, none while it lives, one for the next distinct Harvester, none on Continue. Note any stray roar with scene and wave.
- [ ] Regression feel: R1 relay sectors, Screecher/Drone evasion, ARC resistance, HOLD/ASSIST/SPREAD, firing authorization, ammunition, Endless economy; normal-profile Firefox frame pacing.
- [ ] Residual audio crackling from R1 remains an open issue; R2 changes no audio architecture.

Stop here for manual review. No commit is proposed or created in this checkpoint.
