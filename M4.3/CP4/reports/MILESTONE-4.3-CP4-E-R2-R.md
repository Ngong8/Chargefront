# Milestone 4.3 CP4-E-R2-R — Mission 4 finale polish and Endless DNA-Milestone-50 extraction

12 November 2026. Local candidate for manual review on `milestone-4.3`, parent/unchanged HEAD `314d45a1785bb1501e1199c24a94bb1e95a4cf43`, layered on the preserved **uncommitted CP4-E-R2 and CP4-E-R1 candidates**. Nothing staged, committed, pushed, merged, tagged, reset or cleaned; the single pre-existing stash and every pre-existing untracked file are intact.

Evidence: `INDEX.html` (original reference: `_playtest/m43/cp4/e-r2-r-20261112/INDEX.html`), `summary.json` (original reference: `_playtest/m43/cp4/e-r2-r-20261112/summary.json`), `git-preservation.json` (original reference: `_playtest/m43/cp4/e-r2-r-20261112/git-preservation.json`). Automated fixture results support this candidate; they are not final human gameplay acceptance. R1 and R2 behaviour you already accepted (Relay defence, Screecher/Drone evasion, ARC resistance, Drone slow, Endless Harvester roar, no mandatory node cleansing, M4 proximity ambush and boss-defeat gate, audio) was not touched and not retuned.

## 1. Exact environmental objects removed (Mission 4 landing zone)

Removed from `buildExtractionZone()` (the whole 30-line node block, `chargefront.html` hunk `02-m4-nodes-geometry-removed`): the four **`InfestationNode_*`** groups at `(428,101)`, `(476,108)`, `(427,60)`, `(474,58)`. Each node was:

| Component (per node) | Removed |
|---|---|
| `makeInfestedTree(0.3)` growth | yes |
| pink core sphere (r 0.68, emissive) | yes |
| orange ring (torus r 2.25) | yes |
| dark mound cylinder | yes |
| three glowing spores | yes |
| purple ground patch (circle r 2.5) | yes |
| burrow cone | yes |

Also removed, at your instruction after review: the **four red-lamp warning posts** at `(434,64)`, `(466,64)`, `(434,96)`, `(482,96)` (post plus red lamp each, no collision; hunk `02-m4-warning-posts-removed`). Also removed: the node pulse animation (`updateHarvesterAmbush`), the node visibility loop, node `cleared`/`guardiansSpawned` bookkeeping on world-state/restore, the four `objective:purge-*` environment-placement exclusion circles (so ordinary alien dressing may now grow there), and the `nodes`/`nodesCleared` payload of the two test hooks (now empty/0). `infestation` keeps only `{root, lockVisuals}`.

Measured (`node-scene`, Edge and Firefox): `InfestationNode_*` groups 4 → **0**, node core spheres 4 → 0, node rings 4 → 0, `ExtractionLZ` meshes 313 → 221 (−92: nodes and posts); warning-post lamps 4 → 0, `TransportInfestation` children 21 → 17. **No collision**: the node groups never owned solids; `insideSolid` at the four old footprints (r 2.4) is false, and the solids list is unchanged.

Preserved (verified in the same check and the stills): spore growth on the pad struts and around the parked transport, the red lock ring and bars (`locked:true`), the contamination ring, the hull solid, the Landing Zone pad, the emergency ammo cache (present, unused), the beacon and the extraction pad (turns green after the boss dies). No other mission's infestation assets (campaign, Endless, `makeInfestedTree` itself, sample-zero growth, Endless terrain) was touched. No cleansing requirement exists.

Stills from the north, south, west, beacon side and each old node position are in `INDEX.html` (before = R2 candidate, after = R2-R).

## 2. Mission 4 dialogue and objective text

**Pre-ambush text no longer mentions the hidden encounter.** Nothing before the ambush contains "Harvester", "ambush", "trigger", "boss" or the old "a large hostile signature is closing" toast (checked by regex over every pre-ambush string, in the browser and in the Node gate).

| Where | R2 | R2-R |
|---|---|---|
| Objective, `M4_REACH_LZ` | Reach the restoration LZ | **Return to the transport** |
| Objective, `M4_CALL_EXTRACTION` (armed approach) | Approach the transport — spores have sealed the ship | **Investigate the blocked transport** |
| Marker label | SPORE-BLOCKED TRANSPORT | BLOCKED TRANSPORT |
| Arming toast | TRANSPORT SEALED BY ALIEN SPORES — approach the ship; a large hostile signature is closing | removed (the squad speaks instead) |
| Mission-select description / objective list / briefing hooks | named the Harvester and "something large is guarding the ship" | spoiler-free (return to the LZ, investigate the blocked transport, "Clear the spore lock", get the squad back to the ship) |
| Objective after the ambush (`M4_HOLD_LZ`) | Defeat The Harvester to break the spore lock | unchanged; the boss health bar, marker "DEFEAT THE HARVESTER" and toast still name it |

Objective strings keep the HUD's no-full-stop style ("Return to the transport", not "…transport.").

**Dialogue** reuses the existing chapter-dialogue subtitle box (`drawChapterDialogue`, 2.7 s per line, same fade, same wrapping); no new voice assets, no audio-system change.

- **A — blockade** (ROOK: "What happened to our transport?" / VEX: "Those spores weren't here before..."): plays once, when the player is within 38.5 m of the ship while the approach is armed (the existing 38 m arming ring; measured at 37.8 m on a native walk). It does not trigger the ambush (state stays `idle`). If a chapter dialogue is still running, A queues behind it instead of replacing it.
- **B — ambush** (KADE: "Contacts! It's an ambush!" / ROOK: "Weapons free! Protect the commander!"): starts only after `triggerHarvesterAmbush()` has created the Harvester and all three elites, with a 0.9 s beat after the eruption (measured subtitle t = −0.78 s at trigger → KADE on screen by 1.2 s → ROOK by 4.3 s → cleared). The existing roar, music and combat effects are unchanged (exactly one `m4_ambush` roar receipt). B interrupts A if the player sprints in while A is still running (one subtitle box, so nothing overlaps; both are latched).
- **Once per encounter**: latches `m4BlockadeDialogue` / `m4AmbushDialogue` in `campaignRun.worldState`, saved in the Mission 4 checkpoint (`extraction.harvester.dialogue`, additive, version stays 4). Verified: leaving and re-entering the 38 m ring and dithering at the 15 m trigger never replays either exchange; restoring a mid-fight or post-fight snapshot twice never replays; legacy checkpoints with no dialogue block are treated as already heard if the ambush had begun, and as "not yet heard" (A plays once at 38 m) if still idle; a genuine Retry (fresh mission start) resets both so they play again.

## 3. Harvester spawn-site visibility

**Root cause.** The R2 boss sites were all on the south side of the ship (`(450,46) (424,58) (476,58) (450,38)`) and were chosen in list order, so from the main (north) route the first valid site, `(450,46)`, was directly behind the 12 m tall hull.

**Selection now** (`chooseAmbushSite(..., view=true)`, boss only; elites keep the R2 order): candidates are 18 authored sites around the ship (the four R2 sites, kept) plus a generated ring (24 bearings × radii 22/26/30/34 m from the pad). A site must pass the existing validity (world bounds, `isInsideSolid`, terrain height, hull footprint, ≥ 12 m + radius from the player and every living squadmate, clear of other ambushers and live enemies) **plus** a boss-sized *room* margin of 3 m around solids and the hull. Visibility is then decided from the player's eye at the trigger moment: inside the camera's real horizontal field of view (88 % of half-FOV, so it tracks FOV and aspect ratio) and the eye-to-site line, plus two lateral rays across the boss's width, must be clear in `hasLOS` (solid heights, including the 12 m hull, and terrain). Tiers: authored+visible → generated ring+visible → authored/ring with line of sight to the centre only (`partial`) → the unchanged R2 safe fallback (first valid authored site, then the deterministic outward sweep). Within a tier the best score wins (small angle off the view direction, ≈30 m away). The boss still erupts through the existing burrow-eruption `setSpawnScale`; nothing is teleported into an occupied area (live-enemy and ambusher exclusion is unchanged). The 15 m trigger, the 38 m arming ring and the composition (1 Harvester, 2 Brutes, 1 Shielded) are unchanged.

**Measured** (Edge; Firefox identical): the 12-bearing ring at 15 m and extra beacon-side/far approaches (18 positions), site, view quality, angle from the view direction, line of sight and separation:

| Approach (player → boss site) | Result |
|---|---|
| North `(450,95)` → `(434,64)` | visible, 27° off axis, 35 m, hull clear (R2: `(450,46)`, behind the hull) |
| West `(435,80)` → `(476,90)` | visible, 14°, 42 m |
| Beacon side `(462,92)` → `(426,68)` | visible, 11°, 43 m |
| East `(465,80)` → `(424,90)` | visible, 14°, 42 m |
| South `(450,65)` → `(424,90)` | `partial` (centre in line of sight), 46° — see limit below |
| All 18 positions | line of sight clear; ≥ 18 m from every squadmate; never inside a solid or the hull footprint; one authored boss site used in 17/18 |

Native approach (real held-W at 60 Hz) from four bearings: north, west and beacon side → `visible`, 11–26° off axis; south → `partial`, 46° off axis; each produces exactly 1 Harvester + 2 Brutes + 1 Shielded with line of sight from the viewer at the moment of the trigger. Fallback (all candidates occupied) returns the R2 order/sweep or `null`, never an exception.

**Limit (honest).** From the south the player is within ~7 m of the hull front and the 12 m hull fills the whole central view; nothing on the far side can be seen, so the Harvester erupts at the ship's flank near the edge of the view (46° off axis) instead of behind it. That is the best geometry allows without moving the trigger. Say so if you want the south approach treated differently.

## 4. M4 Save/Continue and ending

All verified in Edge and Firefox (`cp4er2r-browser.mjs`): save before approach → restore (idle, no ambushers); save/restore twice mid-fight (same actors, no duplicate Harvester, no second roar, no repeated dialogue); legacy checkpoints; real death + Retry (fresh start, both exchanges available again); defeat → `M4_BOARD`, spore-lock visuals cleared, boarding → `M4_DEPART` → `DONE`. The previous R2 browser suite (`cp4er2-browser.mjs`) still passes except its two hard-coded "4 nodes cleared" assertions (`boss-defeat-unlock`, `continue-after-defeat`), which assert the removed behaviour; it is preserved unmodified as the R2 record.

## 5–9. Endless Horde extraction

**Existing rules before the change** (R2 source, `updateEndlessWaves`/`extractEndless`): when a wave ended and `wave % 6 === 0`, `endlessRun.extractionReady` was set to `true` and the toast "EXTRACTION MILESTONE READY" shown; the flag was part of the saved run (and restored by `applyEndlessBoundary`), and `K` at the relay (within 8 m, no wave active) completed the run. Measured on the R2 candidate: the flag turned `true` at wave 6 with **milestone 0** and `K` extracted (`old-wave-based-unlock`).

**Authoritative DNA representation.** `endlessRun.dna` = unbanked carried samples (+1 per DNA pickup; creatures drop one at a 14 % chance); holding E at the DNA vial banks them: `dnaBanked += dna`, `dna = 0`; `endlessRun.milestone = floor(dnaBanked / 3)`. This is a *cumulative* total, never reduced: there is no DNA spending anywhere in the game (banking is the only "spend"; scrap/cells buy upgrades). Each milestone applies one fixed ladder gene and pays the `ChargefrontProgression.endlessDnaReward` dividend. The progress is saved in the run (`dnaBanked`, `milestone`, `dna`). Not to be confused with wave 50, current carried DNA, or lifetime/cross-run progress: it is per run and reset by `resetEndlessRun`.

**Exact new rule.** `ENDLESS_EXTRACTION_MILESTONE = 50`; `endlessExtractionUnlocked() = endlessRun.milestone >= 50` (= 150 banked DNA). It is *derived*, not stored: no unlock flag exists to go stale, leak into a fresh run or be forged. Consequences, all verified:

| Case | Result |
|---|---|
| Milestone 0, wave 7 (past the old wave-6 threshold) / wave 30 / wave 10000 | locked; K refuses with a toast; no `[K]` prompt |
| 149 banked (milestone 49) | locked (49/50) |
| 150 banked (milestone 50) | unlocked, announced once |
| 180 banked (milestone 60) | unlocked, not announced again |
| Milestone 50 on wave 1 | unlocked immediately, no waiting for a fixed wave |
| Spending scrap/using upgrades, banking 0, carrying 0 | stays unlocked |
| Reaching 50 | does **not** extract; the player keeps playing; waves 2 and 3 run normally and it stays available |
| Extraction | player presses K at the relay (within 8 m, between waves) → existing completion/results (`SURVIVAL DEBRIEF`, success) |
| Fresh run (menu New) / defeat + Retry | milestone 0, locked, no inherited permission |

**Wave-state integration.** The old flow was only reachable after a wave end because the flag was set there. The remaining rule that K does nothing while a wave is active, or away from the relay, is a safety rule of the existing interaction, kept; it is not a hidden minimum wave (extraction is possible between waves, including after wave 1, and before wave 1 in principle). The old at-wave-end announcement is gone; eligibility is never tied to a wave ending.

**HUD.** One persistent, in-place row in the existing objective HUD ("optional" group): **EXTRACTION LOCKED — DNA MILESTONE 50 (n/50)** with the authoritative milestone; it becomes **EXTRACTION AVAILABLE — [K] AT THE RELAY** when eligible. The relay prompt shows `[K] EXTRACT` only when unlocked. A single toast "DNA MILESTONE 50 — EXTRACTION AVAILABLE AT THE RELAY" fires on the bank that crosses the line (never on Continue, never again); pressing K while locked at the relay says "EXTRACTION LOCKED — DNA MILESTONE 50 (n/50)". The controls help text now reads "extract once DNA Milestone 50 is reached (between waves)".

**Save/Continue and legacy saves.** The wave-based flag is no longer written (`extractionReady` is removed from the run) and is ignored when read. On restore the milestone is re-derived as `floor(floor(dnaBanked)/3)`, so a stale or forged `milestone` or a legacy flag cannot unlock. Verified through the real Continue buttons and crafted saves: Continue at milestone 49 → locked (49/50), bank 3 → unlocked; Continue at 50 → unlocked, no re-announcement, K extracts; legacy wave-6 and wave-12 saves with `extractionReady:true` and milestone 0 → locked; forged milestone 60 with 0 banked → locked; milestone 50 with 149 banked → 49, locked; milestone 0 with 150 banked → 50, unlocked (verified from banked DNA, not from a flag); fractional values floor; negative, string and 1e12 values load or are rejected safely and never unlock by themselves.

**Reachability (reported, nothing tuned).** The economy is unchanged: 14 % DNA drop per kill, 3 DNA per milestone, 150 DNA for milestone 50 ≈ 1,072 kills (±2σ 1,049–1,095). Against the real Director plan the expected cumulative drops reach milestone 50 around **wave 28** (≈ 1,083 kills): milestone 3 by wave 5, 10 by wave 10, 19 by wave 15, 30 by wave 20, 42 by wave 25, 55 by wave 30, assuming every drop is collected and banked. The old threshold was wave 6, so extraction now arrives much later, and later still if drops are missed; no progression bug prevented reaching it. Decide whether 50 should stay as specified; this checkpoint does not change DNA rates, rewards, pacing, Director or counts.

**Harvester roar regression.** `cp4er2-endless-browser.mjs` (waves 1–17: roar only at the Harvester spawn on waves 8 and 16, silence at wave starts and at waves 5/10) passes unchanged on Edge; the Node gate's waves 1–40 roar check passes on the R2 projection.

## 10. Browser validation (Edge 157, Playwright Firefox 159, 1280×720, fresh profiles)

| Suite | Edge 157.0.4341.46 | Firefox 159.0 |
|---|---|---|
| `cp4er2r-browser.mjs` (nodes, spoiler-free text, dialogue ×6, visibility sweep/native/fallback, defeat and ending) | **15/15** | **15/15** |
| `cp4er2r-endless-browser.mjs` (locked, 49→50→60 boundary, early-wave extract + continue-playing, Continue 49/50, fresh run + Retry, legacy/invalid saves) | **6/6** | **6/6** |
| `cp4er2r-before-boss.mjs` before (R2) / after (R2-R) | recorded, 4 bearings | — |
| `cp4er1-browser.mjs` (R1 relay sectors, flyer evasion, ARC resistance, Drone slow) | pass | not rerun |
| `cp4er2-endless-browser.mjs` (Harvester roar: once per spawn, silent wave starts) | pass | not rerun |
| `results-flow.mjs` (updated: banks to Milestone 50 before K), `endless-unlock.mjs`, `campaign-tactics.mjs`, `campaign-economy.mjs` (M4 board/ending, cache, retry), `objective-hud-flow.mjs`, `endless-replayability.mjs`, `endless-economy.mjs` | pass | not run |
| `cp4er2-browser.mjs` (the R2 M4 suite, kept unmodified) | 12/14 (see below) | not rerun |
| `endless-hud.mjs`, `endless-advancement.mjs` | **fail, pre-existing** | not run |

- `cp4er2-browser.mjs` fails exactly its two hard-coded `nodesCleared === 4` assertions (`boss-defeat-unlock`, `continue-after-defeat`), which assert the removed node bookkeeping; its other 12 checks, including the native trigger, dither, extraction block, Continue ×3, angles, Retry and re-entry, pass on this candidate.
- `endless-hud.mjs` stops at a source-text assertion (`'if (mode === 'endless') return endlessTerrainHeight(x, y)'`) that is **absent from the committed RC too** (0 matches in `HEAD:chargefront.html`). `endless-advancement.mjs` stops at `start.assigned === 'ROOK'` (an enemy-focus fixture); the same assertion fails identically against the preserved R2 candidate (run through a temporary copy of the test), so neither is caused by R2-R. Neither is touched; the enemy-tactics code was not changed.
- Page errors: none in any R2-R run. Evidence: `edge-m4-final/`, `firefox-m4-after-2/`, `edge-endless-final/`, `firefox-endless-after-2/`, `regression2/*.log`; development iterations are kept under `iterations/`. The first `regression/` batch passed `cp4er1-browser` and `cp4er2-endless-browser`, and its other nine entries failed only because `PLAYWRIGHT_PACKAGE` was unset; `regression2/` is the valid rerun.

## 11. Performance

Bounded finale workload (`cp4er2-perf.mjs`: 8 s armed approach, then 10 s encounter with the Harvester and three elites, squad ASSIST, 1280×720), measured against the preserved R2 candidate in the same session:

| | Edge R2 | Edge R2-R | Firefox R2 | Firefox R2-R (two runs) |
|---|---|---|---|---|
| Armed idle avg / p95 / worst ms | 16.7 / 17.0 / 17.4 | 16.7 / 17.0 / 17.4 | 18.4 / 33.3 / 66.7 | 19.8, 20.8 / 33.3 / 66.7 |
| Encounter avg / p95 / worst ms | 16.7 / 17.0 / 33.3 | 16.7 / 16.9 / 33.4 | 20.5 / 33.3 / 50 | 24.6, 24.3 / 33.4, 33.3 / 66.7, 50 |

Edge is unchanged. Headless Firefox is software-rendered and noisy, and shows about +1 ms idle and +4 ms during the encounter (reproducible across two runs). The likely cause is presentational, not logic: the Harvester now erupts in view instead of behind the hull, so it is actually drawn during the fixture window (the per-frame code added is one distance test while armed and one HUD row in Endless). It is not proven; please judge normal-profile Firefox frame pacing in the fight. No rendering, minimap, audio mixer, stats, relay, ARC or Director code changed.

## 12. Source boundary and Node gates

`tests/fixtures/m43/cp4er2r-boundary.json` lists **37 categorised, exact before/after edits** from the R2 candidate (hash `8783525e…`) to this candidate; reversing them reproduces the preserved R2 candidate, reversing R2's edits reproduces R1 and reversing R1's reproduces the committed RC (`cp4er2r-preservation.mjs`, which also re-runs the complete R2 gate, which re-runs the R1 and six-section RC gates, on the exact-reverted R2 candidate). Every edit is categorised and the gate rejects any category outside: M4 node removal, M4 pre-ambush text, M4 dialogue, M4 spawn visibility, M4 persistence, Endless extraction, test hooks. All 18 `src/` modules equal the RC manifest; protected regions (audio mixer and `playFileSfx`, `ENEMY_STATS`, ARC/flying policies, relay defence and spawn lanes, `updateRelays`, `startEndlessWave`, `spawnEndlessGroup`, the Harvester roar helper, the DNA ladder and the DNA-drop code) are byte-identical to R2. Economy lines (`rewardRandom() < 0.14`, `floor(dnaBanked/3)`, `endlessDnaReward`) are asserted unchanged. `cp4er2r-candidate-manifest.json` pins the 19 candidate files; the RC, R1 and R2 manifests and boundaries are untouched.

`node tests/m43-suite.mjs --candidate`: **21/21 direct, 3/3 RC projections, 2/2 R2 projections (the R2 state and preservation gates, run on the exact-reverted R2 candidate), 6/6 superseded gates, `allOk: true`** (`suite/results.json`). `cp4er2r-state` covers the exact boundary, scope categories, protected regions, M4 presentation contract, the real visible-site chooser on a stub world (12 bearings, hull-blocked sites rejected, fallback), the Endless eligibility truth table (milestones 0/1/49/50/51/60/500 × waves 0/1/6/12/30/10000) and the real `bankDna` path (149 → locked, 150 → unlocked and announced once, spending/0-bank/more banking never relocks), and the reachability estimate. One existing pinned comparison in `endless-director-state.mjs` was adapted narrowly (the removed wave-6 unlock block is ignored; the rest of the region is still compared byte-for-byte).

Test-only hooks added to the existing hook object (not overlays): `previewHarvesterSite()`, `endlessExtractionInfo()`; the ambush record also carries the player's `viewer` pose for evidence.

## 13. Exact changed-file inventory

Product (tracked, modified): `chargefront.html` only (R2→R2-R: +120 / −80 lines; no `src/` change).

Tracked tests modified: `tests/m43-suite.mjs` (R2-R wiring: classification, R2 projection, exact-R2/RC views), `tests/results-flow.mjs` (the Endless success path now banks to Milestone 50 before K; comment updated), `tests/endless-director-state.mjs` (its pinned "wave-clear region unchanged" comparison now ignores the one removed wave-6 unlock block).

New (untracked), R2-R only: `MILESTONE-4.3-CP4-E-R2-R.md`; `tests/cp4er2r-state.mjs`, `tests/cp4er2r-preservation.mjs`, `tests/cp4er2r-browser.mjs`, `tests/cp4er2r-endless-browser.mjs`, `tests/cp4er2r-before-boss.mjs`; `tests/helpers/cp4er2r-source.mjs`; `tests/fixtures/m43/cp4er2r-boundary.json`, `cp4er2r-candidate-manifest.json`; `_playtest/m43/cp4/e-r2-r-20261112/` (evidence, `r2-candidate-snapshot/`, `verify-preservation.mjs`, `build-index.mjs`). Earlier R1/R2 tests, fixtures, evidence and reports are unmodified.

## 14. Git preservation status

Branch `milestone-4.3`, HEAD `314d45a1…` unchanged, index empty, `stash@{0}` unchanged. `verify-preservation.mjs` re-hashed all 4,943 pre-R1 untracked files: zero changed or missing; no R1/R2 deliverable was modified during R2-R (mtime check); `cp4d-session.mjs` and `squad-support-browser.mjs` equal the preserved R2 snapshots; the R2 candidate preserved in `r2-candidate-snapshot/` hashes to the R2 manifest; the RC manifest equals its commit. Tracked changes are R1's four files plus the two reviewed R2-R test edits above. No reset, clean, push, merge, tag, stage or commit was used.

## 15. Limits and remaining manual acceptance

No video clips were recorded; stills (before/after nodes, dialogue, boss view per bearing, Endless HUD states) are in `INDEX.html`, and audio is proven by receipts, not by ear. Fixture runs do not measure real hearing, balance or feel; elite survivability and the Harvester fight difficulty are as in R2. The R2 browser suite's old "4 nodes" assertions are obsolete by design.

- [ ] M3 → M4 from the lab: confirm the objective reads "Return to the transport", then "Investigate the blocked transport", with no mention of the Harvester, and the node structures and the four red-lamp posts are gone from every side of the LZ.
- [ ] Approach from the north, west, beacon side and south: ROOK/VEX speak around 38 m; the Harvester erupts in view (south: at the flank); KADE/ROOK follow the eruption; subtitles are readable and never overlap; the existing roar/music still play once.
- [ ] Save/Continue before the ring, mid-fight and after the kill; die and Retry: no repeated dialogue except after Retry, no duplicate Harvester.
- [ ] Endless: DNA locked text and progress at the HUD; bank to milestone 50 (150 DNA) and confirm one announcement, `[K] EXTRACT` appears, nothing extracts by itself, play on, extract between waves; Continue before/after; fresh run locked. Decide whether wave ≈28 average reachability is acceptable.
- [ ] Regression feel: R1 relay sectors, Screecher/Drone evasion, ARC resistance, squad behaviour, ammo/supplies, normal-profile Firefox frame pacing, residual audio crackling (unchanged, accepted).

Stop here for manual review. No commit is proposed or created in this checkpoint.
