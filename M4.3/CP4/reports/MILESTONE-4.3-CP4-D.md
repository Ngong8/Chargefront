# Milestone 4.3 — CP4-D combat support and ammunition reliability

Baseline `milestone-4.3` @ `a8ec528e45f813223972b2f1836e6564424c96f1`, with the uncommitted CP4-B, CP4-B-R, CP4-B-P and CP4-C work preserved.
9 November 2026. Implementation and automated validation; **manual gameplay acceptance is pending** (CP4-B-P and CP4-C also remain pending). Nothing was committed, pushed, merged, reset, cleaned, tagged or staged; the stash and index are untouched. CP4-E was not started.

Evidence: `_playtest/m43/cp4/d-20261109/` (original reference: `_playtest/m43/cp4/d-20261109/README.md`) (index, receipts, tables, selection screenshots). "Before" is the pre-CP4-D source snapshotted before any edit. Browsers: installed Edge 157 and Playwright Firefox 159, isolated profiles, headless, serialized.

## 1. Confirmed defects and fixes

| # | Confirmed defect (measured on the pre-change build) | Fix |
|---|---|---|
| D1 | **Aimed T selection is a fixed ±34 px square around one chest point**, scaled to nothing. A crosshair 51 px off the body, or on a squadmate's feet, silently fell through to the remote fallback and gave the cartridge to someone else (KADE). | Selection is the feet-to-head body segment widened by the projected body radius plus 1.75× the old tolerance (59.5 px at 720p, scaled with canvas height). |
| D2 | **Overlapping squadmates:** the first in list order won, even when the crosshair was on the other (crosshair on VEX gave ROOK the cartridge). | The valid squadmate closest to the crosshair wins; equal gaps go to the nearer one. |
| D3 | **Contradictory prompt:** `FULLY LOADED` was derived from magazine state while T still accepted a cartridge (reserve 2/4, full magazine). | One eligibility function drives prompt, action and fallback (see §2). |
| D4 | **Terrain-blocked muzzle fire still spent ammunition.** Firing authorization used an eye-height line with a 0.6 m terrain margin, but bolts die below terrain + 0.12 at the real muzzle/aim heights. 57 of 3,500 random Campaign lanes (1.6 %, 6 elevated targets) passed authorization yet cannot reach the target. KADE spent 36 rounds in 8 s on HOLD for 0 damage; the shotgun also spent rounds. | Sampled terrain check of the real muzzle-to-aim segment before a round is spent (details §4). |
| D5 | **Repeated blocked attempts:** a squadmate whose lane was blocked retried every cooldown and stayed pinned to its target. | Blocked-fire memory: hold fire while walking to a clear-lane spot, otherwise set the target aside with exponential back-off. |
| D6 | **Restored squad inventories were unbounded:** a Continue from an inconsistent/hand-edited save restored reserve 99 and 2.7 (Campaign and Endless) beyond the capacity 4 and fractional. | Whole-number clamp to [0, capacity] after restore; legitimate values unchanged. |
| D7 | My first back-off treated a HOLD squadmate as "walking to a clear spot" (stale flag), so it never backed off (found by the final test run, fixed). | Not applied under HOLD. |

Not confirmed as defects (checked and kept): one successful transfer removes exactly one player cartridge and adds one reserve cartridge; rejected transfers change nothing; completed reloads consume exactly one reserve cartridge; no duplication through rapid key presses or Continue; no automatic refill; downed members never receive ammunition. The remote fallback range was not changed.

## 2. Updated T-key selection rules

- **Aimed (crosshair) transfer:** requires 5 m (unchanged), terrain/solid line of sight from the player (unchanged) **and** a clear camera-to-chest line (new; no selection through walls). The squadmate whose on-screen body (feet-to-head segment, widened by the projected body radius) is nearest the crosshair is chosen if within 1.75 × 34 px × (canvas height / 720). Off-screen (behind the camera) squadmates are never chosen. H (medkit) uses the same selection, so it is equally more forgiving.
- **Aimed but ineligible** never redirects: downed → `X is DOWN`; reserve full → `X reserve is full (4/4)`; no cartridges → `No reserve cartridges to give`. The aim prompt shows the same state: `[T] GIVE CARTRIDGE (RES 2/4)`, `RESERVE FULL 4/4`, `NO CARTRIDGES`; the nameplate now shows `RES r/cap`. `FULLY LOADED` no longer exists. Order: downed > full > no cartridges.
- **No aimed squadmate:** the existing global fallback, unchanged: the living squadmate with the fewest reserve cartridges that can still accept one (ties in squad order), unlimited range. Toast: `Gave 1 cartridge to KADE (remote: lowest reserve)`; failures: `Squad reserves are full` or `No eligible squadmate (the others are full or down)`.
- One cartridge per successful action; no automatic or proximity refills were added.

### Before / after examples (native T, measured screen geometry; Edge, Firefox identical)

| Case (1280×720, FOV 75) | Before | After |
|---|---|---|
| Crosshair on chest | ROOK | ROOK |
| Crosshair 22 px right of chest | ROOK | ROOK |
| Body edge 51.5 px away (outside old box, inside new region) | **remote fallback → KADE** | **ROOK (aimed)** |
| Crosshair on the squadmate's feet | **remote fallback → KADE** | **ROOK (aimed)** |
| 69.5 px beyond the body (outside new region) | KADE (fallback) | KADE (fallback) |
| Two overlapping squadmates, crosshair on the nearer (VEX) | **ROOK** | **VEX** |
| Aimed ROOK with full reserve | no transfer, "reserve is full" | no transfer, "reserve is full (4/4)" |
| 4.9 m / 5.1 m, centered | aimed / fallback | aimed / fallback |
| Wall between player and squadmate | – | fallback; occluded squadmate never selected |
| Squadmate behind the camera | – | fallback |

The same cases pass at 1920×1080 (FOV 65, tolerance 89 px), 1366×768 (75), 1024×576 (100) and 800×600 (90): expected results are recomputed from the measured geometry, with a ±2.5 px guard band at the tolerance edge. 80 rows per browser. Screenshots with the old 34 px box (red) and the new region (green): `final-v3/edge-after-select/select-*.png`. At 5 m the capture radius is about 92 px at 720p (body radius ~33 px + 59.5 px).

Tuning: 1.75× sits inside the requested 1.5–2× band. Larger values begin to overlap neighbours; the tolerance is one constant, `AIM.factor` in `src/squad-support.js`, for manual tuning.

## 3. Ammunition conservation evidence

All pass in Edge and Firefox (`final-v3/*-after-ammo`):

- Eligibility matrix (downed × reserve 0/1/3/4 × cartridges 0/1/5, 24 cases): prompt eligibility equals the action result in every case; one cartridge out, one reserve in, or nothing; no FULL label while a cartridge can be accepted.
- 20 rapid native T presses with 6 cartridges and reserves 1/2/0 → exactly 6 transfers, reserves 3/3/3, cartridges 0; total conserved; one toast per transfer. 10 presses on an aimed full-reserve squadmate change nothing.
- Fallback order with reserves 2/2/1 and 4 cartridges: KADE, ROOK, VEX, KADE.
- Reload interaction: a transfer during a reload leaves the reload consuming exactly one reserve cartridge; downed mid-reload consumes nothing until revive, then exactly one; revive never changes ammunition. In 30 s of combat fire, rounds fired equal magazine consumption exactly and each completed reload took one cartridge.
- 10 rapid V presses: crafting stops at the cap (12) and only accepted cartridges cost scrap (4 each). 8 s idle: no refill.
- Continue (Campaign): magazines, reserves, down state and player cartridges restored exactly; an interrupted reload is neither completed nor duplicated. Continue (Endless): same. Inconsistent saves: reserve 99 / −4 / 2.7 and magazine 9999 / −5 / 31.7 are bounded (**before: 99 and 2.7 persisted**).
- Not exercised natively: locker/cache pickups and the authored Mission-4 emergency supply (`sanitizeContinuedMission4State`, cache +4 clamped by `reserveCap()`); they were inspected and left unchanged.

## 4. Terrain firing results

`ChargefrontSquadSupport.terrainBlocks` samples the muzzle-to-aim segment every 1.5 m (at most 64 samples, none within 1 m of the muzzle) and blocks if the line is within 0.18 m of the terrain (bolts die at +0.12). Heights are the existing 1.25 m muzzle and 0.8/1.2/2.4 m aim heights. Only the central ray is checked; pellets spread around it. Existing solid and eye-LOS checks stay first. The check runs only when a round would be spent (≤ ~8 per second per squadmate).

| Measurement | Before | After |
|---|---|---|
| Defect lanes (authorized but truly blocked), 6 lanes × KADE/ROOK | rounds spent 1, shots spawned 1 (KADE) / 8 (ROOK), KADE damage 0 | **0 rounds, 0 shots**, blocked attempt recorded |
| Clear lanes (6 × both) | 1 round, 1 / 8 shots, damage > 0 | identical (1 round; all 8 pellets share it; all land) |
| Sustained 8 s, HOLD, defect lane | 36 rounds, 0 damage | 0 rounds, 6 blocked attempts (back-off) |
| Sustained 8 s, ASSIST, defect lane (can reposition) | 32 rounds, 15 damage | 17 rounds, **208 damage** after walking to a lane-clear spot (8 blocked attempts) |
| Authored tall wall | 0 rounds | 0 rounds (unchanged) |

Covered terrain shapes: ridge, 1.3 m low ridge, rising slope, a ramp the line grazes, a raised plateau (elevated enemy; clear over the lip), a hill and flat ground (Node tests, including bounded sample counts for 70 m and 500 m lanes), plus authored solids; the browser tests use the real Campaign terrain. Terrain geometry was not modified. Ground truth for the audit is an independent 0.5 m sampler; agreement with the product check: 0 false blocks in 3,500 lanes.

Repositioning: the existing role-aware firing spot now requires a clear fire lane (preferred range first, then closer spots), and the spot picker reports whether the lane is clear. A squadmate walking to a clear-lane spot holds fire instead of being set aside.

## 5. Endless sustainability measurements

Method: real Endless waves 12, 24 and 40 at normal speed (Edge; wave 24 also in Firefox), default squad (scatter/arc/rifle) and all-rifle squad, starting supply (cartridges 6, squad reserve 3 each, capacity 4, magazines full), 150 s window from wave start. The squad is made effectively immortal (so ammunition *demand* is not cut off by deaths) and the commander is invulnerable and idle (no player fire), so all damage is squad damage; waves are therefore not cleared in the window. Instrumentation wraps `shoot()` and enemy `takeDamage`; "into terrain" uses the independent 0.5 m sampler. **No supply, price, drop, upgrade, Director or enemy value was changed.**

Unsupplied (Edge, candidate; `endless/tables.md` has before runs and Firefox):

| Wave | Squad | Rounds R/V/K | Total | Damage / round | Reloads (cartridges used) | Empty s | Dry |
|---|---|---|---|---|---|---|---|
| 12 | default | 40/53/144 | 237 | 16.3 | 5 | 3.9/2/4 | none |
| 12 | all-rifle | 82/65/54 | 201 | 6.1 | 3 | 2/2/2 | none |
| 24 | default | 14/21/50 | 85 | 16.3 | 1 | 0/0/2 | none |
| 24 | all-rifle | 71/89/68 | 228 | 8.4 | 3 | 2/2/2 | none |
| 40 | default | 36/37/105 | 178 | 19.6 | 4 | 2.1/2/4.1 | none |
| 40 | all-rifle | 75/57/100 | 232 | 6.7 | 4 | 2/1.9/4.1 | none |

Pre-change runs of the same matrix: default 166–215 rounds; **all-rifle at waves 24 and 40: 450 and 481 rounds, 8–9 reloads (all three starting reserve cartridges per member consumed), and ROOK dry (mag and reserve 0) for 6.9 s from 143 s at wave 40.** The same configuration ran 228 rounds in the candidate run: run-to-run variance (aggression timing, Director rolls, one seed per run) is larger than any effect of this checkpoint, so before/after totals are not comparable and no improvement is claimed from them.

Findings:
- **Rounds spent into terrain: 0 in every run**, and old-style blocked attempts: 0. The Endless arenas did not reproduce D4 in these workloads; the defect lives in uneven Campaign terrain. Candidate blocked attempts: 0 except wave 40 supplied all-rifle (6 and 8).
- **Default squad:** 85–330 rounds / 150 s, 1–8 reloads per squad, damage 14–22 per round; never dry unsupplied.
- **All-rifle squad:** rifles fire at 0.16 s (6.25 rounds/s, magazine 50 empties in 8 s) at ~6–10 damage per round, so they use 3–4× the cartridges of the default squad per unit of damage; unattended, their starting reserve lasts roughly 2.5 minutes of sustained fire.
- **Supplier workload** (scripted T every 2 s while cartridges exist; craft when empty; `endless/edge-after-supplied`): 4–11 transfers and 0–5 crafted cartridges (0–20 scrap) per 150 s window across all six workloads; no dry time anywhere. That is roughly 2–4 T presses and 0–8 scrap per minute.
- **Conclusion:** the current economy does **not** create unintended starvation for the default squad or for an attended all-rifle squad; an unattended all-rifle squad can run its starting reserve dry in waves 24–40. That is a consequence of an intentional rifle loadout (high rate, low damage), not a measured bug, so **no balance change is proposed or made**. If manual play shows frustration, candidate levers for a separate approval (not implemented): a lower squad-rifle fire rate or higher squad rifle damage per round, or reserve capacity 5 for all-rifle loadouts. Each would need its own measurement.
- Limits: one seed and one 150 s window per cell, idle commander, immortal squad, no wave clears, Edge-heavy (Firefox wave-24 spot checks only).

## 6. Combat support observations (real combat, normal speed)

- Role-aware ranges on clear lanes: engaged means 16.1 / 23.2 / 34.3 m against preferred 13 / 22 / 34 (identical before and after; Endless weapon ranges are covered by the CP4-C suite which also passes).
- Under pressure (7 aggressive enemies, squad at 60 % health, manual Z/X/Y plus autonomy; 5 of 7 killed in 24 s under ASSIST): all three roles engage and fire real rounds, ROOK Bulwark and KADE Designator activate manually, VEX Medic Pulse activates autonomously (same sources as before), no jump, never inside solids, no squadmate lost.
- HOLD during combat: drift 0 m for all three, all still fire, 7/7 enemies killed in 24 s; no pursuit or evasion.
- Disengage/regroup: after combat ends and the commander moves 40 m the squad is within 9 m in 7.0 s (unchanged).
- Blocked lanes: no ammunition lost; repositioning around the obstruction works (§4). No weapon damage, capacities, ability strength or cooldowns were changed.

## 7. Performance comparisons

Combined `SquadMember.update()` cost per rendered frame (all three members), 12 stationary enemies, two before and two after runs per browser in alternating order, ~12 s each:

| Browser | Workload | Mean before → after | p95 before → after | Frame p95 |
|---|---|---|---|---|
| Edge | Campaign hall | 0.23–0.24 → 0.23–0.24 ms | 0.4 → 0.4 ms | 16.9 both |
| Edge | Endless | 0.15–0.17 → 0.15–0.18 ms | 0.3 → 0.3 ms | 16.9–17.0 both |
| Firefox | Campaign hall | 0.23 → 0.24–0.28 ms | 1 → 1 ms | 33.3 both |
| Firefox | Endless | 0.13–0.15 → 0.12–0.19 ms | 1 → 1 ms | 33.3 both |

Micro-costs (3,000 calls): the aim query is 3–6 µs before and 4–10 µs after (called once per frame by the HUD and once per T/H press); the terrain lane check is 1.7–2.7 µs per call (random 45 m lanes). Firefox's default timer quantizes small CPU measurements to 1 ms, so its p95/p99 are not informative; the means differ within run-to-run noise. No rendering code was touched (the CP4-B-P visibility pass and minimap path are byte-identical; the boundary test proves it). Short single-machine headless samples; no regression measured and no precise cost claimed.

## 8. Tests and validation

- **Node (11/11 pass, `final-v3/state-checks.txt`):** `squad-support-state` (tolerance scaling, selection, eligibility matrix, remote fallback, terrain shapes incl. the documented eye-LOS gap, blocked-fire memory), `squad-support-preservation`, `squad-formation-state`, `squad-navigation-state`, `-correction-state`, `combat-state`, `progression-state`, `enemy-tactics-state`, `results-state`, `relay-routing-state`, `cp3ea4-state`. `squad-formation-preservation` (the CP4-C whole-file gate) now **fails on the full file by design**, exactly like the CP4-B and CP4-B-P gates did after their successors; it passes through the new test below.
- **Browser, final source, Edge and Firefox, 8/8 sections pass:** fire (3 datasets), select (80 rows each), ammo (9 datasets), support (4) — plus the matching before-runs recorded for comparison.
- **Regression against the final candidate, both browsers, all exit 0 (`regression-v2/`):** CP4-B fixtures, protected (commands, T transfer, firing, abilities, Continue), native M2/M3/M4 ingress/exit, Endless valley/crater/ridges; CP4-B-R HOLD and facing; CP4-C simulation (19 scenarios) and native input (4 scenarios).
- **Source boundary:** `tests/squad-support-preservation.mjs` reverts exactly the reviewed CP4-D regions of `chargefront.html` (and the two reviewed lines of `squad-formation.js`) and requires a byte-identical match with the pre-CP4-D source, requires every other module (navigation, combat, progression…) unchanged, then re-runs the CP4-C boundary test, which in turn re-runs the CP4-B-P, CP4-B and CP3-E audio gates, unmodified apart from the allowance for the new module. No behavioural assertion of an older test was weakened.

Honest process notes: the first final matrix exposed D7 (HOLD back-off), which prompted a fix and a full serialized re-run (`final-v3`); an intermediate re-run was invalidated because two harness processes overlapped (kept as `superseded-final-v2-overlapped-runs`); the earlier receipts are kept under `final/` and `regression/` as superseded. The Endless receipts predate the HOLD fix, which cannot affect them (HOLD unused).

## 9. Changed-file inventory

| File | Status | Change |
|---|---|---|
| `chargefront.html` | tracked, modified | **+72 / −39 lines over the pre-CP4-D source** (374/82 vs HEAD in total): `squad-support.js` script tag; `squadAimInfo`, aim prompt, `giveSquadAmmo`/`shareAmmo`; fire-lane authorization, blocked-fire memory, set-aside in acquisition, clear-lane combat spot; `clampSquadInventory` at three restore sites; `__cf.squadFireInfo/squadAimInfo` diagnostics |
| `src/squad-support.js` | new (214-line pure module) | selection, eligibility, remote fallback, terrain lane, fire memory |
| `src/squad-formation.js` | untracked CP4-C file, **modified** (authorized) | `combatSpot` reports whether the picked spot has a clear lane (2 lines); original retained in `prepatch/` |
| tests | new | `tests/squad-support-{state,browser,select,ammo,combat,perf,endless,checks,preservation}.mjs`, `tests/helpers/cp4d-session.mjs`, `tests/helpers/squad-support-scenarios.js` |
| docs/evidence | new | this report; `_playtest/m43/cp4/d-20261109/` |

No pre-existing tracked source other than `chargefront.html` changed; `src/squad-navigation.js`, `combat.js`, `progression.js` and every other module are byte-identical.

## 10. Git preservation verification

`node _playtest/m43/cp4/d-20261109/preservation.mjs verify` (`preservation.json`): branch `milestone-4.3`; HEAD `a8ec528e45f813223972b2f1836e6564424c96f1` unchanged; index empty; stash list unchanged; only tracked modification `chargefront.html`; of the **4,393** pre-existing untracked files all are present and byte-identical **except `src/squad-formation.js`** (the authorized modification above; it is why the script exits non-zero). Twelve new untracked files outside the evidence directory (the module, nine test files, two helpers) plus this report.

## 11. Outstanding issues and manual acceptance recommendations

- **Tune the selection by hand:** play at your usual resolution/FOV; the capture region is about 92 px radius at 5 m (720p). If it grabs a squadmate while aiming at an enemy behind them, lower `AIM.factor`; if it still feels tight, raise it toward 2.0.
- Verify the new prompts read well in the HUD in motion (RES r/cap, RESERVE FULL, the "(remote: lowest reserve)" toast) and that the `[T]` label never disagrees with the result.
- Check on rough Campaign terrain (M1/M2 ridges) that squadmates stop wasting ammunition into slopes and re-position sensibly; the central-ray check ignores pellet spread and bolt width, so an occasional grazing pellet is still possible.
- Endless balance: play waves 20–40 with an all-rifle squad and decide whether the supply workload (≈2–4 T presses/min) feels fair; the measurements are idle-commander upper bounds on squad demand.
- Still pending acceptance from earlier checkpoints: CP4-B-P rendering/Firefox frame pacing and CP4-C formation behaviour.
- Not covered: native locker/cache pickups, a full unaided Campaign playthrough, listening tests (audio untouched).

Reproduce: `node tests/squad-support-state.mjs`, `node tests/squad-support-preservation.mjs`, `node tests/squad-support-browser.mjs [firefox] [--baseline] --section=fire|select|ammo|support|perf`, `node tests/squad-support-endless.mjs [firefox] [--baseline] --mode=unsupplied|supplied --waves=12,24,40` (fresh `CF_ARTIFACT_DIR` each run).
