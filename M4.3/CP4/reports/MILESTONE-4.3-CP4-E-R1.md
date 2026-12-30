# Milestone 4.3 CP4-E-R1 — tactical defence, flying evasion and ARC status

10 November 2026. Local candidate for manual review on `milestone-4.3`, parent/unchanged HEAD `314d45a1785bb1501e1199c24a94bb1e95a4cf43`. Nothing staged, committed, pushed, merged or tagged.

Evidence: `INDEX.html` (original reference: `_playtest/m43/cp4/e-r1-20261110/INDEX.html`), `summary.json` (original reference: `_playtest/m43/cp4/e-r1-20261110/summary.json`). Automated fixture results support this candidate; they do not constitute final human gameplay acceptance.

## Root causes and implementation

**Relay crowding.** `rawFormationSpot()` supplied a fixed ring, but CP4-C's travel compressor required clear segments from the anchor. The relay collider occupies that anchor. In the reproduced RC fixtures all three targets collapsed to the relay centre. CP4-B locomotion projected those coincident, obstructed destinations nearby; combat pursuit could independently replace them with positions around the same enemy.

`createRelayDefense()` / `relayDefenseSpot()` in `chargefront.html` now allocate cached, distinct sectors for powering Campaign relays and active Endless waves. They reuse the unchanged CP4-B `plan()` and `squadWalkClear()` and retain the existing terrain, wall, portal, separation and collision authorization. The existing formation module continues to own travel and other objective formations. The planner scores authored spawn approaches, up to six nearby live contacts, firing sight lines, adjacent cover, angular separation, travel cost and role-dependent radius. ROOK's shorter preferred range generally places him farther toward approaches; KADE's longer range permits an inner supporting sector. Endless weapon loadouts supply their actual preferred ranges.

Each invalid slot considers 48 ring candidates, tests at most six bounded graph routes, then tries nearby reachable fallbacks. Routes exceeding `1.7 × direct distance + 8 m` are rejected: a mathematically reachable slot around a long enclosing wall is poor local defence. Valid assignments survive enemy-direction changes. Geometry/membership checks are cadenced at 0.5 seconds; only blocked, stalled or invalid slots are replaced. Slot spacing is normally at least 3 m, with a 2 m constrained-fallback goal. Physically impossible geometry retains a safe local position rather than teleporting or bypassing collision.

Relay combat positions are limited to 5 m around the member's sector and 3 m from other assigned sectors; existing preferred-range/fire-lane selection and firing authorization remain active. Last-seen pursuit cannot carry relay defenders away indefinitely. Existing bounded hazard evasion remains available and returns to the assigned sector. Explicit HOLD continues to own position and suppress evasion; director RECOVERY and the accepted 38 m player support tether retain precedence. ASSIST/SPREAD can explicitly rebuild the layout. Campaign activation and squad lifecycle resets clear the cache; completion, cancellation and Endless wave identity changes release or replace it. Other objectives keep their accepted behavior. Relay timing, budgets, spawn counts and Director code are unchanged.

**Flying evasion.** There was no aim-triggered dodge branch in this HEAD. The observed behavior came from `ChargefrontEnemyTactics.engagement()`: every in-range Screecher/Drone received a new orbit/strafe destination, including during windup and attack animation. It was unrelated to completion of an attack.

`createFlyingEvasion()` now gates those lateral movement identities. Acquisition, pursuit, range correction, hover, collision steering and actual projectiles remain functional. A cycle is armed only after `updateAttack()` actually emits its shot. Its 0.25-second recovery covers the attack-pose decay; ARC-slowed Drone recovery uses the same reduced attack clock. Only after recovery finishes does a one-second eligibility delay begin. A canceled windup creates no cycle. The decision waits for an idle gap if the next attack has started. Each eligible cycle gets one roll; failure is consumed, and cycles arriving during cooldown are consumed without rerolling. Screecher: 30%, 0.5-second evasion, 3-second minimum start cooldown. Drone: 20%, 0.4-second evasion, 2.5-second cooldown. An evasion blocks starting another attack and expires before returning to attack behavior. Cached orbit/strafe navigation is invalidated at evasion end. There is no aim exception or new emergency dodge bypass. Collision detours and ordinary range correction remain separate movement necessities.

**ARC uniform stun.** `chainArcShot()` directly wrote 0.65 seconds of stun to the primary and every secondary contact. No archetype resistance or reapplication gate existed.

`ARC_STATUS`, `applyArcStatus()` and `tickArcStatus()` provide an ARC-only, explicit policy for every actual `ENEMY_STATS` archetype. Classification uses authored health/shields, threat costs and tactical roles, with an explicit reviewed mapping; names, model scale and visual size do not infer eligibility. The three heavy assault/siege bodies are large; artillery remains a ranged specialist despite its Director cost. This is provisional balance tuning for review.

| Authored archetype | HP / shield | Authored identity | ARC policy |
|---|---:|---|---|
| skitter | 40 / 0 | flanking contact | 100% stun, 0.65 s |
| runner | 34 / 0 | committing kamikaze | 100% stun, 0.65 s; existing armed-runner ownership retained |
| spitter | 100 / 0 | ranged skirmisher | 35% stun, 0.65 s; 0.9 s eligibility interval |
| screecher | 72 / 0 | flying ranged organism | 35% stun, 0.65 s; 0.9 s interval |
| drone | 105 / 0 | flying laser unit | Never ARC-stunned; 0.75× movement and attack clock for 2 s |
| shielded | 95 / 110 | armored assault specialist | 35% stun, 0.65 s; 0.9 s interval |
| tunneler | 150 / 0 | burrowing kamikaze | 35% stun, 0.65 s; 0.9 s interval; existing armed ownership retained |
| support | 165 / 0 | repair organism | 35% stun, 0.65 s; 0.9 s interval |
| artillery | 190 / 0 | 40 m stand-off specialist | 35% stun, 0.65 s; 0.9 s interval |
| brute | 280 / 0 | heavy assault | 5% stun, 0.65 s; 3 s interval |
| carrier | 340 / 0 | heavy brood assault | 5% stun, 0.65 s; 3 s interval |
| boss | 4200 / 0 | Harvester siege boss | 5% stun, 0.65 s; 3 s interval |

Both failed and successful resistance rolls lock further ARC evaluations for the interval. Primary and chain hits share that per-actor gate. Drone hits refresh one two-second timer; they never multiply stored stats. Movement integrates the slow fraction of an expiry-crossing frame. Windup, cooldown and attack recovery use the reduced clock; no projectile windup is reset by a refresh. Base speed and `attackCd` remain unchanged and expiry needs no restoration mutation. Death/destruction clears timers and flying decisions; constructors initialize clean transient state on Continue. Another source's existing stun is neither removed nor blocked. ARC damage, chain range/LOS, falloff, ammunition cost, and unrelated stun writers are unchanged.

## Measurements and corrective fixtures

`relay-before-after.svg` (original reference: `_playtest/m43/cp4/e-r1-20261110/relay-before-after.svg`) plots actual actor positions and assigned targets from identical starts after 20 seconds. Angular coverage means 360° minus the largest empty angular gap around the objective; minimum separation is the smallest settled actor pair distance.

| Edge fixture | RC separation / coverage | R1 separation / coverage | R1 assignment / slot changes |
|---|---|---|---|
| Alpha | 0.31 m / 17.8° | 12.89 m / 208.6° | 0.52 s / 0 |
| Beta | 0.31 m / 17.8° | 13.97 m / 206.0° | 0.52 s / 0 |
| Gamma | 0.31 m / 17.8° | 15.65 m / 197.3° | 0.52 s / 0 |
| Endless | 0.48 m / 17.8° | 10.85 m / 188.2° | 0.52 s / 0 |

The final focused Edge and Firefox runs pass all 12 checks: these four objectives, blocked destination, attacks from several directions, narrow arena, free-but-unreachable destination, both flying actors, ARC effects and saved transients. HOLD drift is zero in the fixtures; SPREAD/ASSIST and completion recover correctly. No collision entry or teleport-sized step was observed. The narrow fixture deliberately offers zero useful angular coverage: it settles safely in a line with 3 m minimum separation and 0.75 m target tolerance. A world-spanning barrier leaves a nominally free sector unreachable; the affected members fall back on their reachable side. The initial narrow test exposed excessive detour distance and is retained as a diagnostic rather than represented as a pass.

Additional 14-second native engine probes exercise actual incoming attacks from several approaches: the three attacking contacts complete 7–8 attacks each in both browsers. All squadmates survive, with zero sector changes and zero collision entries. Hazard/combat movement temporarily reduces actual pair spacing to 2.49 m in Edge and 1.52 m in Firefox; the assigned sectors remain distinct. These minima are separate from the settled, threat-free table above.

In Edge's seeded 120-second real actor samples, Screecher attacks remain 59 before/59 after; Drone attacks are 104 before/103 after. Moving-frame fractions fall from 99.8% to 6.4% and 99.2% to 5.6%, respectively. R1 records 12 Screecher evasions from 46 evaluations and 14 Drone evasions from 75 evaluations; there are zero active-attack overlaps. Aiming at an attack-disabled actor after acquisition settles produces zero evaluations and zero further displacement in the clear range band. These are fixture measurements, not a promise of identical cadence in every encounter.

Seed 1903 over 10,000 cooldown-spaced eligible cycles gives Screecher 3,026/10,000 (30.26%) and Drone 2,022/10,000 (20.22%). Separate tests cover delayed eligibility, active attack suppression, success, failure without per-frame rerolls, cooldown and reset. A 600-second rapid-ARC test gives each large archetype 60,000 contacts but only 200 resistance evaluations, seven stuns and 4.48 measured seconds of stun (0.75% duty). Forced-success tests also prove that repeated hits cannot refresh a large target's stun inside the three-second gate.

The ARC browser fixture preserves two-hop damage at 72 and 60 for a 100-damage chain test, checks Drone immunity and ordinary stun, then compares eight seconds of the real Drone attack method: seven normal shots versus five with a continuously refreshed slow. Expiry restores normal timing with base speed 8 and base cooldown 0.72 still intact. Save/restore starts with zero slow/resistance/pending-cycle state; death does likewise. See the compact summary and raw receipts for Firefox results and exact per-cycle data.

Separate real actor probes in both browsers measure a normal Drone step of 0.13333 m and a slowed step of 0.10000 m, a ratio of 0.75. The shipped ARC hitscan entry deals 42 primary and 30.24 first-chain damage, preserving the 0.72 ratio; the ordinary secondary receives its existing stun.

## Source boundary and regression method

The original `cp4e-source-manifest.json` (original reference: `tests/fixtures/m43/cp4e-source-manifest.json`) is untouched. The separate `cp4er1-boundary.json` (original reference: `tests/fixtures/m43/cp4er1-boundary.json`) enumerates every exact before/after product edit. Reversing those edits must reproduce the expected RC parent and its independent normalized hash. All 18 `src/` modules must still match the RC manifest. The separate `cp4er1-candidate-manifest.json` (original reference: `tests/fixtures/m43/cp4er1-candidate-manifest.json`) pins the 19 candidate product files for this manual review; it does not replace RC acceptance.

`cp4er1-preservation.mjs` runs the original six-section integrated preservation gate on that exact-reverted temporary RC view, including all nested B/B-P/C/D boundaries, receipt anchoring and audio behavior. Only the temporary view helper retains the original `GIT_DIR` through nested views; no historical assertion is removed or weakened. Final-source policy tests and browser actors run on the candidate. The suite's explicit `--candidate` mode labels CP2-R's old attack digest and the two RC boundary tests as **RC PROJECTION**, while the R1 exact-boundary/manifest test runs directly. This avoids claiming that old frozen attack bytes are the new implementation.

Commands (repository root; use fresh evidence directories):

```powershell
node tests/cp4er1-state.mjs
node tests/cp4er1-preservation.mjs
node tests/m43-suite.mjs --candidate --out=<fresh-directory>
$env:CF_ARTIFACT_DIR = '<fresh-directory>'
node tests/cp4er1-browser.mjs                 # installed Edge
node tests/cp4er1-browser.mjs firefox
node tests/cp4er1-browser.mjs --baseline      # exact RC source, not CP4-D snapshot
```

Browser tooling uses an explicitly installed Playwright package and Firefox cache; these machine paths are environment overrides, not product configuration. Existing browser tests retain their assertions. Initial sandbox Edge launch failure and superseded development receipts remain in the new evidence directory.

One integrated harness correction was necessary: ammunition Continue cases reload the browser page, so a combined `fire,ammo,select,support` run lost `__sim` before its support section. `squad-support-browser.mjs` now reinstalls its test-only helpers there. The original failing receipt is retained, and the complete corrected Edge and Firefox combinations pass. The shared session helper also accepts optional test-only source/exposure arguments so R1 can compare the exact RC parent without changing older runners' defaults.

**Validation status:** The integrated candidate Node suite passes 20/20 direct checks, 3/3 explicitly labeled RC projections and all six historical supersession gates. Final browser and preservation totals are recorded in `validation.md` (original reference: `_playtest/m43/cp4/e-r1-20261110/validation.md`); initial/failing receipts are retained separately. Existing suites exercise Campaign M1–M4 economy/progression, authored supply and Continue, fire authorization, selection/command/formation recovery, navigation, Endless lifecycle and ammunition conservation. The R1 fixtures additionally exercise the changed actor paths directly.

## Performance, audio and practical limits

No rendering, minimap, shader, shadow, CP3-E audio architecture, weapon damage, enemy HP, general spawn pressure or ammunition economy was changed. Source boundaries independently protect those systems. Focused 1280×720 Edge/Firefox frame samples and minimap comparisons are attached. One Edge development run included a roughly six-second scheduling gap despite normal-frame p95 around 16.9 ms; it is retained and marked inconclusive for total frame pacing, not silently discarded. Short headless samples do not establish normal-profile performance or explain isolated stalls. No broad rendering benchmark matrix was repeated.

The final serial eight-second Alpha comparison records Edge mean/p95 16.8/16.8 ms before and 16.7/16.8 ms after. Firefox records 28.7/50.0 ms before and 29.6/50.0 ms after; p99 varies from 50.0 to 66.7 ms. This limited sample leaves Firefox tail-pacing conclusions inconclusive. Squad-update p95 remains 0.5 ms in Edge and 1 ms in Firefox. Both browsers' three-pose minimap comparisons report zero mismatches across 557 reference points per pose. Exact timings and test conditions are in `validation.md`.

**Open audio-quality issue:** The user reports residual crackling, with music comparatively unaffected and major gameplay lag substantially improved. Automated autoplay/unlock tests check playback admission, not audible quality. No reliable listening reproduction or correlation with simultaneous SFX voices, ARC, relay activation or particular enemy attacks has been established here. The cause remains unknown. No audio architecture change is included.

The sector search is intentionally bounded, not a global tactical optimizer. In completely disconnected or tiny spaces, broad angular coverage and full spacing may be impossible. The accepted player tether still returns ASSIST members to the commander when the player leaves the relay area. Ordinary range correction/obstacle detours can move a flyer outside an evasion burst. Probability values and medium-enemy resistance need human balance review. Full-animation feel, long-session audio and campaign acceptance remain manual checks.

## Git and evidence preservation

Initial branch/HEAD matched the request; index and tracked working tree were empty, with one pre-existing stash. The baseline records SHA-256 and size for all 4,943 existing untracked files outside this checkpoint's new directory, including ZIPs. `git-preservation.json` (original reference: `_playtest/m43/cp4/e-r1-20261110/git-preservation.json`) records final verification of those files, branch/HEAD, index, stash, original RC manifest and allowed changed paths. No reset, clean, staging, commit or other Git mutation was used.

## Manual review checklist

- [ ] Edge and Firefox: activate and complete Alpha, Beta and Gamma through normal Campaign progression, including Beta escort/survey; check three useful firing angles and smooth return to travel.
- [ ] Endless: activate the relay across several waves and terrain layouts with normal and alternate squad weapons; verify fallback sectors near cover and return during intermission.
- [ ] During defence: HOLD, ASSIST, SPREAD, down/revive, move the commander beyond/back inside the tether, attack from several directions and block a sector. Check response, spacing, stability and collision without teleportation.
- [ ] Screecher and Drone: watch acquisition, complete windup/projectile/recovery, one-second pause, occasional evasion and cooldown; aim without firing. Check flight/attack animation and continuing threat.
- [ ] ARC: test all archetypes; ordinary stun, moderate specialist resistance, rare heavy stun, and Drone slow without ARC stun. Sustain fire on a heavy to check stunlock resistance.
- [ ] Drone: repeat ARC refreshes during windup/cooldown, stop firing for more than two seconds, kill it and Continue a checkpoint; check restored movement and attack timing. Check other stun sources still work.
- [ ] Campaign M1–M4 and Endless: firing authorization on rough terrain, ammunition sharing/reload/conservation, supplies/crafting, objective progression and Save/Continue.
- [ ] Normal-profile Firefox frame pacing, room visibility and minimap; listen through busy ARC/relay fights. If crackling recurs, record scene, SFX density, ARC use, relay event and enemy attacks without assuming a cause.

Stop here for manual review. No commit is proposed or created in this checkpoint.
