# Charge Front · Milestone 4.3 CP4-M-R4

Squad self-defence and long-range answering of spotted ranged hostiles, on top of the uncommitted CP4-M-R3 tree. Nothing is committed or pushed, and CP5 is not started. The name CP4-M-R4 is a label chosen for this checkpoint; rename it if you track it differently.

Gameplay clips (phone friendly, no sound):

- Before and after, five staged scenes (2:10) (original reference: `_playtest/m43/cp4/m-r4/CP4-M-R4-before-after.mp4`)
- [Natural relay-defence fights, R4 build (0:54)](../videos/CP4-M-R4-natural-fights.mp4)

Review page (original reference: `_playtest/m43/cp4/m-r4/INDEX.html`)

## Owner decision

The owner reported that during power relay defence, in Campaign and Endless Horde and in all command modes, squadmates could fail to notice or shoot back at enemies, even after being hit and with the enemies close. The investigation confirmed it. The owner approved the fix and added: "I think they can have shooting far when sometimes they have spotted a ranged hostile target."

## Cause

The behaviour was older than CP4-M-R3.

| # | Cause |
|---|---|
| 1 | Target pick-up was limited to a circle around an anchor (34 m around the relay while defending, 22 m while recovering). A squad outside it ignored enemies standing next to it. |
| 2 | Taking damage did not give a squadmate a target. |
| 3 | The distance at which a target was dropped was shorter than the distance at which it was picked up (30 m against 34 m defending, 52 m against 58 m in Spread). Some targets were picked up and dropped over and over. |
| 4 | After 7 s on one target a squadmate paused for 2.5 s, even with that target in contact. |

## New rules

These apply in Assist, Spread and Hold. A squadmate still needs line of sight, a clear lane from its weapon, ammunition, and a target inside **its own weapon range**.

| A hostile is answered whatever the command limits say when | Detail |
|---|---|
| It is close | Within 12 m |
| It has hit this squadmate | Remembered for 4 s |
| It is a ranged hostile that has spotted the team | Spitter, Screecher, Drone or Artillery. Support creatures do not count. Remembered for 2 s after it loses sight |

- Close hostiles and attackers get a large targeting bonus (+30); spotted ranged hostiles a small one (+8).
- Such a threat is not dropped by the 7 s rotation or by the give-up distance.
- A hit makes the squadmate choose again at once, unless its current target is already close or attacking it.
- Answering a threat never causes a chase. Movement limits are unchanged, Hold never moves, and a squadmate more than 58 m from the player does not advance.
- For other targets, the give-up distance is now never shorter than the pick-up radius. The 7 s rotation still applies to them.
- The Guide (How to Play) has one added line describing this.

"Sometimes spotted" is implemented as a fixed rule, not a random chance: the creature has seen the team, the squadmate can see it, and it is within weapon range. Weapon ranges were not increased:

| Squadmate | Campaign | Endless loadout |
|---|---:|---:|
| ROOK | 42 m | 60 m |
| VEX | 42 m | 70 m |
| KADE | 70 m | 70 m |

## Automated playtest

`tests/cp4mr4-defense.mjs` runs the real game loop in both modes: 11 scenarios × 3 commands = 33 checks per mode. Scenes are staged (positions, enemy type, pinned enemies where stated).

| Run | Old build (CP4-M-R3) | New build, Edge | New build, Firefox |
|---|---:|---:|---:|
| Endless Horde | 16 / 33 | 33 / 33 | 33 / 33 |
| Campaign | 18 / 33 | 33 / 33 | 33 / 33 |

Commands passed per scenario (out of 3: Assist, Spread, Hold):

| | Scenario | Endless old → new (Edge) | Campaign old → new (Edge) | Firefox new (Endless · Campaign) |
|---|---|---|---|---|
| A | At the relay, brutes in contact | 3/3 → 3/3 | 3/3 → 3/3 | 3/3 · 3/3 |
| B | Player about 45 m out, brutes in contact | 1/3 → 3/3 | 1/3 → 3/3 | 3/3 · 3/3 |
| C | Player about 76 m out, brutes in contact | 0/3 → 3/3 | 0/3 → 3/3 | 3/3 · 3/3 |
| D | Player 40 m out at 20% health, squad at relay | 2/3 → 3/3 | 2/3 → 3/3 | 3/3 · 3/3 |
| E | Spitter pinned 32 m from relay | 2/3 → 3/3 | 2/3 → 3/3 | 3/3 · 3/3 |
| F | Spitter pinned 55 m from relay, player about 45 m out | 0/3 → 3/3 | 0/3 → 3/3 | 3/3 · 3/3 |
| G | Spotted artillery about 48 m from the squad | 0/3 → 3/3 | 0/3 → 3/3 | 3/3 · 3/3 |
| H | Harmless distant brute (limit check) | 3/3 → 3/3 | 3/3 → 3/3 | 3/3 · 3/3 |
| I | Unaware spitter, not spotted (limit check) | 3/3 → 3/3 | 3/3 → 3/3 | 3/3 · 3/3 |
| J | Distant brute between old give-up and pick-up distance | 1/3 → 3/3 | 1/3 → 3/3 | 3/3 · 3/3 |
| K | One durable brute in contact for 20 s | 1/3 → 3/3 | 3/3 → 3/3 | 3/3 · 3/3 |

The first Endless run of the new build failed three checks because the test expected the wrong thing: it assumed VEX's Campaign range in Endless (G), and it did not allow the retained 7 s rotation on distant non-threats (J, K). I corrected those checks and reran the full suite; the table shows the rerun (`defense-edge-endless-2`).

A check passing does not mean every squadmate fired. In G:

- **Campaign:** only KADE fires, because the artillery is beyond ROOK's and VEX's 42 m.
- **Endless:** VEX and KADE fire and ROOK does not. A probe showed rising ground blocking ROOK's lane (his range is 60 m). In Hold he cannot move to a clear spot, so the existing rule saves the round. In Assist and Spread he also fired no shots in the 10 s window.

A separate pure-logic test, `tests/cp4mr4-threat.mjs`, passes its 19 checks.

## Natural fights

Real spawns for 45 s per run, player standing about 45 m from the relay with health topped up. "Silent" is time during which a squadmate had been hit in the last 3 s, had ammunition and a sighted target, and had not fired for 3 s. Values are ROOK / VEX / KADE.

| Run | Silent seconds, old | Silent seconds, new | Squad shots, old → new |
|---|---|---|---|
| Endless Assist | 4.1 / 8.9 / 0 | 0 / 0 / 0 | 9 → 42 |
| Endless Spread | 26 / 0 / 1.5 | 0 / 0 / 0 | 34 → 68 |
| Endless Hold | 0 / 20.5 / 7.1 (1 down) | 1.4 / 0 / 0 | 14 → 121 |
| Campaign Assist | 3.3 / 4.4 / 8.4 | 0 / 0 / 0 | 88 → 143 |
| Campaign Spread | 0 / 0 / 0 | 0 / 0 / 0 | 137 → 139 |
| Campaign Hold | 0 / 0 / 0 | 0 / 0 / 0 | 124 → 147 |

Each cell is a single random run, so read it as an indication, not a measurement. The squad also spends noticeably more ammunition.

## Regressions

Every failing browser suite was also run on a copy of the CP4-M-R3 tree.

| Result | Suites |
|---|---|
| Pass, browser (Edge) | `cp4fr3-state`, `cp4er1-browser`, `cp4fr5-defence`, `squad-support-browser` (`fire`), `squad-formation-browser`, `cp4fr1-state`, `cp4mr2-ui`, `cp4mr3-medic --no-media`, `cp4fr6-cutoff`, `cp4h-endings --path=campaign` |
| Fail, same on CP4-M-R3, `squad-support-browser` other sections | `support`: `supportAssistCombat` (not all three squadmates used an ability); Hold combat, regroup and role spacing pass. `ammo`: `ammoRapidRemote`, `ammoRemoteOrder`; the other seven checks pass. `select`: `tSelect` (outside-tolerance fallback) |
| Pass, Node | `combat-state`, `progression-state`, `results-state`, `squad-navigation-state`, `squad-formation-state`, `squad-support-state`, `endless-director-state`, `endless-replayability-state`, `cp4er3r-economy`, `cp4h-economy`, `cp4h-ending-state`, `endless-debug-hotkeys`, `campaign-terrain-state`, `cp3ea4-state`, `cp4er1-state`, `cp4er3-esg-state`, `enemy-tactics-state`, `environment-placement-state`, `objective-hud-state`, `relay-routing-state`, `squad-navigation-correction-state`, `squad-support-checks`, `squad-formation-checks` |
| Fail, same on CP4-M-R3, browser | `cp4fr3-sectors-vfx` ("a sector lay behind the vial"), `squad-navigation-browser` (0 is not 1), `combat-squad` (ammunition counts differ from expected), `tactical-ai` ("Drone strafes rather than merely holding range"), `cp4f-state` (`shield_campaign`, `m3_bay_idle`, then a `toFixed` error) |
| Fail, same on CP4-M-R3, Node | `cp4er3r-preservation`, `cp2r-state`, `cp3ea-state`, `cp3ea2-state`, `cp4er2-state`, `cp4er2r-state`, `cp4er3-state`, `cp4er3r-state`, `endless-economy-state` |
| Fail, inherited | `endless-terrain-state` ("Preserve accepted function buildEndlessRelay"), as recorded in the CP4-M-R3 report; the comparison copy has no git history and fails differently there |

"Same" means the same first assertion on both trees. These inherited failures were not investigated or fixed here.

## Performance

Choosing a target with 72 enemies alive (median, two runs): 0.044–0.046 ms before, 0.063–0.065 ms after, about +0.02 ms per choice. Each squadmate chooses about every 0.3 s. No frame-rate measurement was made for this change.

## What to look at in your review

1. **Ammunition use.** The squad fires much more. Decide whether cartridge supply still feels right.
2. **Scope.** The self-defence rules apply everywhere squadmates fight, not only during relay defence.
3. **Long range.** Spotted ranged hostiles are answered only up to each weapon's range. If you want ROOK and VEX to reach farther in Campaign, that is a range increase and a separate balance decision.
4. **Target choice.** Close hostiles and attackers now outrank most other targets, including some that are threatening the relay.
5. **Hold.** Squadmates shoot more under Hold but still never move, so a blocked lane stays blocked.

## Limits

- The playtests and clips are automated. I have not played the change by hand.
- Clips have no sound. Staged scenes use placed or pinned enemies, and the player is invulnerable while recording; squadmates are not.
- In Endless Hold, one natural run still showed ROOK silent for 1.4 s under fire.
- Harvester slam and runner blast damage does not mark the creature as an attacker; the 12 m close rule covers it when the creature is that near.
- The Guide line was added after the 33-check playtests and natural fights. The regressions, performance comparison and clips ran with it.

## Changed files

| File | Change |
|---|---|
| `chargefront.html` | Squadmate threat memory, targeting, engagement and movement rules; damage attribution to the attacking creature; one Guide line (+64 / −29 against CP4-M-R3) |
| `src/squad-support.js` | Pure threat rules (+26 / −1) |
| `README.md` | Review section and a self-defence paragraph |
| `tests/cp4mr4-threat.mjs` | New logic test |
| `tests/cp4mr4-defense.mjs`, `tests/helpers/cp4mr4-defense-scene.js` | New playtest |
| `MILESTONE-4.3-CP4-M-R4.md`, `_playtest/m43/cp4/m-r4/` | This report, clips and evidence |

Incoming state is recorded in `_playtest/m43/cp4/m-r4/` (`incoming/`, `incoming-head.txt`, `incoming-git-status.txt`, `incoming-sha256.txt`); final state in `final-git-status.txt`, `final-sha256.txt` and `changed-files.txt`. HEAD is unchanged at `314d45a1`, nothing is staged, and no commit, push, merge, reset, stash or clean was run.
