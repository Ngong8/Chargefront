# Charge Front · Milestone 4.3 CP4 Final Regression and Closure

7 December 2026 · branch `milestone-4.3` · HEAD `314d45a1785bb1501e1199c24a94bb1e95a4cf43` · closure of CP4-B through CP4-M-R6

**Verdict: READY WITH DOCUMENTED NON-BLOCKING LIMITATIONS.** No confirmed functional defect was found. Two findings stay unresolved and are listed in section 7 for the owner's review. The commit is not made. Nothing is staged, committed, pushed, merged or deleted, and CP5 is not started. The licensing gaps in section 10 do not block this closure commit. They block a commercial or public release.

## 1. Owner acceptance and scope

On 6 December 2026 the owner finished manual playtesting and accepted the current CP4-M-R6 build, including every CP4 refinement from CP4-B through CP4-M-R6. The CP4 refinement phase is closed. This pass made no gameplay, visual, audio or balance change, and it did not start CP4-M-R7.

Explicitly deferred by the owner and left untouched: additional menu ambient sound effects, debug hotkey changes, browser modifier-key conflict corrections, and unnecessary cosmetic improvements.

What this pass did: recorded the repository state, ran a consolidated regression, reconciled the historical test failures, consolidated README and Credits, wrote the licensing checklist, and prepared the commit scope. **Production source is unchanged**: the SHA-256 of `chargefront.html`, every `src/` module, `tools/generate-sfx.mjs` and every shipped `SFX/*.wav` matches before and after (receipts `production-sha256-start.txt` and `production-sha256-end.txt`). Only tests, README, Credits and new documents and receipts changed.

**The build under closure includes one step that has no report.** After the CP4-M-R6 report was written (18:44, 6 December) and before the owner's acceptance, the owner's hand-authored sound files (`GrenadeThrow.wav`, `CartridgeGive_0-2.wav`, `RunnerArm_0-2.wav`, `TunnellerArm_0-1.wav`) were wired into `chargefront.html`, `tools/generate-sfx.mjs` stopped overwriting them, and `tests/cp4-authored-sfx.mjs` was added. The files date from 21:02 to 21:15. I treated that build as the accepted one and ran it. `Credits.txt` still carries `TODO(owner)` for the source line of those files.

## 2. Repository safety and inventory

Recorded before any change (`_playtest/m43/cp4/closure/receipts/git-status-start.txt`):

| Item | State |
|---|---|
| HEAD | `314d45a1785bb1501e1199c24a94bb1e95a4cf43`, "feat: finalize milestone 4.3 squad intelligence release candidate" |
| Branch and remote | `milestone-4.3`, tracking `origin/milestone-4.3`, 0 ahead and 0 behind |
| Staged changes | none |
| Stash | `stash@{0}: On milestone-4.2: !!GitHub_Desktop<milestone-4.2>`, preserved and untouched |
| Tracked modifications | 37 files at the start: `chargefront.html`, 4 `src` modules, 29 tests and helpers, `README.md`, `Credits.txt`, and one tracked evidence file (`_playtest/m43/cp3/b/composition.json`). This closure added 10 more modified tests, so 47 now. |
| Untracked | 11,537 files (1,425 top-level entries in normal status mode), about 5.4 GB |
| Repository size | `.git` holds a 6.6 GiB pack and 743 MiB of loose objects. HEAD alone archives to 726 MB. |

Nothing was reset, stashed, cleaned, force-pushed or mass-deleted. Two side effects of running the tests are worth knowing. A test run rewrote the tracked evidence file `_playtest/m43/cp3/d/seeded.json`; I restored it from HEAD with `git restore`, because it was my own accidental change and was clean at the start. `_playtest/m43/cp3/b/composition.json` was already modified at the start and tests rewrite it on every run; I left it and exclude it from the commit scope.

What the working tree contains, by kind:

| Kind | Content |
|---|---|
| Production | `chargefront.html`; `src/fps-reload.js`, `progression.js`, `results.js`, `squad-support.js` (modified); `src/faceted-geometry.js`, `src/weapon-models.js` (new); `tools/generate-sfx.mjs` (new) |
| Runtime assets | 30 new `SFX/*.wav` files (generated, owner-authored and three unused "(deprecated)" originals) |
| Tests | 153 new files under `tests/` (including helpers and 10 boundary fixtures) and 39 modified. The closure edited 12 tests: 10 tracked (listed in 6.2) plus the untracked `cp4fr1-audio-routing` and `cp4fr3-sectors-vfx`. |
| Documentation | 27 new `MILESTONE-4.3-CP4-*.md` reports (28 with this one), `PRE-RELEASE-LICENSING-CHECKLIST.md`, and modified `README.md` and `Credits.txt` |
| Evidence | about 11,500 files in `_playtest/`, four evidence and review zips and one review recording in the repository root, concept art and model boards in `Images/` |
| Temporary | `debug.log` |

## 3. Complete CP4 refinement summary

CP4 ran from 8 November to 6 December 2026 on `milestone-4.3`, layered on the committed release candidate `314d45a1`. Every layer is uncommitted. There is no separate CP4-A report. The first column links the report that holds the evidence and the detail.

| Checkpoint | Date | What it did | Report |
|---|---|---|---|
| CP4-B | 8 Nov | Squad movement and navigation recovery (doorways, stuck recovery, facing). | [CP4-B](MILESTONE-4.3-CP4-B.md) |
| CP4-B-R, CP4-B-P | 8 Nov | Navigation and Firefox corrections. Rendering performance: facility cell and portal visibility, minimap fast path. | [B-R](MILESTONE-4.3-CP4-B-R.md), [B-P](MILESTONE-4.3-CP4-B-P.md) |
| CP4-C | 9 Nov | Squad formation, regroup latch and command arbitration (Assist, Spread, Hold). | [CP4-C](MILESTONE-4.3-CP4-C.md) |
| CP4-D | 9 Nov | Combat support and ammunition reliability: aimed and unaimed cartridge transfer, medkit use, reload lifecycle. | [CP4-D](MILESTONE-4.3-CP4-D.md) |
| CP4-E | 9 Nov | Integrated validation and the first release-candidate manifest. No product change. | [CP4-E](MILESTONE-4.3-CP4-E.md) |
| CP4-E-R1 | 10 Nov | Relay tactical defence, flying-enemy evasion and the ARC status policy (heavy hostiles resist stun). | [E-R1](MILESTONE-4.3-CP4-E-R1.md) |
| CP4-E-R2, E-R2-R | 10 to 12 Nov | Mission 4 Harvester finale, Endless Harvester roar, Mission 4 landing-zone cleanup, Endless extraction at DNA Milestone 50. | [E-R2](MILESTONE-4.3-CP4-E-R2.md), [E-R2-R](MILESTONE-4.3-CP4-E-R2-R.md) |
| CP4-E-R3, E-R3-R | 13 Nov | ESG status effects, up to three Relay Turrets, weapon upgrades, the Milestone 50 celebration. Mission transition audio, squad ammunition at 5 m, wave-gated turrets and upgrades. | [E-R3](MILESTONE-4.3-CP4-E-R3.md), [E-R3-R](MILESTONE-4.3-CP4-E-R3-R.md) |
| CP4-F, F-AUDIT | 13 to 14 Nov | Encounter, shield and audio polish; generated power-up and drone-bay SFX; SFX, missing-playback and credits audits. | [CP4-F](MILESTONE-4.3-CP4-F.md), [F-AUDIT](MILESTONE-4.3-CP4-F-AUDIT.md) |
| CP4-F-R1, F-R2, F-R3 | 14 Nov | Manual-playtest fixes (open Mission 3 bays, removed sound-hint prompt), Medic Pulse costs one medkit, Mission 3 garrison and two destructible turrets, squad sectors, ability effects, upgrade terminal layout. | [F-R1](MILESTONE-4.3-CP4-F-R1.md), [F-R2](MILESTONE-4.3-CP4-F-R2.md), [F-R3](MILESTONE-4.3-CP4-F-R3.md) |
| CP4-F-R5 | 14 Nov | Drone bursts, bay relocation and Mission 3 defence tuning. | [F-R5](MILESTONE-4.3-CP4-F-R5.md) |
| CP4-G, G-R1, G-R2 / F-R6 | 14 to 15 Nov | Hostile creature model overhaul (17 to 7 draw calls per creature), attack presentation, close-combat and projectile-origin refinement. | [CP4-G](MILESTONE-4.3-CP4-G.md), [G-R1](MILESTONE-4.3-CP4-G-R1.md), [G-R2 / F-R6](MILESTONE-4.3-CP4-G-R2-F-R6.md) |
| CP4-H | 15 Nov | Economy: Campaign Scrap chances +15%, Endless -15%. Turret and Drone motion, and the ending cinematics (Campaign epilogue, Endless withdrawal, emergency recovery). | [CP4-H](MILESTONE-4.3-CP4-H.md) |
| CP4-I, J, K | 26 to 27 Nov | Mission 3 containment doorway and squad positions, parked Endless transport, extraction boarding and liftoff, emergency recovery text, alien flora and equipment. | [I](MILESTONE-4.3-CP4-I.md), [J](MILESTONE-4.3-CP4-J.md), [K](MILESTONE-4.3-CP4-K.md) |
| CP4-L, L-AUDIT | 28 to 29 Nov | The four player weapons rebuilt from their concept sheets, with a visual audit. | [CP4-L](MILESTONE-4.3-CP4-L.md), [L-AUDIT](MILESTONE-4.3-CP4-L-AUDIT.md) |
| CP4-M | 30 Nov | Endless squadmates carry the weapon chosen at deployment; ARC-9 and PX-4 hand work; alien night colours. | [CP4-M](MILESTONE-4.3-CP4-M.md) |
| CP4-M-R1 | 30 Nov | ARC-9 lightning window, CRW-8 proportions, depth-conflict audit, and the UI and HUD wording audit. | [M-R1](MILESTONE-4.3-CP4-M-R1.md) |
| CP4-M-R2 | 1 Dec | Wrist and cartridge clearance, Restart confirmation, shared menu text style, key reference moved to the Guide. | [M-R2](MILESTONE-4.3-CP4-M-R2.md) |
| CP4-M-R3 | by 6 Dec | Support hand and wrist, muzzle-origin firing, adaptive squad Medic Pulse. | [M-R3](MILESTONE-4.3-CP4-M-R3.md) |
| CP4-M-R4 | 6 Dec | Squad self-defence in every command; long-range answers to spotted ranged hostiles. | [M-R4](MILESTONE-4.3-CP4-M-R4.md) |
| CP4-M-R5 | 6 Dec | Percent wording on stat cards, NANO REGEN heals the squad slowly after 6 s, **P** pause, Enter-only intro skip. | [M-R5](MILESTONE-4.3-CP4-M-R5.md) |
| CP4-M-R6 | 6 Dec | Four placeholder sounds replaced by files; menu wind removed. | [M-R6](MILESTONE-4.3-CP4-M-R6.md) |
| After M-R6 | 6 Dec, 18:44 to 21:24 | The owner's hand-authored sound files (ESG throw, T give cartridge, Runner and Tunneller arming) were wired in and the tests that pin the SFX set were updated. **No report was written for this step**; it is recorded here and in `git-status-start.txt`. | this report |

Dates come from each report's header where it has one and from the evidence-folder names otherwise.


## 4. Final production behaviour

This is the behaviour of the accepted build. The README sections "Current build", Gameplay, Controls, Survival Systems and Squadmates describe the same behaviour in more detail.

- **Campaign.** Four missions: Dead Signal, Power Through, Sample Zero, Break Contact. Fresh reserves are 4 / 4 / 4 / 3 player cartridges and 3 / 2 / 2 / 2 per operator. Campaign Scrap chances are 15% higher than before CP4-H.
- **Mission 3 and the handoff.** Four idle drones, two optional destructible security turrets (120 HP, 14 damage per 1.1 s, focus range 48 m), a 90-second containment defence, and a seamless transfer to Mission 4. The containment doorway opens by proximity and stays open through defence and transfer. Bay groups launch outside containment from the decontamination and research approach. The squad holds staggered positions behind the turret line. Bay launches stop at 85 s while the defence runs to 90 s.
- **Endless Horde.** Unlocked by finishing the Campaign. Three arenas with smooth CP3-A terrain, mutators from wave 6, relay upgrades with per-tier unlock waves and prices, up to three Relay Turrets at waves 10 / 18 / 30 (24 scrap; 50 scrap and 3 cells; 80 scrap and 5 cells), DNA banking, extraction after Milestone 50, and a one-time Milestone 50 celebration. A new wave cannot start during the intermission after a wave clear. Fresh runs start with 6 player and 3 squad cartridges. Endless Scrap chances are 15% lower than before CP4-H.
- **Upgrades and regeneration.** Stat cards read "Increase … by N%", and the percentage is true for each operator. NANO REGEN heals the Commander and squad at 0.5 HP/s per stack, starting 6 s after the last hit.
- **Weapons.** BUL-117, CRW-8, ARC-9 and PX-4 follow their concept sheets. Shots leave the equipped muzzle while the crosshair picks the target; a barrel pushed into cover stops the round. The support hand lies along the underside of each weapon. Reload spends one shared cartridge on completion, and switching cancels an unfinished reload without spending it. ARC-9 is instant hitscan to 72 m with chain disruption. Heavy hostiles (Brute, Carrier, Harvester) are stunned by an ARC contact only 5% of the time, with a 3 s resistance interval.
- **Squad.** In Assist, Spread and Hold a squadmate with a clear line of fire answers any hostile within 12 m, anything that hit them in the last 4 s, and ranged hostiles that have spotted the team, up to weapon range, without chasing. **T** gives a cartridge to the eligible squadmate with the lowest reserve within 5 m and in sight; aimed, it gives to the squadmate under the crosshair. **E** revives with 30% health and a full shield.
- **Medic Pulse.** The Commander's pulse (20 m) fires as soon as someone in range would benefit. The squad pulse (24 m) needs two operators below 40% (heals 32), three below 50% (24) or four below 60% (18), each also gaining 18 shield. Every successful pulse spends one shared Medkit. A refused pulse costs nothing and starts no cooldown. The Vitals panel shows READY, WAIT: INSUFFICIENT INJURIES, WAIT: OUT OF RANGE, NO MEDKIT or the cooldown.
- **Endings.** Campaign epilogue, Endless withdrawal, emergency recovery (DNA OBJECTIVE ACHIEVED — COMMANDER LOST, counted as a defeat) and ordinary defeat each have their own sequence and debrief. A fatal hit starts an ending that fades into the debrief, so result buttons exist only after the debrief is built. Retry, Continue, Restart and Play Again follow the rules in the README.
- **Hostiles.** Rebuilt low-poly models with attached animated limbs. Drones hover continuously, fire 1 to 3 shot bursts in Mission 3, no longer orbit or strafe continuously (lateral movement is gated to a post-attack evasion), and fall under gravity with one impact burst when destroyed.
- **Controls, HUD and menus.** **Enter** skips the intro. **P** pauses. **Esc** releases the mouse and pauses. HUD wording uses the full words (Reserve, Downed, Surge Pulse). Restart asks for confirmation. The Combat HUD keeps the counters, and the key reference lives in Controls & Guide.
- **Audio.** Music starts after the first click or key press with no on-screen prompt and no menu ambience. Sound effects come from Soundly files, locally generated files and the owner's hand-authored files. Music-only mode mutes the new cues; highlights mode keeps the important ones.

## 5. Regression results

All runs used the final production source (hashes unchanged), headless Edge 158 (software WebGL) and Playwright Firefox 159, on one 16-thread Windows machine with 15 GB of memory. Two to four browsers ran at once, so timing-sensitive suites could trip. I re-ran every suspicious failure alone. Receipts: `_playtest/m43/cp4/closure/<run>/summary.tsv` and `logs/`. Test files that passed in CP4-M-R6 and were not touched were re-run rather than reused, because the source changed after that report.

| Run | Suites | Pass | Fail |
|---|---:|---:|---:|
| Node, first pass | 49 | 26 | 23 |
| Node, after infrastructure fix and test reconciliation | 49 | 29 | 20 |
| Edge, first pass | 85 | 51 | 34 |
| Edge, final | 85 | 62 | 23 |
| Firefox, first pass | 35 | 21 | 14 |
| Firefox, final | 35 | 24 | 11 |

The 20 failing Node suites are all source-preservation gates (section 6). The remaining Edge and Firefox failures are classified in section 6 and none is a confirmed defect.

Coverage by the areas the closure asked for (suite names pass in Edge unless noted):

| Area | Passing evidence |
|---|---|
| Campaign progression, all four missions | `campaign-economy`, `m2-progression`, `facility-regression`, `sample-lockdown-live`, `cp4fr1-m3-hud`, `cp4j-m3`, `cp4fr1-state`, `cp4fr3-state`, `cp4fr5-defence`, `cp4h-defence`, `cp4h-turrets`, `cp4fr5-entry-paths`, `cp4g-creature-models`; Node `progression-state`, `campaign-terrain-state`, `cp3ea4-state`, `objective-hud-state` |
| Endless progression, economy, upgrades, terrain | `endless-terrain`, `endless-unlock`, `cp4er1-browser`, `cp4er2-endless-browser`, `cp4er3r-upgrades-browser`, `cp4er3-esg-browser`, `cp4er3r-turret-browser`, `cp4er3r-ammo-browser`, `cp4er3r-gates-browser`; Node `cp4h-economy`, `cp4er3r-economy`, `endless-economy-state` (after reconciliation), `endless-director-state`, `endless-replayability-state`, `cp4er3-esg-state` |
| Commander weapons, muzzle origins, reload | `cp4mr1-weapons`, `cp4mr2-weapons`, `cp4mr3-firing`, `cp4mr3-wrist`, `route-reload-refinement`, `route-hitscan-correction`, `arc-presentation` (Firefox: `cp4mr1-weapons`, `cp4mr2-weapons`, `cp4mr3-firing`, `cp4mr3-wrist`) |
| Squad AI, self-defence, abilities, ammunition, revival | `squad-formation-browser`, `cp4mr4-defense`, `squad-support-browser` (fire, support, ammo sections), `tactical-ai` (Edge and Firefox), `screecher-wings`, `runner-kamikaze`, `enemy-cover`; Node `squad-support-state`, `squad-formation-state`, `squad-navigation-state`, `enemy-tactics-state`, `cp4mr4-threat` |
| Adaptive Medic Pulse and NANO REGEN | `cp4mr3-medic` (Edge and Firefox), `cp4mr5-changes` (Edge and Firefox), `cp4mr2-ui`, `universal-abilities` matrix of 4 abilities × 4 operators including **Target Designator** (see section 6) |
| M3 containment defence and M3→M4 transition | `sample-lockdown-live` (90 s unaccelerated defence), `cp4j-m3`, `cp4fr1-m3-hud`, `cp4fr1-state` |
| Extraction cinematics and terminal outcomes | `cp4h-endings-matrix` (campaign, campaign failure, three Endless arenas, emergency recovery and failure variants), `cp4j-endings`; Node `cp4h-ending-state` |
| Save, Continue, Restart, Retry | `results-flow`, `cp4h-results-flow`, `runtime-stability`, `sprint-recovery`, `cp4fr5-entry-paths` (Edge and Firefox for `results-flow`, `runtime-stability`, `sprint-recovery`) |
| HUD, menus, Guide, controls | `hud-navigation` (Edge and Firefox), `objective-hud-flow` (Edge and Firefox), `endless-hud` (Edge), `additional-refinement` (Edge), `cp4h-controls`, `cp4mr1-ui`, `cp4mr2-ui`, `cp4fr3-upgrade-ui`, `intro-smoke` |
| Audio routing and R6 sound effects | `cp3ea-audio`, `cp4f-audio`, `cp4fr1-audio-routing`, `cp4fr1-transition-audio`, `cp4er3r-transition-audio`, `cp4mr6-sfx` (Edge and Firefox), Node `cp4-authored-sfx`, `audio-unlock` (Firefox) |

The per-suite ledger is in the appendix.

## 6. Historical test reconciliation

The five classes are those of the closure brief: **1** confirmed functional defect, **2** obsolete expectation superseded by an accepted refinement, **3** historical source-preservation assertion, **4** test infrastructure or environment issue, **5** unresolved finding.

Method. For each failing suite I (a) enumerated every failing assertion with a soft-assert loader that records failures and continues (`_playtest/m43/cp4/closure/node-soft/`, `soft/`, `soft3/`), (b) traced each expectation to the accepted report that changed it, (c) ran the 25 failing suites that exist in the committed release candidate against a clean copy of HEAD (`head-baseline/`, `head-baseline2/`), and (d) re-ran suspicious failures alone. A test was updated only when an accepted report documents the new behaviour, and only the superseded line changed. Every other assertion in those tests is unchanged.

### 6.1 Source-preservation and boundary gates (class 3), 19 Node suites

These suites pin whole-source hashes, exact edit boundaries or function text from an earlier checkpoint. Later accepted checkpoints edited the same regions on purpose, so each fails at its documented gate. In the soft run every failing assertion in these suites is a boundary, hash or module-equality assertion, apart from the items noted. None encodes a behaviour that is wrong now. They are kept as history. The closure source hashes are recorded in section 12.

`cp3ea-state`, `cp3ea2-state`, `squad-navigation-preservation`, `squad-navigation-audio` (its scoped audio checks print PASS, then it runs the CP4-B whole-source gate), `render-performance-preservation`, `squad-formation-preservation`, `squad-support-preservation`, `m43-integrated-preservation`, `cp4er1-preservation`, `cp4er2-state`, `cp4er2-preservation`, `cp4er2r-state`, `cp4er2r-preservation`, `cp4er3-state`, `cp4er3-preservation`, `cp4er3r-state`, `cp4er3r-preservation`, `cp4h-preservation`, `endless-terrain-state`.

Three of them also pin behaviour that later accepted work changed: `cp4er3-state` pins the CP4-E-R3 turret prices (24/0, 34/2, 46/3) and one grenade tier, replaced by CP4-E-R3-R (24/0, 50/3, 80/5, a second tier); `cp4er3r-state` pins nine upgrade entries that CP4-M-R1 and CP4-M-R5 reworded and rebalanced; `squad-support-preservation` pins the old "RES n/cap" label. Their replacements pass: `cp4er3r-economy`, `cp4er3r-upgrades-browser`, `cp4er3r-turret-browser`, `cp4mr5-changes`.

`cp2r-state` is mixed: its seven protected-source hashes are class 3 and still fail. Its economy assertions were class 2 and are fixed (6.2).

### 6.2 Obsolete expectations updated (class 2), tests changed

| Test | Superseded expectation | Accepted change and evidence | Result |
|---|---|---|---|
| `endless-economy-state` (Node) | CP3-C scrap tables and reward streams equal the baseline | CP4-H: Endless x0.85, Campaign x1.15 (README CP4-H, `src/progression.js`). Rewritten as the scaled tables with per-roll draw checks. | Pass |
| `cp2r-state` (Node) | Default/Endless drop table and reward RNG equal the baseline | CP4-H, same. Economy assertions rewritten. | Economy passes; 7 source hashes remain (class 3) |
| `hud-navigation` | `[F] SURGE READY` | CP4-M-R1 wording audit ("Surge Pulse") | Pass, Edge and Firefox |
| `objective-hud-flow` | `DOWN` label | CP4-M-R1 ("Downed") | Pass, Edge and Firefox |
| `corrective-refinement` | `RES n` squad labels; unaimed T without range | CP4-M-R1 ("Reserve"), CP4-E-R3-R (5 m) | Updated; fails later on a crafting-panel layout check (class 2, M-R2) |
| `hud-refinement` | key-reference line in the Combat HUD | CP4-M-R2 moved it to Controls & Guide | Updated; seven later assertions remain (vitals bar values and panel layout) |
| `additional-refinement` | 8 cartridges after Endless restart; `Use MEDKIT` Guide text | A fresh run grants six (CP4-M-R1); Guide reworded (CP4-M-R1) | Pass in Edge. Firefox fails a Glitch Slap font check (class 4). |
| `endless-hud` | Medic Pulse without a Medkit; wave loop without ending the intermission; chain stun on Brutes; flat crater floor | CP4-F-R2 (one Medkit), CP4-M-R3 (tiers), CP4-E (intermission blocks the next wave start), CP4-E-R1 (Brute stun 5%), CP3-A (smooth crater) | Pass in Edge. Firefox trips on a timing-sensitive "arc must actually hit" check (class 4). |
| `route-hitscan-correction` | ARC chain stuns three Brutes | CP4-E-R1 (Brute 5%, ordinary tier 100%); chain test uses Skitters | Pass |
| `audio-unlock` | on-screen "click or press any key" prompt | CP4-F-R1 removed it on purpose | Hint assertions replaced by "no hint element"; passes in Firefox. Edge fails on environment (6.4). |
| `cp4fr1-audio-routing` | Drone burst within 400 ms of destruction | CP4-H: gravity fall, one impact burst on landing | Pass (polls up to 6 s) |
| `cp4fr3-sectors-vfx` | a sector lies on the entrance side of the vial | CP4-I/J/K staggered rear positions | Pass |
| `facility-e2` | 301 colliders | CP4-I documents 306 | Pass when idle (see 7) |
| `facility-e-integration`, `facility-e0` | 301/302 colliders; lab turret 22 damage | CP4-I (306, 307), CP4-F-R3 (14 damage, 18.9 on marked) | Updated; later assertions remain |
| `squad-support-browser` support, ammo | squad Medic Pulse each cast; remote T transfer from 100 m | CP4-M-R3, CP4-M-R1 (5 m and in sight) | Pass |
| `squad-support-browser` select | remote-fallback recipient | CP4-M-R1 | One expectation updated; about 24 "remote fallback" assertions remain (6.3) |
| `squad-navigation-browser` | unaimed T at formation distance | CP4-M-R1 (5 m) | Squad stood in range; fails later on a Medic Pulse cooldown check (M-R3) |
| `combat-squad` | squad at distance; 8 cartridges on restart | CP4-M-R1, as above | Updated; a later restart wait still times out (6.3) |
| `tactical-ai` | a Drone strafes within 1.7 s | CP4-E-R1 gated continuous orbit and strafe (moving frames 99% → 6%) | Pass, Edge and Firefox |
| `endless-unlock` | `Retry` disabled immediately after a fatal hit | CP4-H asynchronous endings | Pass, Edge and Firefox |
| `universal-abilities` | Medic Pulse from 40-health operators without a Medkit | CP4-F-R2, CP4-M-R3 | The 16-case ability matrix now passes (6.3) |
| `sample-containment-r2` | drones inside the containment box | CP4-F-R5 bays launch outside containment (y from 701) | Bounds updated; fails later on an encounter-director count |

### 6.3 Obsolete or inherited expectations not updated (classes 2 and 5)

I did not rewrite these because the new value cannot be taken from an accepted specification. They need an owner or follow-up decision, not a silent edit.

| Suite | Where it fails | Class and evidence |
|---|---|---|
| `campaign-tactics` | Pinned damage total 948.3 (a 22-damage single-turret model); 929.3 now, plus three related totals | 2. CP4-F-R3/F-R4 changed to two turrets at 14 damage with focus range 48. Passes at HEAD. Activation, beam and fire assertions pass. |
| `squad-support-browser` select | About 24 assertions on "remote fallback" wording and recipients | 2. CP4-M-R1: the unaimed fallback serves the lowest-reserve squadmate within 5 m and in sight. |
| `squad-navigation-browser`, `corrective-refinement`, `hud-refinement`, `facility-e0`, `facility-e-integration`, `sample-containment-r2` | One to seven assertions each after the updated ones | 2. Same accepted changes (M-R1 to M-R3, F-R3, F-R5). |
| `universal-abilities` | Duplicate-cast sub-checks (simultaneous Surge from four operators, Medic duplicates) | 2 for the Medic part (M-R3 tiers); 5 for the Surge duplicate. The ability matrix, including Target Designator (mark 9.5 to 10 s, no damage), passes. |
| `combat-squad` | `select(1)` timed out in some runs (held-key timing); a restart wait at line 196 times out | 4 for the timing; 5 for the restart wait. Also fails at HEAD (line 199). |
| `combat-vfx-refinement` | Roof impact z-position 3.9 | 5. Fails identically at HEAD. Inherited. |
| `endless-advancement` | `start.assigned === 'ROOK'` | 5. Fails identically at HEAD. Inherited. |
| `cp4er1-drone-browser` | Drone motion ratio 0.60 against 0.75 | 5. Recorded in CP4-G; also fails on the pre-G snapshot. |
| `cp4er1-relay-pressure` | `minPair > 1`: closest squadmate pair 0.25 m, 1.87 m, 2.74 m in three runs (1 of 3 passed) | 5. See section 7. |
| `cp4i-m3` | `drone_engagement` | 2. Superseded by `cp4j-m3` (passes) after CP4-J/K changed the Mission 3 layout. |
| `cp4f-state` | `shield_campaign`, `m3_bay_idle` | 2. CP4-F shield and bay expectations moved in CP4-F-R5 and later; `cp4fr1-state`, `cp4fr3-state` pass. |
| `cp4er3-upgrades-browser` | R3 upgrade values and gating | 2. Replaced by CP4-E-R3-R; `cp4er3r-upgrades-browser` passes in Edge. |
| `cp4er3-turret-browser` | Second turret purchase | 2. CP4-E-R3-R wave gates; `cp4er3r-turret-browser` passes. |
| `cp4er2r-endless-browser` | `EXTRACTION AVAILABLE` HUD text | 2. CP4-M-R1 reworded extraction text ("Wait for wave completion, then press K near the relay"). |
| `cp4er3-celebration-browser` | "No new SFX voices beyond the milestone cue" | 2. CP4-F added the generated `sampleOnline` cue for DNA banking. |

### 6.4 Test infrastructure and environment (class 4)

- **Output directories.** `endless-director-state`, `endless-replayability-state` and `endless-economy-state` write a file into `CF_ARTIFACT_DIR` without creating it; they pass when it exists. `cp4er1-state` and the `openSession` suites refuse an existing directory. The runner treats each case correctly.
- **Playwright and Firefox paths.** The `PLAYWRIGHT_PACKAGE` that CP4-G recorded no longer has an entry file. A working package is `C:/Users/User/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs` (1.62.1). Some tests ask Playwright for its default Firefox build `firefox-1538`, which is not installed (1543 and 1572 are). I pointed `PLAYWRIGHT_BROWSERS_PATH` at a scratch folder holding a junction named `firefox-1538` to `firefox-1572`. Nothing in the user's Playwright cache changed.
- **Edge audio.** `audio-unlock` fails in Edge now with one AudioContext stuck suspended (music time 0) and, in other runs, with "The AudioContext encountered an error from the audio device". Firefox passes it. The first Edge run of the session passed the same checks, so this is the headless Edge audio device on this machine, not a product change. The same console error trips the strict console gate in `route-hitscan-correction` and `additional-refinement` when several browsers run at once.
- **Load sensitivity.** `facility-e2` failed once on a `geometriesCreated` counter under load and passed alone. `combat-squad` held-key weapon selection timed out in some runs.
- **Firefox fonts.** `corrective-refinement` and `additional-refinement` fail in Firefox on a Glitch Slap computed-font check.
- **Playtest asset path.** `tests/helpers/cp4d-session.mjs` serves Three.js and LittleJS from `_playtest/m43/cp3/e-a/runtime`, so those runtime copies must stay in the tree.

### 6.5 Confirmed functional defects (class 1)

None.

### 6.6 The consolidated Node orchestrator

`tests/m43-suite.mjs` (non-candidate mode) reports 16 of 21 direct suites passing and flags 14 new test files as unclassified. Its `--candidate` chain was already broken at CP4-G. It was not extended in this closure. The individual Node results above replace it.

## 7. Confirmed defects and unresolved findings

No confirmed functional defect. Two findings remain open and neither blocks the closure. Both need the owner's judgement.

1. **First-use resource creation during Mission 3 approach.** `facility-playthrough` asserts that a normal Mission 3 entry and room traversal links no shader program and creates no meshes. It now sees 2 meshes (with 2 geometries and 2 materials) first added to the scene and one shader program link in that window. `facility-e2` showed the same family of counter (5 geometries) once under load and passed alone. Both pass at HEAD. I did not identify the objects. Likely suspects are the Mission 3 additions (drone bay hatches, turret effects), but I did not confirm that. The cost is one short hitch the first time the player walks that route. I did not measure its length. The matched benchmark in section 8 does not cover it.
2. **Squad spacing under relay pressure.** `cp4er1-relay-pressure` asserts that the three squadmates stay more than 1 m apart while defending a relay from several sides. In three runs the closest pair was 0.25 m, 2.74 m and 1.87 m, and the test passed once. The CP4-E-R1 report measured 12.9 and 14.0 m at that time. The cause is not traced. Later layers changed positioning (CP4-F-R3, CP4-K, CP4-M-R4). It is a crowding and overlap issue, not a combat failure.

Also unresolved but inherited from the committed candidate, and therefore not CP4 regressions: `combat-vfx-refinement` (roof impact position), `endless-advancement` (assigned target), `cp4er1-drone-browser` (drone motion ratio).

## 8. Performance status

No performance work was done in the closure, and none was needed to protect behaviour. I ran the matched Edge render benchmark (`tests/cp4l-render.mjs --hud`, same seed, camera and 1280 × 720 viewport, 30 s live window, two runs each, alternated) on the final build and on the snapshot taken before CP4-M-R3 (`_playtest/m43/cp4/m-r3/incoming`). Times are median / p95 in milliseconds. Receipts: `_playtest/m43/cp4/closure/perf/`.

| Window | Build | Draw calls | Triangles | CPU submission | Frame interval |
|---|---|---:|---:|---|---|
| Fixed (3 windows × 2 runs) | Before M-R3 | 344 | 280,286 | medians 5.3–6.0 | medians 17.7–17.9, p95 18.7–19.1 |
| Fixed (3 windows × 2 runs) | Final | 343 | 280,250 | medians 5.5–6.0 | medians 17.7–17.8, p95 18.7–19.1 |
| Live run 1 | Before M-R3 | 377 | 268,435 | 8.1 / 9.7 | 18.2 / 23.2 |
| Live run 1 | Final | 387 | 270,192 | 8.2 / 10.1 | 18.1 / 23.4 |
| Live run 2 | Before M-R3 | 366 | 268,997 | 7.4 / 9.4 | 18.1 / 23.6 |
| Live run 2 | Final | 391 | 272,132 | 8.4 / 10.0 | 18.7 / 25.1 |

The fixed windows are equal. The live windows differ by about 1 ms in the median and up to 1.5 ms at p95 and vary between runs, as the earlier reports found. Earlier recorded figures: hostile creatures use about 7 draw calls each instead of 17 (CP4-G); the muzzle search adds at most 0.3 ms per trigger pull (CP4-M-R3); squad target choice adds about 0.02 ms (CP4-M-R4).

Limits: software-rendered Edge on one machine. Sustained frame pacing on the owner's target GPU, Firefox facility rendering (expensive in the accepted baseline) and the finding in section 7.1 are not measured.

## 9. Deferred refinements

Deferred by the owner on 6 December 2026 and not started:

- Additional menu ambient sound effects. The old menu wind gust was removed on purpose and must not be re-added.
- Debug hotkey changes. Alt+1 to 6, Alt+D, Alt+T, Backquote and F8 are active in every build.
- Browser modifier-key conflict corrections. The game ignores Ctrl, Alt and Meta, so browser shortcuts can also trigger game actions.
- Unnecessary cosmetic improvements.

Other items the earlier reports left open: larger naming projects (CP4-M-R1), the glove still being a rigid mitten, projectile divergence beyond the aim point, and a barrel check that can stop a shot grazing a wall edge (CP4-M-R3).

## 10. Asset licensing checklist

The full checklist is PRE-RELEASE-LICENSING-CHECKLIST.md (original reference: `PRE-RELEASE-LICENSING-CHECKLIST.md`). It records only what the repository documents and fills in nothing. The state as found:

| Group | Count | Gate |
|---|---:|---|
| Music with a known unresolved licence (`corrupt_data_stream.mp3`) | 1 | Blocks commercial release |
| Font with a personal-use-only listing and no commercial licence (`Glitch Slap.otf`) | 1 | Blocks commercial release |
| Soundly files with no per-file or licence records (plus the 24-bit originals) | 48 | Blocks until recorded |
| Shipped sound files with no source record | 10 | Blocks until recorded |
| Owner hand-authored sound files awaiting a source line | 9 | Owner TODO |
| Images with no creator or licence record (two terrain textures, menu background, four concept sheets) | 7 | Blocks until recorded |
| CC0 music tracks and HUD icons with recorded attribution | 3 + 3 | Keep a receipt and a visible credit |

None of this was resolved by the closure.

## 11. Proposed commit inventory and size

The scope is computed by `_playtest/m43/cp4/closure/inventory/closure-inventory.mjs`, which classifies every modified and untracked path and writes the exact lists. It is read-only: it stages, deletes and ignores nothing. The commit has not been made.

**Exact lists** (in `_playtest/m43/cp4/closure/inventory/`): `proposed-include.txt` (every path to stage, one per line), `proposed-exclude.txt` (every path to leave out), `proposed-exclude-summary.tsv` (exclusions by rule and location), `commit-scope.tsv` (every path with its size, category, decision and rule) and `commit-scope-summary.json`. `commit-scope.tsv` and `proposed-exclude.txt` are bulky and are themselves excluded; the script, `proposed-include.txt`, the exclusion summary and the JSON summary are included.

### Proposed inclusion

| Group | Files | Size |
|---|---:|---:|
| Production source (`chargefront.html`, 4 modified and 2 new `src` modules, `tools/generate-sfx.mjs`) | 8 | 1.1 MiB |
| Runtime assets (30 new SFX files) | 30 | 3.8 MiB |
| Regression tests, helpers and boundary fixtures (153 new, 39 modified) | 192 | 1.5 MiB |
| Documentation (27 CP4 reports, this report, licensing checklist, README, Credits) | 31 | 0.5 MiB |
| Validation receipts (closure run summaries and logs, checkpoint-level reports of 64 KB or less) | 540 | 2.1 MiB |
| **Total** | **801** | **9.0 MiB raw, about 4.42 MiB gzipped** |

Git compresses objects, so the pack this commit adds should be near the gzip figure, with the WAV files compressing poorly. The repository already carries a 6.6 GiB pack, so the commit adds well under 0.1% to it.

Decisions the owner may want to change:

- **Three unused "(deprecated)" SFX files** (97 KB) are included because `Credits.txt` documents them. The game does not reference them. Drop them if you prefer.
- **Receipts.** Included: the closure run summaries and logs, and each checkpoint folder's top-level text files of 64 KB or less (reports, summaries, hashes). Their galleries and screenshots are not included, so links to `INDEX.html` files in older reports will not resolve in a clone.
- **`tests/helpers/cp4d-session.mjs` needs `_playtest/m43/cp3/e-a/runtime`** (Three.js and LittleJS test copies, already tracked) for the browser suites.

### Proposed exclusion

| Group | Files | Size | Why |
|---|---:|---:|---|
| Evidence under `_playtest/` (screenshots, recordings, audio captures, traces, nested JSON, logs, snapshots, zips) | 11175 | 5234.0 MiB | Reproducible and large; earlier milestones kept only compact receipts |
| Root evidence archives and recording (4 zips, 1 webm) | 5 | 209.8 MiB | Duplicate the folders already on disk; about 210 MiB |
| Weapon concept sheets (4 PNG) | 4 | 6.7 MiB | Not loaded at runtime; creator and licence unrecorded. Owner decision, see the licensing checklist |
| Bulky inventory listings (2 files) | 4 | 3.3 MiB | Regenerate with the script |
| Local debug log | 1 | 0.0 MiB | Temporary |
| **Total** | **11189** | **5.33 GiB** | |

Also left out although tracked: `_playtest/m43/cp3/b/composition.json`, a generated evidence file that tests rewrite. Stage nothing for it, so HEAD's version stays.

Largest exclusions (the full table is `proposed-exclude-summary.tsv`):

| Files | Size | Rule and location |
|---:|---:|---|
| 5211 | 3670.3 MiB | screenshot, recording, audio capture or archive | _playtest/m43/cp4 |
| 3937 | 288.1 MiB | nested or bulky evidence, trace, log or snapshot (reproducible) | _playtest/m43/cp4 |
| 1 | 158.6 MiB | screenshot, recording, audio capture or archive | _playtest/m42/cp4.zip |
| 332 | 152.6 MiB | screenshot, recording, audio capture or archive | _playtest/m42/cp4 |
| 194 | 144.3 MiB | screenshot, recording, audio capture or archive | _playtest/m43/cp3 |
| 1 | 126.4 MiB | screenshot, recording, audio capture or archive | _playtest/m42/cp4-fix-props-boundary.zip |
| 182 | 119.8 MiB | screenshot, recording, audio capture or archive | _playtest/m42/cp4-fix-props-boundary |
| 1 | 114.2 MiB | screenshot, recording, audio capture or archive | _playtest/m42/cp4-final-exterior-refine.zip |

No excluded file was deleted, moved or ignored, and no directory was added to `.gitignore`. Directories that hold both tracked and untracked files (for example `_playtest/m43/cp3`) are handled per file. The existing `.gitignore` already ignores `test-results/`, `facility-captures/` and the facility capture zips.


## 12. Exact Git status and source fingerprints

Captured at the end of the closure with `git status --short --branch` (the full output, 1,476 lines, is `_playtest/m43/cp4/closure/receipts/git-status-final.txt`; the start state is `git-status-start.txt`).

```
## milestone-4.3...origin/milestone-4.3
 (no staged changes)
 47 tracked files modified (" M")
 1,428 untracked top-level entries ("??", normal status mode; about 11.9k files)
 0 deleted, 0 renamed
stash@{0}: On milestone-4.2: !!GitHub_Desktop<milestone-4.2>
HEAD 314d45a1785bb1501e1199c24a94bb1e95a4cf43, 0 ahead and 0 behind origin/milestone-4.3
```

Tracked modifications now: the 37 from the start plus 10 test files edited during this closure (`audio-unlock`, `cp2r-state`, `endless-economy-state`, `endless-unlock`, `route-hitscan-correction`, `sample-containment-r2`, `squad-support-ammo`, `squad-support-combat`, `squad-support-select`, `universal-abilities`). `README.md` and `Credits.txt` were already modified at the start and were edited again here. Untracked additions made by this closure: `MILESTONE-4.3-CP4-CLOSURE.md`, `PRE-RELEASE-LICENSING-CHECKLIST.md`, and the receipts under `_playtest/m43/cp4/closure/`.


Source fingerprints (`production-sha256-end.txt` matches `production-sha256-start.txt` for all 110 production files):

| File | SHA-256 |
|---|---|
| `chargefront.html` | `551dff80232e8571c1cd42bc3f2b8367f49d879ab651298287bcf87fb002b1ee` |
| `src/combat.js` | `a950fb7ccea8e227879164ba8f3196549933928971a6ff50c4e1c4a790223dff` |
| `src/endless-director.js` | `a6697e0fd531c932923e084ce50c7cc41419a0f16596b7ea2aba4fbd9838d305` |
| `src/enemy-tactics.js` | `11423bbb894f4ec3edbf2d06cdbf9f1c789451ee454bd6f8cf024962c86e11b0` |
| `src/faceted-geometry.js` | `899af48e44dcb9d02b9ae6f425c99d3b5f09af8344373be5f609cf542494bc27` |
| `src/fps-reload.js` | `b29f46790d2024735176f9a1fa314afb00396ea767c301a5aac2ffe9715ea3ff` |
| `src/hud-objectives.js` | `56792ee99ac44122f6504300f4163fbfb9858e7d39463dcec69d9d7b306b6ef1` |
| `src/presentation-ribbons.js` | `960ef9828997a2eb654a4bbe60ad6a045839742f8d30e7e078ea226078969517` |
| `src/progression.js` | `dc1f128a51ed4954a99e725af3a27f23b98736bfce3d2b90c2b746785f066058` |
| `src/relay-routing.js` | `b1ac55b5c6f05c8b2b25cc40fc5103d96b5e7db7442f7519fd38e985914c12cd` |
| `src/render-visibility.js` | `0848bb3e38c20541d2550bebddf1b5c7c5f90c1ebbbaa73e569897c4d2e895bc` |
| `src/results.js` | `98e01e663b3b0ecbd55c6e7993278cb37f031c45579782d07567da07e17a07b2` |
| `src/squad-formation.js` | `a5097f57ac22e58f60b7dd45ca0b69f08606319446c224cff52b65e80984047c` |
| `src/squad-navigation.js` | `fdcb16cade2a4482e512979112d3c7df778ed30fbf69c5bf52b281ff85cded43` |
| `src/squad-support.js` | `83bd06e3a86985cdc3ede4b47f8635b2744db9744809bf4fb60bc560a0c0ce52` |
| `src/weapon-models.js` | `7600da9222c1e8d768068b3bd4ffef3db6fd4ea2781367ed21d84b8072f21b26` |
| `src/world/campaign-exterior.js` | `a2e22ad55571611323ddfc32af98077d4e3f9cd1f36da318a21298ccb78e11a2` |
| `src/world/campaign-terrain.js` | `265984c1c27f5bea4c59b7e3e0c7623e39d2f08036032c09a13a0ba928d28086` |
| `src/world/endless-terrain.js` | `c896ba0358ab29803337b926bb70d946a476010e8df9f4a347883961104f0bad` |
| `src/world/environment-placement.js` | `2005d39b2398d802e4e57e2d38ad3c53bcc4b1835b820ab333392a140e3b6a9b` |
| `src/world/facility.js` | `a3d31339c7972a9a366b5ae823dd0c792568b41ff3c396e8ec73f77fe0c308e1` |
| `tools/generate-sfx.mjs` | `56f16911990487e64c16915f033e920154a74f0cb22e900967a31aa7d19f8afd` |

The 88 shipped `SFX/*.wav` hashes are in `production-sha256-end.txt`.


## 13. Closure readiness verdict

**READY WITH DOCUMENTED NON-BLOCKING LIMITATIONS.**

Why not the first verdict: the regression is not clean. 23 Edge suites, 11 Firefox suites and 20 Node suites fail, and two findings (section 7) are unresolved. Why not the third: every failure has an explanation I could trace, none is a confirmed defect, 11 of the failing suites that exist at HEAD also fail there (one at a different assertion), the others trace to accepted reports, and the behaviour the owner accepted is covered by 62 passing Edge suites, 24 Firefox suites and 29 Node suites.

Before the commit, the owner decides:

1. Whether the commit scope in section 11 is right, in particular holding back the four weapon concept sheets and the evidence archives.
2. Whether the two unresolved findings in section 7 can wait for a follow-up.
3. Whether to keep the 20 historical gates failing as history or retire them in the commit.

No commit, push or merge happens until the owner authorises the scope. No further refinement is authorised.

## Appendix: per-suite ledger

First run to final status for every suite in the Edge run, with the Firefox result where it was run. "Final" means after the reconciliation in section 6. A first-run failure that is now a pass is a reconciled expectation, not a changed product.

| Suite | Edge (first run → final) | Firefox (first run → final) |
|---|---|---|
| `audio-unlock` | FAIL → FAIL | PASS → PASS |
| `cp3ea-audio` | PASS → PASS | PASS → PASS |
| `cp4f-audio` | PASS → PASS | PASS → PASS |
| `cp4fr1-audio-routing` | FAIL → PASS | PASS → PASS |
| `cp4fr1-transition-audio` | PASS → PASS | not run |
| `cp4mr6-sfx` | PASS → PASS | PASS → PASS |
| `cp4er3r-transition-audio` | PASS → PASS | not run |
| `hud-navigation` | FAIL → PASS | FAIL → PASS |
| `hud-refinement` | FAIL → FAIL | FAIL → FAIL |
| `objective-hud-flow` | FAIL → PASS | PASS → PASS |
| `corrective-refinement` | FAIL → FAIL | FAIL → FAIL |
| `endless-hud` | FAIL → PASS | FAIL → FAIL |
| `cp4h-controls` | PASS → PASS | not run |
| `additional-refinement` | FAIL → PASS | FAIL → FAIL |
| `cp4mr1-ui` | PASS → PASS | not run |
| `cp4mr2-ui` | PASS → PASS | not run |
| `cp4fr3-upgrade-ui` | PASS → PASS | not run |
| `cp4mr5-changes` | PASS → PASS | PASS → PASS |
| `intro-smoke` | PASS → PASS | PASS → PASS |
| `cp4mr1-weapons` | PASS → PASS | PASS → PASS |
| `cp4mr2-weapons` | PASS → PASS | PASS → PASS |
| `cp4mr3-firing` | PASS → PASS | PASS → PASS |
| `combat-squad` | FAIL → FAIL | not run |
| `cp4mr3-wrist` | PASS → PASS | PASS → PASS |
| `route-hitscan-correction` | FAIL → PASS | not run |
| `arc-presentation` | PASS → PASS | not run |
| `combat-vfx-refinement` | FAIL → FAIL | not run |
| `cp4mr3-medic` | PASS → PASS | PASS → PASS |
| `route-reload-refinement` | PASS → PASS | not run |
| `squad-formation-browser` | PASS → PASS | PASS → PASS |
| `squad-support-browser` | PASS → PASS | not run |
| `squad-support-browser-support` | FAIL → PASS | not run |
| `squad-navigation-browser` | FAIL → FAIL | FAIL → FAIL |
| `squad-support-browser-ammo` | FAIL → PASS | not run |
| `squad-support-browser-select` | FAIL → FAIL | not run |
| `universal-abilities` | FAIL → FAIL | FAIL → FAIL |
| `cp4fr3-sectors-vfx` | FAIL → PASS | not run |
| `tactical-ai` | FAIL → PASS | FAIL → PASS |
| `campaign-economy` | PASS → PASS | PASS → PASS |
| `campaign-tactics` | FAIL → FAIL | FAIL → FAIL |
| `m2-progression` | PASS → PASS | not run |
| `facility-playthrough` | FAIL → FAIL | not run |
| `facility-regression` | PASS → PASS | not run |
| `facility-e-integration` | FAIL → FAIL | not run |
| `facility-e0` | FAIL → FAIL | not run |
| `facility-e2` | FAIL → FAIL | not run |
| `sample-lockdown-live` | PASS → PASS | not run |
| `cp4fr1-m3-hud` | PASS → PASS | not run |
| `cp4i-m3` | FAIL → FAIL | not run |
| `cp4j-m3` | PASS → PASS | not run |
| `cp4mr4-defense` | PASS → PASS | not run |
| `cp4fr1-state` | PASS → PASS | PASS → PASS |
| `cp4fr5-defence` | PASS → PASS | not run |
| `cp4fr3-state` | PASS → PASS | PASS → PASS |
| `cp4h-defence` | PASS → PASS | not run |
| `cp4h-turrets` | PASS → PASS | not run |
| `cp4fr5-entry-paths` | PASS → PASS | not run |
| `cp4f-state` | FAIL → FAIL | not run |
| `screecher-wings` | PASS → PASS | not run |
| `cp4g-creature-models` | PASS → PASS | not run |
| `sample-containment-r2` | FAIL → FAIL | not run |
| `runner-kamikaze` | PASS → PASS | not run |
| `endless-advancement` | FAIL → FAIL | FAIL → FAIL |
| `enemy-cover` | PASS → PASS | not run |
| `endless-terrain` | PASS → PASS | not run |
| `cp4er1-browser` | PASS → PASS | not run |
| `cp4er1-drone-browser` | FAIL → FAIL | not run |
| `cp4er1-relay-pressure` | FAIL → FAIL | not run |
| `endless-unlock` | FAIL → PASS | FAIL → PASS |
| `cp4er2-endless-browser` | PASS → PASS | not run |
| `cp4er3-upgrades-browser` | FAIL → FAIL | FAIL → FAIL |
| `cp4er3r-upgrades-browser` | PASS → PASS | FAIL → FAIL |
| `cp4er3-esg-browser` | PASS → PASS | PASS → PASS |
| `cp4er3-turret-browser` | FAIL → FAIL | not run |
| `cp4er2r-endless-browser` | FAIL → FAIL | not run |
| `cp4er3r-ammo-browser` | PASS → PASS | not run |
| `cp4er3r-turret-browser` | PASS → PASS | not run |
| `cp4er3-celebration-browser` | FAIL → FAIL | FAIL → FAIL |
| `cp4h-endings-matrix` | PASS → PASS | not run |
| `cp4er3r-gates-browser` | PASS → PASS | not run |
| `cp4j-endings` | PASS → PASS | not run |
| `cp4h-results-flow` | PASS → PASS | not run |
| `runtime-stability` | PASS → PASS | PASS → PASS |
| `results-flow` | PASS → PASS | PASS → PASS |
| `sprint-recovery` | PASS → PASS | PASS → PASS |
