# Milestone 4.3 — CP4-E integrated validation and release candidate

Baseline `milestone-4.3` @ `a8ec528e45f813223972b2f1836e6564424c96f1`, with the uncommitted CP4-B, CP4-B-R, CP4-B-P, CP4-C and CP4-D work preserved. 9 November 2026.
Automated integrated validation, test-gate compatibility repair and release-candidate documentation. **No product source was changed in CP4-E.** **Manual gameplay acceptance has not been performed for CP4-B-P, CP4-C or CP4-D (or this checkpoint); nothing here claims it.** Nothing was committed, pushed, merged, reset, cleaned, tagged or staged; the stash and index are untouched. CP5 was not started.

Evidence: `_playtest/m43/cp4/e-20261109/` (original reference: `_playtest/m43/cp4/e-20261109/INDEX.html`) (index, receipts, tables, scripts). Browsers: installed Edge 157 and Playwright Firefox 159, isolated profiles, headless unless a harness opens its own window, serialized (one browser process at a time).

## 1. Integrated implementation summary (what the release candidate contains)

All of it is preserved exactly as the checkpoints left it; CP4-E changed no product source.

| Layer | Content (new module / HTML regions) |
|---|---|
| CP4-B + B-R | `src/squad-navigation.js`: physical squad navigation (bounded detours, contact recovery), cached eight-region room/portal router for the facility, portal-aware facing (no stationary turn commands: 94/130 → 0 in native follow traces). |
| CP4-B-P | `src/render-visibility.js`: rendering-only cell/portal visibility culling (draw calls −18…−62 % in Campaign facility views, zero leaks), minimap terrain fast path. |
| CP4-C | `src/squad-formation.js`: validated formation slots, corridor/doorway compression and recovery, regroup latch, HOLD/ASSIST/SPREAD command arbitration, bounded evasion duty cycle, blocked-firing-spot fallback. |
| CP4-D | `src/squad-support.js`: enlarged aimed T/H selection (`AIM.factor` 1.75, nearest-to-crosshair wins), one eligibility function for prompt/action/fallback, **intentional global remote fallback kept**, muzzle-to-aim terrain fire authorization with blocked-fire memory, bounded restored squad inventories. |
| Unchanged | Campaign M1–M4, Endless, progression, results, saves, Director, enemy tactics, world modules, CP3-E audio (audio admission/playback regions are byte-identical to the baseline commit — asserted directly, §2). |

## 2. Test-gate compatibility

### 2.1 Audit result

Starting point: of the 24 Node tests run first, **7 failed against the integrated source** (the suite classification later added two more with the same causes: `cp3e-economy` and `squad-navigation-audio`). The four non-preservation failures pass at the pristine baseline commit (all 16 `*-state` tests pass in a clean extraction of `HEAD`; the preservation gates do not exist there). None of the failures is a product regression:

| Test | Cause | Resolution |
|---|---|---|
| `endless-economy-state` | **Test-harness assumption.** The Windows working tree is uniformly CRLF (index is LF through `core.autocrlf`); the CP3-C call-site assertions matched LF text on the raw file. | Authorized compat edit: read the file with `\r\n`→`\n` (1 line). Every assertion retained. **Directly passing.** |
| `endless-replayability-state`, `cp3e-economy` (via `tests/helpers/endless-economy-model.mjs`) | **Test-harness slices.** (a) The helper slices `chargefront.html` from `const SQUAD_DEFS` to `const SQUAD_AI_MODE`; since CP4-C that span also contains the formation-module wiring. (b) Since CP4-D the shipped `giveSquadAmmo`/`shareAmmo` it executes call `ChargefrontSquadSupport`. | Authorized compat edits to the helper: end the slice at the CP4-C marker when present; load `src/squad-support.js` into the VM context (about 6 lines). Every assertion retained. **Directly passing** (`cp3e-economy` re-ran 3,200 modeled wave ledgers to completion). |
| `cp3ea-state`, `cp3ea2-state` | Whole-source equality against the pre-CP3-E-A snapshot. | **Superseded.** Behavioural assertions (voice admission, pitch/rewind, cleanup) pass directly on the final source; only the final whole-file equality is replaced (§2.2). |
| `squad-navigation-preservation` (CP4-B), `render-performance-preservation` (CP4-B-P), `squad-formation-preservation` (CP4-C), `squad-navigation-audio` | Each compares `chargefront.html` with the previous checkpoint's snapshot; after a later checkpoint legitimately changed the file they cannot pass directly (the CP4-D report already stated this for the CP4-C gate). | **Superseded and legitimately incompatible with the final source by design.** |

Not touched: the Firefox launch path hard-coded in `campaign-economy.mjs` and `audio-unlock.mjs` (`firefox-1538`, installed build is `1572`) is an environment gap that predates this milestone; those two tests were run via patched copies kept outside the repository (§3).

### 2.2 `tests/m43-integrated-preservation.mjs` (new) and `tests/m43-suite.mjs` (new)

The integrated test states the whole authorized change set once and proves it:

1. **Source inventory** — all 14 tracked `src` modules are byte-identical to the baseline commit; `src/` holds exactly those plus the four authorized new modules.
2. **HTML change set** — runs the CP4-D boundary test, which reverts the reviewed CP4-D regions (and the two reviewed `squad-formation.js` lines), then re-runs the CP4-C gate, which re-runs the CP4-B-P gate, which re-runs the CP4-B gate against the baseline commit. Passing means *final = baseline + exactly the reviewed B/B-P/C/D regions and nothing else.*
3. **Layer anchoring** — each intermediate snapshot used by that chain equals the source recorded in the preceding checkpoint's own final browser receipts (so those receipts keep their meaning for their layer).
4. **CP4-D `squad-formation.js`** — differs from its pre-CP4-D snapshot by exactly the two reviewed lines (1 replaced, 1 added: `if (los(p)) { p.clear = true; return p; }`, `if (firstValid) firstValid.clear = false;`).
5. **CP3-E audio** — the audio admission/playback regions are byte-identical to the baseline commit, and the behavioural assertions of `cp3ea-state`/`cp3ea2-state` run **on the final source** (only the historical whole-file line is replaced, with a comment pointing at 1–2).
6. **Release manifest** — LF-normalized hashes of `chargefront.html` and every `src` module equal `tests/fixtures/m43/cp4e-source-manifest.json`. A failure here with 1–5 passing means "authorized layers intact, but the source moved after the release candidate": re-review, then `--write-manifest`.

**Line-ending finding (environment, not product).** The CP4-B-P/C/D gates compare *raw-byte* hashes of unchanged `src` modules with hashes recorded from the original working copy, and that copy has mixed line endings (`src/progression.js` has 61 CRLF and 51 LF lines; other modules are all-LF or all-CRLF). Only that exact working copy can meet those pins; a clone or any other `autocrlf` checkout fails them on line endings alone (found by the clean-room run in §9). The gates cannot be edited without altering preserved files, so `tests/helpers/m43-line-ending-view.mjs` runs them in a temporary copy of the tree: **mode `native`** (this working copy) runs the gates completely unmodified; **mode `normalized`** (any other checkout) replaces, in the temporary copies only, the raw-hash expression by an LF-normalized one and the recorded pins by LF-normalized hashes of the same modules — every assertion is kept, "unchanged" then means "identical apart from line endings", and sections 1 and 6 independently pin content. The mode is printed by the test.

Negative controls (done, then restored byte-exactly): appending a comment to `src/enemy-tactics.js` fails section 1; changing one constant in `chargefront.html` fails the chain (section 2).

`tests/m43-suite.mjs` runs every standalone Node test against the final source and classifies it (the hash-pinned gates run in the line-ending view above). A superseded test is still **run**: it must fail exactly at its documented whole-source statement (found by line number, so every assertion before it passed) and the integrated test must pass; a superseded test that passes is reported as directly passing, one that fails anywhere else fails the suite. Every `tests/*.mjs` file must be classified (guard against skipped tests).

### 2.3 Per-test classification (final source, `node tests/m43-suite.mjs`: **all consistent, exit 0**)

| Class | Tests |
|---|---|
| **Directly passing (21)** | `campaign-terrain-state`, `combat-state`, `cp2r-state`, `cp3ea4-state`, `endless-director-state`, `endless-economy-state`\*, `endless-replayability-state`\*, `endless-terrain-state`, `enemy-tactics-state`, `environment-placement-state`, `objective-hud-state`, `progression-state`, `relay-routing-state`, `results-state`, `squad-formation-state`, `squad-navigation-correction-state`, `squad-navigation-state`, `squad-support-state`, `squad-support-preservation` (CP4-D gate: passes directly and carries the nested chain), `m43-integrated-preservation`, `cp3e-economy`\*  (\* passing after the harness compat edit) |
| **Superseded (6)** — fail directly only at the documented gate | `cp3ea-state` (line 18), `cp3ea2-state` (25), `squad-navigation-preservation` (17), `render-performance-preservation` (26), `squad-formation-preservation` (27), `squad-navigation-audio` (18) → superseded by the integrated test. Their gates are legitimately incompatible with the final source; none was edited. |
| Not standalone | helpers and browser sub-modules / runners (`menu-helpers`, `squad-support-{ammo,browser,combat,endless,perf,select,checks}`, `squad-formation-checks`, runners) |

### 2.4 Files changed in this checkpoint (tests only)

`tests/endless-economy-state.mjs` (+2/−1 lines), `tests/helpers/endless-economy-model.mjs` (+6/−3 lines) — tracked, modified; originals in `_playtest/m43/cp4/e-20261109/test-compat-prepatch/`. New: `tests/m43-integrated-preservation.mjs`, `tests/m43-suite.mjs`, `tests/helpers/m43-line-ending-view.mjs`, `tests/m43-integrated-perf.mjs`, `tests/m43-integrated-supply.mjs`, `tests/fixtures/m43/cp4e-source-manifest.json`. **No existing untracked file was modified** (verified, §8).

## 3. Complete test results

Every browser receipt carries `sourceHashes`; `receipt-audit.mjs` checks them against the final hashes (`chargefront.html` raw SHA-256 `2afa46b6…5606`, `squad-support.js` `3c4903be…`, `squad-formation.js` `a5097f57…`, `squad-navigation.js` `fdcb16ca…`, `render-visibility.js` `0848bb3e…`). The source hashes were identical before and after the CP4-E matrix. Result: **CP4-D final-v3 12/12 after-receipts, CP4-D regression-v2 18/18, CP4-E final 20/20 — all passed with final hashes**; the non-final receipts in those groups are the intentional pre-CP4-D / CP4-B comparison runs. Browser evidence that predates CP4-D's source was **not** re-cited as final evidence; where its coverage was needed it was re-run (below).

| Area (requested) | Evidence on the final source | Result |
|---|---|---|
| M2/M3/M4 facility traversal | CP4-D regression-v2 `nav-native` (ingress/exit M2, M3 front→vault→decon→lab, M4 ingress/exit) + `nav-fixtures` + `nav-protected` + `nav-endless`, Edge + Firefox | all pass |
| HOLD→ASSIST, rapid commands | CP4-C native (4/4 each browser: keys, 45 randomized rapid presses → final ASSIST/no jump, HOLD→ASSIST through the facility with all HOLD anchors kept, door change during transition) | pass |
| Formation compression/recovery | CP4-C simulation 19/19 each browser | pass |
| Combat disengage/revive, ROOK/VEX/KADE firing, support abilities | CP4-D `support` 4/4 per browser | pass |
| Terrain-obstructed firing | CP4-D `fire` 3/3 per browser (0 rounds spent on blocked lanes) | pass |
| T aimed selection, overlap, remote fallback | CP4-D `select` (80 rows per browser) 1/1 per browser; `ammo` rapid-T/fallback-order/eligibility | pass |
| Magazine, reserve, crafting, reload conservation | CP4-D `ammo` 9/9 per browser (24-case eligibility matrix, 20 rapid T, reload/revive, crafting cap, no auto-refill) | pass |
| Campaign / Endless Continue | CP4-D `ammo` (exact restore; tampered saves bounded) + **CP4-E** `supply` (Continue after locker pickups; Continue after the M3→M4 sanitizer) | pass |
| **Locker/cache pickups, Mission-4 emergency supply (risk G)** | **New** `m43-integrated-supply`, native hold-E/V/T, **16/16 in Edge and 16/16 in Firefox** (§5) | pass |
| Existing Campaign economy suite (M1–M4 supplies, one-shot M4 cache through reseal, retry, Mission-Select values) | `campaign-economy.mjs`, Edge; Firefox via patched copy | pass / pass |
| Rendering through doorways | `render-performance-run --suite=leak`: M2, M3, M4 × Edge/Firefox × natural/open/closed doors, **32,544 culling-on vs culling-off pose comparisons, 0 leaks**, 0 page errors | pass |
| Minimap output | `--suite=minimap`: M2 and Endless × Edge/Firefox against the pre-CP4-B-P reference `drawMinimap`: **557 points each, 0 mismatches** | pass |
| Endless waves and squad ammunition | `squad-support-endless` wave 24, default + all-rifle squads, unsupplied + supplied, Edge + Firefox (measurement run; §4.2) | no dry time, 0 rounds into terrain, 0 errors |
| Audio state preservation | Node: audio regions byte-identical + behavioural assertions on the final source. Browser: `audio-unlock.mjs` (real autoplay policy, first click/key gesture → context running, music playing, hint hidden) Edge pass; Firefox pass via patched copy | pass |
| Node suites | §2.3 | 21 direct + 6 superseded, exit 0 |

Harness-environment notes: `campaign-economy.mjs` and `audio-unlock.mjs` fail for Firefox with the repository's hard-coded browser build path; the patched copies differ only by `executablePath` (and, for audio, the output directory) and live in the session scratch area, not in the repository. `cp3ea-audio.mjs` and other audio benches write into fixed pre-existing CP3-E evidence folders and were deliberately **not** re-run (they would modify preserved files); the audio code they test is byte-identical to the baseline.

### Known gaps (not covered by any run)

- No full unaided Campaign playthrough and no `campaign-economy --play` run; no human gameplay, listening or visual review of any kind.
- Endless waves 12 and 40 and Endless Firefox beyond wave 24 were not repeated (only CP4-D's earlier measurements, which predate its final HOLD fix, exist for them); CP4-E's Endless runs used the harness's 110 s sampling window (CP4-D's text says 150 s), so absolute round counts are not comparable with CP4-D's tables.
- Mission-4 cache was exercised from the Mission-4 snapshot fixture (phase `M4_REACH_LZ`) with native hold-E, not by playing the route to the LZ.
- CP3-E loopback/mix/device audio benches and the CP4-B-P screenshot-diff suite were not repeated; leak and minimap suites were.
- Firefox here is headless Playwright Firefox with software rendering (~22 ms mean frame); it does not represent the user's Firefox.

## 4. Known-risk review

Confirmed regressions: **none found**. Everything below that is not a measured fact is a *manual-review observation*.

| Risk | Finding on the final source | Class |
|---|---|---|
| **A** CP4-B-P Firefox Campaign performance unverified by the user's browser | Unchanged: still only measured in Playwright Firefox. On the final source, headless Firefox M2/M3 frame mean/p95 = 22.1–24.4 / 33.3 (50.1 once) ms versus 21.7–22.3 / 33.3 ms for the pre-CP4-D build — same within noise, with the same occasional 50–130 ms single-frame spikes in both builds. Rendering code is byte-identical since CP4-B-P (boundary-proved), leak and minimap suites pass. | **Manual review pending** |
| **B** Doorway crowding up to ~1.4 s (Firefox) | Final-source HOLD→ASSIST through the facility: crowding 1.5 s (**Edge**) and 0.85 s (Firefox), stall max 1.3 / 1.09 s, closest pair at a portal 0.72 / 1.21 m, arrival 13.2 / 13.8 s, nobody ever inside a solid (the 5.2 s "stall" in the same suite is the deliberately locked-door window). The ~1.4 s value is therefore run-to-run variance in both browsers, not Firefox-specific; CP4-C's own repeats saw no stall above 1.6 s. | Observation (bounded) |
| **C** Reversals raise navigation planning frequency | Matched workloads show 52–68 plans per 15 s (≈4/s) in M2/M3 and 149–177 in Endless, **the same before and after CP4-D**; total planner time 0–6 ms per 15 s (≈0.02–0.07 ms per plan), per-frame navigation p95 0.2 ms (Edge) / ≤1 ms timer-quantized (Firefox). No bound exceeded. | Observation (cost negligible) |
| **D** T-key selection too generous at close range | Not proven a defect; `AIM.factor` left at 1.75. Geometry from the shipped constants (`aim-geometry.json`, 1280×720, FOV 75): capture radius = projected body radius + 59.5 px = 224 px (31 % of height) at 1 m, 142 px at 2 m, 114 px at 3 m, 92 px at 5 m. The *extra* slack beyond the visible silhouette is constant 59.5 px (0.13 m lateral at 1 m, 0.63 m at 5 m); the large close-range radius is the squadmate's real on-screen size. **Side effect to judge by hand:** H (medkit) uses the same selection, so with a wounded squadmate within ~0.6 m (lateral, at 5 m) of the crosshair, H heals them instead of the player (same rule as the baseline, with a wider region). A transferred cartridge always reaches some squadmate. | **Manual review** |
| **E** Global remote fallback is intentional | Preserved and re-verified on the final source: 20 rapid T → exactly 6 transfers to lowest reserve, fallback order KADE/ROOK/VEX/KADE, `lockerThenTransfer` and `m4CacheThenTransfer` through the fallback with conserved totals. | Verified |
| **F** Endless supply report = successful transfers, not keypress workload | Confirmed from the receipts: the scripted supplier pressed T 52 times per 110 s window (every 2 s) but only 5–11 presses transferred a cartridge (≈3–6 per minute) with 0–5 crafted. Presses on full/downed squadmates cost nothing but are not what a player would choose to do. Real human workload (watching reserves, aiming, V crafting) is **not measured**. | **Manual review** |
| **G** Locker/cache pickups and Mission-4 emergency supply not exercised natively | **Now exercised** (16/16 Edge, 16/16 Firefox): Mission-1 supply locker (opens by carrying the cell to the console, +3 cartridges to the *player* pool, full-pool refusal with supply kept, one-shot, +2 grenades, never touches squad reserves, Continue exact), world scrap → V crafting at 4 scrap each → T to the squad with `1 reserve per crafted cartridge`, Mission-4 emergency cache (hold-E, +4 cartridges/+1 grenade to the player, capped at 12, one-shot, squad untouched), Mission-3→4 transition sanitizer (empty squadmate gets exactly 1 cartridge, downed revived at 35 %, ≥1 medkit/grenade) and Continue after it. One finding about *scope*: `sanitizeContinuedMission4State` runs on the M3→M4 chapter transition only, not on Continue; this is existing, unchanged behaviour. | Verified |

## 5. Focused supply checks (new)

`tests/m43-integrated-supply.mjs`: 16 checks per browser — `lockerOpens`, `lockerFull`, `lockerCartridges`, `lockerOneShot`, `lockerGrenades`, `lockerThenTransfer`, `lockerContinue`, `worldScrapCollected`, `craftFromScrap`, `scrapCartridgesToSquad`, `m4CacheNative`, `m4CacheOneShot`, `m4CacheCapped`, `m4CacheThenTransfer`, `m4TransitionSanitizer`, `m4ContinueAfterSanitizer`. Scripted: teleports, carrying the Auxiliary Cell (the product's own unlock input), fixtures for the Mission-4 phase/cache re-arm. Interaction: native hold-E, V, T. Two fixture mistakes found while writing it (Mission-4 start origin; locker visibility is only synchronized by the product at mission start) were corrected in the test; no product behaviour was involved.

## 6. Performance regression summary

`tests/m43-integrated-perf.mjs`: integrated candidate versus the pre-CP4-D build (CP4-C final source), same browser, 1280×720, same graphics settings, same scripted player walk, 12 hostile never-dying stationary targets so squad combat and navigation stay active; Campaign M2 front, Campaign M3 lab, Endless; 15 s per workload after a 2.5 s warm-up; alternating order, two runs each, Edge and Firefox (`perf-summary.md/json`).

| Measure | Result |
|---|---|
| Frame pacing | Edge 16.8–17.3 ms mean, p95 16.9–17.1 (vsync) in every run, both builds; worst frame 33–67 ms both builds (candidate 33.4/50.1 in M2, 33.4 in M3, 33.4–33.6 in Endless; baseline up to 66.6). Firefox 21.7–24.4 ms mean, p95 33.3 (50.1 once); worst frames 50–133 ms in both builds. **No regression measured.** |
| `SquadMember.update()` per frame (all three) | Edge: M2 0.20–0.21 → 0.21–0.22 ms; **M3 0.22 → 0.24–0.25 ms (+0.03 ms, ~12 %, 0.15 % of a frame)**; Endless 0.14–0.15 → 0.15 ms; p95 0.3–0.5 ms. Firefox: 0.13–0.25 ms both builds (timer quantized to 1 ms). The small M3 increase is consistent with the new terrain lane check (measured 1.7–2.7 µs per call in CP4-D). |
| Navigation | Plans per 15 s, planner ms and per-frame navigation p95 identical within noise (see risk C). |
| Combat activity | **M3: squad rounds 120–131 → 86–95 (Edge) and 134–135 → 89–101 (Firefox) while damage dealt rose 339–349 → 398–617 (Edge) and 364–394 → 471–683 (Firefox)**: fewer wasted rounds, more damage, in both browsers — the intended effect of CP4-D's terrain-aware authorization. M2: 108–111 (baseline) vs 107–111 (candidate) rounds, damage 1,105–1,183 vs 1,082–1,141 (−2…−3 %, within run noise). |
| Resources | Draw calls 144–181 (both builds, position-dependent; candidate not higher); Edge JS heap 64–89 MB with ±14 MB GC swings in every run — no growth trend; entity counts equal. |

Limits: 15 s samples, one machine, headless. Short single runs; no precise cost is claimed. No Three.js optimization work was started.

## 7. Remaining manual acceptance checklist (the user, in the normal browser/profile)

Pending from earlier checkpoints (not accepted by anyone yet): **CP4-B-P** rendering and Firefox frame pacing; **CP4-C** formation behaviour; **CP4-D** selection feel, prompts and ammunition flow.

1. **M2–M4 with ASSIST/SPREAD** in Edge *and* Firefox: walk every doorway and prop corridor; squad compresses before narrow gaps, never stands in walls, fans out within ~3 s; no pop-in/pop-out of rooms or props through doorways (glance through each door while walking and when doors open/close); minimap looks normal.
2. **Firefox frame rate** in M2/M3 facility interiors and the exterior: acceptable without stutter bursts (the one thing that cannot be verified headless).
3. **HOLD → walk away → ASSIST** through a doorway; down a squadmate under HOLD, move off, revive: they stay where revived; rapid 4/5/6 presses do not make the squad jump.
4. **T / H feel**: aim near (not exactly at) a squadmate at 1–5 m; confirm the `[T] GIVE CARTRIDGE (RES r/cap)` / `RESERVE FULL` / `NO CARTRIDGES` labels always agree with the result; confirm aiming at an enemy next to a squadmate does not steal T/H unexpectedly (lower `AIM.factor` in `src/squad-support.js` if it does; raise toward 2.0 if it feels tight); with no one aimed, T gives the *remote* cartridge (toast `remote: lowest reserve`).
5. **Rough terrain (M1/M2 ridges)**: squadmates stop wasting ammunition into slopes and re-position sensibly.
6. **Supplies by hand**: M1 locker, scrap → craft → give, M4 emergency cache at the LZ, M3→M4 transition with an empty squad; save, quit, **Continue**: inventories unchanged.
7. **Endless waves 20–40** with an all-rifle squad: is ≈3–6 successful T per minute plus crafting a fair workload?
8. **Audio**: no regressions after loading, Continue and command changes; listen for dropouts in combat.
9. **Full Campaign run** M1→M4 and an Endless session of 10+ waves without a freeze or error.

## 8. Authorized source-file inventory and Git verification

### Source inventory (LF-normalized hashes are pinned in `tests/fixtures/m43/cp4e-source-manifest.json`)

| File | Git status | Notes |
|---|---|---|
| `chargefront.html` | tracked, modified (+374/−82 vs HEAD; unchanged in CP4-E) | raw SHA-256 `2afa46b6acdfe2b22eab6bdb20d428f03ae78a089a17084e61c93397e4dc5606` |
| `src/render-visibility.js` | new, untracked | CP4-B-P; `0848bb3e38c20541…` |
| `src/squad-navigation.js` | new, untracked | CP4-B, corrected in CP4-B-R; `fdcb16cade2a4482…` |
| `src/squad-formation.js` | new, untracked | CP4-C + the two authorized CP4-D lines; `a5097f57ac22e58f…` |
| `src/squad-support.js` | new, untracked | CP4-D; `3c4903bea60f48f7…` |
| 14 other `src/*.js`, `src/world/*.js` | tracked, **unchanged** | byte-identical to the baseline commit (asserted) |
| `tests/endless-economy-state.mjs`, `tests/helpers/endless-economy-model.mjs` | tracked, modified in CP4-E | harness compat only (§2) |
| `tests/` new files | untracked | CP4-B…E tests, helpers, runners, `m43-*` tests, release manifest (list in `commit-list.txt`) |

### Verification (`node _playtest/m43/cp4/e-20261109/preservation.mjs verify`, `preservation.json`)

- Branch `milestone-4.3`; HEAD `a8ec528e45f813223972b2f1836e6564424c96f1` — equals the expected value and was unchanged during CP4-E.
- Index (staged) empty; `git stash list` unchanged: `stash@{0}: On milestone-4.2: !!GitHub_Desktop<milestone-4.2>`.
- Tracked modifications: `chargefront.html`, `tests/endless-economy-state.mjs`, `tests/helpers/endless-economy-model.mjs` (nothing else).
- **All pre-existing untracked files preserved byte-identically** against the E-start manifest (4,906 files) and against the original CP4-B (2,026), CP4-B-R (2,144), CP4-B-P (2,289), CP4-C (4,168) and CP4-D (4,393) manifests: 0 missing, 0 unexpected changes. Documented, authorized changes only: `src/squad-formation.js` (CP4-D, two lines) and `src/squad-navigation.js` + `tests/squad-navigation-state.mjs` (CP4-B-R's own documented corrections, proven by hash against the copies in the B-R evidence).
- Files created by CP4-E (all new, untracked): six test/helper/manifest files (`m43-integrated-preservation`, `m43-suite`, `m43-integrated-perf`, `m43-integrated-supply`, `helpers/m43-line-ending-view`, `fixtures/m43/cp4e-source-manifest.json`), this report and the evidence directory.
- No `git add`, commit, push, merge, reset, clean or tag was run. (Git printed CRLF-conversion warnings for the two edited tests; this is `autocrlf` and changes nothing.)

## 9. Recommended explicit commit file list

The complete list (208 files, 11.5 MB) is `_playtest/m43/cp4/e-20261109/commit-list.txt` (`commit-list.pathspec.txt` for `git add --pathspec-from-file`). Never `git add -A` / `git add .`. Groups:

1. `chargefront.html`
2. `src/render-visibility.js`, `src/squad-formation.js`, `src/squad-navigation.js`, `src/squad-support.js`
3. Tests: the two compat edits, all new `tests/*.mjs`, `tests/helpers/*` additions, `tests/fixtures/m43/cp4e-source-manifest.json`
4. Reports: `MILESTONE-4.3-CP4-B.md`, `-B-R.md`, `-B-P.md`, `-C.md`, `-D.md`, `-E.md`
5. **14 evidence files the Node suite/preservation chain reads** (6.1 MB): the pre-change HTML/module snapshots of CP4-B-P/C/D and `cp4b-chargefront.html`, three CP3-E `before`/`experiment` HTML files, and three receipts. These are **untracked even at the baseline commit**, so without them `cp3ea-state`, `cp3ea2-state` and the whole preservation chain fail on a fresh clone. **Verified in a clean room**: a local clone checked out at the baseline commit with `core.autocrlf=true` (only `chargefront.html`, `src`, `tests`, `_playtest/m43/cp3` of HEAD), plus exactly the files in the list, passes `node tests/m43-suite.mjs` — 21/21 direct, 6/6 superseded, exit 0 (integrated test in `normalized` mode). Earlier clean-room attempts failed — outside a git repository (several tests call `git show`), and before the line-ending view existed — which is how the `git show` requirement and the line-ending dependency were found.
6. Compact evidence: READMEs, preservation records, tables, hash lists of CP4-B…D (25 small files) and the CP4-E evidence directory (everything except two local-only items).

**Keep out of Git** (`exclude-list.txt`): the ten evidence archives (665 MB: the three repository-root `Chargefront-M4.3-CP3-E/CP4-C/CP4-D-evidence.zip` = 192 MB, plus seven under `_playtest/`), the ~4,800 remaining untracked evidence files (screenshots, per-run `report.json` trees, scratch/superseded/rejected directories, bench matrices, phone bundles, per-run logs), `facility-captures*` (already ignored), `test-results/`, and inside the CP4-E directory `baseline-untracked.json` (800 KB local manifest) and `test-compat-prepatch/`.

## 10. Final release-candidate recommendation

**Recommendation: treat this tree as the Milestone 4.3 release candidate for your manual review — an *automated-validation* release candidate, not an accepted release.** What the evidence supports: the integrated source is exactly baseline + the reviewed CP4-B/B-R/B-P/C/D regions; all 21 directly runnable Node tests pass and the 6 historical whole-source gates are demonstrably superseded; every browser receipt cited is hash-bound to the final source; Campaign M2–M4 traversal, HOLD/ASSIST/formation, firing, terrain, T/H selection, ammunition conservation, locker/cache/Mission-4 supply, Continue, doorway culling, minimap and audio unlock all pass in Edge and Firefox; performance shows no measurable regression and the expected reduction in wasted squad ammunition. What it does **not** support: any claim of manual acceptance, Firefox frame-rate quality in a real session (risk A), the feel of the enlarged T/H region (risk D), real supplier workload (risk F), or full-length playthroughs.

If manual review finds an issue, only `AIM.factor` (`src/squad-support.js`) is a one-constant tuning knob; any other change invalidates the release manifest (`node tests/m43-integrated-preservation.mjs --write-manifest` after re-review) and the receipts bound to the current hashes. Do not commit before you have reviewed the file lists above.

Reproduce (repository root, fresh evidence directories for browser runs):

```
node tests/m43-suite.mjs [--out=DIR]
node tests/m43-integrated-preservation.mjs
node _playtest/m43/cp4/e-20261109/preservation.mjs verify
CF_ARTIFACT_DIR=<fresh> node tests/m43-integrated-supply.mjs [firefox]
CF_ARTIFACT_DIR=<fresh> node tests/m43-integrated-perf.mjs [firefox] [--baseline]
bash _playtest/m43/cp4/e-20261109/final-matrix.sh      # full serialized browser matrix (~2 h)
```
