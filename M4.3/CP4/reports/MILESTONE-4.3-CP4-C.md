# Milestone 4.3 — CP4-C squad formation and command arbitration

Baseline `milestone-4.3` @ `a8ec528e45f813223972b2f1836e6564424c96f1`, with the uncommitted CP4-B, CP4-B-R and CP4-B-P work preserved.
9 November 2026. Implementation and automated validation; **manual gameplay acceptance is pending** (CP4-B-P also remains pending manual acceptance). Nothing was committed, pushed, merged, reset, cleaned or staged. CP4-D was not started.

No separate CP4-A report exists in the repository; the CP4-B, CP4-B-R and CP4-B-P reports were read and their behaviour preserved.

Evidence: `_playtest/m43/cp4/c-20261109/` (original reference: `_playtest/m43/cp4/c-20261109/README.md`). Fixtures run the real `SquadMember.update()` at 60 Hz with a deterministic clock (engine paused, navigation/formation clocks replaced); native sections use real key events at normal speed. "Before" is the pre-CP4-C source, snapshotted before any edit.

## 1. Confirmed original defects (measured, Edge and Firefox identical)

| # | Defect | Pre-change measurement |
|---|---|---|
| D1 | Formation slots are never validated: targets sit inside walls (CP4-B only projects them afterwards) | 4 m / 2.4 m corridor: slot inside solid for **1,172** ticks; doorway: 64 ticks |
| D2 | HOLD anchors skip downed members (native `issueCommand`), so a revived member returns to a stale anchor | member walked back **42.7 m** to an anchor 43.5 m from where they fell |
| D3 | Evasion bypasses the player-distance limit | straggler 70 m behind with a persistent hazard: net progress **−1.7 m in 12 s**, evading 46 % of ticks |
| D4 | Evasion has no bounded duty cycle | 52 % evading over 20 s with a continuous hazard |
| D5 | Evasion steers through the navigation planner, replacing the cached route | 32 plans in 22 s around a prop wall (cached route kept: 3) |
| D6 | ENGAGE/FOLLOW flips with each target-visibility change, jumping formation targets by 2 m | **38 / 27 / 15** mode changes in 12 s, 138 m of slot-target travel |
| D7 | A blocked preferred firing spot silently falls back to the far formation spot | ROOK 34.5 m from its target (preferred 13 m) |
| D8 | RECOVER exists only as a Director state; no regroup state after combat, HOLD, defence or revive | no state change observed in the same scenarios |
| D9 | A 180° reversal flips every slot instantly | members passed within **0.03 m** of the commander |

Not reproduced as defects: persistent doorway crowding or stalls (facility openings are 12–16 m wide and the 2.4–4 m synthetic corridors were passed by the CP4-B navigation; the closest approach was 0.95 m in the 2.4 m corridor). Last-seen pursuit was already bounded at 2.5 s; the new "player moved on" cancel (8 m) produced no measurable difference in the fixture, so it is a safeguard, not a demonstrated fix. Regroup *timing* in open ground is unchanged (identical in all fixtures); D8's change is state semantics, not speed.

## 2. Implementation

New `src/squad-formation.js` (214 lines, pure logic, no scene/DOM/ammo/ability/targeting ownership; geometry predicates injected). `src/squad-navigation.js` and every other existing module are byte-identical. All locomotion still uses the accepted CP4-B/CP4-B-R navigation and room/portal router; no competing pathfinder was added.

- **Formation compression.** One squad-level level — 0 wide, 1 (×0.7), 2 (×0.45), 3 single file — shared by all three members. A level is valid only if every living slot is walkable (0.43 m clearance), reachable from the anchor by the existing `squadWalkClear`, and ≥2.0 m from the other slots. Evaluation is cadenced at 5 Hz (not per frame), also against a look-ahead anchor (≤6 m along the heading, only when the anchor is really moving) so compression starts before a gap. Compression is immediate; expansion needs the wider level valid for 0.8 s, moves one level at a time and glides over 0.5 s. Single-file ranks follow who is already nearest the anchor and re-rank only on a >2.5 m inversion, so nobody passes another in a corridor. If even single file is blocked a slot is pulled in along the file. The formation heading slews at ≤2.4 rad/s.
- **Arbitration** (per member, `squadArbiter.step`, same 0.28 s+ cadence): deterministic priority **Director RECOVERY > DEFEND_OBJECTIVE > regroup (RECOVER) > ENGAGE > FOLLOW**. ENGAGE persists 1.0 s after the last target/last-seen evidence; non-Director transitions are ≥0.6 s apart.
- **Regroup latch.** Arms once when combat ends, a defended objective ends, HOLD is left, or the member is revived, and only if the member is >12 m from its slot; ends within 5 m, after 8 s at most, never in HOLD, with a 1.5 s cooldown. It maps to the existing RECOVER behaviour (tighter slots, 22 m acquisition radius) and cancels last-seen pursuit.
- **Evasion.** HOLD still never evades. Elsewhere: not beyond 58 m from the player unless the hazard is within 2.5 m (also applies mid-evasion); leaky bucket 0.9 s (1.8× if imminent) decaying 0.35 s/s, so sustained duty ≤35 %; the step must be a clear collision-authorized segment (4 candidate directions, otherwise no evasion) and runs through a `direct` movement branch that does not touch the cached navigation route.
- **Commands.** `applySquadCommand` is shared by the 4/5/6 keys, Continue and the test hook. Every member (downed included) anchors at its current position; leaving HOLD drops stale pursuit, resets reposition timers and allows an immediate replan. A member revived in any state re-anchors where it was revived.
- **Role-aware firing spot.** Preferred range first (unchanged in open ground); if blocked or without line of sight, closer reachable spots (×0.85/0.7/0.55) with line of sight, then the old formation-spot fallback. Role ranges (ROOK 13 / VEX 22 / KADE 34; Endless weapon-based) are untouched. Target selection, `shoot()`, ammunition, abilities and `hasLOS` are unchanged.

## 3. Files changed

`chargefront.html` (tracked; **+107 / −36 lines relative to the pre-CP4-C source**, 303 / 44 versus HEAD in total): script tag, instances placed after `SQUAD_DEFS`, `SquadMember` (`revive`, `rawFormationSpot`/`formationSpot`, `updateTacticalMode`, pursuit, firing spot, `moveToward(..., direct)`, `updateEvasion`), `applySquadCommand`/`issueCommand`, one test hook change, `__cf.formationInfo()`.
New: `src/squad-formation.js`; `tests/squad-formation-{state,browser,checks,preservation}.mjs`; `tests/helpers/squad-formation-{sim,scenarios}.js`; this report; the evidence directory.
No existing test file was edited.

## 4. Formation and command state rules (summary)

| Situation | Rule |
|---|---|
| ASSIST | follow slots behind the commander; compress per §2; regroup latch after separation |
| SPREAD | ring of radius 13 (8 in RECOVER) around the commander; same compression/expansion, restored after the constraint |
| HOLD | anchor = position when ordered; no voluntary pursuit, no evasion, firing/reload unchanged; never regroups; a downed member keeps its fall position; a revived member holds where revived |
| Leaving HOLD | pursuit dropped, timers reset, regroup latched if >12 m from slot, routes replan at once |
| Door state change | navigation revision invalidates routes (unchanged CP4-B-R behaviour); locked links stay excluded |

## 5. Test results

All automated; all pass. Browser: installed Edge 157 and Playwright Firefox 159, headless, 1280×720, serialized.

- **Node:** `squad-formation-state` (11 groups: open ground stays wide, corridor compression before entry, delayed stepwise expansion, stable single-file order, degraded fit, heading slew, arbitration priorities/hold/latch/dwell, evasion duty, combat spot, bounded work, no look-ahead when stationary), `squad-formation-preservation`, `squad-navigation-state`, `-correction-state`, `combat-state`, `progression-state`, `enemy-tactics-state`, `results-state`, `relay-routing-state`, `cp3ea4-state` — **10/10 pass** (`final/state-checks.txt`).
- **Deterministic scenarios, Edge and Firefox (19 each, 38/38 assertions pass):** open-area recovery; corridor, narrow corridor, doorway, narrow doorway (compress, pass, expand); combat→follow; combat during follow; player leaves during engagement; expired pursuit memory; evasion/tether; down→revive under HOLD; down→revive under ASSIST; mode flicker; blocked firing spot; defence regroup; HOLD→ASSIST with separation; reversal; Campaign role spacing (preferred 13/22/34, measured 16.1/23.2/34.3 while engaged); Endless (18/26/34 with scatter/arc/rifle, measured 19.6/25.4/33.8).
- **Native input, Edge and Firefox (4/4 each):** keys 4/5/6 (SPREAD mean 12.3 m from the commander, ASSIST 5.1 m, HOLD drift 0 m while the commander moves 45 m, HOLD→ASSIST regroup 7.7 s); 45 randomized rapid command presses while walking (final ASSIST, no jump, 47–53 plans); HOLD→ASSIST through the M3 front, vault, decontamination and laboratory doorways (arrived 13–14 s, all HOLD anchors kept during the commander's traversal, never inside a solid); lock of the bio-lab door during the transition (nobody crossed while locked, all arrived 3.8 s after unlock).
- **Existing regression suites against the candidate, both browsers (all exit 0):** CP4-B fixtures, protected (commands, T transfer, player and squad firing, F/Z/X/Y abilities, Continue), native M2/M3/M4 ingress and exit, Endless valley/crater/ridges; CP4-B-R HOLD (M2 and M3) and facing.
- **Source boundary:** `tests/squad-formation-preservation.mjs` reverts exactly the reviewed CP4-C regions and requires a byte-identical match with the pre-change source, then re-runs the *newer* CP4-B-P boundary test (which in turn re-runs the CP4-B navigation and CP3-E audio gates) unmodified on that reverted source. The older whole-file gates (`squad-navigation-preservation`, `squad-navigation-audio`, `render-performance-preservation`) intentionally still fail on the full file, as they did after CP4-B-P; they pass through the new test. No behavioural assertion was weakened. `squad-navigation-state`/`-correction-state` extract the HTML up to `SQUAD_DEFS`, so the new instances were placed after it instead of editing those tests.

## 6. Performance observations

Combined `SquadMember.update()` cost per rendered frame (all three members: formation, arbitration, navigation, movement), 12 stationary enemies, two before / two after runs per browser in alternating order, ~12 s each:

| Browser | Workload | Mean before → after | p95 before → after | Frame p95 |
|---|---|---|---|---|
| Edge | Campaign M3 hall | 0.21–0.22 → 0.22 ms | 0.4 → 0.4 ms | 16.9–17.0 both |
| Edge | Endless | 0.13–0.14 → 0.15–0.16 ms | 0.2 → 0.3 ms | 16.9–17.4 vs 16.9–17.0 |
| Firefox | Campaign M3 hall | 0.21–0.22 → 0.23 ms | 1 → 1 ms | 33.3 both |
| Firefox | Endless | 0.12 → 0.16–0.18 ms | 1 → 1 ms | 33.3–33.4 both |

The candidate adds roughly 0.01–0.05 ms per frame on average; Firefox's default timer quantizes to 1 ms, so p95/p99 there are not informative. Frame times are unchanged within noise. Formation work is bounded by construction: one evaluation per 0.2 s, at most 35 geometry checks per evaluation in the tests (~73 checks/s), no per-frame path search; evasion no longer causes replans (32 → 3). These are short, single-machine, headless runs; I do not claim a precise cost, only no measurable regression. Frame timing in headless/SwiftShader/software-limited profiles is not representative of the user's Firefox; CP4-B-P's open Firefox pacing question is unchanged.

## 7. Remaining limitations and honest caveats

- **Door-area spacing is comparable, not better.** In 3 paired Edge repeats and 3 Firefox repeats of HOLD→ASSIST through the facility, crowding was 0.6–0.95 s before and 0.7–1.4 s after (Firefox candidate worst), closest pair at a door 0.94–1.24 m before and 0.54–1.15 m after across all runs, arrival times equal (12.7–13.4 s). No stall exceeded 1.6 s. A first run with a 1.4 m slot gap was slightly worse (2.0 s crowd on Edge) and prompted the 2.0 m gap.
- **Reversal trades one problem for another:** members no longer run through the commander (0.03 → 1.37 m) but plan count rises (11 → 51 in 30 s) and the left/right order counter rises (2 → 4; it is measured against the instantaneous heading, so slew lag counts as a flip). No assertion is made on swaps.
- Facility openings are wide, so single-file compression is exercised mainly by synthetic corridors and props; real narrow Campaign/Endless prop corridors were not separately characterized.
- The regroup latch changes state and acquisition radius, not travel time; the HUD can now show RECOVER after combat, HOLD exit or revive.
- Evasion is slightly less frequent by design (sustained ≤35 % duty instead of ~52 %); VEX and KADE have the highest evade chance and will notice it first.
- Fixtures replace the authored solids with explicit boxes; terrain, collision and AI are the product's. Native tests use deterministic regional fixtures, not a full playthrough. No listening test (audio code untouched, gates pass).
- Out of scope, untouched (CP4-D): terrain-blocked muzzle authorization, ammunition sharing/transfer eligibility, later-wave ammunition measurement.

## 8. Git preservation status

`_playtest/m43/cp4/c-20261109/preservation.json` (`node …/preservation.mjs verify`): branch `milestone-4.3`, HEAD `a8ec528e45f813223972b2f1836e6564424c96f1` unchanged; nothing staged; stash list unchanged; only tracked modification `chargefront.html`; all **4,168** pre-existing untracked files present with identical SHA-256; new untracked files outside the evidence directory: the 7 listed in §3 (plus this report).

## 9. Manual acceptance recommendations

1. Play M2–M4 in normal-profile Firefox and Edge: walk through every doorway and prop corridor with ASSIST and SPREAD; watch that the squad compresses before narrow gaps, never stands in walls, and fans out again within ~3 s of open ground.
2. HOLD at a doorway, walk away, press ASSIST; also down a squadmate under HOLD, move off, revive them: they should hold where revived.
3. Fight with the commander retreating; confirm the squad disengages, regroups (HUD shows RECOVER briefly) and ability use is not interrupted.
4. Reverse direction repeatedly in a crowd and check the slewed formation looks natural.
5. Judge Firefox frame pacing in real combat (CP4-B-P rendering acceptance is still open).

Reproduce: `node tests/squad-formation-state.mjs`, `node tests/squad-formation-preservation.mjs`, `node tests/squad-formation-browser.mjs [firefox] [--baseline] --section=sim|native|perf` (fresh `CF_ARTIFACT_DIR` each run).
