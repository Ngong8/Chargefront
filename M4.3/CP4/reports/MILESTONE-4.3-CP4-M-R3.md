# Charge Front · Milestone 4.3 CP4-M-R3

Final weapon handling, muzzle origin and Medic Pulse rebalancing, on top of the uncommitted CP4-M-R2 tree. Nothing is committed or pushed, and CP5 is not started.

Visual review gallery (original reference: `_playtest/m43/cp4/m-r3/INDEX.html`)

## Owner acceptance of R2

| Area | Owner result |
|---|---|
| FPS handling | PASS, with wrist-pose refinement requested |
| Restart confirmation | PASS |
| UI and HUD | PASS |
| Squad revive | PASS |
| Medic Pulse balancing | PENDING |
| Performance | PASS |
| Guide and Credits | PASS |

The task referred to an attached owner screenshot with the Commander support hand highlighted. No image reached this session, so the wrist work is based on the written description and on renders of the incoming build.

## 1 · Commander support hand and wrist

### Cause

The support hand's fingers pointed up and back toward the camera while the forearm arrived from behind pointing forward. The wrist therefore folded back about 113–115° on all four weapons, with the wrist joint sitting forward of and below the glove.

### Correction

Only the first-person support grip transform changed (`FPS_WEAPON_PRESENTATION.leftGrip` in `chargefront.html`). The fingers now run forward along the underside of the weapon, the palm turns up and slightly inward into the receiver, and the hand sits outboard so it visibly cradles the weapon. Each weapon keeps its own angle; PX-4 stays a two-handed hold.

Glove, thumb, arm geometry, elbow solution, reload grip and reload animation are unchanged. Squad field models read the old support point through a new `fieldSupport` entry, so squad poses are unchanged.

### Measurements (Edge, 65°, 75° and 85° base FOV)

Wrist bend is the angle between the forearm and the finger direction, over ready, firing and aimed samples plus live recoil frames. Crossings count glove edges that pass through the weapon shell at the 75° ready pose, as palm / thumb.

| Weapon | Bend R2 | Bend R3 | Ready crossings R2 → R3 | Reload departure (3%) R2 → R3 |
|---|---:|---:|---:|---:|
| BUL-117 | 114.8–115.5° | 23.8–24.1° | 30 / 32 → 20 / 0 | 18 / 0 → 0 / 0 |
| CRW-8 | 114.7–115.2° | 26.6–26.7° | 26 / 0 → 20 / 0 | 6 / 0 → 0 / 0 |
| ARC-9 | 112.9–113.5° | 24.7–24.9° | 50 / 28 → 26 / 0 | 20 / 34 → 0 / 0 |
| PX-4 | 113.6–114.3° | 28.9–29.5° | 58 / 28 → 32 / 0 | 40 / 24 → 0 / 0 |

Cuff and sleeve crossings are zero in ready, firing and aimed poses. The hand stays on its grip socket and the cuff meets the wrist to within numerical precision in every sampled frame. Nothing comes closer to the camera than 0.40 m against a 0.05 m near plane. At the reload samples from 8% to 95% the counts match R2, including the CP4-M-R2 zeros for the withdrawn cartridge. Reload durations stay 1.70, 2.05, 1.90 and 2.20 s.

The remaining ready-pose crossings are where the glove presses into the shell: sampled palm-facing vertices sink at most about 9 mm (R2: about 24 mm). These are surfaces passing through each other at an angle; the captures showed no flickering coplanar faces.

## 2 · Muzzle origins

### Before and after

| | R2 | R3 |
|---|---|---|
| BUL-117, CRW-8, PX-4 projectile spawn | At the camera (the player's centre) | At the equipped weapon's animated muzzle; CRW-8 pellet *i* leaves emitter *i* mod 8 |
| ARC-9 damage | Instant ray from the camera | Unchanged ray; the barrel is now also checked |
| ARC-9 visible trace | From the muzzle socket | Unchanged |
| Aim | Camera direction with spread | Same ray and spread pick an aim point; the round flies muzzle → aim point |
| Muzzle flash and light | At the muzzle socket | Same; CRW-8 adds a small flash on each of its eight emitters |

### How a shot resolves

1. The eye ray, with the existing spread, finds the first enemy, solid or terrain contact within the weapon's range.
2. The muzzle world position is read from the equipped model after the current aim, sway, bob, sprint and recoil pose. The viewmodel is a child of the camera in the same scene, so no space conversion is involved.
3. If the segment from eye to muzzle is blocked short of the aim point, the round stops at that obstruction. A barrel pushed into a wall or behind low cover cannot shoot through it.
4. If the aim point is no more than 0.5 m past the muzzle's depth, the contact resolves at once (PX-4 detonates there).
5. Otherwise a projectile leaves the muzzle toward the aim point. Normal flight collision applies along that path, so something between muzzle and target can intercept it. ARC-9 resolves instantly and chains from struck targets as before.

Range is still measured from the eye (153 / 60 / 72 / 110 m). Damage, fire rate, magazines, reload durations, spread, pellet count, splash and the 85 m/s projectile speed are unchanged. Because flight now starts about 1.7 m ahead of the eye, a projectile arrives about 0.02 s sooner. Tracers are drawn growing out of the muzzle; this affects appearance only. Squad and turret fire do not use this path.

### Weapon validation

`tests/cp4mr3-firing.mjs` passed 54 of 54 checks in Edge 158 and in Firefox 155.

| Coverage | BUL-117 | CRW-8 | ARC-9 | PX-4 |
|---|---|---|---|---|
| Origin at animated muzzle: standing, walking, airborne, aimed, leaving sprint, recoil burst, after a switch | Pass | Pass, all 8 emitters | Pass | Pass |
| Crosshair target at 1.4, 3, 8, 24 and 32 m | Pass | Pass | Pass | Pass |
| Open sky reach and ground at the feet | Pass | Pass | Pass | Pass |
| Target visible over low cover, muzzle behind it | Stopped | Stopped | Stopped | Stopped |
| Muzzle inside a side wall; wall closer than the muzzle | Stopped | Stopped | Stopped | Stopped |
| Post between muzzle and target | Intercepted | Intercepted | Intercepted | Intercepted |
| Weapon behaviour | Same cadence | 8 pellets × 13 within spread; 12 with Cluster Shells | Instant 42 → 30.24 → 25.2 chain, no projectile | Travels, then 6.5 m splash |

## 3 · Adaptive squad Medic Pulse

### Configuration

`SQUAD_MEDIC_PULSE_TIERS` in `chargefront.html`, next to the radius, Commander heal and shield constants:

| Tier | Qualifying operators in range | Each strictly below | Health each recovers |
|---|---:|---:|---:|
| Critical Duo | 2 | 40% | 32 |
| Group Recovery | 3 | 50% | 24 |
| Full-Team Recovery | 4 | 60% | 18 |

`squadMedicPlan(caster)` collects living, standing operators (the Commander and caster included) strictly less than 24 m from the caster, then tries the tiers from four operators down. The first that applies treats exactly the qualifying operators. Health ratio is current health divided by current maximum, so Endless vitality upgrades are respected. Manual casts, autonomous casts and the HUD all read this one function; the old all-team 50% rule is removed.

Each treated operator also gets 18 shield, capped. Unlike R2, an operator who is not treated receives nothing, including shield.

Unchanged: 24 m squad radius, 20 m Commander radius and the Commander's own rules, 24 s cooldown, one shared Medkit per successful cast, success effects and sound, and the autonomous requirements (nearby enemy, ability coordination, benefit score of at least 35, now scored on the tier's recipients). A refused cast consumes nothing and starts no cooldown.

### Validation matrix

`tests/cp4mr3-medic.mjs` passed 68 of 68 checks in Edge and in Firefox. Every success is checked for exactly one Medkit, one 24 s cooldown on the caster only, and no change to untreated operators. Every refusal is checked for no change at all.

| # | Case | Result |
|---:|---|---|
| 1 | One critically injured (5%) | Refused: insufficient injuries |
| 2 | Two below 40% | Both +32 |
| 3 | Three below 50% | Three +24 |
| 4 | Four below 60% | Four +18 |
| 5 | Exactly 40 / 50 / 60%; one of a pair exactly 40% | Refused. Just below each: accepted |
| 6 | Healthy mixed with injured | Only the injured treated |
| 7 | Downed and eliminated operators; downed caster | Never counted or revived |
| 8 | Partner outside 24 m; distant operator would complete a tier; distant fourth; 23.9 m against 24.0 m | Refused: out of range; cannot enable or dilute; boundary strict |
| 9 | Competing tiers | Largest qualifying count wins (18, 24 or 32 as applicable) |
| 10 | Two Endless vitality upgrades | Ratios follow the upgraded maximum, including the exact 40% boundary |
| 11 | Shield and health near capacity | Capped |
| 12 | No Medkit | Refused |
| 13 | Active cooldown; immediate second cast | Refused |
| 14 | ROOK, VEX and KADE as caster at every tier; all three in one tick | Correct; only the first spends a Medkit once the team is treated |
| 15 | Autonomous: one injured, exact thresholds, no enemy, no Medkit, duo, group, full | Refusals silent; successes spend exactly one |
| 16 | Commander: one lightly injured, whole group, 20 m limit, nothing to heal | Previous behaviour |
| 17 | HUD at 960, 1280 and 1920 wide; refusal message rate limit; Guide | Pass |

Real X key presses reproduced the one-injured refusal and the two, three and four recipient casts.

### Balance observation

Thresholds are implemented as specified. One consequence may be worth reviewing: because the largest count wins, two operators at 10% beside two at 55% receive the Full-Team 18 each, less than the 32 they would get if the other two were healthy. A follow-up could prefer the Critical Duo whenever two operators are far below its threshold. It is not changed here.

## 4 · HUD, Guide and README

| Squad ability line | When |
|---|---|
| `Medic Pulse READY (1 MEDKIT)` | A manual cast would succeed now |
| `Medic Pulse WAIT: INSUFFICIENT INJURIES` | No tier applies, even ignoring distance |
| `Medic Pulse WAIT: OUT OF RANGE` | Enough operators are injured, but not within this caster's range |
| `Medic Pulse NO MEDKIT` | Inventory empty |
| Countdown / `OFFLINE` | Cooling down / caster down |

A refused manual cast shows the same reason. The Commander line is unchanged. The Controls & Guide entry states the three thresholds as percentages, that healing per operator falls as more qualify, that only those operators are treated, and the range and Medkit cost; it shows no absolute health or shield values. The Endless deployment note and README describe the same rule.

## 5 · Regression and performance

All browser runs below are on the final candidate, in Edge 158.0.4370.61 and Playwright Firefox 155.0, with isolated profiles. Evidence is under `_playtest/m43/cp4/m-r3/`.

| R3 checks | Edge | Firefox |
|---|---|---|
| Muzzle origins (Edge (original reference: `_playtest/m43/cp4/m-r3/firing-edge/report.json`) · Firefox (original reference: `_playtest/m43/cp4/m-r3/firing-firefox/report.json`)) | 54 / 54 | 54 / 54 |
| Support hand, 12 weapon and FOV combinations (Edge (original reference: `_playtest/m43/cp4/m-r3/wrist-edge/report.json`) · Firefox (original reference: `_playtest/m43/cp4/m-r3/wrist-firefox/report.json`)) | 12 / 12 | 12 / 12 |
| Medic Pulse (Edge (original reference: `_playtest/m43/cp4/m-r3/medic-edge/report.json`) · Firefox (original reference: `_playtest/m43/cp4/m-r3/medic-firefox/report.json`)) | 68 / 68 | 68 / 68 |
| Gallery decode, playback and 390 px width | Pass | Pass |

The same support-hand test run against the incoming build fails on the wrist bend, as expected (incoming (original reference: `_playtest/m43/cp4/m-r3/wrist-incoming/report.json`)).

| Regression | Result |
|---|---|
| Restart confirmation, percentage Vitals, 30% revive, HUD layout, Guide, Credits, Medic Pulse (`cp4mr2-ui`, Medic expectations moved to the R3 tiers) | Edge 43 / 43, Firefox 43 / 43 |
| FPS handling, cartridge clearance, reload timing and ammunition, cancellation, ARC-9 lightning window (`cp4mr2-weapons`) | Edge 25 / 25, Firefox 25 / 25 |
| Squad weapon binding, firing and reload (`cp4mr1-weapons`) | Firefox 44 / 44 |
| ARC-9 lightning presentation and hitscan (`arc-presentation`) | Edge pass |
| Mission 3 Drone launch cutoff at 85 s | Edge pass |
| Mission 3 squad sectors, turrets and ability effects (`cp4fr3-state`) | Edge 13 / 13 |
| Campaign epilogue; emergency recovery and retry; Endless extraction | Edge 5 / 5; Edge 6 / 6; Firefox 5 / 5 |
| Debrief flow, 11 states and 15 layouts | Edge pass |
| Save and checkpoint | Covered by the restart, debrief and Mission 3 checks above; no save format changed |

### Node

The eleven focused suites used for R2 pass: combat, progression, results, squad navigation, formation, squad support, Endless director, economy, endings, ending state and debug hotkeys. Of 22 further state suites, 12 pass. Results (original reference: `_playtest/m43/cp4/m-r3/node.json`) · Further suites (original reference: `_playtest/m43/cp4/m-r3/node-extra.json`) · Same suites on the incoming build (original reference: `_playtest/m43/cp4/m-r3/node-incoming.json`)

### Inherited failures

These were reproduced on a scratch copy of the incoming build.

| Suite | Behaviour on both builds |
|---|---|
| `cp4er3r-preservation` | Historical whole-source inventory gate |
| `cp2r-state`, `cp3ea-state`, `cp3ea2-state`, `cp4er2-state`, `cp4er2r-state`, `cp4er3-state`, `cp4er3r-state`, `endless-economy-state`, `endless-terrain-state` | Same assertion: exact source boundaries or values fixed in earlier milestones |
| `cp4f-state` | Same two failed checks (`shield_campaign`, `m3_bay_idle`) and the same later error |
| `cp4fr2-state` | `medic_pulse` expects a cast with one injured operator, which R2 already refused; its other seven checks pass |
| `universal-abilities` | Surge and Bulwark complete, then it times out in the Medic Pulse section. Incoming: the fourth cast has no Medkit left. R3: it stops earlier because its fixture puts the partner at exactly 40%. Target Designator is not reached on either |

In the further-suite results file, `cp4f-state`, `cp4fr1-state` and `cp4fr3-state` show setup errors (existing evidence folder, missing Playwright path). Rerun with those supplied, `cp4fr1-state` and `cp4fr3-state` pass and `cp4f-state` behaves as listed. One further suite rewrote a tracked results file, `_playtest/m43/cp3/d/seeded.json`; it was restored to its incoming content.

### Performance

Matched Edge runs of the R2 benchmark scene (`cp4l-render --hud`, same seed, camera and 1280 × 720 viewport, 30 s live window), two runs per build, alternated. Times are median / p95 in milliseconds.

| Window | Build | Draw calls | Triangles | CPU submission | Frame interval |
|---|---|---:|---:|---:|---:|
| Fixed (3 windows × 2 runs) | Incoming | 344 | 280,286 | medians 5.6–6.2 | medians 16.6–16.7, p95 17.5–18.7 |
| Fixed (3 windows × 2 runs) | R3 | 343 | 280,250 | medians 5.2–6.5 | medians 16.6–16.7, p95 17.4–18.7 |
| Live run 1 | Incoming | 378 | 269,556 | 7.8 / 9.9 | 18.6 / 27.5 |
| Live run 1 | R3 | 379 | 268,863 | 8.6 / 9.7 | 18.2 / 22.1 |
| Live run 2 | Incoming | 376 | 269,129 | 8.6 / 10.0 | 17.6 / 22.3 |
| Live run 2 | R3 | 372 | 267,843 | 8.4 / 9.7 | 17.3 / 21.6 |

The differences are within the spread between the two incoming runs. World placement fingerprints match.

The new aim and muzzle search adds CPU time per trigger pull. Mean over 300 pulls with 16 targets and a long open-air aim, incoming → R3: BUL-117 0.01 → 0.04 ms, CRW-8 0.02 → 0.19 ms, ARC-9 0.08 → 0.09 ms, PX-4 0.01 → 0.06 ms; p95 stays at or below 0.3 ms. Benchmark evidence (original reference: `_playtest/m43/cp4/m-r3/perf/`)

## Remaining limitations

- The owner screenshot did not arrive; please confirm the wrist against the view you highlighted.
- The glove is still a mitten with a shallow overlap into the weapon shell at the support grip.
- A projectile crosses the crosshair line at the aim point. If it misses there, it continues on the muzzle line, which diverges slightly from the eye line beyond that point.
- The barrel check uses the existing solid padding of 0.1 m, so a muzzle grazing a wall edge can stop a shot that looks marginally clear.
- Captures and timings are from automated browsers on this machine; feel under live play is for manual review.

## Changed files and Git status

| File | Change |
|---|---|
| `chargefront.html` | Support grip transforms and `fieldSupport`; Commander muzzle-origin firing and CRW-8 emitter flash; Medic Pulse tiers, HUD, Guide and deployment text; one diagnostics hook |
| `src/weapon-models.js` | Records the eight CRW-8 emitter positions on the first-person model; no geometry change |
| `README.md` | R3 review entry, Medic Pulse rules, fire control |
| `tests/cp4mr2-ui.mjs`, `tests/helpers/cp4mr2-ui-scene.js` | Medic Pulse expectations moved to the R3 tiers |
| `tests/cp4mr3-firing.mjs`, `tests/cp4mr3-medic.mjs`, `tests/cp4mr3-wrist.mjs` | New |
| `tests/helpers/cp4mr3-firing-scene.js`, `tests/helpers/cp4mr3-medic-scene.js`, `tests/helpers/cp4mr3-weapon-scene.js` | New |
| `MILESTONE-4.3-CP4-M-R3.md`, `_playtest/m43/cp4/m-r3/` | This report, the gallery and validation receipts, with a snapshot of the incoming sources |

HEAD remains `314d45a1785bb1501e1199c24a94bb1e95a4cf43` on `milestone-4.3`. Nothing is staged, committed or pushed. All 10950 incoming status entries appear in the final inventory of 11204 entries. The 261 paths changed or added by R3, including evidence, remain local and uncommitted.

Incoming status (original reference: `_playtest/m43/cp4/m-r3/incoming-git-status.txt`) · Incoming SHA-256 (original reference: `_playtest/m43/cp4/m-r3/incoming-sha256.txt`) · Changed paths (original reference: `_playtest/m43/cp4/m-r3/changed-files.txt`) · Final Git status (original reference: `_playtest/m43/cp4/m-r3/final-git-status.txt`) · Final SHA-256 (original reference: `_playtest/m43/cp4/m-r3/final-sha256.txt`)
