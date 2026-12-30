# Milestone 4.3 — CP4-B squad movement and navigation recovery

Baseline: `milestone-4.3`, `a8ec528e45f813223972b2f1836e6564424c96f1`.
8 November 2026. Implementation and technical validation; manual acceptance remains separate.
No commit or push. CP4-C/D changes are outside this checkpoint.

**Functional validation passes. Firefox frame-pacing acceptance remains open; see
the measured qualification below.**

## Scope and implementation

`src/squad-navigation.js` owns squad locomotion planning only. It does not import
enemy policies or own commands, targeting, damage, abilities, ammunition, saves,
progression, economy, results, Director or audio. Existing modules in `src/` are
byte-equivalent to the accepted baseline after normalizing line endings.

The HTML integration is limited to the new script, navigation adapter, cache reset,
`SquadMember.moveToward`, rendered-frame budget counter and read-only diagnostics.
`formationSpot()` and all role/combat definitions remain unchanged.

- Direct routes take a fast clearance path. Blocked routes use a cached,
  deterministic visibility graph. There is no per-frame full path search.
- Each plan retains at most 12 obstacle candidates and 80 nodes, evaluates at most
  640 directed graph edges and expands at most 64 nodes. Candidate generation
  includes adjoining prop faces, so concave obstacles can require an initial move
  away from the destination. Free-position projection samples at most 60 points.
- A shared rendered-frame token permits at most one scheduled squad plan per
  rendered frame, including multiple simulation updates. Retries are separated
  by 0.65 seconds plus slot offsets; normal cached paths do not expire into a
  full search every frame.
- Sustained non-progress is checked at approximately 0.8 seconds. Actual movement
  is considered so a moving player-relative destination does not cause false
  stuck recovery. No-progress and blocked/queued/approach states are observable.
- Destination changes over 1.5 m invalidate routes. Smaller clear final-slot
  changes update cached steering at the 0.25-second validation cadence. A slot
  that becomes obstructed is replanned; a projected slot is retried when freed.
- A destination inside enabled solid geometry is projected to a nearby free
  point with a deterministic slot bias. There is an explicit blocked result when
  the bounded search cannot find a usable continuation.
- Traversal authorizes the complete segment against the existing spatial solid
  index and terrain step samples. Ground collision remains active. Wall-contact
  recovery permits physically safe outward/tangential travel from the existing
  0.4 m collision boundary, while approaching paths retain clearance margin.
- Waypoint changes require a clear segment from the actor's current position;
  reaching the vicinity of a corner cannot authorize cutting through it.
- Separation has deterministic behavior for coincident members and falls back
  to the clear path if its steering would enter an obstacle. This is a basic
  movement foundation, not a coordinated corridor formation system.

## Facility behavior

The existing M2 helper is retained. The new adapter adds collision-authorized
portal-side and exterior bypass candidates for applicable Campaign chapters.
These are navigation coordinates; no terrain, walls, doors, props or collision
footprints were changed.

Live door collision states invalidate cached routes. If a closed door prevents a
complete route, a reachable portal-side waiting point lets an actor enter the
automatic door's activation radius. The actor retries after the door opens;
planning never treats a closed collision strip as walkable. Locked doors remain
blocked, including M4's front entrance and sealed security portal. M4 uses the
accepted east emergency route. Entry, exit and reversal are covered.

## Confirmed defects and fixes

| Defect | Before | Candidate behavior |
|---|---|---|
| Head-on wall/prop stall | Three actual browser actors remain pinned at x419.6 with a target at x435 after 15 simulated seconds. | They detour and reach their destination tolerances. |
| Contact recovery | No general route out of wall contact. | Tangential/outward physical travel and bounded detours work from contact. |
| Solid formation destination | Continues steering toward the solid interior. | Reaches a nearby free projected destination. |
| M3 Hall ingress | Native-input baseline run leaves all three followers at x391.4 outside the east wall. | Followers route through the front entrance and regroup inside. |
| Door approach | A route requiring a closed automatic door can stop outside activation range. | Partial, physically authorized approach activates the door, followed by replanning. |
| Concave props | Direct-only obstacle candidates omit adjoining faces needed to leave a U-shaped enclosure. | Bounded adjacent candidates permit the detour. |

Development also caught and corrected stopping short of a temporary waypoint,
stale small final-slot changes, false stuck detection while following a moving
goal, and unsafe early corner advancement. Regression fixtures cover these.

## Validation and evidence

Evidence root: `_playtest/m43/cp4/b-20261108/` (original reference: `_playtest/m43/cp4/b-20261108/`).
`baseline-untracked.json` records hashes of all 2,026 pre-existing untracked files.
`baseline-git.json` records the original branch, HEAD, index and stash listing.
Earlier failed development receipts remain available; final/review receipts
identify successful reruns and their scope.

Automated state/source checks:

- `tests/squad-navigation-state.mjs`: detours, concave props through the actual
  runtime collector, physical contact, terrain steps, projected goals, narrow
  openings, door changes/activation, interruptions, reversal, three actors,
  moving destinations, watchdog and hard work budgets; HTML module syntax.
- `tests/squad-navigation-preservation.mjs`: reconstructs the accepted HTML by
  replacing only reviewed navigation integration regions and compares it exactly
  with the accepted commit; verifies every pre-existing `src/` module unchanged.
- `tests/squad-navigation-audio.mjs`: reuses the accepted voice-admission,
  cleanup and fallback-pitch behavioral assertions. Their historical whole-HTML
  equality gates are replaced by the stricter CP4-specific preservation check.
  Existing audio test files were not edited.
- Existing combat, progression, enemy-tactics, results, relay-routing and
  CP3-E-A4 state tests pass.

Browser validation uses installed Edge and Playwright Firefox with isolated
profiles, 1280×720, local HTTP and the already cached accepted Three/LittleJS
runtime files. No CDN substitution changes product sources. Browser fixtures
pause the simulation and supply deterministic navigation clocks. Native sections
use normal simulation speed and actual keyboard/mouse input after explicit
mission/actor fixture setup; followers are not relocated during traversal.

- Static wall, contact, concave props, solid destination, narrow corridor,
  changing door and three interrupted followers.
- M2 confirmation ingress/exit; M3 front, Vault/Decon/Lab passage and return;
  M4 traversal through both east emergency portals and reversal.
- Native 4/5/6 commands, T transfer, player firing, F/Z/X/Y abilities, all three
  Campaign squad roles firing, and real document reload plus native Continue.
- Continue preserves the tested partial player/squad magazines, cartridges,
  reserves and HOLD command exactly. Native T transfers one player cartridge
  into one squad reserve cartridge.
- Separate Endless Valley/Crater/Ridges traversal and supply-conservation
  receipts are included in the final review matrix.

This is not a complete Campaign playthrough, late-wave balance certification,
normal-profile Firefox certification, listening acceptance or visual/gameplay
acceptance. Those require human review.

## Performance

The paired benchmark wraps the complete existing `moveToward` call in both builds,
so combined timings include navigation, separation and movement collision work.
Three members continuously follow moving destinations with 0/12/24 live enemies.
Runs are serialized; simultaneous competing test browsers are not used.

Initial matched Edge observations, milliseconds:

| Enemies | Movement/navigation p95 before → after | p99 before → after | Frame p95 before → after |
|---:|---:|---:|---:|
| 0 | 0.2 → 0.2 | 0.2 → 0.2 | 50.2 → 33.4 |
| 12 | 0.2 → 0.2 | 0.3 → 0.2 | 66.6 → 33.5 |
| 24 | 0.2 → 0.3 | 0.3 → 0.4 | 66.8 → 66.7 |

These short frame measurements vary substantially between runs and do not
establish an FPS improvement. Native facility samples also include occasional
planning/startup outliers above the provisional targets.

Firefox's default timer precision quantizes small CPU measurements to 1 ms:
the first candidate benchmark reports p95 1 ms and p99 1–2 ms. At 24 enemies,
frame p95 was 66.7 ms before and 83.4 ms after in that pair. That is a qualification,
not evidence to dismiss. Additional alternating-order paired runs with precise
timers in isolated test profiles are recorded separately to distinguish navigation
CPU cost from noisy whole-frame scheduling/rendering tails. The product and the
user's normal Firefox preferences are unchanged.

The provisional combined-navigation p95 ≤0.5 ms / p99 ≤1 ms goals are engineering
targets, not universal guarantees. A graph plan's hard operation caps do not
guarantee a particular wall-clock duration, especially cold/JIT/GC samples.

Final-source Edge review measured **0.4 ms p95 / 0.5 ms p99** at all three enemy
counts; frame p95 was 50.1 / 66.7 / 66.7 ms. The native M3 ingress/inner-door
samples reached 0.7 ms p95 and 1.8 ms p99. A separate native timing sample recorded
a 41.4 ms maximum; the receipt retains that wall-clock outlier rather than
discarding it or attributing it to a specific cause.

Two additional Firefox pairs used precise clocks in isolated profiles, with
order reversed for the second pair. Milliseconds, ranges across those repeats:

| Enemies | Candidate navigation p95 | Candidate navigation p99 | Frame p95 baseline | Frame p95 candidate |
|---:|---:|---:|---:|---:|
| 0 | 0.32–0.58 | 0.44–0.62 | 66.7–83.4 | 66.7–83.4 |
| 12 | 0.28–0.32 | 0.38–0.44 | 66.7 | 83.4–100.0 |
| 24 | 0.26–0.32 | 0.28–0.50 | 50.0–66.7 | 83.4–100.0 |

**Firefox performance acceptance remains qualified:** the focused CPU cost is
small, but the repeated 12/24-enemy headless frame-p95 samples are worse than
baseline. The cause is unresolved. The worlds/viewports match, while actor
trajectories differ, so these are not identical rendered frames and do not
isolate planning as the cause. Normal-profile, headed gameplay profiling is
required before claiming preserved Firefox frame pacing. No overall FPS
improvement or universal achievement of the provisional targets is claimed.

## Limits and deferred work

- The bounded local graph is not a global navmesh or a universal maze solver.
  Complex arrangements outside its candidates can still report blocked and retry.
- Projection searches a bounded nearby area; a completely invalid/deeply embedded
  destination can remain blocked rather than silently moving an actor elsewhere.
- Advanced corridor compression/expansion, coordinated passage and dense-group
  formation choices belong to CP4-C. Role preferred ranges and `formationSpot`
  definitions are unchanged.
- ASSIST engagement cancellation, HOLD-after-revive semantics and evasion/tether
  arbitration are unchanged and remain CP4-C decisions.
- Terrain-obstructed muzzle authorization, T eligibility/HUD inconsistencies and
  later-wave rifle ammunition measurement remain CP4-D. No refill, weapon tuning,
  starting-supply, cartridge-price, drop, upgrade or economy changes were made.
- Firefox whole-frame pacing and cold planning tails remain manual acceptance
  risks even when the focused navigation CPU measurements are within target.

Human acceptance should include normal-profile Edge/Firefox traversal through
the M2 confirmation entrance, M3 inner doors and M4 emergency route, dense-group
passage/reversal, normal combat interruptions and a listening regression. In
Firefox, explicitly compare frame pacing in representative 12/24-enemy gameplay
before accepting the performance qualification.

## Changed files and reproduction

Modified: `chargefront.html`.
Added: `src/squad-navigation.js`, five `tests/squad-navigation-*.mjs` files and
this report. New evidence is confined to the fresh CP4-B evidence root.

```powershell
node tests/squad-navigation-state.mjs
node tests/squad-navigation-preservation.mjs
node tests/squad-navigation-audio.mjs
# Every browser run requires a fresh output directory. Configure PLAYWRIGHT_PACKAGE,
# CHROME_PATH and FIREFOX_PATH when the bundled/default paths are not applicable.
node tests/squad-navigation-run.mjs --suite=fixtures --out=_playtest/m43/cp4/new-fixture-run
node tests/squad-navigation-run.mjs --suite=native --out=_playtest/m43/cp4/new-native-run
node tests/squad-navigation-run.mjs --suite=perf --out=_playtest/m43/cp4/new-perf-run
# Optional precise clocks for isolated Firefox test profiles only:
$env:CF_PRECISE_TIMERS='1'
node tests/squad-navigation-run.mjs --suite=perf-repeat --out=_playtest/m43/cp4/new-precision-run
```

Final receipts: evidence index (original reference: `_playtest/m43/cp4/b-20261108/README.md`),
machine summary (original reference: `_playtest/m43/cp4/b-20261108/summary.json`),
preservation (original reference: `_playtest/m43/cp4/b-20261108/preservation.json`).

- Nine final state/source check commands pass. Twenty-two browser jobs completed
  successfully, including baseline observations. Two invalid arena fixture setup
  attempts are retained and superseded by successful three-arena reruns in both
  browsers; the fixture was moved after the game's legitimate unload save.
- All 2,026 original untracked files are present with identical SHA-256 hashes.
  The stash listing and index are unchanged; branch and HEAD still match baseline.
- Final tracked diff: `chargefront.html`, **92 additions / 6 deletions**.
  Seven new source/test/report files and 111 fresh evidence files account for
  118 additions to the untracked list, now **2,144 files**. No unrelated changes.
- Eight final-source browser review receipts have hashes matching the final
  HTML/navigation module. Normal-profile performance, full gameplay and listening
  acceptance remain pending, with the Firefox frame regression explicitly open.

Nothing is staged, committed or pushed. Stop here for review and manual acceptance.
