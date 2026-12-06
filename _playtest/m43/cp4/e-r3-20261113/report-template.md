# Milestone 4.3 CP4-E-R3 — ESG status effects, Relay Turrets, weapon upgrades and the DNA Milestone 50 celebration

13 November 2026. Local candidate for manual review on `milestone-4.3`, parent/unchanged HEAD `314d45a1785bb1501e1199c24a94bb1e95a4cf43`, layered on the preserved **uncommitted CP4-E-R2-R, R2 and R1 candidates**. Nothing staged, committed, pushed, merged, tagged, reset or cleaned; the single pre-existing stash and every pre-existing untracked file are intact.

Evidence: [`INDEX.html`](_playtest/m43/cp4/e-r3-20261113/INDEX.html), [`summary.json`](_playtest/m43/cp4/e-r3-20261113/summary.json), [`git-preservation.json`](_playtest/m43/cp4/e-r3-20261113/git-preservation.json), [`upgrade-table.md`](_playtest/m43/cp4/e-r3-20261113/upgrade-table.md). Automated fixture results support this candidate; they are not final human gameplay acceptance. R1, R2 and R2-R behaviour you already accepted (Relay defence, Screecher/Drone evasion, ARC resistance, the Endless Harvester roar, the Mission 4 finale, DNA Milestone 50 eligibility) was not touched, except the one change you asked for: the Drone **movement** slow (0.75× → 0.60×).

## 0. Summary

| Package | Result |
|---|---|
| A — ESG status effects | Player-thrown ESG now rolls an enemy-specific Stun (skitter/runner 100 %, specialists 55 %, Brute/Carrier 10 %, Harvester 5 %, Drone 0 %); Drones get the same 2 s Slow as ARC. Shared resistance timer with ARC. Drone movement slow is now **0.60×** (attack timing keeps 0.75×), identical for ARC, ESG and both together. |
| B — Relay Turret bug | Root cause measured: the turret was built at the **exact relay centre** (400,400), inside the relay pylon and base, so all three of its meshes were hidden from any viewpoint; it also fired from a point 4.6 m away and floated 0.7 m above open ground. It is now a visible actor on its own defensive slot, with a transactional purchase (no charge without a valid slot). |
| C — Three turrets and upgrades | Up to three independent turrets (24 / 34 + 2 cells / 46 + 3 cells), complementary 120° sectors, per-turret targeting, Save/Continue-safe. Twelve new, bounded upgrade entries across CRW-8, ARC-9, PX-4, ESG-180 and the turrets (the shop table goes from 32 to 44 entries). |
| D — Milestone 50 celebration | One-time vial pulse, relay beam, vial-to-relay arcs, a ~2.2 s HUD emblem and VEX/ROOK subtitles when banking first crosses Milestone 50. No new audio, no input lock, nothing on Continue/Retry. |

Decisions you may want to veto are listed in §12.

## 1. Baseline and preservation

Before any edit: branch `milestone-4.3`, HEAD `314d45a…`, empty index, one stash, 1,212 status entries. Snapshotted into `_playtest/m43/cp4/e-r3-20261113/r2r-candidate-snapshot/` (the accepted R2-R `chargefront.html`, hash `d3d432c1…`, equals the R2-R manifest, and the five tracked tests R2-R modified), `git-before.json` (SHA-256 + size of **5,540** pre-existing untracked files), `git-status-before.txt`, `stash-before.txt`, `baseline-suite.log` (the R2-R candidate suite: 21/21, `allOk: true`). The R1, R2 and R2-R reports, boundaries, manifests and evidence directories are untouched (§11).

## 2. A — ESG status effects

**What ESG did before.** `Grenade.explode()` (400 damage × `grenadeDmgMult` × corrosive 1.5, 16 m radius, linear falloff to 25 %) damaged every living enemy inside 16 m, with no LOS test, and hurt the player/squad for 15 at the same radius. No status of any kind. Preserved exactly: damage, radius, falloff, inventory cost (one grenade per throw), homing, collision, VFX and SFX; friendly fire keeps the 16 m radius and 15 damage.

**Policy (`ESG_STATUS`, next to `ARC_STATUS`).** One status roll per affected actor per detonation, evaluated after the damage call and only for living, non-dying actors:

| Archetype (tier) | ARC chance / lockout | **ESG chance** / lockout | ESG vs ARC |
|---|---|---|---|
| skitter, runner (ordinary) | 100 % / none | **100 %** / none | equal (already certain) |
| spitter, screecher, shielded, tunneler, support, artillery (specialist) | 35 % / 0.9 s | **55 %** / 0.9 s | stronger |
| brute, carrier (large) | 5 % / 3 s | **10 %** / 3 s | 2× odds, same lockout |
| boss / The Harvester | 5 % / 3 s | **5 %** / 3 s | equal |
| drone | no stun; 2 s slow | **no stun**; same 2 s slow | equal |

Authored archetypes were taken from `ENEMY_STATS` (12 of them; the gate asserts the table covers exactly those). The values are your proposed ones; no adjustment was needed.

* **Duration.** The ARC stun time (0.65 s) is preserved (`ELECTRIC_STUN_TIME`). STATIC LATTICE (§5) adds +0.2 s per tier to non-heavy archetypes only; Brute/Carrier/Harvester never gain it.
* **Shared resistance.** ESG uses the same per-actor lockout (`arcResistT`) as ARC, and failed rolls lock too. An ARC hit followed by an ESG blast (or the reverse) therefore cannot re-roll a specialist or heavy target inside the interval. Measured (`cp4er3-esg-state`, worst case where every roll succeeds, 600 s, a hit every 0.5 s): Brute/Carrier/Harvester stunned 111.8 s = 18.6 % duty cycle under ESG-only, alternating ARC/ESG and ARC-only alike, identical to the pre-R3 ARC ceiling (0.65 / 3 = 21.7 %). Browser (Edge/Firefox, real actors, 60 s): 20 stun events per heavy for ESG-only and alternating, exactly one per 3 s.
* **No double rolls.** The blast loop visits each enemy once; `applyEsgStatus` is called once per actor. A second call inside a lockout never rolls. Dead/dying actors get nothing; stun never shortens another stun source; an armed Runner keeps its existing armed behaviour.
* **Determinism.** The roll takes an injectable random function; tests drive success (0), failure (.999) and a seeded LCG. Seeded success rates over 20,000 blasts per archetype: 100 % / 55.4 % / 9.9 % / 5.0 % against 100 / 55 / 10 / 5.

**Drone slow.** `DRONE_SLOW = {time: 2, move: 0.60, attack: 0.75}`. `tickArcStatus` still returns the attack-timing delta (0.75×, unchanged: windup, firing recovery, flying-evasion recovery) and now also sets `enemy.moveScale` (the movement integral, 0.60×); the single movement site (`sp = speed × moveScale`) serves pursuit, hold-range, flanking and evasion strafes. Measurements, Edge and Firefox, real `Infested` Drone updated one 60 Hz frame: displacement 0.1333 m unslowed vs 0.0800 m under ARC, ESG and ARC+ESG+ARC (ratios 0.6000 each, **never 0.36**); attack-cooldown decrement ratio 0.75 in all three; the expiry-crossing frame integrates proportionally; over 5 s a slowed-for-2 s Drone travels exactly 2×0.60 + 3×1.0 s of base movement; base speed and cooldown are never mutated; Drones are never stunned (50 repeated ESG/ARC applications). Repeated hits refresh the 2 s duration, they do not compound.

Verification: `tests/cp4er3-esg-state.mjs` (policy, odds, lockouts, stunlock bounds, Drone integration, source wiring) and `tests/cp4er3-esg-browser.mjs` (real `Grenade` detonations in Campaign and Endless: 12-archetype success/failure matrix with the existing 285–288 damage at 6 m, multi-victim blast with out-of-radius actors untouched, heavy resistance, Drone motion/attack timing, friendly fire and squad state unchanged, a real throw via the shipped path costing exactly one grenade, death cleanup, Endless Continue).

## 3. B — Relay Turret: investigation and root cause

Traced end to end on the preserved R2-R candidate (`cp4er3-turret-repro.mjs --before`, `repro-before-purchase-r2r/`):

1. **Purchase** — `buyEndlessUpgrade` charged 24 scrap and called `apply()`, which called `buildEndlessTurret()` and set `turretOwned`; there was no separate build step. A purchased turret was created immediately — the only thing wrong was *where*.
2. **Position** — `g.position.set(ENDLESS_RELAY_POS.x, ENDLESS_RELAY_POS.y, terrain + 0.7)`: the turret stood at the **exact relay centre (400, 400)**. Measured: turret bounding box 2 × 2 × 1.27 m inside the relay's 8 × 8 × 9.4 m model; from a camera 9 m away **3 of 3 turret meshes were hidden behind relay meshes**.
3. **Firing** — shots were spawned 4.6 m from the relay centre at relay height, not from the turret, so there was no visible shooter and the turret's own barrel rotated invisibly.
4. **Ground** — the model's base sat 0.7 m above its origin (it was designed to sit on the relay base), so anywhere but the relay it would float.
5. **Culling** — not a cause: render-visibility culling is enabled only in Campaign (`mode === 'campaign'`), Endless meshes are never culled.
6. **Discoverability** — the turret is one tier-3 (wave 10+) epic card drawn at random. Measured on the R2-R table: it appeared in only **~2.3 %** of intermissions (three cards from 32), so even finding the offer was rare; there was no HUD indicator that a turret existed.
7. **Lifecycle** — turrets are indestructible (no HP); wave transitions never removed them; Save/Continue rebuilt the single turret at the same centre.

**Correction.** Purchase now validates a slot and the price *before* charging (`blocked()`), charges once, deploys, and refunds exactly (and says why) if creation still fails. The turret is a real actor on its own slot (§4) with a post, a rotating head, a visible 0.5 s arrival (scale-in, sparks, impact), and fires from its own muzzle with line of sight. The shop card, a shop footer ("RELAY TURRETS — 1/3 • NEXT 34 SCRAP + 2 CELLS" or "3/3 MAX DEPLOYED") and an objective-HUD row ("RELAY TURRETS — 2/3 DEPLOYED") show the count. Appearance and combat stats (45 m, 14 damage, 0.8 s) are otherwise unchanged. Stills: `repro-before-purchase-r2r/`, `repro-after-r3/`, `edge-turret/`.

## 4. C — Three Relay Turrets

**Placement (`planEndlessTurretSlot`).** Bounded search over 24 bearings × 7 radii (6.5–17 m), strict terrain first, then a relaxed tier. A slot must be outside every solid (1.7 m margin), on terrain within slope limits and near the relay's height, ≥ 5 m from every other turret, ≥ 2.6 m from the player, ≥ 2.2 m from each squadmate and ≥ 5 m from the DNA vial. The first turret goes on the buyer's side of the relay (so it is seen arriving); the others take the two remaining 120° sectors. Measured: bearing gaps 120°/120°/120°, separation 11.3 m, radii 6.5–9 m, in all three Endless arenas (the relay pad is flat in all three), with an occupied preferred slot replanned ≥ 2.1 m away; a blocked half-plane and a "strict terrain fails" rule both still produced three valid slots; no valid slot at all → purchase refused with "NO CLEAR TURRET SLOT AT THE RELAY — nothing charged" and resources unchanged.

**Actors.** `endlessTurrets` is an array; each has its own model, head yaw, 0.8 s cooldown (staggered 0.17 s so they do not fire in unison), 0.15 s scan timer, target, muzzle and shot count. Measured with one skitter beyond each turret: each of three turrets fired 8 shots in 6 s on its own target (154/98/98 damage = whole numbers of 14-damage hits), shots start at each turret's muzzle (z 1.75), and wave transitions keep all three. Turret reports are limited to one SFX voice per 100 ms so three turrets do not stack voices.

**Prices.** Existing first-turret cost: **24 scrap, no cells** (preserved as the starting point).

| Purchase | Scrap | Power cells | Shop text |
|---|---|---|---|
| 1st | 24 | 0 | `DEPLOY TURRET 1/3 (45 m, 14 dmg)`, `24 SCRAP` |
| 2nd | 34 | 2 | `DEPLOY TURRET 2/3 …`, `34 SCRAP + 2 POWER CELLS` |
| 3rd | 46 | 3 | `DEPLOY TURRET 3/3 …`, `46 SCRAP + 3 POWER CELLS` |
| 4th | — | — | not offered; direct purchase refused: "RELAY TURRETS — MAX DEPLOYED" |

Power cells are inventory currency (8 % kill drop in Endless plus milestone dividends); this purchase spends them exactly once (the gate asserts one charge statement and that `deployEndlessTurret` never touches resources). Your table had 1/2/3 cells; because the existing first turret has none I kept it and used 2 and 3 for the next two. Verified: 23 scrap cannot buy #1; scrap without cells and cells without scrap fail #2 with nothing charged; exact charges 24/0, 34/2, 46/3; the price is derived from the saved purchase count (`upgradeStacks.r_turret`), so reopening the terminal, Save/Continue and Retry cannot discount it (Continue at two turrets still quotes 46 + 3; Retry quotes 24 again). Wave 10 (tier 3) unlock is unchanged. Affordability: the three turrets cost 104 scrap and 5 cells in total. The existing CP3-E economy model (`cp3e-economy`, 3,200 seeded 40-wave ledgers through the real shop/bank code, which now includes these cards) leaves the *balanced* player with ≈ 2,142 scrap and ≈ 86 cells unspent at the end of 40 waves, so the turret line is ≈ 5 % of scrap and ≈ 6 % of cells; the economy, drop rates and Director are unchanged.

**Featured offer (your call).** Because a random card appeared in ~2 % of intermissions (4 % with the larger R3 table), three turrets would almost never be reachable. While fewer than three are deployed and tier 3 is open, the Relay Turret now always takes one of the three cards; after you buy one it stays on that card at its new price. The other two cards stay random. Set `featured: false` on `r_turret` to restore a purely random offer.

**Lifecycle.** Turrets have no HP, so there is no destruction/replacement path to price; they persist for the run. Saved in the run (`upgradeStacks.r_turret` + `turretSlots`); on Continue each saved slot is re-validated and re-planned if invalid; a legacy save with `turretOwned` but no slots restores its purchased count (verified).

## 5. C — Weapon upgrade audit and expansion

**Why only BUL felt upgraded.** The shop had three rifle-only upgrades (PERSONAL RAIL, DEEP MAGAZINES, TWIN BARRELS) and none for CRW-8, ARC-9 or PX-4; the rest scaled every weapon through damage/rate/spread multipliers. Authored arsenal, from `ChargefrontCombat.definitions`, plus the deployables:

{{UPGRADE_TABLE}}

Design rules: weapon-specific entries are offered only when that weapon is in the player's two Endless slots; two bounded tiers; real numbers read by combat code (CRW-8 pellets from the weapon record in `fireWeapon`, ARC-9 chains and a new chain-jump parameter in `resolveArcHitscan`/`chainArcShot`, PX-4 `splash` in `spawnShot`, ESG radius/stun in `Grenade.explode`, turret damage/rate/range in `updateEndlessTurrets`); energy upgrades (chains, blast, ESG, optics) cost Power Cells. Weapon stats are **derived from the saved upgrade stacks** (`syncEndlessWeaponUpgrades`), never replayed, so Save/Continue reproduces them (PX-4's magazine is never read back from the save and is derived). BLAST DIFFUSER enlarges only the enemy blast: friendly fire stays at 16 m. GRENADE FAB gained a second tier (+1 more carry capacity). BUL-117, the accepted upgrades and enemy HP/Director/DNA rates are untouched (the director-state gate still compares every pre-R3 shop entry byte-for-byte). Squad weapons use the authored definitions; these upgrades are player-weapon only (like PERSONAL RAIL), except TURRET entries which serve all turrets.

Measured effects (Edge): CRW-8 8→10→12 pellets (real shots fired 8/10/12), magazine 20→26→32; ARC-9 chains 3→4→5 (observed chain length 4/5/6 contacts incl. the primary), jump 12→16→20 m (a 14 m gap is crossed only from tier 1, an 18 m gap only at tier 2), magazine 32→40→48; PX-4 splash 6.5→8→9.5 m (targets 7.2/8.8 m from impact hit only when inside), magazine 15→20→25; ESG blast 16→18→20 m, stun 0.65→0.85→1.05 s on a skitter and 0.65 s on the Harvester, capacity 5→6→7; turret damage 14→19.6→25.2, 1.25→1.56→1.88 shots/s, range 45→55→65 m (a lone 50 m target is ignored until tier 1). Every purchase charged exactly the displayed price; insufficient cells charged nothing; maxed entries are no longer offered.

## 6. D — DNA Milestone 50 celebration

Preserved: milestone progress row, locked/available extraction row, the single toast, K at the relay between waves, cumulative-banked eligibility, no forced extraction, Save/Continue without rewards. Added (`startExtractionCelebration`, called only from `bankDna` on the bank where `oldMilestone < 50 ≤ milestone`, after the normal ladder gene and dividend are applied):

| t (s) | Effect |
|---|---|
| 0 – 0.9 | DNA vial pulse: light 3.7 → ~12.7, ring emissive and scan-ring swell (one smooth swell), an expanding energy ring at the base, a burst of existing sparks |
| 0.25 – 1.5 | about nine short lightning arcs from the vial to the relay (existing ribbon pool, ≤ 1 per 0.14 s) |
| 0.45 – 2.3 | a translucent teal beam rises from the relay, with a core emissive swell and a relay ground ring (0.55 – 1.75 s) |
| 0.2 – 2.4 | HUD emblem "EXTRACTION ROUTE UNLOCKED / DNA MILESTONE 50 • [K] AT THE RELAY BETWEEN WAVES": bracketed banner opening from the centre, a sweeping progress line, fading out; 470 px wide, below the status stack, never fullscreen |
| −0.4 → | subtitles through the existing chapter-dialogue box: **VEX** "DNA threshold reached. Extraction is now available." then **ROOK** "Your call, Commander. We can pull out or keep fighting." (queued behind a running exchange, never replacing it) |

No new recorded or synthesised audio (the milestone reward already plays its own cue; measured SFX during the sequence: `accessOk` only); no fullscreen flash; nothing flashes faster than one swell per second; gameplay, movement and shooting stay live (verified: the player moved and fired during the sequence); the vial/relay values are restored exactly afterwards. If `prefers-reduced-motion` is set, no meshes or arcs are created — the emblem, subtitles and the existing toast/HUD remain. Verified (Edge): 49→50 plays once with the exact reward; a bank that skips across 50 (144→156) plays once; banking again never replays or restarts the subtitles; Continue at 49 starts clean and the next real bank celebrates once; Continue at ≥ 50 shows nothing; Fresh Run and Retry clear the effect, subtitles and meshes and celebrate again on a legitimate re-crossing; frame cost during the sequence equals idle (41.3 vs 41.6 ms avg in headless software rendering).

## 7. Validation

{{VALIDATION}}

## 8. Performance

{{PERF}}

## 9. Previously documented failures: `endless-hud.mjs` and `endless-advancement.mjs`

Both run against the exact committed RC, the preserved R2-R candidate and R3 (`investigate-historical.mjs`, `historical/`): they fail at the same places on all three, so neither is an R3 or R2-R regression.

* `endless-hud.mjs` — its first stop (a source-text check for `if (mode === 'endless') return endlessTerrainHeight(x, y)`) is absent from the committed RC; terrain now samples `endlessGroundGrid` first. A second stale value (`cartridges === 8`) predates the Endless reserve of 6 introduced by `b2aae3a`. Both were updated narrowly (comments in the file); the test then proceeds through the HUD/menu/prompt checks and stops at line 218 (a mutator-sampling expectation) identically on the RC, R2-R and R3. That remaining assertion was left untouched.
* `endless-advancement.mjs` — stops at `start.assigned === 'ROOK'` (an enemy-focus fixture; focus is now assigned lazily and is sometimes `undefined` at spawn) on the RC and R3; on R2-R the same line fails at the following movement check, i.e. the fixture is not stable. Not touched.

Older Relay Turret acceptance tests: `cp3e-extended.mjs` (native U/number-key purchase, damage, Save/Continue, six Replay cycles) **passes unchanged** on R3. `cp3r.mjs` stops at line 45 on an ammunition-reserve fixture (squad reserve 4 vs an expected 5), before its turret section, identically on the committed RC, R2-R and R3 (`historical-cp3r/`) — pre-existing, untouched. `cp4er1-drone-browser.mjs` fails only its movement-ratio assertion: it measures 0.6000 where it hard-codes 0.75 — the change you requested; it is preserved unmodified as the R1 record, as R2 did with its removed-node assertions.

{{GIT_SECTION}}
