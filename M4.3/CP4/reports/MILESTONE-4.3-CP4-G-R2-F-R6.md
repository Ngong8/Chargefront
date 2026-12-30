# Milestone 4.3 CP4-G-R2 + CP4-F-R6

Working candidate on `milestone-4.3`, layered on the uncommitted R5/R1 working tree. No commit, push, merge, reset, stash, clean, branch switch or CP5 work. Prior candidate files and the initial Git inventory are retained in `baseline/` (original reference: `_playtest/m43/cp4/gr2-fr6-20261115/baseline/`).

Review: live motion gallery (original reference: `_playtest/m43/cp4/gr2-fr6-20261115/INDEX.html`). Evidence root: `gr2-fr6-20261115/` (original reference: `_playtest/m43/cp4/gr2-fr6-20261115/`). Earlier diagnostic failures are retained alongside later verified runs.

## Implementation by objective

1. **Mouth origins.** Both original projectile factories used fixed actor-centre offsets. `hostileMuzzle` samples the existing animated Spitter maw or Screecher beak after synchronizing the release pose, actor position, scale, yaw and ancestor matrices. Local outlets are Spitter maw `(0.115,0,0)` and Screecher head `(0.50,0,-0.06)`, just beyond their existing teeth/beak. Acid's constructor adds 0.9 m internally; the caller compensates exactly. No new mesh or hit sphere is used. Projectiles do not collide with their owner. Damage, projectile speed, acid-pool damage and normal attack cooldowns remain unchanged.

2. **Ballistic Artillery.** `mortarElevation` solves the high arc at the existing **17 m/s** launch speed, with gravity **6.5 m/s²**. `aimMortar` iteratively accounts for the animated cannon outlet and body pitch; elevation turns at 4 rad/s before preparation can commit. Release comes from local bore distance 0.89 along the existing 0.7-rad cannon axis. Recovery settles the barrel toward its original elevation. Mortars integrate `p += v·dt − ½g·dt²`, `vz -= g·dt`; life is the solved flight time plus 0.5 s, with a three-second minimum. This replaces the old fixed three-second straight-moving shot.

   The existing ranged range **40 m**, base damage **24**, splash radius **5.5 m**, cooldown **2.25 s** and wind-up **0.65 s** remain. Gravity was initially 8; maximum-range validation found that this could leave Artillery holding outside its physical envelope. The final 6.5 setting supports its normal 40–43 m engagement window on level ground. If elevation makes an arc impossible, the actor advances toward the same target and refuses to fire until a solution exists. There is no straight-line fallback or homing.

   The existing ARC swept 3D surface-contact routine now handles mortar walls, ceilings and terrain. The older 2D footprint-entry check could miss a ceiling while already beneath its footprint; the new check finds the incoming contact, including vertical entry. Splash retains a single damage path, with spherical distance, solid and terrain occlusion. Direct contact does **not** add a second direct-damage hit. Spherical falloff also prevents an explosion high above a unit from using the old horizontal-only damage cylinder. Existing impact, debris/sparks and positional explosion audio are reused.

3. **Harvester slam.** No mission dependency required the ranged glob, so it is removed from the boss attack branch. The replacement is a **7.5 m**, **0.95 s** warned slam with a **6 s** special cooldown and **75% of the actor's current melee damage** (30 base Campaign damage). The body braces and both scythes rise; a real impact event drives the downward strike, brief debris and recovery. Each eligible player/squad target is considered once, with radius, height and solid/terrain LOS checks. A committed slam lands even if its target escapes, and an escaped target receives no damage. Invalid/dead targets and ordinary combat interruptions still cancel according to existing semantics. No persistent warning ring is added.

   Ordinary **40-damage**, **4.8 m**, **1.85 s** scythe attacks remain available while the special recovers. Slam release imposes at least 1.2 s recovery before ordinary melee. Because base speed 3.7 m/s is below walking retreat, the boss uses a closing stride outside 7.5 m with a visible valid target: base speed ×1.55 in Campaign and ×1.8 in Endless. It returns to existing movement nearby and stops intentional movement while bracing. Sprinting and leaving the warned radius remain viable escapes. This is an intentional boss combat adjustment; HP, base stats, hitboxes, rewards, roar, spawn events and progression are unchanged. The deferred head hit sphere remains deferred.

4. **Runner/Tunneler fuse organs.** Existing rear body/glow primitives are extracted into a merged `cfFuse` pivot. Only that organ grows, by up to 18% length / 42% width / 48% height over the existing two-second fuse. The shared glow batch intensifies its light. Root scale and limb roots remain unchanged. Original arming, movement lock, beeps, blast values, once-only detonation, premature-death cancellation and Tunneler emergence logic remain.

5. **Brute arms.** `rollBruteArm` chooses one side at committed wind-up, with 50/50 probability. The existing front-limb pivots provide shoulder/arm wind-up, torso twist, one-arm contact and recovery. The real melee damage event now emits the release cue. The selected arm reaches its contact pose without residual smoothed anticipation reducing its extension; the opposite arm stays relaxed. Damage, range, cooldown, hit rules and collision size are unchanged.

6. **Hostile rings removed.** All twelve families stop constructing `threatRing`; Support also stops constructing `supportAura`. They are absent, rather than hidden meshes updated every frame. Support still charges and releases its crown/central-organ pulse only after real HP gain. Shielded's shield shell, Screecher's travelling sonic effect, impact/explosion effects, player/squad abilities and objective guidance remain.

7. **M3 cutoff.** The simulation mission timer authorizes new bay launches only while elapsed time is **less than 85 s**. Checks exist in wave scheduling, `updateM3DroneBayDeployment`, direct `deployBayDrone` and director authorization. A launch already begun may finish; existing enemies are not removed. The objective remains 90 s and retains the existing transfer/survivor behaviour. The saved timer governs Continue/Retry restoration, without callbacks or wall-clock scheduling.

   R5 remains two external six-cradle groups, the same physical ingress routes, paired waves, **4/5/6** active caps, **5.6/5.0/4.8 s** intervals, M3 **50/40/10%** bursts and the existing burst recovery. Both optional turrets retain **120 HP**, **14 damage / 1.1 s**, destruction persistence and Drone priority. M4/Endless bay spawning and single-shot Drone policy remain unchanged.

8. **Smooth aiming.** `combatTurn` uses a shortest-angle error and a bounded angular step in simulation time. Hostile yaw rates are boss 3, Brute/Carrier/Artillery 4, Spitter 6, Screecher 8, Drone 9 and other families 7 rad/s. Directional hostile release requires yaw alignment within 0.12 rad; ranged pitch also converges before release. A committed preparation briefly holds while reacquiring alignment. Drone continuations cancel when aim becomes invalid. Omnidirectional healing, self-detonation and slam damage do not require directional alignment.

   Squad yaw uses 8 rad/s; the existing rifle pivot raises and aims in pitch at 6 rad/s. Both normal update and direct `shoot()` require alignment within 0.12 rad. Fire cooldown continues to tick while turning; no artificial aim-delay timer is added. Laboratory and Endless turret heads turn independently of their bases at 6 rad/s yaw and 4 rad/s pitch, with 0.06-rad firing tolerance. Endless muzzles now follow the actual pitched barrel, and a final muzzle LOS check prevents a shot after fresh occlusion. Navigation, formations, sectors and target-selection policies retain their existing implementations.

9. **Arrival/death corrections.** Flying arrival now runs the normal visual update, so wings/rotors move during entry. Drone arrival approaches its actual hover endpoint. Wing phase uses the actor's simulation-time animation clock. Screecher death preserves its current altitude, falls with acceleration 18 m/s², folds/tumbles and fades for 0.35 s after reaching the ground. Death gameplay accounting still happens immediately and once. Ground-family emergence/death and Drone's explosion/pop retain their existing lifecycle.

## Spawn / death audit

| Family | Arrival and combat transition | Death / removal | Correction / result |
|---|---|---|---|
| Skitter | Existing ground emergence, scaled growth; combat after emergence | Existing topple/shrink, ~0.9 s removal | Attached gait retained; unit ring removed |
| Shielded | Same emergence with existing shield state | Topple/shrink; shield lifecycle retained | Ring removed; shield shell retained |
| Runner | Existing ground emergence | Fuse explosion once, or ordinary killed corpse; removal retained | Rear organ swells; killed fuse cancels |
| Tunneler | Existing underground/emergence and later burrow identity | Existing self-detonation or killed corpse | Rear organ swells; emergence timing retained |
| Spitter | Existing ground emergence | Attached neck/legs topple with body | Mouth-origin correction; ring removed |
| Artillery | Existing ground emergence | Existing braced-legged topple/shrink | Ballistic bore aim; ring removed |
| Support | Existing ground emergence | Existing topple/shrink | Crown/heart healing feedback; ground aura removed |
| Brute | Existing ground emergence | Existing large-body topple/shrink | One-arm attacks with intact shoulder roots; ring removed |
| Carrier | Existing emergence; brood spawning rules retained | Existing burst/offspring policy and corpse cleanup | Ring removed; hit radius unchanged |
| Screecher | Existing 1.6 s sky entry from ground +52 to hover ~6 m | Continuous loss-of-flight fall, fold/tumble, ground fade/removal | Fixed skipped arrival wings and ground teleport on death |
| Drone | Existing sky entry, or separate physical bay hatch/launch; no M3 initial sky garrison | Existing brief explosion/pop and ~0.18 s removal | Rotor continuity during entry; physical bays unchanged |
| Harvester | Existing eruption, facility-exit wait, roar and boss spawn events | Existing topple/shrink, boss rewards/progression retained | New slam/closing stride; hitbox unchanged |

All twelve were exercised through actual actor update, arrival, repeated death calls and cleanup. Each recorded one kill and removed its actor. The four initial M3 laboratory Drones and separate bay population remain distinct.

## Validation and failure investigation

Validation receipts, exact browser/source versions and captured transforms are in `final/`, `regress/`, `extra/` and the named supplementary directories. Initial diagnostics are not presented as final passes.

- Focused mouth-origin checks cover multiple headings/scales and actual projectile creation. Mortar checks include barrel direction, ascending/descending motion, 40–43 m range, uphill/downhill targets, unreachable elevation, wall/ceiling contacts and one splash hit. Close-combat checks cover slam, ordinary melee fallback, escape/occlusion and real closing movement. Fuse and Brute checks cover event counts, cancellation, limb roots and a 100,000-roll arm sample (**50,085 left / 49,915 right**).
- Aim checks cover shortest-arc movement at 120/60/30/20 Hz, stationary/moving/behind targets, no early directional release, Drone burst cancellation, squad weapon raising and both turret systems. All-family lifecycle checks cover arrival, death, kill accounting and removal. Ring absence and successful Support healing are checked for the current models.
- M3 tests cover direct/wave/director cutoff, a launch finishing after cutoff, checkpoint restoration and the 90-second transition. Existing R5 entry-path, burst, full-defence, CP4-G structure/model, squad-sector and relevant Node combat/progression/director/economy/navigation/formation checks are included.
- The original R1 test waited indefinitely for a now-removed boss glob. Its original file is retained in `baseline/`. The R2-aware path checks the five continuing ranged families, requires the Support aura to be absent and delegates replacement-boss behaviour to the new slam test. All other emission-count, false-heal, interruption, checkpoint, pool-capacity, rotor and wing-root checks remain. Recoil timing now compares displacement along the aimed bore, rather than assuming its local X component stays fixed as barrel elevation changes.
- The original R4 fixture artificially advances and repeatedly clamps elapsed time at 85 s. The incoming build can keep spawning there; R6 cannot. A diagnostic Edge run peaked at five rather than its asserted six, while the exact incoming source passed. The optional `--real-clock` mode retains every assertion and exercises the full real-time defence; both browser runs pass with stage peaks 4/5/6. The earlier accelerated failure is retained.
- The squad isolated-LOS fixture originally called `shoot()` on an unaligned actor. Its setup now aligns the controlled shooter and fixes spread to the neutral midpoint before the same terrain/cover/ammunition assertions. Removing per-instance ring materials changes Three.js UUID consumption of Math.random; a stochastic clear-lane shotgun miss was traced to the shifted stream, while normalized squad shot/damage/pellet/spread source remains exact. This LOS probe now isolates authorization from rendering and spread randomness; no assertion is lowered. New aim tests separately prove that an unaligned shooter cannot fire. Two native ammunition-key assertions (`ammoRapidRemote`, `ammoRemoteOrder`) fail on both the incoming source and candidate in the current browser harness; transfer rules, reload, crafting, save bounds, Continue and live assist/HOLD combat checks pass. The legacy `supportRoleSpacing` range assertion also reproduces on incoming and candidate source (35.3 m versus its 13 m expectation in the fire+support harness context), while the dedicated M3 sector/recovery tests and live assist/HOLD combat checks pass. No product ammo/UI or formation changes were made to suppress these inherited failures.
- Early diagnostic setup errors (below-terrain downhill target, stale squad fixture height, out-of-range Brute target and test-only overlay syntax) were corrected in fixtures. The ceiling test exposed a product collision defect, which was fixed with swept 3D contact rather than relaxing its assertion.

## Encounter / performance measurements

The existing deterministic 90-second R5 defence fixture compares with its incoming R1 receipts. These are controlled scenarios, not a completed human difficulty acceptance pass. The model changes alter renderer UUID consumption of the shared random stream, so a common fixture seed does not guarantee identical later combat rolls:

| Edge scenario | Incoming → R2/R6 projectiles | Potential raw damage | Effective HP loss | Peak live | Turrets at 90 s / Commander rounds |
|---|---:|---:|---:|---:|---|
| Squad-supported, passive Commander | 114 → 101 | 1368 → 1212 | 370 → 370 | 6 → 6 | Both destroyed in both runs |
| Unattended | 89 → 74 | 1068 → 888 | 247.2 → 240 | 6 → 6 | Both destroyed in both runs |
| Commander actively shooting | 2 → 1 | 24 → 12 | 12 → 0 | 5 → 4 | Incoming 108/120 HP → candidate 120/120 HP; 210 → 207 rounds |

The last-five-second cutoff and alignment requirements reduce cumulative projectile opportunity; no compensating player/squad HP or weapon increase is used. Sustained paired escalation remains. Raw damage is projectile count × damage, not guaranteed applied damage; invulnerability/downed-unit limitations of the inherited fixture still apply. Source comparison verifies R5 settings and non-M3 spawning policies.

Final focused receipts are indexed in `final-validation.json` (original reference: `_playtest/m43/cp4/gr2-fr6-20261115/final-validation.json`): **36 passing browser reports / 226 assertions**, plus the eight passing Node suites. Edge 157 and Firefox 159 both pass the following groups:

| Group | Edge | Firefox |
|---|---|---|
| Mouth origins; final mortar range/arc/contact/damage; slam/melee/chase; fuses; both Brute arms | PASS | PASS |
| Smooth aim, actual release authorization, burst cancellation, both turret systems | PASS | PASS |
| All-family arrival/death/cleanup; no hostile rings; real Support healing | PASS | PASS |
| M3 85 s cutoff/checkpoint; R5 native entry paths; full 90 s defence | PASS | PASS |
| CP4-G model structure; R2-aware R1 presentation; R5 burst distribution/timing/damage | PASS | PASS |
| R4 pressure using real mission time; M3 sectors / recovery / ability VFX | PASS | PASS |
| Isolated squad terrain/cover fire, live assist/HOLD combat and regroup | PASS | PASS |

The broader legacy squad suite is **not** reported as wholly passing: its two native ammo-key assertions and the role-spacing assertion reproduce on the incoming build, as documented above. `squad-los-neutral-edge/` is the final isolated Edge fire receipt; the final Firefox fire checks are in `verified/firefox-squad-support-browser/`, whose only failure is the inherited role-spacing check.

The actual AI mortar probe emits one 24-base-damage shell and applies one falloff hit: **21.278 at 12 m**, **20.909 at 40 m**, **21.102 at 42 m** in the controlled fixture, identical in Edge/Firefox. A ceiling contact occurs at z9.9 against an underside at z10 and causes no damage to the distant test target. An unreachable elevated target causes **4.5 m of real approach movement in one simulation second**, with no shot. The Harvester chase probe reduces a walking-retreat gap from **12 to 10.128 m in six seconds**; an escaped committed slam lands with zero damage to the escaped player. These are bounded functional probes, not proof against all solo kiting strategies; the preserved boss escorts and human encounter acceptance remain important.

### Performance

Matched 24-priority-attacker scenes use a live sample, a frozen attack-pose render with projectiles/impacts cleared, and isolated transform-update CPU loops. No concurrent browser tests/encoding run during the measurements. The warm Edge repeat uses 12 s warm-up so the longer mortar flight does not defer its first impact shader compilation into the measured window.

| Measurement | Incoming R1 | R2/R6 | Evidence |
|---|---:|---:|---|
| Frozen scene draw calls (both browsers) | 1195 | **1141** | 54 fewer calls, about 4.5%; no substantial CP4-G regression |
| Warm Edge live mean / p95 / p99 ms | 23.4 / 33.5 / 50.1 | **22.6 / 33.5 / 50.0** | `verified/edge-perf-{before,after}` |
| Warm Edge frozen mean / p95 / p99 ms | 20.1 / 33.4 / 33.5 | **18.9 / 33.4 / 33.5** | Same repeat |
| Warm Edge animation CPU, microseconds/enemy update | 2.035 | **1.597** | Median of seven loops; small measurements vary with JIT/load |
| Firefox live mean / p95 / p99 ms | 38.7 / 66.7 / 83.4 | **38.4 / 66.7 / 83.3** | `perf/firefox-{before,after}`, initial 5 s warm-up |
| Firefox frozen mean / p95 / p99 ms | 34.1 / 50 / 66.7 | **30.8 / 50 / 50** | Same pair |
| Firefox animation CPU, microseconds/enemy update | 1.181 | **1.389** | About +5 microseconds for all 24 actors |

The first 5 s-warm-up Edge pair was slower (25.1→30.1 ms live mean; 22.1→24.8 ms frozen mean). That receipt is retained in `perf/`. It includes late shader compilation and system/frame-pacing variation; the separate warm repeat does not reproduce a sustained slowdown. Firefox's first pair is broadly stable. The final Edge repeat and final mortar tests/recording share source SHA `1b47435d18aa7f1ccd72a2b1f8e6fee423e513bc5db9a9d5a02df3ad735d3276`. Firefox's performance receipt precedes the final dynamic-flight-lifetime cleanup; final-source Firefox mortar/aim/presentation behaviour is separately retested.

Existing pivots/shared materials and merged meshes remain. Runner/Tunneler gain one articulated merged organ and lose one ring; all other families lose their ring, and Support additionally loses its aura. The shared instanced glow/muzzle batch is reused. No new point lights, per-frame geometry/material construction or external runtime dependency is introduced. Projectile/impact constructors retain their pre-existing per-emission allocation model. These headless software-rendered timings do not certify a real GPU.

### Motion evidence and reproduction

The gallery (original reference: `_playtest/m43/cp4/gr2-fr6-20261115/INDEX.html`) contains **12 short MP4 clips**, before/after real-release images for the five continuing ranged families, links to the preceding R1 evidence, full master recordings and event receipts. It includes all eight requested review subjects; the final-gravity mortar clip supersedes the earlier prototype. MP4 clips are decoded/re-encoded from recorded gameplay through the native browser codec to avoid stream-copy keyframe pre-roll. Playback/seek at 1280×720 is verified in `gallery-qa-final/`. The raw recordings and earlier stream-copy cuts remain for audit.

Run with a fresh `CF_ARTIFACT_DIR` for each command and set `PLAYWRIGHT_PACKAGE` to the existing local bundled Playwright path (the shared helper's historical default path may be stale on an updated Codex runtime):

```powershell
node tests/cp4gr2-origins.mjs
node tests/cp4gr2-mortar.mjs
node tests/cp4gr2-close-combat.mjs
node tests/cp4gr2-fuses.mjs
node tests/cp4gr2-brute.mjs
node tests/cp4gr2-rings.mjs
node tests/cp4gr2-aim.mjs
node tests/cp4gr2-arrival-death.mjs
node tests/cp4fr6-cutoff.mjs
node tests/cp4gr1-attack-presentation.mjs --r2
node tests/cp4fr4-pressure.mjs --real-clock
node tests/cp4fr5-combat.mjs
node tests/cp4fr5-defence.mjs
node tests/cp4fr5-entry-paths.mjs
node tests/cp4fr3-sectors-vfx.mjs
node tests/cp4g-creature-models.mjs
node tests/squad-support-browser.mjs --section=fire,support
node tests/cp4gr2-review.mjs
node tests/cp4gr2-perf.mjs --warm
```

Append `firefox` for the Firefox checks; `--before --warm` on the new performance script uses this refinement's exact incoming R1 snapshot. Legacy failure comparisons use `--incoming` on the squad/R4 diagnostics. Product-module parsing and relevant `git diff --check` also pass.

## Manual acceptance / limitations

1. Review the gallery's short live clips and before/after release frames. Listen in the game for mortar launch/impact, fuses and per-shot Drone audio; browser recordings are silent.
2. At ordinary FPS distance and from the side/front, check mouth release attachment while moving and turning, ceiling/doorway clearance and mortar barrel recovery. Try low ceilings, a raised target and a downhill target. Mortars intentionally collide with cover and cannot fire an impossible arc.
3. In M4 and Endless, retreat while shooting the Harvester, then sprint/reposition during its braced warning. Confirm closing pressure, an avoidable slam, distinct ordinary scythes and unchanged boss kill/progression/rewards. Boss balance still needs a human playthrough with its escorts and real weapon choices.
4. Check Runner/Tunneler warning readability, premature kills, underground emergence and limb contact; review both Brute arms while moving. Confirm no hostile ground selection/status rings.
5. Test moving/behind/rapidly switched targets for squad, Drones and each turret. Confirm doorway recovery, separate defensive sectors, shield/death/stun poses and no sideways discharge.
6. Save/pause/Continue around 84.9/85/89.9 s; Retry from results; enter M3 from Mission Select and actual M2 progression. Existing bay launches may complete after 85, but new ones must not begin. Surviving Drones remain through the accepted transition.
7. Measure on the real GPU in a crowded encounter, including cold effects. Headless software-rendered timings are comparative and do not certify real-GPU frame pacing. Inherited native ammo-key and role-spacing harness failures remain listed above; unrelated input behaviour was not redesigned.

## Changed files / Git handoff

Product: `chargefront.html`; documentation: `README.md`, this report. New tests: `tests/cp4gr2-origins.mjs`, `tests/cp4gr2-mortar.mjs`, `tests/cp4gr2-close-combat.mjs`, `tests/cp4gr2-fuses.mjs`, `tests/cp4gr2-brute.mjs`, `tests/cp4gr2-rings.mjs`, `tests/cp4gr2-aim.mjs`, `tests/cp4gr2-arrival-death.mjs`, `tests/cp4gr2-review.mjs`, `tests/cp4gr2-perf.mjs`, `tests/cp4fr6-cutoff.mjs`. Existing test changes: `tests/cp4gr1-attack-presentation.mjs` (explicit R2 expectations), `tests/cp4fr4-pressure.mjs` (optional incoming/real-clock diagnostics), `tests/squad-support-browser.mjs` (optional incoming-source diagnostic), `tests/helpers/squad-support-scenarios.js` (aligned isolated shot setup). Evidence and runner/gallery scripts are contained in the new evidence root. No `src/*` or unrelated mission geometry file is changed by this refinement.

The incoming HTML/README and edited legacy test copies are retained. `preservation.json` checks twelve unchanged regions including R5 bays/configuration, M4 bay spawning, enemy stats/navigation/ARC/evasion, perception, burst roll/emission/cancellation, squad navigation/sectors, checkpoints, mission/boss spawns and Endless reset/economy. A candidate-only patch and final Git inventory accompany the review. All work remains uncommitted and unpushed for manual review.


### Final working-tree status

`milestone-4.3...origin/milestone-4.3 [ahead 2]` (the two ahead commits were already present). **11 tracked files modified**, including preserved earlier work; nothing staged, deleted, committed or pushed. New tests, this report and review artifacts remain untracked. The full porcelain inventory (original reference: `_playtest/m43/cp4/gr2-fr6-20261115/final-git-status.txt`) and preservation receipt (original reference: `_playtest/m43/cp4/gr2-fr6-20261115/git-preservation.json`) retain all **8,188 incoming status entries**; the final inventory contains 8,950 entries, with zero missing baseline paths.

```text
 M Credits.txt
 M README.md
 M chargefront.html
 M tests/endless-director-state.mjs
 M tests/endless-hud.mjs
 M tests/helpers/cp4d-session.mjs
 M tests/helpers/endless-economy-model.mjs
 M tests/helpers/squad-support-scenarios.js
 M tests/m43-suite.mjs
 M tests/results-flow.mjs
 M tests/squad-support-browser.mjs
```

Stop here for manual review. No further milestone or CP5 work has been started.
