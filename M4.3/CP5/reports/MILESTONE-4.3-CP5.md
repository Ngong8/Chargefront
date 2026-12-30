# Charge Front · Milestone 4.3 CP5 — Final Gameplay Balancing, Integration & Regression

Report of the authorized CP5 implementation (WP1–WP7, Consolidated Execution Option A). Authoritative specification: `MILESTONE-4.3-CP5-PLANNING.md`; procedure: `MILESTONE-4.3-CP5-CLAUDE-CODE-IMPLEMENTATION-PROMPT.md`. Resume record: `MILESTONE-4.3-CP5-EXECUTION-STATE.md`. Manual guide: `MILESTONE-4.3-CP5-OWNER-VERIFICATION-GUIDE.md`.

**Status: CP5 — TECHNICALLY COMPLETE — OWNER VERIFICATION PENDING** (2026-12-07). G0 TECHNICALLY PASSED; G1, G2, G3 TECHNICALLY PASSED — OWNER VERIFICATION PENDING; G4 not started (owner). Release readiness: **HOLD** (asset rights, owner actions D-3). Final candidate `chargefront.html` SHA-256 `afc4fc49ab79cceb478ed97350591d402c65c2204878a6977cc5d5955bdfb13b` on `milestone-4.3` @ `4e7fe18` (uncommitted). Nothing committed, pushed or deleted.

## 1. Authorization and repository identity (C-BASE-01)

| Item | Value |
|---|---|
| Authorization | Owner activation message, 2026-12-07: WP1–WP7, Option A. Excludes commit, push, merge, tag, release, deployment, destructive Git, evidence/asset deletion, CP6, jam submission. |
| Branch / HEAD | `milestone-4.3` / `4e7fe18ad6330ddf4de8e69ac28cd66fd2725b16` — the reported CP4 closure commit. `314d45a1` (RC) is its parent. |
| Remote | `origin/milestone-4.3` is a cached ref only; no fetch was performed. |
| Stash | `stash@{0}` (milestone-4.2, GitHub Desktop) — untouched. |
| Baseline source | Working-tree `chargefront.html`, `src/` identical to HEAD (`git diff --quiet HEAD -- chargefront.html src`). `chargefront.html` SHA-256 `551dff80…01b1ee`. Frozen copy: `_playtest/m43/cp5/baseline-src/chargefront.html`. |
| Pre-existing local change | `_playtest/m43/cp3/b/composition.json` (tracked, modified before CP5; SHA-256 `f7fb4157…6ce9`). Not relevant to CP5; preserved, never edited. |
| Untracked owner material | 2,213 untracked paths (evidence trees `_playtest/m42`, `_playtest/m43`, review zips/webm, `Images/` concept sheets and CP4-K boards, `debug.log`). Preserved. |
| Disk | 61 GB free on C: at start. |
| Planning documents | Copied to the repository root (the established location of every milestone document; there is no `docs/` folder). SHA-256 matches the attachments (execution state lists both hashes). |
| Receipts | `_playtest/m43/cp5/receipts/` (head, status, stash, production hashes, runtime asset references). |

## 2. Verified configuration baseline (C-BASE-03, planning §4)

Every value below was read from the current source, not copied from history.

| Topic | Historical reference | Verified current value | Result |
|---|---|---|---|
| BUL-117 | 22 dmg / 0.095 s, mag 50, reload 1.7 s | `src/combat.js`: dmg 22, cd 0.095, mag 50, reload 1.7, range 153 | Match |
| CRW-8 | 8×13 / 0.68 s, mag 20, 60 m | 8 pellets × 13, cd 0.68, mag 20, range 60, reload 2.05 | Match |
| ARC-9 | hitscan 72 m | kind `arc`, range 72, 3 chains, dmg 42, cd 0.42, mag 32, reload 1.9; heavy-enemy stun 5 % with 3 s resistance (CP4-E-R1) | Match |
| PX-4 | HE, LOS, 110 m | kind `plasma`, range 110, splash 6.5, dmg 74, cd 0.8, mag 15, reload 2.2 | Match |
| Campaign reserves | M1 4/3, M2 4/2, M3 4/2, M4 3/2 | `src/progression.js` `reserves`: identical | Match |
| Endless new run | 6 Commander / 3 each squadmate | README + `additional-refinement` Edge PASS (fresh run grants 6) | Match |
| T transfer | 5 m + LOS | `SQUAD_AMMO_RANGE` = 5.0 inclusive, `hasLOS`; checked before anything is consumed | Match |
| Squad distances | 13 / 22 / 34 m; self-defence ~12 m, attacker 4 s | `SQUAD_DEFS[].combat.preferredRange` 13/22/34 (engagement preference; weapon ranges 42/42/70); `DEFENSE.closeRange` 12, `retaliate` 4 s | Match (semantics: preferred engagement distance, not weapon range) |
| M3 defence | 90 s; no launches in final 5 s | `SAMPLE_DEFENCE_SECONDS = 90`; `m3BayCutoff()` at 85 s | Match |
| M3 doors | `lab_security` / `lab_access` hypotheses | `lab_access` (y 690) = Drone Bay approach, sealed only after the override once every actor is south of it; `lab_security` (y 735) = containment, proximity-synced, open through defence | Verified |
| M3 turrets | ~120 HP, destructible | 120 HP, 14 dmg / 1.1 s, focus 48 m (CP4 closure §4; `cp4h-turrets`) | Match |
| Endless turrets | W10/18/30; 24 / 50+3 / 80+5; max 3 | `ENDLESS_TURRET_WAVES` [10,18,30], `ENDLESS_TURRET_COSTS` 24/0, 50/3, 80/5, `ENDLESS_TURRET_MAX` 3 | Match |
| Scrap drops | Campaign +15 %, Endless −15 % | `scrapTable(…, 1.15)` and `scrapTable(…, .85)`: **relative** multipliers on the chance, applied once | Match (not to be reapplied) |
| DNA milestone | Milestone 50 ↔ 150 banked | `endlessRun.milestone = floor(dnaBanked / 3)`; extraction at `ENDLESS_EXTRACTION_MILESTONE = 50` | Match |
| Extraction | ~7.2 s, pulse after boarding | `beginEndingTransition` duration 7.2; boarding 0.55–2.95 s while the camera blends 0–1.8 s; pulse `ENDING_PULSE_AT = 3.2` | Baseline confirmed; superseded by OA-02 |
| Saves | schema v3 (M3) | `cf_campaign_v1` profile version 4 (+ `.backup`), `cf_endless_v1` boundary version 1 (+ `.backup`), `cf_opts`; validated read with backup fallback; future versions rejected; failed writes return false; no `localStorage.clear` | Verified (v4 is the current accepted schema) |
| Dependencies | Three.js r160, LittleJS | Import map `three@0.160.0` (unpkg), `littlejsengine@1.18.25` (jsDelivr); pinned copies for tests in `_playtest/m43/cp3/e-a/runtime/` | Verified, pinned |

## 3. Baseline test triage (C-BASE-02) and G0

Method: the CP4 closure ledgers define the suite lists (49 Node, 85 Edge, 35 Firefox). Runner `_playtest/m43/cp5/tools/run-suites.mjs`, one suite at a time per browser, fresh `CF_ARTIFACT_DIR` per suite, isolated Playwright profiles (no real saves). Headless Edge 158 (SwiftShader software WebGL) and Playwright Firefox 159 on the owner's Windows 11 machine (16 threads, 15 GB). Edge and Firefox ran concurrently. Suspicious failures re-ran alone (`baseline/edge-rerun/`). Receipts: `_playtest/m43/cp5/baseline/{node,edge,firefox}/summary.tsv` + `logs/`.

| Run | Suites | PASS | FAIL | CP4 closure final |
|---|---:|---:|---:|---|
| Node | 49 | 29 | 20 | 29 / 20 (same suites) |
| Edge | 85 | 62 | 23 | 62 / 23 (4 suites differ, below) |
| Firefox | 35 | 25 | 10 | 24 / 11 (`endless-hud` timing flake now passes) |

Historical aggregate 115/169 is not a defect count: the baseline today is 116/169 with the following classification of every non-pass.

| Suite(s) | Browser | Classification | Evidence |
|---|---|---|---|
| 19 Node source-preservation gates (`cp3ea-state`, `cp3ea2-state`, `squad-navigation-preservation`, `squad-navigation-audio`, `render-performance-preservation`, `squad-formation-preservation`, `squad-support-preservation`, `m43-integrated-preservation`, `cp4er1-preservation`, `cp4er2-state`, `cp4er2-preservation`, `cp4er2r-state`, `cp4er2r-preservation`, `cp4er3-state`, `cp4er3-preservation`, `cp4er3r-state`, `cp4er3r-preservation`, `cp4h-preservation`, `endless-terrain-state`) + `cp2r-state` hashes | Node | OBSOLETE TEST (historical whole-source/boundary pins; later accepted checkpoints edited those regions on purpose) | CP4 closure §6.1; kept as history, not edited |
| `hud-refinement`, `corrective-refinement` (Edge), `squad-navigation-browser`, `squad-support-browser-select`, `facility-e0`, `facility-e-integration`, `sample-containment-r2`, `cp4i-m3`, `cp4f-state`, `cp4er3-upgrades-browser`, `cp4er3-turret-browser`, `cp4er2r-endless-browser`, `cp4er3-celebration-browser`, `campaign-tactics` | both | OBSOLETE TEST (expectations superseded by accepted CP4-E-R3-R, F-R3/F-R5, I/J/K, M-R1–M-R3) | CP4 closure §6.3; same failing assertions today |
| `universal-abilities` | Firefox | OBSOLETE TEST: simultaneous duplicate Medic Pulse; CP4-M-R3 refuses a pulse that helps no one, at no cost and no cooldown | line 82; closure §6.3 |
| `universal-abilities` | Edge | ENVIRONMENT LIMITATION: 30 s `page.goto` timeout loading CDN dependencies over `file://` | log; re-run in candidate set |
| `endless-advancement` | both | OBSOLETE TEST: fixture forces `Math.random`, but Endless spawn focus uses the seeded `endlessRandom()` (CP4 replayability); `focus` resolves to the Commander | `chargefront.html` ~5102 |
| `corrective-refinement`, `additional-refinement` | Firefox | ENVIRONMENT LIMITATION: Firefox computed-font check for Glitch Slap | closure §6.4 |
| `cp4er3r-upgrades-browser` | Firefox | FLAKY TEST (Firefox only, inherited): turret damage 119 vs whole multiple of 19.6 (extra damage source in the window); passes in Edge | closure ledger |
| `combat-squad` | Edge | FLAKY TEST (held-key timing) + UNCLASSIFIED restart wait, inherited (fails at HEAD in closure) | closure §6.3 |
| `combat-vfx-refinement` | Edge | UNCLASSIFIED, inherited (roof impact z 3.9; fails identically at the committed RC) | closure §7 |
| `cp4er1-drone-browser` | Edge | UNCLASSIFIED, inherited (drone motion ratio 0.60 vs 0.75; recorded since CP4-G) | closure §6.3 |
| `facility-e2` | Edge | FLAKY TEST (load-sensitive `geometriesCreated`) | closure §6.4 |
| `facility-playthrough` | Edge | OBSOLETE TEST fixture interaction, root cause traced in CP5: the "traversal" window now contains squad combat against the four idle M3 drones (CP4-F) and an autonomous Target Designator; the 2 meshes / 1 program link are the ability-VFX pool's first use (`afxAcquire`) and impact sparks, not facility objects | `_playtest/m43/cp5/wp6/m3-first-use-1/first-use.json` |
| `cp4er1-browser` | Edge | FLAKY TEST: ARC slow-attack timing failed under parallel load; passes alone | `baseline/edge-rerun/` |
| `cp4j-endings` | Edge | OBSOLETE TEST → updated in CP5 per R09-D27-R1 (post-boarding pulse replaced); baseline now fails only the new OA-02 assertions | `oa02/cp4j-baseline/` |
| `cp4er1-relay-pressure` | Edge | **CONFIRMED DEFECT** (P2): squadmates overlap during relay defence. Baseline: 1 pass (main run) then 3 alone-runs failed (closest pair 0.53 m, 0.95 m; third run: KADE 18.5 m off sector). Diagnostic (14 runs): every sub-metre sample is an evasion sidestep landing on or passing through a squadmate holding its sector | `baseline/edge-rerun/`, `wp2/relay-crowding-baseline*/` |
| `audio-unlock` | Edge | PASS today (closure ENVIRONMENT failure did not recur) | — |

Confirmed defects at baseline: **1** (relay crowding). No P0/P1.

**G0 verdict: TECHNICALLY PASSED.** Baseline identity is exact (HEAD = CP4 closure, production = HEAD), no protected file overlaps the work, every non-pass is classified, configuration matches the accepted baseline, and the planned production scope is bounded: OA-02 (mandatory), the relay-crowding fix (confirmed defect), plus anything later evidence proves. Hardware performance and listening remain pending for the owner (no device access). No production file was changed before this verdict; the OA-02 work was staged in `_playtest/m43/cp5/candidate/` while the baseline ran.

## 4. OA-01 audio deferral audit (C-OWNER-01, C-WI-03, C-AU-01)

| Cue | File(s) | Binding | Trigger (verified in source) | Rights | Disposition |
|---|---|---|---|---|---|
| Runner / Tunneller arming | `RunnerArm_0-2.wav`, `TunnellerArm_0-1.wav` | `runnerArm`, `tunnelerArm` | Once at fuse start (`armBeep === 0`, `chargefront.html` ~7818); length matches fuse | Owner-supplied "hand-authored"; Credits `TODO(owner)` source line | Bound (pre-CP5); PENDING VERIFICATION |
| Give Cartridge | `CartridgeGive_0-2.wav` | `sfx.command` → `cartridgeGive` | Only after range/LOS/capacity validation consumed the cartridge (`giveSquadAmmo`); failures play `accessDeny` | Same | Bound; PENDING VERIFICATION |
| Throw Homing Grenade | `GrenadeThrow.wav` | `grenadeThrow` | After `player.grenades--` at actual release; empty/cooldown plays no throw cue | Same | Bound; PENDING VERIFICATION |
| Shield Hit (new) | none present | existing `armorHit` (`UnitArmorHit.wav`, Soundly) retained | — | — | DEFERRED BY OWNER — nothing imported |
| Ground Item Pickup (new) | none present | existing `pickup` (`PickupSoft.wav`, generated CP4-F-R1) retained | — | — | DEFERRED BY OWNER — nothing imported |

Technical check of the three candidate sets (`_playtest/m43/cp5/receipts/`): 48 kHz 16-bit stereo, no clipped samples, peaks −9.3 to −0.04 dBFS, ffmpeg (`Lavf59.27.100`) container with no source metadata. Quality judgement and rights confirmation are owner items.

## 5. Production changes (all in `chargefront.html`; `src/` unchanged)

| # | Change | Requirement | Classification | Lines (approx.) |
|---|---|---|---|---|
| 1 | Extraction storyboard: `ENDING_TIMING`, `endingSchedule()`, `endingBoardProgress()`; camera blend 2.0 s; boarders staged on the camera side of the hull and walking in one after another (stagger 0.5 s, walk 2.8 s); lift-off = last boarder aboard + 0.4 s (min 3.0 s); flight, gear retraction and camera rise keyed to lift-off; emergency pulse at 2.45 s (`ENDING_PULSE_AT`); caption switch keyed to lift-off / pulse; `endingInfo()` debug hook exposes `lift`, `boardEnd`, `pulseTime`, `suppressedCount` | OA-02 / C-OWNER-02, C-VP-03, C-AU-04, C-UI-03 | Mandatory owner change | `beginEndingTransition`, `renderEndingTransition`, `drawEndingTransition` (~13837–14090), debug hook ~15690 |
| 2 | Squad evasion never lands on or passes within 1.4 m of a squadmate (or another squadmate's evasion target); an in-flight sidestep closing on a squadmate within 1.2 m ends early | C-SQ-02, C-CAM-02 | Confirmed defect fix (relay crowding), Level 1 local | `updateEvasion` (~9430–9460) |
| 3 | Separation steering: a squadmate directly ahead is passed on the right, so head-on crossings slide past instead of squeezing through | C-SQ-02 | Same defect (residual head-on case), Level 1 local | `moveToward` separation loop (~9365) |
| 4 | `Acid` and `EnemyShot` dispose their per-instance sphere/torus geometries in `removeSelf` (the material was already disposed) | C-PF-05, C-VP-02 lifecycle | Confirmed resource leak (P2), Level 0 | ~8310, ~8366, ~8451, ~8490 |

Unchanged on purpose: gameplay values, pulse effect (all live hostiles stunned for the rest of the cinematic, SFX `sampleOnline`, ring VFX), survivor eligibility (`!downed && !dead && hp > 0`), Commander boarding only on success, outcome payload and saves (captured in `enterResultScreen` / committed at boarding acceptance before the cinematic), skip (Space/Enter after 0.8 s), Esc pause, HUD hide, crossfade length.

Test and tooling changes (no production effect): `tests/helpers/cp4d-session.mjs` (`CF_SOURCE_HTML` staging override), `tests/cp4j-endings.mjs` (R09-D27-R1 update + OA-02 ordering checks), `_playtest/m43/cp5/tools/*` (runner, manifests, evidence and diagnostic scripts).

## 6. WP2 / WP3 — Campaign and Endless (G1)

**Approach:** validate before editing. Every Campaign and Endless system covered by the existing suites passed at baseline and again on the candidate, so no balancing change was made. No evidence (test, diagnostic or soak) showed a pressure, economy or progression defect, and the plan forbids blind rebalancing. Owner playfeel remains the pending judgement (OMV-01–04).

| Requirement | Evidence | Disposition |
|---|---|---|
| C-CAM-01 continuous M1→M4, Mission Select isolation, carry-over | `campaign-economy`, `m2-progression`, `facility-regression`, `cp4fr5-entry-paths`, `results-flow`, `cp4h-results-flow`, Node `progression-state` (PASS) | VERIFIED — NO CHANGE REQUIRED |
| C-CAM-02 relay defence sectors, no crowding | `cp4er1-browser` PASS; crowding defect fixed (changes 2–3): closest pair ≥ 1.14 m in 12/12 diagnostic runs vs sub-metre in 3/10 (baseline, same load) | IMPLEMENTED & VERIFIED (residual P3: slow sector arrival from the stress fixture's 27 m start under continuous fire; final distance > 12 m in 3/12 runs vs 6/10 baseline) |
| C-CAM-03 M3 90 s / 85 s cutoff, bays outside containment, doors, turrets, squad behind turret line, turret loss | `sample-lockdown-live` (unaccelerated 90 s), `cp4j-m3`, `cp4fr5-defence`, `cp4h-defence`, `cp4h-turrets`, `cp4fr3-sectors-vfx`, `cp4mr4-defense`, `cp4fr1-m3-hud` (PASS, baseline and candidate); door IDs verified in source (§2) | VERIFIED — NO CHANGE REQUIRED |
| C-CAM-04 M3→M4 handoff, Harvester gate, roar | `cp4j-m3`, `cp4h-endings-matrix` (M4 boarding gate), Node `cp3ea4-state` (roar trigger) and `cp4er2-endless-browser` / `cp4mr6-sfx` (roar playback) PASS; M3→M4 frame window in §8 | VERIFIED — NO CHANGE REQUIRED |
| C-CAM-05 enemy rules (arming, Brute melee, evasion, drone burst, ARC stun/slow) | `runner-kamikaze`, `screecher-wings`, `enemy-cover`, `tactical-ai`, `cp4g-creature-models`, `cp4er1-browser` (ARC slow; passes alone) | VERIFIED — NO CHANGE REQUIRED |
| C-SQ-01 command ownership, self-defence, T transfer | `squad-formation-browser`, `cp4mr4-defense`, `squad-support-browser` (fire/ammo/support), Node `cp4mr4-threat`, `squad-support-state` | VERIFIED — NO CHANGE REQUIRED |
| C-SQ-02 movement, formation, no teleport, LOS | as above + changes 2–3; `facility-playthrough` squad FOLLOW through the hall | IMPLEMENTED & VERIFIED |
| C-EH-01/02 Endless arenas, mutators W6, roster, relay | `endless-terrain`, `endless-hud`, `cp4er1-browser`, `cp4er2-endless-browser`, `cp4h-endings-matrix` (three arenas parked ship), Node `endless-director-state`, `endless-replayability-state`, `endless-terrain-state` (source pin only) | VERIFIED — NO CHANGE REQUIRED |
| C-EH-03 DNA milestone 50 ↔ 150, continue after goal, imperfect outcome | `cp4er3-esg-browser`, `cp4er3r-gates-browser`, `cp4h-endings-matrix`, Node `cp4h-ending-state` | VERIFIED — NO CHANGE REQUIRED |
| C-EC-01/02 supply, drops (relative, once), turrets 10/18/30, upgrades | Node `cp4h-economy`, `cp4h-economy-ledger`, `cp4er3r-economy`, `endless-economy-state`; `cp4er3r-turret-browser`, `cp4er3r-upgrades-browser` (Edge), `cp4er3r-ammo-browser` | VERIFIED — NO CHANGE REQUIRED |
| C-EC-03 atomic transactions, persistence | `cp4er3r-gates-browser`, `results-flow`, `runtime-stability`, transfer refusals verified in source (validation before any change) | VERIFIED — NO CHANGE REQUIRED |

**G1 verdict: TECHNICALLY PASSED — OWNER VERIFICATION PENDING** (balance and playfeel: OMV-01–04).

## 7. WP4 / WP5 — Player experience, presentation, owner cinematic (G2)

### OA-02 evidence (C-OWNER-02, C-VP-03)

Tool `_playtest/m43/cp5/tools/oa02-keyframes.mjs` pauses the cinematic at fixed times for keyframes and records every frame's state. Evidence `_playtest/m43/cp5/oa02/before/` (baseline) and `after-v2/` (candidate; `after-v1/` shows the first candidate before the camera-side staging fix). The "PAUSED — ESC TO RESUME" caption in the keyframes is the capture tool freezing the timeline.

| Case | Build | Camera settled | First boarder moves | Aboard | Pulse | Lift-off | Gear | Crossfade | Total |
|---|---|---|---|---|---|---|---|---|---|
| Campaign, 3 + Commander | before | 1.76 s | 0.55 s | 2.56–3.03 | — | 3.57 | 3.87 | 6.06 | 7.20 |
| | after | 1.96 | 2.15 | 4.84 / 5.34 / 5.84 / 6.34 | — | 6.88 | 7.19 | 9.71 | 10.85 |
| Endless, 2 + Commander | before | 1.77 | 0.55 | 2.58–2.87 | — | 3.57 | 3.88 | 6.06 | 7.20 |
| | after | 1.96 | 2.15 | 4.84 / 5.34 / 5.86 | — | 6.38 | 6.69 | 9.22 | 10.35 |
| Emergency, 3 survivors | before | 1.77 | 0.55 | 2.58–2.87 | 3.20 (after all aboard) | 3.58 | 3.88 | 6.06 | 7.20 |
| | after | 1.96 | 2.15 | 4.85 / 5.36 / 5.84 | 2.46 (none aboard), ×1 | 6.38 | 6.68 | 9.22 | 10.35 |
| Emergency, 1 survivor | before | 1.76 | 0.55 | 2.56 | 3.20 | 3.58 | 3.88 | 6.06 | 7.20 |
| | after | 1.98 | 2.15 | 4.85 | 2.46, ×1 | 5.38 | 5.69 | 8.21 | 9.35 |
| Emergency, 0 survivors | before | 1.76 | — | — | 3.21 | 3.57 | 3.89 | 6.07 | 7.20 |
| | after | 1.96 | — | — | 2.46, ×1 | 3.04 | 3.34 | 5.87 | 7.00 |

All cases: HUD hidden every frame; normal extractions emit zero pulse cues; emergency exactly one. `cp4j-endings` (updated) PASS in Edge and Firefox; `cp4h-endings-matrix` (Campaign, Campaign failure, Endless × 3 arenas, emergency, active-wave emergency, emergency wipe, Endless failure) PASS in Edge and **Firefox (first Firefox run of this suite)**; skip + retry path (`cp4h-endings --skip --retry`) PASS; Node `cp4h-ending-state` (32 terminal combinations) PASS. Cinematic frame pacing (Edge software rendering, from `cp4j` frame records): interval medians 17.7–18.2 ms after vs 17.7–21.6 ms before, p95 within ±4 ms per path.

Not claimed: visual quality and audio alignment as perceived. Those are OMV-07 owner checks.

| Requirement | Evidence | Disposition |
|---|---|---|
| C-OWNER-02 / C-VP-03 / C-AU-04 / C-UI-03 | above | IMPLEMENTED & VERIFIED (technical); owner timing / composition / listening pending |
| C-OWNER-01 deferred SFX | §4: no Shield Hit / Ground Pickup files imported; existing feedback retained | DEFERRED BY OWNER (protected) |
| C-WI-01 weapons, reload, switch | `cp4mr1-weapons`, `cp4mr2-weapons`, `cp4mr3-firing`, `cp4mr3-wrist`, `route-reload-refinement`, `route-hitscan-correction`, `arc-presentation` (Edge), weapons suites also Firefox | VERIFIED — NO CHANGE REQUIRED |
| C-WI-02/03 give cartridge, pickup, grenade, cue on authoritative event | source audit (§4); `squad-support-browser` ammo/support, `cp4mr6-sfx` (Edge, Firefox), Node `cp4-authored-sfx` | VERIFIED — NO CHANGE REQUIRED (candidate cue rights PENDING VERIFICATION) |
| C-IR-01 life states | `objective-hud-flow`, `squad-support-browser`, `cp4mr3-medic`, `endless-unlock` | VERIFIED — NO CHANGE REQUIRED |
| C-IR-02/03 outcome classification, terminal once, emergency eligibility, zero survivors | `cp4h-endings-matrix`, `cp4j-endings` (terminal mutation isolation, payload identity, retry), Node `cp4h-ending-state` | VERIFIED — NO CHANGE REQUIRED (timing changed only in presentation) |
| C-SP-01–04 persistence domains, continue/select/retry, Endless wave restore, corrupt/future/backup | `results-flow`, `cp4h-results-flow`, `runtime-stability`, `sprint-recovery`, `endless-unlock` (Edge + Firefox); source audit (validation, `.backup`, future version rejected, no global clear) | VERIFIED — NO CHANGE REQUIRED |
| C-UI-01/02 HUD, controls, menus | `hud-navigation`, `objective-hud-flow`, `endless-hud`, `cp4h-controls`, `cp4mr1-ui`, `cp4mr2-ui`, `cp4fr3-upgrade-ui`, `intro-smoke`, `cp4mr5-changes` | VERIFIED — NO CHANGE REQUIRED; debug-hotkey isolation = owner decision D-2 |
| C-AU-01–03 mix, spatial, crackle | Audio suites PASS (Edge + Firefox); voice-policy counters behave as designed. No system audio capture or listening was possible headless, so the crackle root cause is **NOT VERIFIED** | NOT VERIFIED (owner listening OMV-07/08) |
| C-VP-01/02 models, enemies, VFX lifecycle | `cp4g-creature-models`, `cp4mr1-weapons`, `screecher-wings`; VFX geometry leak fixed (change 4) | IMPLEMENTED & VERIFIED (leak); visuals otherwise unchanged |

**G2 verdict: TECHNICALLY PASSED — OWNER VERIFICATION PENDING** (OMV-05/06/07 and listening).

## 8. WP6 — Performance, resources and compatibility (G3)

**Environment and limits.** Headless Microsoft Edge 158 with SwiftShader software WebGL and Playwright Firefox 159 on the owner's Windows 11 machine (16 threads, 15 GB), viewport 1280×720. CPU-only rendering: these figures measure the code paths and compare builds, **not** the owner's Ryzen 7 5700U / Radeon GPU experience. No GPU timing, no hardware audio. Chrome (installed, Tier 2) smoke: see §8.4. Evidence `_playtest/m43/cp5/wp6/`.

### 8.1 Matched render benchmark (`tests/cp4l-render.mjs --hud`, fixed seed/camera, 30 s live)

Five alternating pairs (orders b/c, b/c, c/b, b/c, c/b). Fixed-view windows identical in both builds: 343 draw calls, 280,250 triangles, frame-interval medians 16.7–17.9 ms in matched pairs. Live window (natural combat, not deterministic after setup):

| Pair | Baseline median / p95 interval | Candidate median / p95 | Δ median |
|---|---|---|---|
| 1 | 20.1 / 27.0 ms | 20.4 / 28.2 | +1.5 % |
| 2 | 19.2 / 28.5 | 20.2 / 29.8 | +5.2 % |
| 3 | 19.3 / 26.9 | 20.2 / 29.3 | +4.7 % |
| 4 | 18.5 / 24.9 | 18.6 / 24.1 | +0.5 % |
| 5 | 19.6 / 26.5 | 17.7 / 23.8 | −9.7 % |

Mean Δ ≈ +0.4 %; both builds speed up in later runs (machine-state drift). No repeatable regression; the fixed-view equality confirms the render workload is unchanged. Historical CP4 closure reference (same benchmark): fixed medians 17.7–17.8 ms, 343 calls.

### 8.2 Extraction cinematic, M3→M4 handoff, startup

| Measurement | Baseline | Candidate | Note |
|---|---|---|---|
| Cinematic frame interval (median, 4 paths) | 17.7–21.6 ms | 17.7–18.2 ms | longer cinematic (7.2 → up to 10.85 s) adds no pacing cost; ~170 ms first-frame hitch at the Campaign cut exists in both |
| M3→M4 handoff render ms per frame (median / p95 / max) | 6.4–6.5 / 9.0–9.4 / 12.0–26.9 | 6.0–6.6 / 8.5–9.3 / 11.0–13.7 | `cp4j-handoff` PASS both (offscreen-render checks included); instrumented handoff functions 15–19.5 ms total over the window, both builds |
| Cold start: page ready / first 60 frames | 2.80–2.98 s / 3.95–4.12 s | 2.83–2.93 s / 3.88–3.98 s | 3 runs each |
| Endless start (synchronous arena build) | 10.36–10.40 s | 10.37–10.40 s | pre-existing, software-rendered; owner hardware timing requested (OMV-08) |

### 8.3 Resource lifecycle and soak

- **Projectile geometry leak (confirmed, fixed).** Baseline: during a sustained 12-hostile fight, undisposed geometries grew from 47 to 338 in 90 s (renderer count 257 → 317), almost all `EnemyShot` and `Acid` spheres, and they survive Restart Run within a page session. Candidate: renderer count plateaus at ~244 with 69 live geometries (enemy rigs and in-flight projectiles). `_playtest/m43/cp5/wp6/geometry-growth-{baseline,candidate}/`.
- **Edge soak, 30 min natural Endless + 10 lifecycle operations (candidate).** Geometries 440 flat from minute 6 to minute 30 with hostiles alive; heap 50–74 MB with no trend; frame p95 17 ms; 0 page errors. Restart Run cycles return to 215–219 geometries / 28 programs (enemy-template caches persist by design after the first restart). Menu → Continue includes the page reload and arena build (worst frame 0.7–7.4 s). Limitation: the invulnerable test Commander does not shoot, so once the squad was downed the run stayed in wave 5 with 7 hostiles, giving sustained combat but not late-wave escalation; 12-hostile pressure is covered by the geometry diagnostic. `soak-edge-30/`.
- **Firefox soak, 10 min + 6 cycles (candidate, before the leak fix).** Showed the same geometry growth that led to the fix; frame pacing stable (software rendering ~30 fps median); restart/reload cycles stable; 0 page errors. `soak-firefox/`.
- **First-use shader link** on the first ability VFX of a session (`afxAcquire` pool creation). P3, owner hardware check (OMV-08.2); no prewarming added.

### 8.4 Compatibility

Edge and Firefox: full applicable regression on the final candidate (§10). Pointer lock, focus, storage, audio unlock and WebGL lifecycle are covered by `runtime-stability`, `sprint-recovery`, `results-flow`, `audio-unlock`, `hud-navigation` (both browsers). WebGL context loss was not exercised (no reliable headless trigger), so it is NOT VERIFIED.

**G3 verdict: TECHNICALLY PASSED — OWNER VERIFICATION PENDING.** No unresolved severe regression; one confirmed leak found and fixed; matched comparisons within noise. Real-GPU frame pacing, listening and long-session feel on the reference laptop are **not verified** and must come from OMV-08.

## 9. Asset provenance and release readiness (R15)

Detailed per-file records stay in `PRE-RELEASE-LICENSING-CHECKLIST.md` (CP4). CP5 adds the status vocabulary, verifies what ships, and adds new findings. Nothing was purchased, generated, downloaded or replaced.

| Group | Ships at runtime | CP5 status | Note |
|---|---|---|---|
| Three.js r160, LittleJS 1.18.25 | CDN (unpkg, jsDelivr), pinned versions | CLEARED WITH CONDITIONS | MIT; Credits names both; the notices must accompany a distributed package (CP6) |
| Game code, procedural models, generated SFX (`tools/generate-sfx.mjs`) | yes | CLEARED (project-original, as recorded) | AI-assisted development disclosure is an owner/platform decision |
| Music: 3 CC0 tracks | yes | CLEARED WITH CONDITIONS | keep licence receipt + visible credit |
| Music: `corrupt_data_stream.mp3` | yes | **RESTRICTED / PENDING VERIFICATION** | no licence stated (checklist §2) |
| Font `Glitch Slap.otf` | yes (menus, HUD) | **RESTRICTED** for commercial release | personal-use listing only |
| Soundly SFX (48 files + originals) | yes | PENDING VERIFICATION | no per-file licence records |
| 10 SFX with no source record | yes | PENDING VERIFICATION | checklist §5 |
| Owner hand-authored cues (Arming ×5, Give ×3, Throw ×1) | yes | PENDING VERIFICATION | Credits `TODO(owner)`; ffmpeg-converted, no source metadata. If any came from ElevenLabs, the generation date/plan/terms must be recorded by the owner (cannot be verified from the checkout) |
| Embedded terrain texture (data URI), `Images/menu_bg.svg` | yes | PENDING VERIFICATION | no creator record |
| HUD icons (game-icons.net, CC BY 3.0) | yes | CLEARED WITH CONDITIONS | visible attribution required |
| Weapon concept sheets, CP4-K boards, `screenshots/`, covers | **not loaded at runtime** | DEVELOPMENT ONLY (concepts); PENDING (cover art) | exclude from package |
| Deferred Shield Hit / Ground Pickup | not present | OWNER DEFERRED | — |

Security/hygiene scan of shipped source (`chargefront.html`, `src/`): no credentials, tokens, private paths or account identifiers; runtime network use limited to the two pinned CDNs; credit links only otherwise; no analytics. Test hooks exist behind query parameters (`perfDiagnostics=1`, `endlessFixture=1`, labelled browser-test-only) and the developer hotkeys are active in every build (decision D-2).

**Release readiness: HOLD** for a public or commercial release, on rights grounds (Glitch Slap font, `corrupt_data_stream.mp3`, unrecorded SFX and image sources, owner cue source lines). These are owner actions; an owner playtest cannot waive them. Technical packaging, by contrast, is straightforward (single HTML + `src/` + `SFX/` + `Music/` + `Images/` icons + font). Local release manifest: the CP4 inventory (`_playtest/m43/cp4/closure/inventory/proposed-include.txt`) remains the reference list. CP6 must regenerate it from the final tree and apply the exclusions.

## 10. WP7 — Final regression on the exact final candidate

Candidate `chargefront.html` SHA-256 `afc4fc49ab79cceb478ed97350591d402c65c2204878a6977cc5d5955bdfb13b` (patch vs HEAD: `_playtest/m43/cp5/final/chargefront.patch`, SHA-256 `ed3ad669…6844`; `src/` unchanged). Same manifests as the baseline. Receipts `_playtest/m43/cp5/final/`.

| Run | Suites | PASS | FAIL | Baseline |
|---|---:|---:|---:|---|
| Node | 49 | 29 | 20 | 29 / 20, identical suite by suite |
| Edge (full run, concurrent with Firefox/Chrome checks) | 85 | 59 | 26 | 62 / 23 |
| Firefox (full run, concurrent with Edge) | 35 | 22 | 13 | 25 / 10 |
| Chrome 158.0.8127.108 smoke (Tier 2) | 4 | 4 | 0 | — (`cp4j-endings`, `results-flow`, `endless-unlock`, `tactical-ai`) |

Every difference from the baseline was re-run alone (single browser, quiet machine), and where it still failed the **baseline build was re-run under the same conditions** from a scratch tree (`_playtest/m43/cp5/final/*-quiet*`, `edge-cp3ea-*`):

| Suite | Final | Re-run alone (candidate) | Baseline, same conditions | Classification |
|---|---|---|---|---|
| `cp4j-endings` (Edge) | PASS (was FAIL at baseline after the R09-D27-R1 update) | — | fails only the new OA-02 assertions | IMPLEMENTED & VERIFIED |
| `facility-e2`, `cp4er1-browser` (Edge) | PASS (were FLAKY fails at baseline) | — | — | FLAKY TEST (unchanged) |
| `route-hitscan-correction`, `arc-presentation` (Edge) | FAIL (headless audio-device console error) | PASS | — | FLAKY TEST under parallel load |
| `endless-hud` (Firefox) | FAIL | PASS, PASS | — | FLAKY TEST (as at the CP4 closure) |
| `audio-unlock`, `endless-hud` (Edge) | FAIL | FAIL (same assertion) | FAIL, same line / same "AudioContext encountered an error from the audio device" | ENVIRONMENT LIMITATION (headless audio device degraded during the session; CP4 closure §6.4 saw the same) |
| `cp3ea-audio` (Edge) | FAIL | FAIL at line 32 (recorded audio < 5 s), 3 runs | FAIL at line 32 in 2 of 3 runs (the other run failed at line 36), alternating runs | ENVIRONMENT LIMITATION |
| `cp3ea-audio`, `intro-smoke` (Firefox) | FAIL | FAIL, FAIL | FAIL at the same lines (36: fallback voice still active; 22: prewarm indicator wait) | ENVIRONMENT LIMITATION |
| `cp4er1-relay-pressure` (Edge) | FAIL: closest pair 4.0 m (crowding assertion passes); KADE 14.2 m from sector at 14 s | — | baseline fails both assertions intermittently | CP5-04 residual (P3) |
| all other non-passes | same suites and assertions as the baseline (§3) | — | — | unchanged classification |

**Result: no failure is attributable to the CP5 changes.** The remaining non-passes are the classified historical ones (§3), environment-limited audio suites that now also fail on the unmodified baseline, load flakes that pass alone, and the documented P3 relay-arrival residual. Audio-related automated evidence from the start of the session (baseline Edge/Firefox audio suites PASS) plus the focused candidate audio runs remain the valid audio regression evidence; owner listening is still required.

Git state at the end (`git status --porcelain`, tracked): `M chargefront.html`, `M tests/cp4j-endings.mjs`, `M tests/helpers/cp4d-session.mjs`, `M README.md`, and the pre-existing `M _playtest/m43/cp3/b/composition.json` (untouched). New untracked CP5 files: the four `MILESTONE-4.3-CP5-*.md` documents (planning, implementation prompt, execution state, owner guide) plus this report, and `_playtest/m43/cp5/`. No commit, push, merge, tag, stash or checkout was performed. The stash is unchanged.

## 11. Master traceability (REG-01 to REG-12)

One row per consolidated cluster. Original rule IDs from R01–R16 are mapped by cluster (planning Appendix A/B); exact early review wording (R01–R04, R08-D01–D38) and individual SQ/EH/EC/WI assertion mappings are not in the checkout and are not reconstructed.

| Suite | Consolidated IDs (original groups) | Evidence (final candidate unless noted) | Automated | Manual | Disposition |
|---|---|---|---|---|---|
| REG-01 Foundation | C-BASE-01–05, C-GOV-01/02 (R01, R02) | §1–3; receipts; protected files untouched; no Git operations | PASS | — | VERIFIED |
| REG-02 Campaign | C-CAM-01–04 (R03, SP-01–16) | §6 suites; `sample-lockdown-live`; `cp4j-m3`; handoff probe | PASS | OMV-01/02 pending | VERIFIED — NO CHANGE REQUIRED |
| REG-03 Combat & AI | C-CAM-05, C-SQ-01/02, C-WI-01 (R04, R05, SQ-01–25, WI) | weapon suites (both browsers), `tactical-ai`, `cp4mr4-defense`, squad suites; relay crowding fix | PASS (relay stress P3 residual) | OMV-05 pending | IMPLEMENTED & VERIFIED (C-SQ-02); rest VERIFIED |
| REG-04 Endless | C-EH-01–03 (R06, EH-01–30) | endless suites, endings matrix (3 arenas), soak | PASS | OMV-03/04 pending | VERIFIED — NO CHANGE REQUIRED |
| REG-05 Economy | C-EC-01–03 (R07, EC-01–33) | Node economy suites, turret/upgrade/gates suites | PASS | OMV-03/04 pending | VERIFIED — NO CHANGE REQUIRED |
| REG-06 Survival & Extraction | C-IR-01–03, C-OWNER-02, C-VP-03 (R09, IR-01–32; IR-21 updated) | §7 OA-02 table; `cp4j-endings`, `cp4h-endings-matrix` (Edge + Firefox), skip/retry, Node ending state | PASS | OMV-07 pending | IMPLEMENTED & VERIFIED (cinematic); outcomes VERIFIED |
| REG-07 Persistence | C-SP-01–04 (R10, SP-01–38) | results/runtime/sprint/unlock suites (both browsers); source audit | PASS | OMV-06 pending | VERIFIED — NO CHANGE REQUIRED |
| REG-08 UI & Input | C-UI-01–03 (R11, UI-01–32) | HUD/menu/controls suites; cinematic HUD hidden every frame | PASS (obsolete layout pins documented) | OMV-05/08 pending | VERIFIED; debug isolation → D-2 |
| REG-09 Audio | C-AU-01–04, C-OWNER-01 (R12, AU-01–32) | audio suites (both browsers); OA-01 audit; pulse cue once / zero | PASS | OMV-07/08 listening pending | VERIFIED (events); crackle NOT VERIFIED |
| REG-10 Visual | C-VP-01–04 (R13, VP-01–36) | keyframes before/after; model suites; VFX leak fix | PASS | OMV-05/07 pending | IMPLEMENTED & VERIFIED (cinematic, leak) |
| REG-11 Technical | C-PF-01–07 (R14, PF-01–40) | §8 | PASS (software rendering) | OMV-08 pending | TECHNICALLY PASSED; hardware NOT VERIFIED; context loss NOT VERIFIED |
| REG-12 Readiness | C-AR-01–05 (R15, AR-01–32) | §9 | — | owner rights actions | **HOLD** (rights) |

## 12. Issue register and severity

| ID | Finding | Severity | Status |
|---|---|---|---|
| CP5-01 | Squadmates overlap during relay defence (evasion lands on / passes through a squadmate; head-on crossings) | P2 | Fixed (changes 2–3), verified |
| CP5-02 | `EnemyShot` / `Acid` geometries never disposed: GPU buffers accumulate during and across Endless sessions | P2 | Fixed (change 4), verified |
| CP5-03 | Extraction cut lands mid-boarding; pulse after boarding (owner amendment) | Mandatory | Implemented (change 1), verified; owner timing pending |
| CP5-04 | Slow return to relay sectors from a distant start under continuous fire (stress fixture) | P3 | Documented; better than baseline; no evasion retune |
| CP5-05 | First ability-VFX use links one shader program (first-use hitch) | P3 | Documented; owner hardware check |
| CP5-06 | Endless start blocks ~10.4 s in software rendering (both builds) | P3 (unmeasured on hardware) | Owner hardware timing requested |
| CP5-07 | Developer hotkeys (Backquote teleport, F8, Alt-combos) active in every build | P2 release hygiene | Owner decision D-2 (deferred by owner in CP4) |
| CP5-08 | Asset rights gaps (font, one music track, SFX/image records, owner cue source lines) | Release blocker | Owner decision D-3; readiness HOLD |
| Inherited | `combat-vfx-refinement` roof impact z, `cp4er1-drone-browser` motion ratio, `combat-squad` restart wait | Unclassified, inherited from the committed RC | Unchanged since CP4; not CP5 regressions |

No P0 and no P1 open.

## 13. Decisions for the owner (batched)

- **D-1 Extraction trial timing.** Accept the trial (camera 2.0 s, pulse 2.45 s, boarders 2.8 s each, 0.5 s apart, lift 0.4 s after the last boarder, 4 s ascent; totals 7.0–10.85 s) or give new values after OMV-07. All values sit in one constant block (`ENDING_TIMING`).
- **D-2 Developer hotkeys and test query parameters.** You deferred hotkey changes at the CP4 closure; CP5 R11/R15 ask that debug tools cannot fire accidentally. Options: (a) keep as is for CP5 and gate behind a URL flag in CP6 (recommended; OMV-04 relies on the Alt keys), (b) gate now, (c) keep permanently.
- **D-3 Rights actions before any public release.** Glitch Slap commercial licence or replacement; `corrupt_data_stream.mp3` licence or removal; source/licence lines for the Soundly files, the ten unrecorded SFX, the embedded terrain texture and `menu_bg.svg`; a Credits source line for your hand-authored cues (and, if any came from ElevenLabs, the generation date, plan and terms).
- **D-4 Candidate cue quality.** Rate the Arming, Give Cartridge and Throw cues (OMV-05.8). The Shield Hit / Ground Pickup deferral stays unless you lift it.
- **D-5 Inherited unclassified suites.** Accept them as historical or ask for a follow-up investigation in CP6 (outside gameplay freeze only if they reveal a release blocker).

## 14. CP6 handoff

1. Owner G4 manual pass with `MILESTONE-4.3-CP5-OWNER-VERIFICATION-GUIDE.md`; batch feedback; any fixes in one consolidated round with affected retests.
2. Resolve D-2 and D-3; re-run the provenance table; produce the final release manifest from the final tree (exclude tests, `_playtest/`, planning docs, concept sheets, deferred/unused audio, `(deprecated)` SFX, evidence zips).
3. Include MIT notices for Three.js and LittleJS and CC BY attribution for the icons in the distributed package.
4. Verify hosting origin, iframe, pointer lock, storage and autoplay on the real host; versioning and release notes; keep the original jam submission untouched.
5. Proposed Git closure scope (not performed): `chargefront.html`, `tests/cp4j-endings.mjs`, `tests/helpers/cp4d-session.mjs`, `MILESTONE-4.3-CP5*.md`, `_playtest/m43/cp5/tools/` (+ lightweight receipts). Exclude CP5 screenshots/videos/large logs as with CP4. `_playtest/m43/cp3/b/composition.json` is a pre-existing owner change and should not be swept into the CP5 commit without a decision.

