# Milestone 4.3 CP4-F-R5 — Drone bursts, bay relocation and defence tuning

Implemented in place on `milestone-4.3`, using the existing uncommitted CP4-F/CP4-G candidate. No commits, pushes, merges, resets, cleans, stashes, discarded work, new worktree or CP5 changes.

Evidence root: `_playtest/m43/cp4/fr5-20261114/` (original reference: `_playtest/m43/cp4/fr5-20261114/`). The untouched incoming HTML and initial Git inventory are in `baseline/`; `r5-only.patch` compares that incoming HTML with R5, rather than comparing against the older committed branch. `preservation.json` records normalized-source hashes. `final/` contains final browser JSON reports; early failed diagnostic runs are retained, not presented as passes.

## Root causes and implementation

1. The shared `Infested.updateAttack` Drone branch emitted exactly one `EnemyShot` after a wind-up, regardless of encounter. R5 extracts `fireDroneShot` and adds a small per-actor burst state inside that same attack implementation. M3 opts in; M4 and Endless keep one projectile per cycle. There is no duplicate M3 enemy class.
2. Both R4 cradle blocks were on the containment side of the wall at y=735.7. Moving coordinates alone exposed long-wall detour oscillation, failure to reach the door proximity trigger, and a visible distant turret's solid base being rejected as a movement destination. M3 bay reinforcements now follow two existing-opening ingress lanes, approach visible turrets to firing range on their near side, and resume toward containment after a destroyed turret leaves them without a known target. These navigation additions are gated to Campaign M3 / `m3_stabilization`.
3. A first candidate west placement overlapped the accepted idle Drone at (348,706), causing `spawnIndoorEnemy` to reject it. The population regression caught this. The final west group is farther back in decontamination; all four original garrison positions remain unchanged.

No facility walls, doors, navigation module, props, consoles or unrelated geometry were moved. The renderer, instanced cradle construction, hatches, slot cooldowns, launch motion, hatch/launch sounds and source director remain in use.

## Burst configuration and measured behaviour

| Property | R4 | R5 (M3 only) |
|---|---|---|
| Shots per committed attack cycle | 1 | 1: 50%; 2: 40%; 3: 10% |
| Expected shots | 1 | 1.6 |
| Intra-burst interval | — | 0.18 attack-clock seconds |
| Projectile damage / speed / range | 12 / 31 / existing Drone range | unchanged |
| Wind-up | 0.28 s | unchanged |
| Recovery | existing 0.72 + random 0…0.3 s | existing recovery + 0.69 s |

The added recovery is `(1.6 - 1) × (attackCd + 0.15 + windup)`. Including the wind-up preserves the expected long-run projectile rate instead of multiplying DPS by 1.6. Recovery is charged when the first projectile fires, including single-shot rolls and interrupted bursts.

`cp4fr5-combat.mjs` samples **100,000 deterministic rolls**: **49,794 / 40,144 / 10,062**, i.e. **49.794% / 40.144% / 10.062%**. Instrumented real attacks additionally check exactly one roll per completed attack cycle, and zero burst rolls in M4/Endless.

Forced triple bursts at 120/60/30/20 simulation updates per second produce three actual projectiles and three positional laser sound requests. The second/third shots land within one update of 0.18/0.36 s; at 20 Hz they occur at 0.20/0.40 s. After allowing projectile travel, damage to a stationary unarmoured target is **36**. Each projectile creates its existing laser mesh and refreshes the Drone attack pose. No attack timers use `setTimeout`; the game uses its fixed simulation clock. At most one burst projectile emits per simulation update.

The 300-second fixed-target probe measured R4 M3 **261 projectiles / 3,132 damage**, and R5 **263 / 3,156** (about +0.8%, sample variation). The original single-shot M4/Endless stats and cadence are retained. ARC still scales the Drone attack clock by **0.75** and movement by **0.60**, so a slowed burst spaces shots about **0.24 s** apart. The ARC/evasion policy source is unchanged.

Pending shots cancel on death/dying, stun, scatter, evasion, reaction interruption, target switch/death/down/destruction, range loss, cached sight loss, a newly inserted physical LOS blocker, or leaving M3. Each remaining shot rechecks precise LOS and target validity. Existing airborne evasion is inhibited during a committed burst, then gets one recovery notification for the cycle. A checkpoint cancels the unfinished burst, like existing wind-ups; it persists the charged cooldown and never serializes callbacks or duplicates pending shots.

## Coordinates, clearance and routes

Coordinates are world x/y, Z-up. Both groups retain three columns × two tiers, with cradle centres z=1.1/3.2 and scale 1.

| Group / stable ID | R4 back-plane and columns | R5 back-plane and columns | Final collision footprint |
|---|---|---|---|
| West / `south` | y735.7; x372.5/375.2/377.9 | **y691.2; x344.5/347.2/349.9** | x343.25…351.15, y691.2…692.8, top4.4 |
| East / `southEast` | y735.7; x394.0/396.7/399.4 | **y705.0; x372.0/374.7/377.4** | x370.75…378.65, y705.0…706.6, top4.4 |

Both face +y. West homes are at y691.95 and launch exits y696.4; east homes y705.75 and exits y710.2. The launch path rises to the existing 3.2 m hover height. All homes, hatches, footprints and completed launch exits are outside containment, whose south partition/door is at y735 (south face734.3).

Inspected `src/world/facility.js`: lab access y690, doorless research opening y704 and security door y735 share x352…368 structural openings; security door clearance is8.2 m and its proximity trigger4.2 m. Research workstations/analysis benches, decon equipment/bars, wall returns, glass, turret console, both turrets and actual runtime solids were checked before final placement.

- West: cradles → decon floor → **(357,701)** → research opening **(357,708)** → security approach **(357,733)** → door **(357,739)** → ordinary target engagement.
- East: cradles → research floor → **(363,733)** → security opening **(363,739)** → ordinary target engagement.
- The lanes are6 m apart at the shared security opening. The central x360 approach remains walkable. Neither group obstructs a door's swept panels or the squad's containment sectors.
- Runtime footprint queries report **zero overlaps** with enabled, non-overhead props/walls/doors/other bay solids. All12 launch trajectories pass sampled clearance checks (0.6 m horizontal / 0.3 m vertical body allowance, excluding their own cradle). Exit points pass the existing 0.5 m movement-solid check. This is a conservative body/centreline check, not a proof of every animated rotor vertex.
- Full defence route traces show both groups crossing the real security doorway, **zero out-of-opening crossings**, no sky spawn, and acquisition/engagement of active turrets. Door opening is requested by ordinary actor proximity, not forced open by product code.

Readable inspection screenshots (test-only fill light and coloured guide lines, not shipped gameplay lighting): west bay (original reference: `_playtest/m43/cp4/fr5-20261114/captures-review/west-bay.png`), east bay (original reference: `_playtest/m43/cp4/fr5-20261114/captures-review/east-bay.png`), approach/security door (original reference: `_playtest/m43/cp4/fr5-20261114/captures-review/approach-door.png`). The review gallery (original reference: `_playtest/m43/cp4/fr5-20261114/INDEX.html`) groups them. Final defence captures are also in `final/*-cp4fr5-defence/`.

## Defence configuration and measured pressure

| 90-second stage | R4 groups / interval / live cap | R5 groups / interval / live cap |
|---|---|---|
| 0–30 s | 2 / 4.8 s / 4 | **2 / 5.6 s / 4** |
| 30–60 s | 2 / 4.2 s / 6 | **2 / 5.0 s / 5** |
| 60–90 s | 3 / 4.2 s / 8 | **2 / 4.8 s / 6** |

Turret preference range stays48 m. Both optional supports remain **120 HP, 14 damage per1.1 s**. No player/squad HP, shield, weapon, ammo capacity, regeneration or upgrade changes. Paired, alternating-group launches remain; this is not the old single-Drone trickle.

`cp4fr5-defence.mjs` runs real director, door, actor, projectile, squad and turret updates for all90 seconds at60 Hz, then verifies transfer. Math.random is seeded and the existing squad navigation clock adapter is used. Commander stays stationary; squad starts with full magazines and the accepted two reserves. The supported case uses the real BUL-117 firing/reload/ammo system, aiming every0.15 s at a visible target. No damage or spawn results are fabricated. Engine-time/cache/perception differences mean full-encounter totals vary across runs/browsers; these are controlled scenario measurements, not deterministic human difficulty predictions.

Matched Edge receipts (`r4-final-edge/defence.json` vs `final/edge-cp4fr5-defence/defence.json`):

| Scenario | Bay Drones R4→R5 | Enemy projectiles / raw damage R4→R5 | Actual hits R4→R5 | Effective HP / shield damage R4→R5 |
|---|---|---|---|---|
| Squad sectors; Commander passive | 41→28 | 116/1392→110/1320 | 108→96 | 370/84→370/108 |
| Squad HOLD far corner; Commander passive | 40→29 | 44/528→57/684 | 44→55 | 301.2/78→240/60 |
| Commander firing + squad sectors | 49→36 | 5/60→3/36 | 5→3 | 60/0→24/12 |

HP damage includes real turret damage and real post-shield/post-mitigation squad damage; raw damage is all emitted Drone projectiles ×12, including misses. The Commander uses the existing test invulnerability flag so every fixture reaches90 seconds; Commander damage is excluded from these effective-loss totals. No product health values were changed. Stage projectile/hit counts can differ because a projectile crosses a stage boundary before impact.

The important tradeoff: **passive defence is not uniformly easier**. The new doorway concentrates early fire: sector-only turrets fall around19/32 s (R4:48/43 s), and ROOK is downed around48 s (R4:near90 s). In the far-corner case turrets fall around17/26 s. Lower counts therefore do not imply safer unsupported turrets. With real Commander support, both survive at **96/120 HP**, fire **60/80 support shots**, nobody is downed, and Commander expenditure falls **239→214 rounds** (36 left, no reserve cartridges left). This is still an ammo-intensive defence.

Firefox final: sector-only102 enemy projectiles; far-corner62; Commander-supported0, with both turrets at120 HP and207 Commander rounds used. Passive peaks reach4/5/6 across the stages, launches remain paired, and both routes remain active. The strong supported result is an automated aimed-fire case; it does not guarantee a human player will suppress every burst.

## Validation and regression investigation

| Check | Edge | Firefox |
|---|---|---|
| `cp4fr5-combat`: sample, timing, projectile damage/audio, cancellation, ARC clock, checkpoint, M4/Endless | PASS | PASS |
| `cp4fr5-defence`:12 cradles outside, launch clearances, routes/door crossings, targeting, all90 seconds, three combat cases | PASS | PASS |
| `cp4fr3-state`:four idle Drones, actual M2-console→M3 progression, survivors, turrets/priority/destruction/persistence | PASS | PASS |
| `cp4fr2-state`:Medic/ESG/SFX/layout; `cp4fr1-state`:mid-launch Continue, M3→M4, four simultaneous M4 Drones, shields | PASS | PASS |
| `cp4fr4-pressure`:paired launches, escalating cap, both groups' turret reaction | PASS | PASS |
| `cp4fr3-sectors-vfx`, `cp4fr3-upgrade-ui`, `cp4fr1-m3-hud` | PASS | PASS |
| `cp4fr1-audio-routing`, `cp4fr1-transition-audio` | PASS | not rerun |
| `cp4fr5-entry-paths`:native result-button Retry, persistent menu Continue/reload, mid-launch recovery | PASS | PASS (isolated rerun) |
| `cp4er1-drone-browser` | inherited FAIL | inherited FAIL |

Investigation of failures, without weakening combat requirements:

- R4's hardcoded x385 group split classified both relocated groups as one. It now derives the split from layout data. Its old denominator also included Drones launched after both turrets were destroyed. The check retains its ≥70% targeting threshold but uses the cohort that had an active turret at launch completion. Final Edge:3/4 from each group; Firefox:4/4 west,3/4 east. Median reactions are about3.2–4.5 s, including actual travel/door access, rather than the old0.25 s inside-room reaction.
- R2/R1 historical layout/stuck assertions referred to the old containment cradles. They now check the requested outside-room bounds and derive cradle footprints/group IDs from the actual configuration.12 cradles, collision checks, both-group coverage and M4 assertions remain.
- R3's persistence test assumed turret2 survived the preceding invulnerable-Drone sustained-fire stress trial. A burst can legitimately kill it. The persistence scenario now starts a fresh restored encounter before deliberately destroying turret1; it still demands turret2 remains active, turret1 cannot reactivate/fire, and destruction survives Continue.
- Native Continue initially tested a Mission Select save; that mode intentionally preserves the prior persistent Campaign checkpoint. The corrected fixture saves a persistent Campaign run. Firefox additionally requires intro-prewarm readiness and DOM rather than media-load readiness. Some concurrent-browser attempts stalled in DEPLOY/prewarm; the isolated final run passes Mission Select, native Retry, native Continue and mid-launch recovery (`final/firefox-native-isolated/report.json`). Shader/render contention is a possible explanation, not a proven cause. The incoming R4 source also passed native Retry/Continue in a comparison run (that run's final old-bay-outside-containment assertion was intentionally inapplicable and was subsequently gated for `--r4`).
- The inherited ARC test expects0.75 movement, while accepted `DRONE_SLOW.move` is0.60 (`attack` remains0.75). It is left unchanged. The pre-R5 baseline also fails at the same movement ratio; R5 preserves those policy bytes. No ARC tuning was altered to make that stale assertion pass.
- An incidental attempt to invoke the old browser `cp4f-state` without its Playwright runtime variable stopped at module resolution; it is not counted as a functional result. The relevant R1 successor passes on both browsers.

Focused Node tests passed: `combat-state`, `enemy-tactics-state`, `progression-state`, `endless-director-state`, `endless-economy-state`, `squad-support-state`. `compare-source.mjs` verifies unchanged CP4-G model/animation regions, Endless/upgrade systems, ability VFX/mechanics, ARC/evasion policy, initial garrison, squad sectors and checkpoint serialization against the incoming uncommitted HTML. `src/world/facility.js` and other `src/*` files were not edited. The broad historic exact-source gates described in CP4-G were not rerun or rewritten.

Reproduce browser tests with `PLAYWRIGHT_PACKAGE` pointing at the installed runtime's `playwright/index.mjs`, a fresh `CF_ARTIFACT_DIR`, and `node tests/<test>.mjs` (append `firefox` for Firefox). `cp4fr5-defence --r4` loads the preserved incoming HTML for before/after measurement; `--captures` captures the layout without combat simulations. Initial sandboxed Edge launch failed; approved local browser execution was used. Browser versions/source hashes and individual assertions are in each `report.json`.

## Manual review and remaining risks

1. Enter M3 from Mission Select, native Retry, persistent Continue and M2's real completion console. Confirm the four idle laboratory Drones remain at their accepted positions, with no sky drop or Runner INTERNAL CONTACT.
2. Walk around the west decon bay and east research bay. Check door swing, rotor tips, signs, sightlines and the free central approach. Each group has six cradles and advances via physical openings; cyan/amber screenshot lines are inspection annotations only.
3. Restore both turrets and play the entire90 seconds with normal aiming/reloading. Check burst readability and sound by ear, early focus fire on turret1, turret2's support, ROOK exposure and reserve use. Try leaving one or both turrets unrestored. The present automated measurements cover both restored; a full unassisted human/no-turret balance pass remains outstanding.
4. Save/reload during a launch and burst, destroy a turret before Continue, and verify no free extra shot/repaired turret appears. A saved mid-launch Drone resumes at its clear launch endpoint, the accepted checkpoint convention; runtime launches never teleport into containment.
5. Briefly inspect M4's simultaneous four-Drone wave and an Endless Drone wave. They retain single-shot cycles. Creature silhouettes/animations and ability/upgrade presentation are unchanged by source comparison and focused regressions, but a full M1–M4/Endless human playthrough and real-GPU performance/listening pass were not performed.

**Balance qualification:** reduced reinforcements and roughly stable per-Drone sustained DPS meet the conservative numerical target, but the doorway concentrates damage and punishes passive play more sharply. Do not describe this candidate as an unconditional difficulty reduction. Review that early turret/ROOK pressure before accepting R5; no HP compensation or unrelated weapon/progression change was introduced.

## Files and Git handoff

R5 product changes: `chargefront.html`, `README.md`. Updated existing uncommitted regression fixtures: `tests/cp4fr1-state.mjs`, `tests/cp4fr2-state.mjs`, `tests/cp4fr3-state.mjs`, `tests/cp4fr4-pressure.mjs`. New:three `cp4fr5-*` browser tests, this report and the evidence directory. All earlier working-tree files remain present. Full final porcelain inventory is saved in the evidence root; branch remains `milestone-4.3` (ahead2), with all work uncommitted for manual review.
