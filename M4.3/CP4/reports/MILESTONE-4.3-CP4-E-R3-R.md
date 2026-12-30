# Milestone 4.3 CP4-E-R3-R — Mission transition audio, squad ammo support, wave-gated turrets and upgrades

13 November 2026. Local candidate for manual review on `milestone-4.3`, parent/unchanged HEAD `314d45a1785bb1501e1199c24a94bb1e95a4cf43`, layered on the preserved **uncommitted CP4-E-R3, R2-R, R2 and R1 candidates**. Nothing staged, committed, pushed, merged, tagged, reset or cleaned; the single pre-existing stash and all 5,850 pre-existing untracked files are intact.

Evidence: `INDEX.html` (original reference: `_playtest/m43/cp4/e-r3-r-20261113/INDEX.html`), `git-preservation.json` (original reference: `_playtest/m43/cp4/e-r3-r-20261113/git-preservation.json`), `upgrade-table.md` (original reference: `_playtest/m43/cp4/e-r3-r-20261113/upgrade-table.md`), audio files `audio-before/m2-to-m3-before.wav` and `audio-after/m2-to-m3-after.wav`. Automated results support this candidate; they are not human acceptance. M4 finale, Milestone 50 celebration, ESG/ARC status, Relay sectors and the Firefox rendering path were not touched.

## 1. Preservation
Snapshot of the R3 candidate (`chargefront.html` hash `702d9ce8…` = R3 manifest, plus every tracked/new test) in `r3-candidate-snapshot/`; `git-before.json` hashes the 5,850 untracked files that existed before R3-R. R1/R2/R2-R/R3 reports, boundaries, manifests and evidence are unmodified (§12).

## 2. A — Runner arming sound during M2 → M3

**Root cause (reproduced, `repro-transition-before/`).** Mission 3 starts with an authored staged fight (`spawnLaboratoryConflict`: a Runner against a Drone, "INTERNAL CONTACT") at (366,719), **59–71 m from the player** at the facility terminal. The Runner arms next to the Drone and its seven arming beeps were played with `playSnd(sfx.runnerArm)`, which is **global and non-positional (and a highlight-priority cue)**, so they were heard from 1.5 s after the chapter began regardless of distance. Only the detonation (`playFileSfx('explode', …, x, y)`) was positional. Event trace on R3: `runnerArm@3.04 s … @4.92 s` (7 beeps) then `explode@5.06 s`, all in mission `sample_zero`, 71 m away. Not causes (checked): stale M2 actors (`beginCampaignChapterTransition` destroys every enemy, shot, acid and pool first; an armed M2 Runner at the instant of completion produced no M3 beep), pending timers (the fuse is simulation-time inside `updateArming`, no wall-clock callbacks), result/cinematic code (M2 → M3 has no cinematic, only the chapter dialogue).

**Fix.** `runnerBeepGain(x,y)`: full volume within 20 m of the player, linear fade to silence at 50 m; the beep schedule (`armBeep`) and detonation are unchanged. The authored fight still happens; it is simply not audible from 70 m. No global mute, no mixer change (the mixer, `sfxGainFrom`, `playFileSfx` regions are byte-identical to R3).

**Evidence (Edge and Firefox, 5/5 each).** Natural M2 → M3 through the real E hold at the facility terminal with aggression on: R3 14 s window = 7 Runner beeps; R3-R = **0**. An armed Runner (fuse running) at completion: 0 beeps in M3. Legitimate Runner within 6 m, Campaign and Endless: 7 beeps at full volume (0.7) and the explosion cue, Runner dies. Mission Select, immediate Retry and Continue into M3: 0 beeps. **Actual audio** was recorded (`audio-before`/`audio-after`, WebAudio tap → WAV, 11 s from the E press): the R3 recording contains two audio contexts (the second is the synth context that carries the beeps) and the R3-R recording only one — no synth voice was started in the window. The RMS is dominated by music and the chapter cue, so the loudness difference is not a clean proof; please listen to the two WAV files. Audible quality in the real game is for your ears.

## 3. B — Squad ammunition indicator and 5 m transfer range

**Before.** Aimed T was limited to 5 m + LOS, but unaimed T used a *global* fallback (lowest reserve, unlimited range): measured on R3 a squadmate **12 m** away received a cartridge.

**Rules now.** `SQUAD_AMMO_RANGE = 5` (the module's own `AIM.range`, `src/squad-support.js` untouched). A transfer needs world-space player-to-recipient distance **≤ 5.0 m (inclusive: 5.0 passes, 5.01 does not)** and `hasLOS`. The check is the first statement of `giveSquadAmmo`, so every path — aimed, unaimed fallback and the test hook — fails before any cartridge or reserve changes. The unaimed fallback now considers only reachable squadmates; none → "No squadmate within 5 m". Aimed selection (full-body tolerance, T/H keys) is unchanged; aiming at a squadmate beyond 5 m is ignored by `squadAimInfo`, so the fallback can only pick a reachable one.

**Indicator.** "Truly out" = not downed, empty magazine **and** no reserve (a reload in progress always still has reserve; an empty magazine with reserve is not out; no squad weapon has unlimited ammo). HUD: a restrained line pair above the squad command bar — `ROOK — OUT OF AMMO` (one line per squadmate) and, only when T would succeed (player has a cartridge, a recipient within 5 m and in sight is the one T would pick, and you are not aiming at someone else), `[T] GIVE CARTRIDGE TO ROOK`. No toast, no marker; the existing vitals "OUT" tag stays. Stills: `edge-ammo/*-ammo-alert-multiple.png`, `*-ammo-prompt-give.png`.

**Matrix (real T key unless stated; Edge 6/6 and Firefox 6/6, Campaign, Endless default squad, Endless plasma/arc/scatter squad).**

| Case | Result |
|---|---|
| one / multiple squadmates out | 1 or 3 alert lines; reloadable (reserve > 0) and downed squadmates excluded |
| 4.9 m / 5.0 m / 5.1 m (shared functions, positions exact) | transfers / transfers / nothing changes (5.1 m: cartridge and reserves identical) |
| unaimed, only distant candidates (12/40/55 m) | nothing changes (R3: ROOK at 12 m received) |
| nearby + distant simultaneously | the nearby one receives; distant empty ones never |
| aimed at an 8 m squadmate | no transfer to anyone far away |
| aimed at 3 m | transfers (accepted behaviour); prompt text exact |
| recipient behind a wall (3.6 m through the facility wall) | no transfer by aimed or fallback path |
| downed recipient / player has no cartridge | no transfer; no alert for downed; no give prompt without a cartridge |
| Save/Continue (Endless) | empty/reserve state restored, alert returns |
| H key | aimed medkit heal unchanged |

## 4. C — Relay Turret wave gates and prices

| Turret | Earliest wave | Scrap | Power Cells | R3 was |
|---|---:|---:|---:|---|
| 1st | 10 | 24 | 0 | 24 / 0 (wave 10) |
| 2nd | 18 | 50 | 3 | 34 + 2 |
| 3rd | 30 | 80 | 5 | 46 + 3 |

**Wave interpretation.** `wave` is the existing Endless counter that the relay tiers already use (`wave >= 10`). `setWave(N)` / the terminal "WAVE N+1 READY" is the intermission after wave N is cleared, so the second turret is first purchasable at that intermission when the counter is 18 and not before (17 locked); the third at 30 (29 locked). Gating is one predicate (`upgradeWaveUnlocked`) used by the shop draw, the card, saved/restored cards and the purchase itself, so a stale card, a direct buy or Save/Continue cannot bypass it.

* **Featured card only while eligible.** Wave 10/0 turrets, 18/1 and 30/2: the turret card is on every refresh (200/200 samples) and the other two cards stay random; waves 9, 15 (1 owned), 25 (2 owned) and 40 (3 owned): never offered, and the slot returns to the normal draw (still three real cards).
* **Terminal text.** `RELAY TURRETS 1/3 — NEXT TURRET: WAVE 18` (or `FIRST TURRET: WAVE 10`) when locked, `NEXT 50 SCRAP + 3 CELLS` when open, `MAX DEPLOYED` at 3/3, plus `NEXT UPGRADE UNLOCK: WAVE n` (stills in `edge-gates/`). After buying a turret its card stays only while the next gate is open.
* **Verified (Edge and Firefox, 8/8):** waves 9/10, 17/18, 29/30 availability; blocked purchases with plenty of resources and a stale card carried in a hand-edited save (no deduction, "locked until wave N"); each missing resource alone refuses without charge; exact charges 24/0, 50/3, 80/5; Continue at 17/18/29/30 restores turrets, wave and gate and drops the stale card; no fourth turret; Retry resets to 24 and zero turrets. R3 turret behaviour (visible deployment, three independent actors, 120° sectors, terrain safety, per-turret firing, Save/Continue positions, Retry, legacy save, constrained layouts) re-verified by the adapted suite `cp4er3r-turret-browser` (Edge and Firefox pass).

## 5. D — Weapon / turret upgrade progression

R3 had made the new weapon, ESG and turret upgrades eligible from wave 1–10 at modest prices. Each of the 12 R3 entries now has a **per-tier unlock wave and price** (`waves`, `costs`); the older accepted entries, their tier gates (T2 wave 5, T3 wave 10) and effects are unchanged (the director-state gate compares each byte-for-byte), except GRENADE FAB's second tier (wave 18, 2 cells). Waves 1–9 and 10–29 keep real choices: 9–11 purchasable cards of the 37-entry table at wave 1, 19–21 at waves 5–9, 32–33 at 10–15, 36–37 from 18 (arc+plasma loadout; rifle+scatter 11 / 21 / 33 / 35–36).

| Upgrade | id | requires | earliest wave per tier | price per tier (R3-R) | R3 price |
|---|---|---|---|---|---|
| GRENADE FAB | `r_gren` | — | T1: wave 5, T2: wave 18 | 1 cell / 2 cells | 1 c / 1 c |
| SHELL BANDOLIER | `r_scmag` | scatter | T1: wave 8, T2: wave 20 | 12 scrap / 20 scrap + 1 cell | 10 s |
| CELL ECONOMIZER | `r_arcmag` | arc | T1: wave 8, T2: wave 20 | 12 scrap / 20 scrap + 1 cell | 10 s |
| PLASMA CAPS | `r_pxmag` | plasma | T1: wave 8, T2: wave 20 | 13 scrap / 22 scrap + 1 cell | 11 s |
| CLUSTER SHELLS | `r_pellet` | scatter | T1: wave 15, T2: wave 26 | 20 scrap + 1 cell / 32 scrap + 2 cells | 14 s |
| CHAIN COILS | `r_arcchain` | arc | T1: wave 16, T2: wave 28 | 10 scrap + 1 cell / 24 scrap + 2 cells | 1 c |
| ARC GROUNDING | `r_arcrange` | arc | T1: wave 17, T2: wave 27 | 18 scrap / 30 scrap + 1 cell | 12 s |
| PLASMA BLOOM | `r_pxblast` | plasma | T1: wave 17, T2: wave 27 | 10 scrap + 1 cell / 24 scrap + 2 cells | 1 c |
| BLAST DIFFUSER | `r_esgblast` | — | T1: wave 15, T2: wave 25 | 10 scrap + 1 cell / 22 scrap + 2 cells | 1 c |
| STATIC LATTICE | `r_esgdur` | — | T1: wave 19, T2: wave 30 | 12 scrap + 1 cell / 28 scrap + 2 cells | 1 c |
| RELAY TURRET | `r_turret` | — | T1: wave 10, T2: wave 18, T3: wave 30 | 24 scrap / 50 scrap + 3 cells / 80 scrap + 5 cells | 24 / 34+2c / 46+3c |
| TURRET COILS | `r_tdmg` | a turret | T1: wave 20, T2: wave 32 | 26 scrap + 1 cell / 44 scrap + 2 cells | 18 s |
| TURRET FEED | `r_trate` | a turret | T1: wave 20, T2: wave 32 | 26 scrap + 1 cell / 44 scrap + 2 cells | 18 s |
| TURRET OPTICS | `r_trange` | a turret | T1: wave 22, T2: wave 34 | 12 scrap + 1 cell / 26 scrap + 2 cells | 1 c |

Every tier costs more than in R3 (the gate asserts each is ≥ componentwise and strictly more), tier 2 always charges scrap and at least one Power Cell, and no new-weapon card is purchasable before wave 8. Mid-game tier 1 ≈ 1.2–2× the R3 price; late tier 2 ≈ 1.7–2.5× with 1–2 cells. Prices are exactly what the card shows and `buyEndlessUpgrade` charges (a defect where only the first tier's price was charged was caught by the browser suite and fixed before the final runs). Browser (Edge and Firefox, 11/11): every tier purchase at its own wave, exact charges per tier, stat effects (pellets, chains, jump, blast, magazines, ESG radius/stun, turret damage/rate/range), gating by owned weapon and by deployed turret, persistence through Save/Continue, maxed entries not offered, fresh run reset. The 8/8 gate suite also checks each entry is locked at wave first−1 and open at its first wave.

**Affordability** (CP3-E economy model through the real shop, 80 seeded 40-wave runs per build; `economy/economy.json`):

| | R3 | **R3-R** |
|---|---|---|
| runs reaching turret 1 / 2 / 3 | 94 / 91 / 89 % | **95 / 93 / 90 %** |
| median wave of turret 1 / 2 / 3 | 10 / 10 / 11 | **10 / 18 / 30** (p10–p90 10–13 / 18 / 30) |
| unspent scrap / cells at wave 10 | 85 / 6 | 106 / 9 |
| at wave 18 | 308 / 21 | 329 / 24 (turret 2 costs 50 / 3) |
| at wave 25 | 663 / 39 | 677 / 38 |
| at wave 30 | 1,039 / 55 | 967 / 48 (turret 3 costs 80 / 5) |
| at wave 40 | 1,990 / 96 | 1,827 / 84 |

The model's policy buys cheap cards first and still reaches both late turrets at their gates in ≥ 90 % of runs, ending 40 waves with >1,800 scrap unspent: the new prices are affordable, not tight, so no drop rate or schedule had to change (if you want them to bite, raise the late prices rather than the unlocks). Extraction (Milestone 50 ≈ wave 28 by expectation) never needs wave 30; the gate does not touch it.

## 6. Validation

| Suite | Edge | Firefox |
|---|---|---|
| `cp4er3r-transition-audio` (A) | **5/5** | **5/5** |
| `cp4er3r-ammo-browser` (B) | **6/6** | **6/6** |
| `cp4er3r-gates-browser` (C/D, on the final file) | **8/8** | **8/8** |
| `cp4er3r-turret-browser` (adapted R3 turret suite) | **pass** | **pass** |
| `cp4er3r-upgrades-browser` (adapted R3 upgrade suite) | **11/11** | **11/11** |
| `cp4er3-esg-browser`, `cp4er3-celebration-browser` (R3, unmodified) | **15/15, 11/11** | **15/15, 11/11** |

Node: `m43-suite --candidate` **21/21 direct, 3 RC, 2 R2, 2 R2-R and 2 R3 projections, 6/6 superseded, allOk: true**. New gates `cp4er3r-state` (exact 15-hunk boundary; scope categories; protected regions byte-identical to R3 — audio mixer/`sfxGainFrom`, enemy stats, ARC/ESG status, flying evasion, relay defence, Director wave code, DNA, M4 ambush, turret actors, weapon sync, the celebration; Runner detonation untouched; beep gain curve; squad-ammo range and ordering; `squad-support.js` untouched; turret/upgrade schedule and prices vs R3; accepted upgrades unchanged; price schedule actually charged; economy lines unchanged) and `cp4er3r-preservation` (re-runs the complete R3 gate chain on the exact-reverted R3 candidate and pins the R3-R manifest). Existing Node state tests were adapted narrowly: `endless-director-state` (normaliser for the R3-R GRENADE FAB entry) and `helpers/endless-economy-model` (player/squad positions and a read-only observe hook for the transfer-range rule). R3's own turret/upgrade browser suites assert the old prices and are superseded by the `cp4er3r-*` versions.

**Regression (Edge, existing tests unmodified):** `cp4er1-browser`, `cp4er2r-endless-browser` (Milestone 50), `cp4er2-endless-browser` (Harvester roar), `cp4er2r-browser` (Mission 4 finale), `results-flow`, `endless-unlock`, `campaign-tactics`, `campaign-economy`, `objective-hud-flow`, `endless-replayability`, `endless-economy`, `cp3e-extended`, CP4-D `squad-support-browser --section=fire` all **pass**.

## 7. Historical and superseded failures — classification

| Test | Result | Classification |
|---|---|---|
| `cp4er1-drone-browser` | fails its movement ratio (measures 0.6000, hard-codes 0.75) | by design since R3 (requested 0.60×); preserved unmodified |
| `endless-hud` | stops at line 218 (mutator sampling), same on RC, R2-R, R3 | pre-existing (two earlier stale assertions fixed narrowly in R3) |
| `endless-advancement` | stops at `start.assigned === 'ROOK'` (line 20), same on RC/R3 | pre-existing, unstable fixture |
| `cp3r` | stops at line 45, an ammo-reserve fixture (4 vs 5), same on RC/R2-R/R3 | pre-existing |
| CP4-D `squad-support-browser --section=select,ammo` | 3 assertions fail: `ammoRapidRemote`, `ammoRemoteOrder`, and "outside tolerance falls back to the remote recipient" | **obsolete by the requested change**: they place the squad 100 m away and assert the unlimited remote fallback. Superseded by `cp4er3r-ammo-browser` (same behaviours, now bounded to 5 m); preserved unmodified |

No assertion was weakened; none of the old failures is claimed fixed.

## 8. Performance

Bounded Endless workload (`cp4er3r-perf`: three turrets via the same `grantUpgrade` fixture, wave 16 with the Harvester, squad ASSIST, 1280×720). Average / p95 / worst ms, two runs each.

| | Phase | R3 | R3-R | R3 repeat | R3-R repeat |
|---|---|---|---|---|---|
| Edge | intermission | 17.8 / 18.7 / 19.2 | 17.8 / 18.5 / 19.1 | 17.8 / 18.6 / 19.2 | 17.9 / 18.7 / 19.5 |
| Edge | wave 16 | 17.8 / 18.7 / 19.2 | 17.8 / 18.6 / 19.1 | 17.8 / 18.6 / 19.3 | 17.8 / 18.6 / 19.6 |
| Firefox | wave 16 | 27.3 / 32 / 48.2 | 27.9 / 31.9 / 48.2 | 25.6 / 31.9 / 62.1 | 25.9 / 31.8 / 48.2 |
| Firefox | intermission | 26.1 / 31.7 / 47 | **35.1 / 62.2 / 78.8** | 23.8 / 31.8 / 47.8 | **31.5 / 62.3 / 94.3** |

Edge identical; Firefox wave 16 identical. **Open item:** the first 6 s Firefox intermission window showed p95 ≈ 62 ms in all six R3-R runs (35.1, 31.5, 30.7, 33.3 ms average) against ≈ 32 ms in all six plain R3 baseline runs (23.8–28.3 ms). Controls: the identical R3 file served through the non-baseline path gave 24.4/31.8 and 29.5/61.3 (one high), and R3-R with the new HUD call removed gave 32.1/61.5 and 25.4/31.9 (one high) — so headless software-rendering warm-up noise is large and I could not attribute the difference to R3-R code (the only new per-frame work is one `filter` over three squadmates). Please judge normal-profile Firefox pacing right after launch/Continue.

## 9. Source boundary, edited regions and changed files

`tests/fixtures/m43/cp4er3r-boundary.json`: **15 exact, categorised before/after hunks** from the R3 candidate (`702d9ce8…`) to this candidate (+66 lines, `chargefront.html` only; all 18 `src/` modules equal the RC manifest). Regions: (1) `RUNNER_BEEP_TIMES` helper `runnerBeepGain` and its single call in `updateArming`; (2) squad ammo: range constants, `squadOutOfAmmo`, `giveSquadAmmo` pre-check, `shareAmmo` filter, `squadAmmoAlert`/`drawSquadAmmoAlert` and its HUD call; (3) turret price/wave constants and the `r_turret` schedule; (4) the twelve `waves`/`costs` schedules, `upgradeWaveReq`/`upgradeWaveUnlocked`/`upgradeBuyable`, `nextUpgradeUnlockWave`, `upgradeCost`, the purchase-time lock check, `keepOffered` only while open, stale-card filtering on open and restore; (5) `drawEndlessUpgradeMenu` footer lines; (6) test hooks (`squadAmmoAlert`, `squadAmmoRange`, `testSetOffers`, `upgradeTable`, `buyableIds`, `nextUnlockWave`). The terminal footer moved the `[U] CLOSE` line down 8 px after a still showed an overlap; the gate suite and stills were re-run on that final file, the other suites ran just before this one-line layout change.

Tracked tests modified in R3-R: `tests/m43-suite.mjs`, `tests/endless-director-state.mjs`, `tests/helpers/endless-economy-model.mjs`. New (untracked), R3-R only: this report; `tests/cp4er3r-state.mjs`, `cp4er3r-preservation.mjs`, `cp4er3r-transition-audio.mjs`, `cp4er3r-ammo-browser.mjs`, `cp4er3r-gates-browser.mjs`, `cp4er3r-turret-browser.mjs`, `cp4er3r-upgrades-browser.mjs`, `cp4er3r-economy.mjs`, `cp4er3r-perf.mjs`; `tests/helpers/cp4er3r-source.mjs`, `tests/helpers/audio-capture.mjs`; `tests/fixtures/m43/cp4er3r-boundary.json`, `cp4er3r-candidate-manifest.json`; `_playtest/m43/cp4/e-r3-r-20261113/`.

## 10. Git preservation

Branch `milestone-4.3`, HEAD `314d45a1…` unchanged, index empty, `stash@{0}` unchanged. `verify-preservation.mjs` re-hashed all 5,850 pre-R3-R untracked files: **0 changed or missing**; the tracked changes are the preserved set plus the three reviewed R3-R test files; 322 new untracked files, all R3-R-owned; the R3 candidate snapshot equals the R3 manifest; the R3-R manifest matches the product. **Passed: true.** One side effect was repaired: the Node economy test rewrites a tracked artifact (`_playtest/m43/cp3/d/seeded.json`) on every run; it is restored from HEAD after each suite run, and a stray `suite-*` artifact dir the baseline suite created inside an older checkpoint folder was moved into this evidence folder.

## 11. Limits and manual acceptance

No video clips were recorded (stills and two WAVs are provided); audio proof is receipts plus the recording, and perceived quality is yours to judge. The Firefox idle-window item (§8) is unresolved. Prices are deliberately affordable in the model; whether the late game feels earned needs play.

- [ ] Complete M2 and start M3 with headphones: no Runner arming beeps/explosion from the distant lab fight; a Runner that arms near you still warns and explodes.
- [ ] A squadmate runs dry: `<NAME> — OUT OF AMMO` appears without aiming; `[T] GIVE CARTRIDGE TO <NAME>` only when you are within 5 m with a cartridge; T beyond 5 m or through a wall does nothing and spends nothing.
- [ ] Endless: first turret at the wave-10 shop, second only from wave 18 (50 + 3 cells), third from wave 30 (80 + 5); the terminal says which wave unlocks the next; no turret card before its wave.
- [ ] The new weapon/ESG/turret cards appear mid-game rather than at wave 10, at the listed prices; the Wave 10–29 shop still offers useful choices.
- [ ] Firefox pacing right after launch/Continue; regression feel of earlier accepted work.

Stop here for manual review. No commit is proposed or created in this checkpoint.
