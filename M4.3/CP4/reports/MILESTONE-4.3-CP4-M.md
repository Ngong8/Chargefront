# Charge Front · Milestone 4.3 CP4-M

30 November 2026 · branch `milestone-4.3` · local visual review

CP4-M fixes the mismatch between Endless squad loadouts and the weapons shown in-game, recalibrates the four first-person weapons, and restores selective bioluminescence across Campaign and Endless. The gallery contains the original four concept sheets, matched game captures, reload frames and live gameplay recordings. Visual review gallery (original reference: `_playtest/m43/cp4/m-20261129/INDEX.html`) · [CP4-L audit and its six evidence plates](MILESTONE-4.3-CP4-L-AUDIT.md)

## Phase A · Weapon identity and handling

| Audit finding | CP4-M correction |
|---|---|
| F · Squad combat and visual weapons disagreed | `makeSoldier` originally installed a weapon from each actor’s Campaign role at construction. `resetEndlessRun` subsequently changed only the combat definition. `SquadMember.bindLoadout` now resolves the visual from the same definition, replaces a mismatched attachment, refreshes the mesh, moving cell and muzzle references, and resets grip and recoil poses. Both reset paths use the same binding. The Campaign role mapping is ROOK / CRW-8, VEX / compact SMG, KADE / BUL-117. |
| F · Third-person PX-4 resembled CRW-8 | Squad guns use a simplified build of the four CP4-L production models. The BUL-117 retains the narrow rail, stock and cyan strip. The short CRW-8 retains eight emitters and its low cell. ARC-9 carries the open stock, rear capacitor and lightning window. PX-4 has the broadest body, one recessed octagonal opening and the long amber chamber. Actor armor follows CP4-L. |
| A · Inconsistent apparent scale | The BUL-117 stock is shorter and the near pad smaller. CRW-8 gains width and body. ARC-9 keeps its outer proportions. PX-4 grows in length, width and height and sits higher at ready. Individual aimed offsets keep the support palms inside the narrowest tested frame. |
| C · PX-4 left arm was parked below screen | The new support socket sits under the forward chamber. The palm and wrist follow the gun through ready, aim and recoil. The same arm reaches the cartridge and blends back to the fore-end after seating. |
| B · ARC-9’s moving collars hid the grasp | The outer axial stops, rear guide and seat stay on the body. The central capacitor has a dark textured side grip. It withdraws through the open side, recycles offscreen, returns on the same approach and seats before the hand releases. The forward lightning window remains on the receiver. |
| D · Several overlapping glove plates obscured contact | A tapered palm carries the knuckle contour and a single thumb. A smaller cuff connects to the sleeve. Per-weapon cradle orientations and the ARC-9 side grasp align the visible contact surfaces. |

The field variants share immutable geometry and materials across operator copies. The cache is bounded to five visual types. Each actor owns one attached pivot and its cartridge transform. Aim authorization and projectile origins still use their existing combat path. Commander reload timings remain 1.70, 2.05, 1.90 and 2.20 seconds for BUL-117, CRW-8, ARC-9 and PX-4 respectively.

### First-person dimensions and framing

All values are CP4-L → CP4-M. Mesh dimensions are length × width × height in game units. Grip thickness is the nominal 43-unit extrusion converted by each model’s sheet scale. Coverage is the viewport-clipped projected weapon rectangle, in percent of viewport width × height, excluding hands. Captures use Edge at 1280 × 720 with the same seeded environment, camera position and camera direction. A 75° base FOV settles near 45° in normal ADS. Idle sway can move the rectangle between samples.

| Weapon | Mesh dimensions | Grip thickness | Ready at 75° | ADS from 75° |
|---|---|---|---|---|
| BUL-117 | 1.250 × .138 × .438 → 1.178 × .129 × .413 | .074 → .070 | 30.5 × 39.6 → 24.6 × 39.7 | 41.2 × 34.2 → 32.7 × 34.4 |
| CRW-8 | .908 × .151 × .378 → .972 × .161 × .404 | .061 → .066 | 19.4 × 35.7 → 22.1 × 37.1 | 27.8 × 27.0 → 31.5 × 35.8 |
| ARC-9 | 1.050 × .147 × .364 → 1.050 × .147 × .364 | .067 → .067 | 25.3 × 36.6 → 25.2 × 37.5 | 35.1 × 28.5 → 35.2 × 35.6 |
| PX-4 | .890 × .171 × .325 → 1.126 × .216 × .411 | .058 → .074 | 21.4 × 33.2 → 29.9 × 39.2 | 32.7 × 22.4 → 45.0 × 42.8 |

The first 65° base-FOV pass exposed support palms below frame for CRW-8, ARC-9 and PX-4. The revised camera-relative aim offsets passed in both browsers. Edge also exercised sprint on each weapon. The closest measured sprint vertex was .376 game units from the camera, against a .050 near plane. ARC-9 was sampled at 1% reload increments from grip through seating. The minimum measured separation from the two end stops and the far guide was .003120, .000336 and .001560 game units respectively, using mesh bounds in gun space. The gallery supplies the visible contact and exchange frames for review. Incoming framing measurements (original reference: `_playtest/m43/cp4/m-20261129/framing-L/report.json`) · Candidate framing measurements (original reference: `_playtest/m43/cp4/m-20261129/framing-M/report.json`)

## Phase B · Alien color and emission

Audit finding E covered muted foliage, shared bulb emission and weak mineral separation. Ground cover now carries alternating cyan and magenta leaf-tip accents over darker leaf bases. Canopy emission is localized to selected rims and cap bands, with the bark and underside kept dark. Bulbs and mushrooms multiply the emissive mask by their existing instance color channel, with warm pink, cool cyan and violet variants in a single batch. Mineral seams use teal and the embedded shard has a magenta gradient. Existing corner variation selects two mineral intensity levels.

The first material-sharing pass shifted seeded scatter because Three.js material UUID allocation consumes the world’s seeded random stream. The final pass preserves the original construction order and shares the shader program across compatible materials. Each emissive surface uses its existing draw. Native fog, lights, instance batches and collider placement use the existing rendering and placement paths.

Edge and Firefox matched the incoming prop-transform hashes, population and light counts within each browser. Campaign contained 36 trees, 50 rocks, 170 bulbs and 340 rosettes. Lumen Valley, Impact Crater and Shattered Ridges each contained 24 trees, 20 rocks, 130 bulbs and 220 rosettes for the reviewed seed. Each map has near and middle-distance native comparisons with the Commander’s flashlight on and off. The gallery also includes a Campaign rock under inspection fill. The Commander’s existing gun glow and ambient/world lights remain present in flashlight-off frames. Edge environment checks (original reference: `_playtest/m43/cp4/m-20261129/environment-edge/report.json`) · Firefox environment checks (original reference: `_playtest/m43/cp4/m-20261129/environment-firefox/report.json`)

## Validation

| Check | Result |
|---|---|
| Edge 158.0.4370.45 and Firefox 159.0 weapon handling | Passed the CP4-L handling fixture and the Phase A review fixture in both browsers. All four Commander weapons fired, aimed, switched and reloaded. Ready and ADS were sampled at 65°, 75° and 85° base FOV. The CP4-L fixture checked ammunition expenditure, replenishment and cartridge reset. |
| Twelve squad loadouts and lifecycle | Both browsers matched actual installed position and color buffers to the expected weapon, checked that exactly one gun was attached, and verified live cartridge and muzzle references. Fresh deployment, saved Continue, Play Again, Retry and the Campaign role mapping passed. Continue restored ROOK’s saved magazine. |
| Squad firing and reload | Both browsers exercised all twelve pairings with a deterministic encounter using the live squad update. Each actor fired and completed a reload. The existing Edge aim fixture also passed its squad, hostile and turret checks. |
| Results and progression | The existing debrief and Continue browser regression passed in Edge and Firefox. Ten focused Node suites passed, covering combat, Campaign progression, results, squad navigation, formation and support, the Endless director, economy, ending state and debug inputs. |
| Environment | Both browsers passed material masks, bulb hue, mineral variation, placement, light-count and matched camera checks on all four maps. |

Edge loadout and handling (original reference: `_playtest/m43/cp4/m-20261129/phase-a-edge/report.json`) · Firefox loadout and handling (original reference: `_playtest/m43/cp4/m-20261129/phase-a-firefox/report.json`) · Edge squad combat (original reference: `_playtest/m43/cp4/m-20261129/combat-edge/report.json`) · Firefox squad combat (original reference: `_playtest/m43/cp4/m-20261129/combat-firefox/report.json`) · Aim authorization (original reference: `_playtest/m43/cp4/m-20261129/aim/report.json`) · Edge results (original reference: `_playtest/m43/cp4/m-20261129/results/report.json`) · Firefox results (original reference: `_playtest/m43/cp4/m-20261129/results-firefox/report.json`) · Node results (original reference: `_playtest/m43/cp4/m-20261129/node.json`)

The gallery decoded all 42 initial images, cycled through 24 matched weapon selections and 16 matched night selections, and played all three videos in both browsers. The 390 px layout passed the horizontal overflow check. Gallery QA (original reference: `_playtest/m43/cp4/m-20261129/gallery-check.json`)

## Rendering performance

Edge ran both builds back to back at 1280 × 720 with the same Shattered Ridges seed, camera, three squadmates and sixteen hostiles at setup. Each fixed window and the active-combat window took 4.2 seconds. Draw calls and triangles are medians. Timings are milliseconds, CP4-L → CP4-M.

| Window | Draw calls | Triangles | Render CPU median / p95 | Frame interval median / p95 |
|---|---:|---:|---:|---:|
| Fixed 1 | 347 → 344 | 277,196 → 280,230 | 8.5 / 10.8 → 8.4 / 13.1 | 16.7 / 19.5 → 16.7 / 19.2 |
| Fixed 2 | 347 → 344 | 277,196 → 280,230 | 8.0 / 9.6 → 7.8 / 11.5 | 16.7 / 17.0 → 16.7 / 17.7 |
| Fixed 3 | 347 → 344 | 277,196 → 280,230 | 7.3 / 8.8 → 8.5 / 11.3 | 16.7 / 17.0 → 16.7 / 17.4 |
| Active combat | 363 → 367 | 273,152 → 273,666 | 9.4 / 14.1 → 10.8 / 13.3 | 18.7 / 28.9 → 17.5 / 22.7 |

Fixed draw calls fell by three and triangles rose 1.1%. Fixed median frame intervals held at 16.7 ms and p95 CPU submission time rose in all three windows. The active sample had slower median CPU submission and shorter median and p95 frame intervals. A separate final sample reached 19.7 ms median active frame interval. The desktop timing samples leave sustained hardware performance open for manual acceptance. Incoming benchmark (original reference: `_playtest/m43/cp4/m-20261129/paired-L/report.json`) · Candidate benchmark (original reference: `_playtest/m43/cp4/m-20261129/paired-M/report.json`) · Earlier final sample (original reference: `_playtest/m43/cp4/m-20261129/perf-final/report.json`)

## Manual acceptance

Review the stylized palm contact and apparent launcher mass in motion, especially at narrow ADS and during quick turns. The clearance check covers the ARC-9 capacitor against the authored mount bounds. The videos are short, silent desktop samples. Visual acceptance on the target display and sustained frame pacing on target hardware remain manual checks.

## Changed files and Git status

- `chargefront.html` handles squad binding, weapon fitting, glove poses and alien materials. `src/weapon-models.js` contains the weapon mesh refinements and field variants. `src/faceted-geometry.js` emits the localized glow masks.
- `tests/cp4l-review.mjs` and `tests/helpers/cp4l-review-scene.js` expose the existing review setup for reuse. `tests/cp4m-review.mjs`, `tests/helpers/cp4m-review-scene.js` and `tests/cp4m-environment.mjs` cover the new audit cases. `tests/cp4l-render.mjs` supports the saved incoming sources and p95 frame intervals.
- `README.md` links the milestone. This report and the evidence directory complete the review. The full path list, source fingerprints and working-tree inventories are linked below.

The work remains local, uncommitted and unpushed on `milestone-4.3`, HEAD `314d45a1785bb1501e1199c24a94bb1e95a4cf43`. The index has no staged changes. All 10,435 incoming status entries are represented in the final inventory. The final inventory contains 10,671 entries.

Exact changed paths (original reference: `_playtest/m43/cp4/m-20261129/changed-files.txt`) · Incoming Git status (original reference: `_playtest/m43/cp4/m-20261129/incoming-status.txt`) · Final Git status (original reference: `_playtest/m43/cp4/m-20261129/final-status.txt`) · Incoming source fingerprints (original reference: `_playtest/m43/cp4/m-20261129/incoming-sha256.json`) · Final source fingerprints (original reference: `_playtest/m43/cp4/m-20261129/final-sha256.json`)
