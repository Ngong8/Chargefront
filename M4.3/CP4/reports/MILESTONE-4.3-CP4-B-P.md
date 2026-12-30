# Milestone 4.3 CP4-B-P — Three.js rendering performance

Review candidate; manual gameplay review pending. Two rendering changes ship:
a conservative, rendering-only **cell/portal visibility** pass for the facility
and a pixel-identical **minimap draw fast path**. A third change, static mesh
**batching**, was implemented, measured and **rejected**. Nothing was committed.

**Outcome (measured, final sources):** M2 draw calls 939 / 1,164 / 1,032 → 569 / 654 / 516
(−39% to −50%); M3 up to −62%; exterior −29% to −35%; Endless unchanged. Edge frame p95 in
Campaign views falls from 23–34 ms to ~17 ms in most views (M3 lab 34.3→22.8 ms) with near-zero
>34 ms frames. Firefox main-thread busy time falls 2.9–7.6 ms per frame in Campaign; in uncapped
30 s Firefox samples the M3 lab mean frame falls 26.1→19.6 ms and >34 ms frames 82→2 (M2: 23→1).
Visual output is unchanged: culling ON vs OFF is pixel-identical in 32,544 same-frame paired
renders and 970 native-walk checks; the minimap is pixel-identical at 557 positions.
Recommendation: **CONDITIONAL ACCEPT** for manual gameplay review (§13).

## 0. Baseline, identity and safety

- Branch `milestone-4.3`, HEAD `a8ec528e45f813223972b2f1836e6564424c96f1` (unchanged).
- Starting tree: `chargefront.html` modified (CP4-B + CP4-B-R, SHA-256
  `d71649b9…f24488f0`), 2,289 untracked files, nothing staged, one stash
  (`stash@{0}: On milestone-4.2: !!GitHub_Desktop<milestone-4.2>`).
- Pre-change sources were snapshotted before any edit into
  `_playtest/m43/cp4/b-p-20261108/prepatch/` (HTML, navigation and facility modules,
  `source-sha256.txt`); `baseline-untracked.json` holds SHA-256 for every one of
  the 2,289 pre-existing untracked files; `baseline-git.json` records index/stash.
- Cohorts measured: **A** accepted HEAD (`b-r-20261108/accepted.html`), **B** incoming
  CP4-B (`b-r-20261108/cp4b-chargefront.html` + its navigation module), **C** CP4-B-R
  candidate before rendering work (`prepatch/`), **D** final optimized candidate
  (working copy). All four are served by one harness with identical injected probes.
- Final sources: `chargefront.html` `7021c909…32faf18e`, new `src/render-visibility.js`
  `0848bb3e…d2e895bc` (`final-source-sha256.txt`). Every browser receipt under `final/`
  records these hashes (`report-tables.mjs` refuses stale leak/regression receipts).

No dependency was upgraded (Three r160 and LittleJS 1.18.25 unchanged). No gameplay,
geometry, squad AI, combat, progression, economy, ammunition, Director, save or audio
code changed. No pixel ratio, resolution, shadow, light, material or quality setting
changed. Enemy counts and workloads are identical between matched cohorts (frozen-stage
fingerprints are checked by `summarize.mjs`).

## 1. Rendering architecture (as found)

- One WebGL2 context, owned by Three (`LJS.setGLEnable(false)`); LittleJS draws the
  HUD on a separate 2D overlay canvas. `WebGLRenderer({antialias:true})` (4× MSAA),
  default pixel ratio 1, ACES tone mapping.
- Lights: two hemisphere, one ambient, two directional (sun casts a 2048² PCFSoft
  shadow), a camera-attached point light and eight pooled point-light slots fed by a
  0.25 s spatial selection (`updateBudgetLights`) — 9 point lights in every lit shader.
- Shadows: `autoUpdate=false`, refreshed at 12 Hz (`shadowUpdateT`), i.e. one frame in
  ~5 at 60 Hz adds a shadow pass of ~200 draws.
- Facility: built once per page into `scene.children` by section builders and
  finalizers; ~2,640 renderables in Campaign, ~1,950 visible; 129 InstancedMeshes,
  most spanning the whole facility (e.g. every DeepLaboratory decoration type is one
  InstancedMesh, drawn even from the M2 hall). Almost every mesh owns its own
  `MeshStandardMaterial` (1,222 materials for 2,641 meshes) even when the look is
  identical. Collision is a separate `SOLIDS` list; rendering never feeds gameplay.
- Existing optimisation: Three frustum culling only; no LOD, no room visibility,
  no batching beyond the instanced decor and the shared env box geometry cache.
- Render loop: LittleJS fixed 60 Hz update, then `gameRender` → plugin
  `renderer.render()` → `gameRenderPost`/`drawHUD` on the overlay.

## 2. Measured root causes

Instrumentation (all injected into the served test copy only):

| Evidence | Finding |
| --- | --- |
| CDP CPU profile, Edge M2 hall (`scratch/cpu1`) | `renderer.render()` ≈14 ms/frame; `setProgram` 7.3 ms of it (material uniform list walk 3.0 ms, shadow-matrix arrays, program lookups); actual draw calls are a small share. |
| GL call counts per frame, Edge M2 | ~800–1,100 draws, only 67–107 `useProgram`, but ~2,160–2,750 `uniformMatrix4fv`: per-object matrices plus a full material refresh on nearly every draw because materials are unique. Per-draw submission dominates, not shader switching. |
| Three post-render draw list attribution (`final/inventory`, prepatch) | From the M2 hall (pose 0), 296 of 938 draws are lab-block content and 176 exterior content behind closed walls/doors; from inside the M3 lab (pose 2), 185 hall/vault and 669 exterior draws are submitted. |
| Entity attribution | Viewmodel 30, squad ~76, 12 test enemies ~216 meshes: ~325 draws (unchanged by this work). |
| HUD op timing | `drawHUD` 2.3–3.4 ms/frame; the minimap issues ~900 `LJS.drawRect` terrain cells per frame (save/translate/scale/format colour/fill/restore each). |
| Shadow-refresh frames | +~216 draws and +2–4 ms on one frame in five; the 12 Hz budget already bounds it. |
| Resolution diagnostic (Edge timer query, 640×360) | GPU elapsed only 15→10–13 ms at a quarter of the pixels: not fill-bound; timer-query elapsed includes CPU submission bubbles. |
| Firefox pacing diagnostic | With all 3D rendering suppressed (busy ≈2.7 ms), Playwright Firefox still paced at ~25–27 ms mean / 31.7 ms p95 in this session (CP4-B-R measured 16.68 ms for the same control). See §7. |

Conclusion: CPU-side per-draw submission (unique materials, per-object uniforms) of
geometry that is frequently not visible, plus HUD Canvas2D overhead, were the largest
controllable costs. Simulation, navigation, lights and shadows were secondary.

## 3. Implemented changes

### 3.1 Cell/portal render visibility (kept)

New classic-script module `src/render-visibility.js` (~190 lines) and one
integration block in `chargefront.html`. It is a **separate rendering graph**: six
enclosed rooms (hall, vault, vestibule, research = decontamination + laboratory
joined by the doorless y704 threshold, containment, service wing) taken from
`FOUNDATION`/`MAP_SEGMENTS`, connected only through the seven `PORTALS` doorways
(front, bio-lab, vault-north, lab access, security, emergency, emergency exit).
The CP4-B-R navigation rooms are not used; nothing here is read by collision,
navigation, sound, AI, lights or simulation.

Per rendered frame (`scene.onBeforeRender`):

1. Camera cell(s): the room containing the camera, plus any room within 1.2 m
   (a camera inside a wall slab counts as both sides); otherwise `outside`.
2. Breadth-first walk through openings that are **open** and whose opening box
   (doorway +0.5 m each side, ±1 m deep, floor to lintel +1 m) **intersects the
   view frustum**. Conservative: no portal-frustum narrowing.
3. A doorway is closed only while every leaf of a present, enabled, visible door
   sits **bitwise exactly** at its closed position (`base + offC`). Doors are in that
   state from the start and again ~6 s after closing (the `openT` decay); any
   residual opening, however small, counts as a sightline. Doorless openings are
   always open.
4. Tracked objects of unseen cells get layer mask `1<<30` for this render only;
   `onAfterRender` restores mask 1. The shadow pass (`renderer.shadowMap.render`
   wrapper) enables layer 30 because Three r160 tests shadow-caster layers against
   the main camera; **shadow maps are identical** whatever is culled.

Classification (incremental, ≤2 ms per frame after each mission/chapter/Endless
start; unclassified objects are simply drawn): a static renderable belongs to a
room only if its world AABB lies 0.3 m inside the wall centre lines (every wall is
≥1.4 m thick, so it can never reach a wall's far face) and below the roof
underside; to `outside` only if its AABB is ≥1.5 m clear of every room footprint.
InstancedMeshes are classified per instance and drawn while any of their rooms is
visible. Everything else — walls, roofs, floors, door leaves, frames, facade
dressing, terrain, sky, actors, pickups, viewmodel, effects, anything created later
— is always submitted. A tracked object is permanently released to always-drawn if
its world matrix, geometry, position-attribute version, instance matrix or count
changes, or it is removed. Visibility is off in Endless, facility capture/cutaway
modes and whenever a roof cutaway mesh is hidden; `?renderVisibility=0` disables it.

Why: per-draw submission was the measured bottleneck, and hundreds of draws per view
were geometry behind closed doors or walls. This removes them without merging
geometry, touching materials, or changing any visible pixel.

### 3.2 Minimap terrain fast path (kept)

`drawMinimap` drew 900 terrain cells per frame through `LJS.drawRect` (Canvas2D
save → translate(pos+0.5) → scale(size) → format colour → fillRect(-.5,-.5,1,1) →
restore). The cells now call `fillRect` directly on the same `LJS.drawContext` with
the identical device-space rectangle and the four colour strings that
`LJS.Color.toString()` produces (cached), setting `fillStyle` only on change. The
rest of the minimap (route, map lines, dots, labels) is unchanged. Verified
pixel-identical against the original function (§8). HUD time fell by ~1.0–1.4 ms
per frame in both browsers.

### 3.3 Test-only hooks

`__cf.renderVisibilityInfo()` and `__cf.setRenderVisibility(on)` (diagnostics and
the paired on/off test).

## 4. Rejected or not pursued

| Approach | Evidence / reason |
| --- | --- |
| **Static render batching** (implemented; `rejected/render-batching.js`) | Merged identical-looking static meshes per 24 m cell (base colour as vertex colour; every other material property, shadow flag and vertex layout must match); originals moved to a hidden layer; every member re-validated each frame with same-frame fallback. Cut draws 13–21%, but validation cost 0.6–1.0 ms/frame (cache-miss bound; 0.1–0.2 ms in a hot loop). Ablation: with visibility on, net neutral/negative in Firefox Campaign (busy ±1 ms); +0.4–0.65 ms in Endless, which already runs at ~7 ms. Merged vertices are also not bit-identical to per-object transforms. Removed. Data: `prefinal/`, `scratch/ablation1`, `scratch/ablation2`. |
| Round-robin batch validation | Would make batching pay, but allows stale frames after a visibility/material/transform change. Rejected. |
| Sharing material instances | Cuts per-draw material refresh, but rewrites `mesh.material` on game objects; a later per-mesh colour/emissive change would leak to other meshes. Not attempted. |
| Opaque sort by program | Only 67–107 program switches per frame; per-draw uniforms dominate. Low value, risks coplanar draw-order changes. |
| Depth pre-pass | Doubles draw submissions — the measured bottleneck. |
| Shadow quality/frequency changes | Refresh adds ~200 draws on one frame in five, already bounded by the 12 Hz budget; downgrades are out of scope. Shadows unchanged. |
| Fewer light slots, pixel ratio, resolution, MSAA | Visual downgrades; viewport scaling used only as a diagnostic (not fill-bound). |
| Merging enemy/squad/viewmodel parts | ~325 entity draws with 12 enemies are now the largest block, but parts animate and flash; needs dedicated behaviour-aware work (§10). |
| Room culling of actors | Actors move between rooms; kept always drawn. |

## 5–7. Performance results

Hardware/backends: Windows 11, integrated AMD Radeon GPU (Edge reports
`ANGLE (AMD, AMD Radeon(TM) Graphics (0x0000164C) Direct3D11)`; Firefox masks it as
`ANGLE (AMD, Radeon R9 200 Series …), or similar`), hardware ANGLE/D3D11 in both (no
software rendering requested or reported). Edge 157.0.4341.42 (installed);
**Playwright Firefox 159.0** with a fresh profile — not the user's installed Firefox,
profile or extensions. Headed, 1280×720, pixel ratio 1, default quality. One browser
at a time; versions interleaved within each repeat; 2 s warmup + 5 s capture per
stage; 3 repeats for M2/M3, 2 for M4/exterior/Endless (48 runs); plus interleaved
30 s samples. Probes are injected into the served copy only; local copies of the
pinned Three r160/LittleJS 1.18.25 builds are served for repeatability.

Scenes: Campaign M2 hall (3 views), M3 lab (3), M4 lab/containment (2), exterior
approach to the facility (2) and Endless valley; 12 test enemies in Campaign, 15 in
Endless, non-aggressive and stationary so workloads match (camera, enemy and solid
fingerprints compared by `summarize.mjs`: 0 mismatches). `live` keeps normal updates;
`frozen` freezes squad/enemy updates; `frozen-gpu` adds an Edge
`EXT_disjoint_timer_query_webgl2` measurement (elapsed includes submission bubbles;
Firefox does not expose the extension); `frozen-no3d` suppresses 3D as a pacing
control. **Busy** = main-thread time per frame in game update, render submission and
HUD (pacing-independent).

**Environment caveat.** The desktop compositor's pacing of the headed windows varied during
the session (the machine was in normal use). In pre-final runs Playwright Firefox was capped at
~25–28 ms mean even with 3D suppressed, and Edge at 17.7 ms; during the final 48-run benchmark
the Firefox no-3D control still averaged 20–23 ms (Edge 16.7–17.0 ms); during the final 30 s
samples both no-3D controls were 16.7 ms. CP4-B-R had measured 16.68 ms. Every run therefore
carries its own no-3D control, cohorts are interleaved, and Firefox is judged primarily by busy
time, long-frame counts and the uncapped 30 s samples.

#### Draw calls and triangles (live stage, means across repeats)

| Scene/pose | Draws C→D | Δ | Shadow-frame draws C→D | Triangles C→D | Programs | Geometries |
|---|---|---|---|---|---|---|
| m2 p0 | 939→569 | -39% | 1155→785 | 313k→230k | 35→35 | 1622→1622 |
| m2 p1 | 1164→654 | -44% | 1374→864 | 322k→231k | 35→35 | 1622→1622 |
| m2 p2 | 1032→516 | -50% | 1251→735 | 320k→229k | 35→35 | 1622→1622 |
| m3 p0 | 610→499 | -18% | 822→711 | 305k→230k | 35→35 | 1650→1650 |
| m3 p1 | 421→159 | -62% | 617→355 | 306k→224k | 35→35 | 1650→1650 |
| m3 p2 | 1457→662 | -55% | 1663→868 | 334k→233k | 35→35 | 1651→1651 |
| m4 p0 | 653→504 | -23% | 871→722 | 306k→230k | 35→35 | 2048→2048 |
| m4 p1 | 1178→687 | -42% | 1378→887 | 325k→237k | 35→35 | 2049→2049 |
| exterior p0 | 1062→695 | -35% | 1278→911 | 315k→305k | 35→35 | 1622→1622 |
| exterior p1 | 1271→904 | -29% | 1441→1074 | 325k→316k | 35→35 | 1622→1622 |
| endless p0 | 580→580 | 0% | 581→581 | 258k→258k | 23→23 | 456→456 |

#### Edge: frame and main-thread time, C (pre-change) → D (final)

| Scene/pose | Stage | Frame mean | p50 | p95 | p99 | >34 ms /min | >50 ms (all runs) | Busy mean | Busy p95 | Busy>16 ms % | render() mean | HUD | GPU elapsed mean |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| m2 p0 | live | 19.1→17.0 | 17.1→17.0 | 33.9→17.4 | 34.2→17.6 | 17.0→0.0 | 0→0 | 16.9→12.8 | 23.9→16.2 | 43.6→6.3 | 13.1→10.4 | 2.8→1.6 | 14.4→9.5 |
| m2 p0 | frozen | 18.8→17.0 | 17.0→17.0 | 28.5→17.4 | 34.2→17.7 | 12.0→0.0 | 0→0 | 16.6→12.6 | 23.3→16.2 | 42.7→6.0 | 13.1→10.4 | 2.7→1.5 | 14.4→9.5 |
| m2 p1 | live | 18.8→17.0 | 17.0→17.0 | 28.6→17.3 | 34.3→17.5 | 15.0→1.0 | 0→0 | 16.9→13.0 | 24.4→16.7 | 42.4→10.7 | 14.0→11.0 | 2.2→1.3 | 15.2→10.0 |
| m2 p1 | frozen | 19.0→17.0 | 17.0→17.0 | 34.0→17.3 | 34.2→17.5 | 19.0→0.0 | 0→0 | 17.3→13.2 | 25.6→17.1 | 47.7→11.8 | 14.3→11.1 | 2.3→1.4 | 15.2→10.0 |
| m2 p2 | live | 18.2→17.0 | 17.0→17.0 | 28.4→17.3 | 34.2→17.5 | 8.0→0.0 | 0→0 | 16.2→12.9 | 23.8→16.6 | 33.9→9.8 | 13.0→10.7 | 2.4→1.5 | 13.6→10.1 |
| m2 p2 | frozen | 18.1→17.0 | 17.0→17.0 | 28.3→17.3 | 34.1→17.5 | 7.0→0.0 | 0→0 | 16.1→13.1 | 22.7→16.4 | 33.1→8.2 | 13.2→11.0 | 2.4→1.5 | 13.6→10.1 |
| m3 p0 | live | 18.5→17.1 | 17.0→17.0 | 28.3→17.4 | 28.5→23.1 | 4.0→0.0 | 0→0 | 15.6→12.6 | 22.1→16.9 | 40.5→12.9 | 11.5→10.2 | 3.0→1.5 | 11.9→9.9 |
| m3 p0 | frozen | 18.1→17.0 | 17.0→17.0 | 22.9→17.4 | 28.5→17.7 | 1.0→0.0 | 0→0 | 15.5→12.4 | 20.9→16.4 | 43.5→8.7 | 12.1→10.1 | 2.9→1.4 | 11.9→9.9 |
| m3 p1 | live | 17.5→17.0 | 17.0→17.0 | 22.8→17.5 | 23.0→17.8 | 0.0→0.0 | 0→0 | 14.1→10.6 | 18.5→13.4 | 24.2→0.7 | 10.3→8.1 | 2.9→1.6 | 11.2→9.8 |
| m3 p1 | frozen | 17.5→17.0 | 17.0→17.0 | 22.8→17.4 | 22.9→17.7 | 0.0→0.0 | 0→0 | 14.1→10.6 | 18.5→13.4 | 23.6→0.1 | 10.3→8.1 | 3.0→1.6 | 11.2→9.8 |
| m3 p2 | live | 22.5→17.9 | 17.1→17.0 | 34.3→22.8 | 34.5→28.3 | 52.0→0.0 | 0→0 | 20.5→15.7 | 28.7→20.7 | 95.1→47.1 | 17.1→13.3 | 2.4→1.5 | 17.1→11.9 |
| m3 p2 | frozen | 22.2→17.7 | 17.1→17.0 | 34.2→22.8 | 34.4→23.0 | 45.0→1.0 | 0→0 | 20.3→15.5 | 30.0→19.9 | 94.1→45.7 | 17.0→13.2 | 2.4→1.4 | 17.1→11.9 |
| m4 p0 | live | 18.3→16.8 | 16.7→16.7 | 33.3→17.0 | 33.4→17.3 | 3.0→0.0 | 2→0 | 15.6→12.9 | 21.8→17.2 | 40.1→12.9 | 11.6→10.5 | 3.2→1.6 | 12.9→9.6 |
| m4 p0 | frozen | 17.9→16.7 | 16.7→16.7 | 33.2→17.0 | 33.4→17.2 | 0.0→0.0 | 0→0 | 15.4→12.7 | 20.7→16.6 | 42.3→9.5 | 11.8→10.5 | 2.9→1.5 | 12.9→9.6 |
| m4 p1 | live | 19.9→17.3 | 16.7→16.7 | 33.4→25.1 | 33.5→25.3 | 1.0→1.0 | 0→1 | 18.0→15.4 | 26.9→20.9 | 50.2→41.7 | 15.0→13.2 | 2.4→1.3 | 16.7→11.4 |
| m4 p1 | frozen | 20.0→17.1 | 16.7→16.7 | 33.4→17.0 | 33.5→25.2 | 1.0→0.0 | 0→0 | 18.2→15.2 | 27.4→20.4 | 52.2→41.0 | 15.1→13.1 | 2.4→1.3 | 16.7→11.4 |
| exterior p0 | live | 18.5→16.7 | 16.7→16.7 | 33.4→16.9 | 33.4→17.0 | 0.0→0.0 | 0→0 | 16.6→12.9 | 21.8→16.0 | 41.0→9.5 | 13.3→10.5 | 2.5→1.6 | 14.3→10.6 |
| exterior p0 | frozen | 18.0→16.7 | 16.7→16.7 | 33.3→16.9 | 33.4→17.1 | 0.0→0.0 | 0→0 | 16.2→12.8 | 21.1→15.9 | 33.6→8.5 | 13.3→10.5 | 2.3→1.5 | 14.3→10.6 |
| exterior p1 | live | 18.0→16.7 | 16.7→16.7 | 33.3→16.9 | 33.5→17.0 | 1.0→0.0 | 0→0 | 16.5→12.1 | 18.6→14.1 | 54.9→1.7 | 14.0→10.3 | 1.9→1.3 | 13.9→9.5 |
| exterior p1 | frozen | 18.2→16.7 | 16.7→16.7 | 33.3→16.9 | 33.5→17.1 | 1.0→0.0 | 0→0 | 16.5→12.3 | 19.2→14.8 | 53.6→3.2 | 14.0→10.5 | 1.9→1.3 | 13.9→9.5 |
| endless p0 | live | 16.7→16.7 | 16.7→16.7 | 17.0→17.0 | 17.3→17.2 | 0.0→0.0 | 0→0 | 9.2→9.1 | 11.2→11.1 | 0.0→0.0 | 6.5→7.4 | 2.3→1.3 | 7.3→6.5 |
| endless p0 | frozen | 16.7→16.7 | 16.7→16.7 | 17.1→17.0 | 17.3→17.3 | 0.0→0.0 | 0→0 | 8.8→8.9 | 10.2→10.8 | 0.0→0.0 | 6.4→7.4 | 2.1→1.2 | 7.3→6.5 |

No-3D pacing control (frozen, 3D suppressed): frame mean/p95 C 17.0/17.0/17.0 … D 17.0/17.0/17.0 ms (all poses in performance-summary.csv).

#### Firefox: frame and main-thread time, C (pre-change) → D (final)

| Scene/pose | Stage | Frame mean | p50 | p95 | p99 | >34 ms /min | >50 ms (all runs) | Busy mean | Busy p95 | Busy>16 ms % | render() mean | HUD |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| m2 p0 | live | 25.1→20.9 | 21.4→21.4 | 32.8→32.8 | 32.9→32.8 | 2.0→0.0 | 2→0 | 20.1→14.7 | 27.7→20.0 | 83.1→26.6 | 15.6→11.8 | 3.2→1.9 |
| m2 p0 | frozen | 24.8→20.8 | 21.4→21.4 | 32.8→32.8 | 32.9→32.9 | 2.0→0.0 | 0→0 | 19.6→14.7 | 27.7→19.7 | 79.8→29.0 | 15.5→11.9 | 3.0→1.7 |
| m2 p1 | live | 25.5→21.7 | 21.4→21.4 | 32.8→32.8 | 32.9→32.9 | 6.0→0.0 | 3→0 | 21.1→15.4 | 29.3→20.7 | 95.1→32.1 | 17.3→12.8 | 2.7→1.7 |
| m2 p1 | frozen | 25.7→21.2 | 21.4→21.4 | 32.8→32.8 | 32.9→32.9 | 4.0→0.0 | 3→0 | 21.0→15.5 | 29.3→21.0 | 94.5→32.7 | 17.2→13.0 | 2.7→1.6 |
| m2 p2 | live | 25.0→21.3 | 21.4→21.4 | 32.8→32.8 | 33.3→33.0 | 8.0→4.0 | 3→3 | 19.6→15.0 | 27.0→20.0 | 77.8→29.8 | 15.7→12.1 | 2.7→1.7 |
| m2 p2 | frozen | 24.3→20.6 | 21.4→21.4 | 32.8→32.8 | 32.9→32.9 | 1.0→0.0 | 1→0 | 18.8→14.6 | 26.3→19.7 | 72.5→31.4 | 15.1→11.9 | 2.6→1.7 |
| m3 p0 | live | 22.8→20.3 | 21.4→21.4 | 32.8→21.6 | 32.9→32.8 | 1.0→1.0 | 0→0 | 16.9→14.0 | 23.3→18.3 | 43.1→26.0 | 12.5→11.1 | 3.2→1.8 |
| m3 p0 | frozen | 22.8→20.5 | 21.4→21.4 | 32.8→21.7 | 32.9→32.9 | 0.0→1.0 | 0→0 | 16.8→13.7 | 23.0→18.7 | 40.6→24.9 | 12.6→11.0 | 3.1→1.7 |
| m3 p1 | live | 21.8→20.0 | 21.4→21.4 | 32.8→21.7 | 32.9→21.9 | 0.0→1.0 | 0→0 | 15.4→11.4 | 21.0→14.7 | 37.3→4.5 | 11.3→8.4 | 3.1→2.1 |
| m3 p1 | frozen | 21.9→19.9 | 21.4→21.4 | 32.8→21.7 | 32.9→21.8 | 0.0→0.0 | 0→0 | 15.2→11.5 | 20.3→14.7 | 34.5→3.8 | 11.1→8.4 | 3.1→2.1 |
| m3 p2 | live | 27.7→22.7 | 32.5→21.4 | 32.8→32.7 | 44.1→32.9 | 15.0→3.0 | 8→2 | 24.6→17.0 | 34.0→23.7 | 100.0→42.2 | 20.5→13.8 | 2.7→2.0 |
| m3 p2 | frozen | 27.2→22.2 | 32.5→21.4 | 38.3→32.8 | 44.0→32.9 | 20.0→2.0 | 10→0 | 23.1→16.3 | 32.0→22.0 | 100.0→39.1 | 19.2→13.4 | 2.7→1.9 |
| m4 p0 | live | 24.4→22.0 | 23.8→23.7 | 32.5→32.5 | 32.7→32.8 | 3.0→2.0 | 3→1 | 17.3→13.9 | 25.0→18.5 | 48.1→22.3 | 12.8→10.9 | 3.2→1.8 |
| m4 p0 | frozen | 23.8→22.3 | 23.7→23.7 | 32.5→24.2 | 32.7→32.9 | 2.0→2.0 | 0→0 | 17.0→13.6 | 23.5→18.0 | 46.5→22.1 | 12.9→10.8 | 3.0→1.7 |
| m4 p1 | live | 26.5→23.5 | 23.8→23.8 | 32.5→32.6 | 41.1→32.7 | 3.0→0.0 | 2→0 | 22.3→16.3 | 30.5→22.5 | 99.5→37.4 | 18.5→13.6 | 2.6→1.7 |
| m4 p1 | frozen | 26.2→23.7 | 23.8→23.7 | 32.5→32.6 | 41.1→32.7 | 3.0→1.0 | 2→0 | 22.3→16.1 | 30.5→21.5 | 99.5→36.0 | 18.7→13.4 | 2.6→1.7 |
| exterior p0 | live | 26.0→23.0 | 23.8→23.8 | 32.5→32.5 | 32.7→32.7 | 2.0→1.0 | 0→0 | 19.2→16.0 | 25.5→21.5 | 76.7→40.6 | 15.2→13.2 | 2.8→1.8 |
| exterior p0 | frozen | 25.3→22.9 | 23.8→23.8 | 32.6→32.5 | 32.8→32.7 | 2.0→0.0 | 1→0 | 19.0→15.7 | 24.0→21.0 | 76.0→37.6 | 15.2→13.2 | 2.7→1.6 |
| exterior p1 | live | 27.1→23.4 | 32.1→23.8 | 32.6→32.6 | 32.7→32.8 | 1.0→3.0 | 0→0 | 21.8→16.0 | 26.5→19.5 | 94.0→45.4 | 18.4→13.8 | 2.5→1.4 |
| exterior p1 | frozen | 25.8→23.2 | 23.7→23.8 | 32.4→32.6 | 32.6→32.8 | 2.0→2.0 | 2→0 | 19.8→15.9 | 24.0→19.5 | 92.5→39.6 | 16.6→13.7 | 2.4→1.4 |
| endless p0 | live | 23.1→23.4 | 23.8→23.8 | 24.3→24.2 | 40.1→41.1 | 7.0→5.0 | 5→5 | 10.2→9.1 | 13.0→11.5 | 1.1→0.7 | 7.1→7.3 | 2.4→1.4 |
| endless p0 | frozen | 21.4→23.0 | 23.8→23.8 | 24.2→24.1 | 24.4→24.5 | 0.0→0.0 | 0→0 | 10.0→9.1 | 12.5→10.5 | 0.2→0.0 | 7.1→7.2 | 2.4→1.4 |

No-3D pacing control (frozen, 3D suppressed): frame mean/p95 C 20.6/20.2/20.5 … D 19.8/19.7/20.2 ms (all poses in performance-summary.csv).

#### Four cohorts, live stage (A accepted / B CP4-B / C CP4-B-R pre-change / D final)

| Browser | Scene/pose | Draws | Busy mean (ms) | Frame p95 (ms) | Frame p99 (ms) |
|---|---|---|---|---|---|
| firefox | m2 p0 | 939 / 939 / 939 / 569 | 23.2 / 23.8 / 20.1 / 14.7 | 33.3 / 33.3 / 32.8 / 32.8 | 33.4 / 50.0 / 32.9 / 32.8 |
| firefox | m2 p1 | 1164 / 1164 / 1164 / 654 | 23.7 / 26.4 / 21.1 / 15.4 | 33.3 / 33.3 / 32.8 / 32.8 | 50.0 / 50.0 / 32.9 / 32.9 |
| firefox | m2 p2 | 1033 / 1033 / 1033 / 517 | 21.2 / 24.5 / 19.6 / 15.0 | 33.3 / 33.3 / 32.8 / 32.8 | 33.4 / 50.0 / 33.3 / 33.0 |
| firefox | m3 p0 | 610 / 610 / 610 / 499 | 23.2 / 18.2 / 16.9 / 14.0 | 33.3 / 33.3 / 32.8 / 21.6 | 50.0 / 33.3 / 32.9 / 32.8 |
| firefox | m3 p1 | 421 / 421 / 421 / 159 | 18.1 / 16.9 / 15.4 / 11.4 | 33.3 / 33.3 / 32.8 / 21.7 | 33.4 / 33.3 / 32.9 / 21.9 |
| firefox | m3 p2 | 1457 / 1457 / 1457 / 662 | 27.1 / 25.0 / 24.6 / 17.0 | 33.4 / 33.4 / 32.8 / 32.7 | 50.0 / 50.0 / 44.1 / 32.9 |
| firefox | endless p0 | 580 / 580 / 580 / 580 | 13.0 / 11.8 / 10.2 / 9.1 | 16.7 / 33.3 / 24.3 / 24.2 | 50.0 / 33.3 / 40.1 / 41.1 |
| edge | m2 p0 | 939 / 939 / 939 / 569 | 16.6 / 16.9 / 16.9 / 12.8 | 33.4 / 33.4 / 33.9 / 17.4 | 33.5 / 33.5 / 34.2 / 17.6 |
| edge | m2 p1 | 1164 / 1164 / 1164 / 654 | 17.3 / 17.0 / 16.9 / 13.0 | 33.4 / 33.4 / 28.6 / 17.3 | 33.5 / 33.5 / 34.3 / 17.5 |
| edge | m2 p2 | 1032 / 1032 / 1032 / 516 | 16.4 / 15.9 / 16.2 / 12.9 | 33.4 / 33.3 / 28.4 / 17.3 | 33.5 / 33.4 / 34.2 / 17.5 |
| edge | m3 p0 | 610 / 610 / 610 / 499 | 15.2 / 15.5 / 15.6 / 12.6 | 33.3 / 33.3 / 28.3 / 17.4 | 33.4 / 33.4 / 28.5 / 23.1 |
| edge | m3 p1 | 421 / 421 / 421 / 159 | 13.7 / 14.2 / 14.1 / 10.6 | 16.8 / 16.9 / 22.8 / 17.5 | 17.1 / 17.2 / 23.0 / 17.8 |
| edge | m3 p2 | 1456 / 1456 / 1457 / 662 | 19.3 / 20.6 / 20.5 / 15.7 | 33.4 / 33.4 / 34.3 / 22.8 | 33.5 / 50.0 / 34.5 / 28.3 |
| edge | endless p0 | 580 / 580 / 580 / 580 | 9.7 / 9.0 / 9.2 / 9.1 | 17.0 / 17.1 / 17.0 / 17.0 | 17.2 / 17.2 / 17.3 / 17.2 |

#### 30-second normal-speed samples (2 interleaved runs per cohort)

| Browser | View | Stage | Frames C/D | Frame mean | p95 | p99 | max | >34 ms | >50 ms | Busy mean | Busy p95 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| firefox | m2 p1 | live | 2507/3223 | 23.9→18.6 | 33.3→33.3 | 33.3→33.3 | 50.0→35.3 | 23→1 | 3→0 | 21.7→16.6 | 31.5→23.0 |
| firefox | m2 p1 | frozen-no3d | 3599/3599 | 16.7→16.7 | 16.7→16.7 | 16.7→16.7 | 18.3→18.4 | 0→0 | 0→0 | 2.9→2.0 | 4.0→3.0 |
| firefox | m3 p2 | live | 2295/3060 | 26.1→19.6 | 33.3→33.3 | 50.0→33.3 | 66.7→35.2 | 82→2 | 2→0 | 24.1→17.5 | 34.5→24.5 |
| firefox | m3 p2 | frozen-no3d | 3598/3493 | 16.7→17.2 | 16.7→24.0 | 16.7→24.4 | 18.4→114.5 | 0→1 | 0→1 | 2.7→2.1 | 4.0→3.0 |
| edge | m2 p1 | live | 3333/3600 | 18.0→16.7 | 33.3→17.0 | 33.5→17.2 | 50.0→17.6 | 1→0 | 0→0 | 16.2→13.0 | 23.3→16.2 |
| edge | m2 p1 | frozen-no3d | 3599/3598 | 16.7→16.7 | 17.0→17.0 | 17.2→17.2 | 17.5→17.9 | 0→0 | 0→0 | 2.2→1.2 | 2.8→1.5 |
| edge | m3 p2 | live | 3021/3592 | 19.9→16.7 | 33.4→16.8 | 33.5→17.0 | 50.1→33.4 | 3→0 | 2→0 | 18.1→14.3 | 24.8→18.4 |
| edge | m3 p2 | frozen-no3d | 3598/3599 | 16.7→16.7 | 17.1→17.1 | 17.2→17.2 | 17.4→17.6 | 0→0 | 0→0 | 2.4→1.5 | 3.0→2.0 |

Reading the results (measured; C = CP4-B-R pre-change, D = final):

- **Draw calls**: M2 −39% / −44% / −50% (939→569, 1,164→654, 1,032→516), M3 −18% / −62% / −55%,
  M4 −23% / −42%, exterior views −35% / −29%, Endless unchanged (no facility). Shadow-refresh
  frames fall by the same absolute amount (casters are untouched). Submitted triangles fall
  ~25–30% inside the facility. No programs, geometries or textures are added.
- **Edge** (frame intervals meaningful; no-3D control 16.7–17.0 ms in both cohorts): in every
  Campaign view the frame p95 drops from 23–34 ms to 16.9–17.5 ms, except the two densest views
  (M3 lab p2 34.3→22.8 ms, M4 p1 33.4→25.1 ms live); >34 ms frames per minute fall from up to
  52 to 0–1; main-thread busy time falls 2.6–4.8 ms; GPU elapsed (timer query, includes
  submission bubbles) falls 1.4–5.3 ms. 30 s samples: M2 p1 p95 33.3→17.0 ms, M3 p2
  33.4→16.8 ms, zero >34 ms frames for the candidate.
- **Firefox** (Playwright 159): busy time falls in every Campaign view — M2 20.1→14.7,
  21.1→15.4, 19.6→15.0 ms; M3 16.9→14.0, 15.4→11.4, 24.6→17.0 ms; M4 17.3→13.9, 22.3→16.3 ms;
  exterior 19.2→16.0, 21.8→16.0 ms — and the share of frames needing more than 16 ms of
  main-thread work drops from 37–100% to 4–45%. During the 48-run benchmark the compositor
  still capped this window at ~20–23 ms even with 3D suppressed, so short-stage frame p95 sits
  at that floor (~32.5–32.8 ms) for both cohorts; the M3 lab p50 moves 32.5→21.4 ms and
  >34 ms frames per minute fall (M3 p2 15→3, M2 p1 6→0). In the later 30 s samples the cap
  had lifted (no-3D 16.7 ms): M2 p1 mean 23.9→18.6 ms, >34 ms frames 23→1, max 50.0→35.3 ms;
  M3 lab mean 26.1→19.6 ms, p99 50.0→33.3 ms, >34 ms frames 82→2, >50 ms 2→0, max 66.7→35.2 ms.
  The 33.3 ms p95 target is met in every measured Firefox view. (One candidate no-3D control
  in the M3 long runs logged a single 114 ms frame — with 3D suppressed, i.e. an environment
  hiccup, not rendering work.)
- **Endless** (15 enemies; visibility is disabled there): busy time unchanged or lower (HUD
  saving). Edge `render()` reads ~0.9 ms higher while busy time and GPU elapsed are
  unchanged/lower; a HUD-hidden control (`final/endless-hud-control`) shows `render()` rising
  in both builds when less work precedes it — consistent with GPU backpressure rather than
  added CPU work (supported by the control, not proven).
- **Cohorts A, B and C** are equivalent in draw calls and within run-to-run variation in time;
  CP4-B/CP4-B-R neither regressed nor fixed rendering (A/B are single runs per view).
- The 30–50% M2 draw-call target is met in all three M2 views.


## 8. Visual and correctness evidence

Paired renders with culling ON and OFF in the same paused frame (`final/leak`, `final/walk`); minimap original vs fast path in the same cleared canvas (`final/minimap`):

| Browser | Mission | Door state | Poses | Poses with culling | Mean culled objects | Differing pixels |
|---|---|---|---|---|---|---|
| edge | m2 | natural | 1808 | 1808 | 1074 | 0 in all poses |
| edge | m2 | open | 1808 | 1239 | 609 | 0 in all poses |
| edge | m2 | closed | 1808 | 1808 | 1074 | 0 in all poses |
| edge | m3 | natural | 1808 | 1808 | 1066 | 0 in all poses |
| edge | m3 | open | 1808 | 1239 | 604 | 0 in all poses |
| edge | m3 | closed | 1808 | 1808 | 1066 | 0 in all poses |
| edge | m4 | natural | 1808 | 1808 | 914 | 0 in all poses |
| edge | m4 | open | 1808 | 1239 | 604 | 0 in all poses |
| edge | m4 | closed | 1808 | 1808 | 1066 | 0 in all poses |
| firefox | m2 | natural | 1808 | 1808 | 1074 | 0 in all poses |
| firefox | m2 | open | 1808 | 1239 | 609 | 0 in all poses |
| firefox | m2 | closed | 1808 | 1808 | 1074 | 0 in all poses |
| firefox | m3 | natural | 1808 | 1808 | 1066 | 0 in all poses |
| firefox | m3 | open | 1808 | 1239 | 604 | 0 in all poses |
| firefox | m3 | closed | 1808 | 1808 | 1066 | 0 in all poses |
| firefox | m4 | natural | 1808 | 1808 | 914 | 0 in all poses |
| firefox | m4 | open | 1808 | 1239 | 604 | 0 in all poses |
| firefox | m4 | closed | 1808 | 1808 | 1066 | 0 in all poses |

Total paired renders: 32544; leaking poses: 0.

| Native walk | Live checks | With culling | Leaks | Visible-cell sets seen |
|---|---|---|---|---|
| edge m2 | 156 | 156 | 0 | outside:54, hall+outside:30, hall:72 |
| edge m3 | 335 | 335 | 0 | outside:36, hall+outside:25, hall:84, hall+vault+vestibule:7, hall+outside+vault+vestibule:2, vault+vestibule:29, hall+vault:9, outside+vault+vestibule:4, research+vestibule:6, outside+research+vestibule:2, research:87, research+vault+vestibule:14, outside+research+vault+vestibule:7, vault:21, hall+outside+vault:2 |
| firefox m2 | 150 | 150 | 0 | outside:51, hall+outside:29, hall:70 |
| firefox m3 | 329 | 329 | 0 | outside:35, hall+outside:23, hall:82, hall+vault+vestibule:8, hall+outside+vault+vestibule:2, vault+vestibule:29, hall+vault:9, outside+vault+vestibule:4, research+vault+vestibule:15, research+vestibule:6, outside+research+vestibule:2, research:86, outside+research+vault+vestibule:6, vault:20, hall+outside+vault:2 |

| Minimap A/B | Player positions | Mismatched (full overlay canvas) |
|---|---|---|
| edge endless | 557 | 0 |
| edge m2 | 557 | 0 |
| firefox endless | 557 | 0 |
| firefox m2 | 557 | 0 |

Pinned-camera screenshots (`final/shots`, identical camera matrices in all 20 before/after
pairs; `final/visual-diff`): the minimap region hash is identical in all 20 pairs. Whole-frame
3D diffs between two runs of the *same* prepatch build already change 1.5–43% of pixels
(flicker/rotor phases, squad idle poses, low-amplitude light banding) and the candidate pairs
fall in the same range, so cross-run 3D diffs are not an exactness test — the same-frame paired
renders above are. Representative pairs were inspected directly (M2 hall views, M3 lab, M4
containment, exterior approach, Endless): same architecture, materials, lights, shadows,
emissive props, transparency and effects; differences are actor poses and sub-LSB light
banding; no missing walls, popping or delayed geometry.

The paired test drove two corrections before the final run (receipts retained in `prefinal/`):
cameras embedded in wall slabs saw interiors through back faces (→ 1.2 m camera margin), and a
door 0.1 mm from closed let one MSAA sample through the leaf seam during a native walk
(`prefinal/walk-leak/edge-m3`, 1 pixel, Δ41 → exact-closure rule).

## 9. Tests run

Node (final sources, `final/state/state-checks.json`):

| Command | Result |
| --- | --- |
| `node tests/render-performance-preservation.mjs` | PASS — stripping the CP4-B-P regions reproduces `prepatch/chargefront.html` byte-for-byte; all pre-existing `src` modules unchanged; CP4-B navigation gate and CP3-E audio gates (cp3ea, cp3ea2) pass on the stripped source |
| `node tests/squad-navigation-correction-state.mjs` | PASS |
| `node tests/squad-navigation-state.mjs` | PASS |
| `node tests/combat-state.mjs`, `progression-state.mjs`, `enemy-tactics-state.mjs`, `results-state.mjs`, `relay-routing-state.mjs`, `cp3ea4-state.mjs` | PASS (6/6) |
| `node tests/squad-navigation-preservation.mjs`, `node tests/squad-navigation-audio.mjs` | FAIL by design: these CP4-B whole-file gates reject any HTML change outside CP4-B's navigation regions (the audio test's behavioral assertions print PASS before it invokes the gate). Both gates are re-run on the CP4-B-P-stripped source by the boundary test above and pass. |

Browser (serialized, headed, final sources):

```
node tests/render-performance-run.mjs --suite=<leak|walk|minimap|bench|baseline|long|inventory|shots> --out=_playtest/m43/cp4/b-p-20261108/final/<suite>
node _playtest/m43/cp4/b-p-20261108/regression-run.mjs _playtest/m43/cp4/b-p-20261108/final/regression
node tests/render-visual-diff.mjs --a=<dir> --b=<dir> --out=<fresh dir>
node _playtest/m43/cp4/b-p-20261108/verify-preservation.mjs
```

All suites exited 0 (`final/chain.log`): leak 18/18, walk 4/4, minimap 4/4, regression 18/18,
bench 48/48 (+1 supplement), baseline 12/12, long 16/16, inventory 10/10, shots 30/30.

Behavioral regression (`final/regression`; CP4-B/CP4-B-R suites, unchanged):

| Job | Exit | Detail |
|---|---|---|
| edge-hold-power_through | 0 | arrived true, longest far stall 0.00 s; page errors 0 |
| edge-hold-sample_zero | 0 | arrived true, longest far stall 1.05 s; page errors 0 |
| firefox-hold-power_through | 0 | arrived true, longest far stall 0.00 s; page errors 0 |
| firefox-hold-sample_zero | 0 | arrived true, longest far stall 1.38 s; page errors 0 |
| edge-facing | 0 | stationary turns 0, opposed 0; page errors 0 |
| firefox-facing | 0 | stationary turns 0, opposed 0; page errors 0 |
| edge-protected | 0 | passed true; page errors 0 |
| edge-power_through-native | 0 | passed true; page errors 0 |
| edge-sample_zero-native | 0 | passed true; page errors 0 |
| edge-break_contact-native | 0 | passed true; page errors 0 |
| edge-endless-native | 0 | passed true; page errors 0 |
| edge-fixtures | 0 | passed true; page errors 0 |
| firefox-protected | 0 | passed true; page errors 0 |
| firefox-power_through-native | 0 | passed true; page errors 0 |
| firefox-sample_zero-native | 0 | passed true; page errors 0 |
| firefox-break_contact-native | 0 | passed true; page errors 0 |
| firefox-endless-native | 0 | passed true; page errors 0 |
| firefox-fixtures | 0 | passed true; page errors 0 |

Covered: HOLD→ASSIST routing through doorways, squad facing, native command keys, finite
one-cartridge T transfer, player and squad firing, F/Z/X/Y abilities, Campaign Continue
preserving magazines/reserves/command, native M2/M3/M4 ingress and reverse exit
(interior↔exterior through automatic and locked doors), Endless traversal in all three arenas,
static wall/prop/door-change fixtures, rapid rotation and room transitions (walk test).
Not covered: a full unaided Campaign playthrough, listening tests, the user's own Firefox.

## 10. Remaining issues, risks and limits

- **Firefox frame pacing is only partly confirmed**: for most of the session the Playwright
  Firefox window was compositor-capped (20–28 ms mean even with 3D suppressed), so the
  48-run benchmark shows busy-time and long-frame gains but frame p95 at the cap. Only the
  final 30 s samples ran uncapped (M3 lab mean 26.1→19.6 ms, >34 ms frames 82→2). Firefox
  still drops frames in the densest views (M3 lab busy p95 ≈24 ms). The user's installed
  Firefox on normal hardware/settings must be checked manually.
- **Entities are now the largest draw block** (~325 draws with 12 enemies: drone 29,
  skitter 16, runner 9 meshes each; squad ~76; viewmodel 30). Per-actor merging of
  rigid parts is the next lever and needs animation/hit-flash-aware work.
- **Visibility pass cost** ≈0.5–1.3 ms/frame in Edge (`frameMs`; ~1,900 tracked records are
  re-checked every frame so a moved object is never culled). In the final graph it is
  outweighed in every Campaign view; with the HUD saving, busy time is lower in every view.
- **Classification work** of ~22–29 ms after each mission/chapter start is spread at ≤2 ms
  per frame (objects are drawn until classified).
- **Facility-specific**: the six rooms and seven openings encode the current
  architecture. Any new opening, window, glass partition or roof change must be added
  to `RENDER_CELLS`/`RENDER_OPENINGS`; re-run `node tests/render-performance-run.mjs
  --suite=leak` (and `--suite=walk`) after facility edits.
- A closed door's rooms are culled only after exact closure (~6 s after closing).
- Shadow-refresh frames still submit ~200 caster draws (shadows deliberately unchanged).
- Coverage limits: native traversal uses deterministic fixtures and selected phases,
  not a full unaided Campaign playthrough; no listening test (audio code is
  byte-identical and its state tests pass); short benchmark stages on one machine.

## 11. Changed-file inventory

| File | Status | Change |
| --- | --- | --- |
| `chargefront.html` | tracked, modified | CP4-B/CP4-B-R changes preserved. CP4-B-P adds the visibility script tag, the `initRenderVisibility()` call, the integration block, three `resetRenderVisibility()` calls (mission start, chapter transition, Endless start), two `__cf` test hooks and the minimap fast path. `tests/render-performance-preservation.mjs` proves nothing else changed. |
| `src/render-visibility.js` | new | Rendering-only cell/portal visibility. |
| `tests/render-performance.mjs` | new | Headed profiler, inventory, leak/walk/minimap verification, screenshots. |
| `tests/render-performance-run.mjs` | new | Serialized suite runner. |
| `tests/render-visual-diff.mjs` | new | Screenshot pixel diff. |
| `tests/render-performance-preservation.mjs` | new | CP4-B-P source boundary test. |
| `MILESTONE-4.3-CP4-B-P.md` | new | This report. |
| `_playtest/m43/cp4/b-p-20261108/` | new | Evidence (see its README). |

No pre-existing test, module, report or evidence file was modified.

## 12. Git status and preservation

Final receipt `_playtest/m43/cp4/b-p-20261108/preservation.json` (`verify-preservation.mjs`):

- Branch `milestone-4.3`, HEAD `a8ec528e45f813223972b2f1836e6564424c96f1` — unchanged.
- Index hash and stash list identical to the starting receipt; nothing staged.
- Tracked modifications: `chargefront.html` only (202 insertions / 14 deletions versus HEAD,
  including the preserved CP4-B/CP4-B-R changes).
- All **2,289** pre-existing untracked files present and byte-identical (SHA-256). Against the
  older CP4-B-R manifest only `src/squad-navigation.js` and `tests/squad-navigation-state.mjs`
  differ — the changes CP4-B-R itself authorized, unchanged since this task began.
- New untracked files: this report, `src/render-visibility.js`, four `tests/render-*` files and
  the evidence directory (`git-status-after.txt` lists everything).
- No commit, push, merge, tag, reset, clean, stash or index operation was performed.

## 13. Recommendation

**CONDITIONAL ACCEPT for manual gameplay review.**

The visibility pass and minimap fast path are ready for manual review: draw calls fall 39–50%
in M2 and up to 62% in M3, Edge frame spikes and Firefox main-thread time fall substantially,
32,544 same-frame paired renders and 970 live walk checks show zero pixel change, and all 18
behavioral suites pass with the source boundary proven. Conditions for full acceptance:

1. Play M2–M4 in the user's installed Firefox and Edge on normal settings: walk through every
   doorway (including waiting beside closing doors), look back through open doors, and confirm
   no missing walls, props or popping, and that frame pacing feels improved.
2. Treat the visibility graph as part of the facility: re-run `--suite=leak` after any change
   to walls, doors, windows, roofs or room layout.
3. Expect remaining cost from actor meshes (~325 draws with 12 enemies); a separate,
   animation-aware actor draw reduction is the next step if Firefox combat still stutters.

Batching is rejected. No setting, quality level, light, shadow, material, resolution or
gameplay workload was changed to obtain these results.

