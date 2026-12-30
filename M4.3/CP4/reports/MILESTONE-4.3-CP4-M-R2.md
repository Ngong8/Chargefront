# Charge Front · Milestone 4.3 CP4-M-R2

1 December 2026 · `milestone-4.3` · local owner review

Consolidated visual review (original reference: `_playtest/m43/cp4/m-r2/INDEX.html`) · Incoming working tree (original reference: `_playtest/m43/cp4/m-r2/incoming-git-status.txt`) · Incoming source SHA-256 (original reference: `_playtest/m43/cp4/m-r2/incoming-sha256.txt`)

## Commander handling

The R1 capture showed both a narrow-looking cuff connection and deep overlap where the support hand reached for the side-mounted cells. In the sampled R1 poses, the reaching palm intersected the receiver and the sleeve and cuff shared the same end segment. The rifle, scattergun and launcher also had solid receiver or trim surfaces extending into the cell path at the seat. The ARC-9 mount already cleared its capacitor. Its support-hand approach still crossed the shell.

The wrist now ends at the tapered heel of the glove. The cuff carries the last section from the sleeve to the hand. The sleeve ends just inside that cuff, which preserves the seam and reduces overlapping surfaces. Per-weapon support sockets seat the hands under the receiver. The reach swings out around the near side during acquisition and return. Cartridge withdrawal and insertion follow the lateral pocket axis before the hand carries the cell away. The reload controller still takes its timing from the existing combat clocks.

| Weapon | R2 fit |
|---|---|
| BUL-117 | Opened the side pocket and backed it with a recessed seat. Moved the lower guide clear of the cartridge and lowered the support grip below the front trim. |
| CRW-8 | Opened the low cell channel under the widened receiver and relieved the adjacent casing lip. The stock, eight emitters and .17748-unit receiver width retain their R1 fit. |
| ARC-9 | Routed the approaching hand outside the housing and kept the fixed mount clear of the lateral path. The capacitor remains removable and the two opaque depth-tested lightning inlays retain their intensity pulse. |
| PX-4 | Recessed the chamber backing, relieved the anterior retainer and moved the exchange grip outboard. The support hand still carries the launcher. The long amber strip and trim had two coincident lateral faces in R1. R2 separates those faces. |

The fixed-pose audit sampled cartridge, palm, cuff and sleeve triangle edges from reach through seating. An edge crossing measures surface contact and can count shared edges twice. Seated grip contact and retained lips account for some remaining crossings. At full withdrawal the cartridge, cuff and sleeve clear the fixed shell on all four. Two-sided rays still see the ARC-9 forward trace in ready and ADS. The lateral coplanarity comparison found 12 overlapping PX-4 triangle pairs in the R1 amber detail and zero in R2. Each weapon retained identical outer dimensions, and the four squad geometry hashes match R1. Incoming contact samples (original reference: `_playtest/m43/cp4/m-r2/fps-r1-reference/report.json`) · Mesh and color audit (original reference: `_playtest/m43/cp4/m-r2/geometry.json`)

| Weapon | Palm edges crossing the shell during early reach, R1 → R2 | Cuff crossings at acquisition, R1 → R2 | Cartridge edge crossings at the seat, R1 → R2 |
|---|---:|---:|---:|
| BUL-117 | 76 → 0 | 10 → 0 | 124 → 0 |
| CRW-8 | 60 → 0 | 10 → 0 | 102 → 38 |
| ARC-9 | 74 → 0 | 0 → 0 | 0 → 0 |
| PX-4 | 116 → 0 | 26 → 0 | 96 → 24 |

The counts are from Edge at 75° base FOV. The nearest sampled candidate weapon or arm vertex was **0.352 units** from the camera on Edge and **0.353** on Firefox, against a **0.050** near plane.

## Menu, restart and save behavior

The pause menu opens a modal before either in-game restart. Campaign restores the current restart checkpoint or mission start. Endless keeps the arena, terrain seed and deployment while resetting wave progress, DNA, improvements and supplies. Opening or cancelling leaves the attempt paused. Cancel and Escape restore focus to Restart. Tab and Shift+Tab stay inside the modal. Confirm consumes the pending action once and calls the existing restart path. Terminal Retry and Play Again still begin a new attempt after a run has already ended.

| Opening action | Heading | Confirm | Cancel |
|---|---|---|---|
| Start New Game when Campaign progress exists | Replace saved Campaign? | Begin New Campaign | Cancel |
| Start New Run when an Endless save exists | Replace saved Endless run? | Begin New Run | Cancel |
| Restart Mission | Restart this mission? | Confirm Restart | Cancel |
| Restart Run | Restart this run? | Confirm Restart | Cancel |

The descriptions state what will be lost and, for save replacement, that deployment is when the save changes. Campaign Continue Last Checkpoint and Endless Continue Saved Run use the same type and button box rules as their neighboring actions. At 1280 × 720 the equivalent labels use **20 px** type at weight **400**, **23 px** line height, centered text and **7 × 18 px** padding. Campaign Continue's rendered text line grew from **15 px to 21 px** high and measures about **395 px** wide. Endless Continue measures about **296 px** wide with the same 21 px text height. Both fit on one line in the desktop submenus. The confirmation stacks fit a 390 px viewport.

## Vitals, HUD and Guide

- Aimed nameplates show health and shields rounded to the nearest whole percent of the actor’s current capacity. Shieldless operators show **No Shield**. Downed operators show their status and eliminated operators have no aimed aid prompt. The bar-only Vitals panel stays bar-only. Medkit toasts use the percentage actually restored. Capacity upgrades with actor-dependent scaling describe the improvement without quoting a fixed increase. The wave-clear Combat Medics toast describes the healing event.
- The owner screenshot marks permanent inputs in Combat and the missing gap after HOLD. The standard Combat frame shrank from **262 px to 198 px**. The counters for weapon magazines, Universal Cartridges, grenades, Medkits, Scrap and Power Cells remain. Reloading, Switching, Mag Empty and the contextual craft reminder still appear when needed.
- The 268 px Command frame previously left **8 px on the left and 0 px on the right**. The 278 px frame centers the three 80 px buttons with **9 px** on both sides and **10 px** between buttons. Inactive operators show an offline ability. Medic Pulse readiness identifies a missing Medkit, cooldown or team health requirement.
- Late DNA lists use measured name and effect columns with a fixed footer. The Milestone 100 panel fits all 15 strain rows at 960 × 540 and clears the neighboring HUD. Waypoints avoid the HUD, the status/toast stack and the DNA card. Dense corners can shift a marker on both axes. The DNA inspection card uses the center of the view while inspecting the vial, with the bank action below it.
- Controls & Guide retains fire, ADS, equipment, reload and crafting instructions removed from Combat. It describes the shared Universal Cartridge reserve, aimed aid and the lowest-reserve transfer fallback, percentage-based Vitals, revival, ability range, restart and extraction. The Guide and Credits retain scroll access. README retains the separate Endless debug key reference and explains the saved-run behavior.

## Squad recovery

The incoming `SquadMember.revive` restored **55% rounded**. R2 sets the revived actor to **30% of current maximum health**. ROOK, VEX and KADE use the same method in Campaign and Endless, including the existing Bastion recovery path. Hold duration, interaction distance, incapacitation and full shield restoration retain their existing rules. The post-revive Medkit retains its ordinary healing amount.

Squad Medic Pulse checks every living, healable operator, including the caster and Commander, before applying effects. The gate is strictly below 50% of each current maximum and ignores distance. A downed or eliminated operator is excluded from both the check and healing. The Commander uses the original activation policy. A rejected cast spends no Medkit, sets no cooldown, and produces no healing effect. Manual squad denials are limited to one notification per reason every two seconds. Autonomous denials are silent and the original combat and aggregate-benefit thresholds still apply.

R1 used a strict **20 m** flat radius from the caster. R2 uses **24 m** for squad casts and retains **20 m** for Commander casts. In the checked formations, the longest measured caster-to-operator distance was about 10.2 m in SPREAD and under 10 m in ASSIST/HOLD. Relay defense layouts varied by arena and seed. In the final Edge run an operator on a 26.3 m flank remained outside the pulse while the other three recovered. A healthy operator on a distant flank still blocks a squad cast. Healing remains 32 health and 18 shield internally, with the existing 24-second cooldown, one shared Medkit cost and success cues. Formation measurements (original reference: `_playtest/m43/cp4/m-r2/formation-coverage.json`)

| Scenario | Expected and checked |
|---|---|
| One below 50%, three below 50%, eligible operator exactly at 50% | Reject with inventory, cooldown, vitals and healing effects unchanged. |
| Four below threshold | A pulse within the ordinary conditions succeeds with each Endless squad assignment. |
| No Medkit or cooldown running | Reject with inventory, cooldown and effects unchanged. |
| A downed or eliminated squadmate | Remaining eligible operators determine readiness. The excluded operator receives no healing. |
| Healthy operator outside radius | Reject. |
| Injured operator outside radius | Can activate with the rest of the eligible team below threshold. The distant actor receives no healing. |
| Targets at 21 m and exactly 24 m | Squad reaches the first and excludes the boundary. The Commander excludes both. |
| ASSIST, SPREAD, HOLD and relay defense | Check positioned operators against the live caster radius, including any farther defense post. |
| Commander cast with healthy allies | Can activate for an eligible injured recipient within 20 m. |

## Credits and open records

The in-game Credits and `Credits.txt` identify LittleJS and Three.js, the soundtrack, Glitch Slap by Chequered Ink, the sbed/Lorc Vitals icons and the current Soundly, ZzFX and generated sounds. Credits lists the adapted Drone, Runner and plasma explosions under their Soundly-derived source. The visual section identifies the four supplied weapon sheets and the in-code models. The checked copies of Streets After Midnight, Safe Space and Dreams of a Silver Tower have matching track records under CC0. [Streets After Midnight](https://opengameart.org/content/streets-after-midnight) · [Safe Space](https://opengameart.org/content/safe-space-0) · [Dreams of a Silver Tower](https://opengameart.org/content/dreams-of-a-silver-tower)

The audit resolved all 78 unique audio references in the current game source to local files. It retained the existing attribution for the August 2026 Corrupt Data Stream MP3. A current same-title listing names multiple contributors, and the release and license for the checked-in version remain unverified. Several shipped WAVs lack source records, and the checkout lacks the Soundly entitlement, any commercial font license, and the creator/license records for the concept sheets, menu background and terrain textures. The existing generated-cover note remains the available asset acknowledgement. [OpenGameArt listing](https://opengameart.org/) · [Glitch Slap listing](https://www.dafont.com/glitch-slap.font) · [Health icon](https://game-icons.net/1x1/sbed/health-normal.html) · [Shield icon](https://game-icons.net/1x1/sbed/shield.html) · [Walking boot](https://game-icons.net/1x1/lorc/walking-boot.html)

## Validation

The browser exercises use isolated profiles and local copies of the game's external runtime dependencies. The image gallery contains review fixtures for late DNA, upgraded vitals and squad damage. Weapon handling and replay use live input. The squad recovery recordings show keyboard actions against staged health states.

| Coverage | Result |
|---|---|
| UI and squad recovery | Edge and Firefox each passed 43 checks. Measured HUD bounds at 960 × 540, 1280 × 720, 1366 × 768 and 1920 × 1080. Checked narrow Guide scrolling, button and modal bounds, native restart/cancellation, repeated Enter, save state, upgraded percentages, Medic Pulse activation and denials, formation coverage, and 30% revives. Edge (original reference: `_playtest/m43/cp4/m-r2/ui-edge-signoff/report.json`) · Firefox (original reference: `_playtest/m43/cp4/m-r2/ui-firefox-signoff/report.json`) |
| Commander FPS | Edge 158.0.4370.45 and Firefox 155.0 each passed 25 checks. All four weapons were rendered at 65°, 75° and 85° base FOV. The fixture exercised aim, recoil, reload, sprint, switch and reload cancellation. Stock reload durations remained 1.70, 2.05, 1.90 and 2.20 seconds in weapon order. The full withdrawal checks passed at 75°. Edge (original reference: `_playtest/m43/cp4/m-r2/fps-edge-acceptance/report.json`) · Firefox (original reference: `_playtest/m43/cp4/m-r2/fps-firefox-acceptance/report.json`) |
| Node | Eleven focused suites passed for combat, progression, results, navigation, formation, squad support, the Endless director, economy, endings and debug controls. Exact economy comparisons normalize the explicitly revised player-facing copy. Results (original reference: `_playtest/m43/cp4/m-r2/node.json`) |
| Historical Node gate | The CP4-E-R3-R whole-source gate rejects R1 and R2 at its earlier product-file inventory check. The inventory includes newer weapon and faceted-geometry modules. The gate and its manifest remain as recorded. R1 reproduction (original reference: `_playtest/m43/cp4/m-r2/node-r1-historical.json`) |
| Combat and progression | Edge passed the live ARC-9 presentation and hitscan fixture, the 85-second Drone cutoff, and existing result flow across 11 debrief states and 15 layout samples. Firefox passed all 12 squad loadout pairings and their live fire and reload checks. ARC-9 (original reference: `_playtest/m43/cp4/m-r2/arc/arc-edge.json`) · Cutoff (original reference: `_playtest/m43/cp4/m-r2/drone-cutoff/report.json`) · Debrief (original reference: `_playtest/m43/cp4/m-r2/debrief/edge/results.json`) · Squad (original reference: `_playtest/m43/cp4/m-r2/squad-bind-firefox/report.json`) |
| Extraction | Firefox passed Endless extraction. Edge passed the emergency recovery and retry fixture on both R1 and R2 in sequential runs. An earlier concurrent run sampled the fourth frame after the debrief appeared. Sequential runs passed the original cinematic timing assertion. Firefox extraction (original reference: `_playtest/m43/cp4/m-r2/extraction-firefox/report.json`) · R1 recovery (original reference: `_playtest/m43/cp4/m-r2/emergency-r1/report.json`) · R2 recovery (original reference: `_playtest/m43/cp4/m-r2/emergency-r2/report.json`) |
| Gallery | Both browsers decoded 38 stills, played and sought all eight clips, and passed the 390 px width check. Edge (original reference: `_playtest/m43/cp4/m-r2/gallery-edge-signoff/report.json`) · Firefox (original reference: `_playtest/m43/cp4/m-r2/gallery-firefox-signoff/report.json`) |

### Matched Edge render benchmark

Both runs used the same Shattered Ridges seed, camera, 1280 × 720 viewport, Commander rifle, three squadmates and sixteen hostiles at setup, with HUD enabled. The three fixed windows ran 4.2 seconds each. The active scene ran 30 seconds per build. Draw and triangle counts are medians. Times are milliseconds, with median and p95 pairs.

| Window | Draw calls R1 → R2 | Triangles R1 → R2 | CPU submission R1 → R2 | Frame interval R1 → R2 |
|---|---:|---:|---:|---:|
| Fixed 1 | 344 → 344 | 280,158 → 280,286 | 6.0 / 8.3 → 6.6 / 9.7 | 16.6 / 17.9 → 16.6 / 18.2 |
| Fixed 2 | 344 → 344 | 280,158 → 280,286 | 5.7 / 7.5 → 6.1 / 8.1 | 16.7 / 17.5 → 16.7 / 17.6 |
| Fixed 3 | 344 → 344 | 280,158 → 280,286 | 6.8 / 8.1 → 6.4 / 8.2 | 16.7 / 17.6 → 16.7 / 17.5 |
| Active combat | 372 → 371 | 266,703 → 270,488 | 8.1 / 9.8 → 8.1 / 10.2 | 17.8 / 23.6 → 18.5 / 25.1 |

The fixed build adds 128 triangles for the revised rifle assembly, with the same draw count and median frame intervals. The active sample collected 1,610 R1 frames and 1,556 R2 frames. Median and p95 frame intervals rose by 0.7 ms and 1.5 ms. The live scenes evolve with AI, projectiles and effects. Their draw and triangle counts show different visible workloads over the window, which limits attribution from one pair. Placement fingerprints matched for the benchmark and Campaign. R1 timing (original reference: `_playtest/m43/cp4/m-r2/perf-r1/report.json`) · R2 timing (original reference: `_playtest/m43/cp4/m-r2/perf-r2/report.json`)

### Manual acceptance

Review grip appearance during fast turns and at the edge of ADS, particularly the cartridge at the remaining CRW-8 and PX-4 seat contacts. The triangle audits and sampled video angles provide bounded coverage. Sustained frame pacing on the owner's GPU and the feel of the stricter squad healing gate over longer runs remain open. The listed gameplay viewports cover landscape from 960 × 540 through 1920 × 1080. Smaller portrait layouts were exercised only for menus and the review gallery.

## Changed files and Git status

- `chargefront.html` contains the FPS poses, pause and save-replacement dialogs, Medic Pulse and revive rules, HUD, Guide and Credits.
- `src/weapon-models.js` and `src/fps-reload.js` contain the cartridge fits and extraction axis.
- `README.md` and `Credits.txt` describe the current behavior and attribution.
- `tests/cp4mr2-ui.mjs`, `tests/helpers/cp4mr2-ui-scene.js` and `tests/cp4mr2-weapons.mjs` exercise the refinement. Existing menu fixtures use the confirmation path, and the benchmark fixture accepts a longer combat window.
- This report and the single gallery include the rendered captures and validation receipts. The linked inventory enumerates the individual paths.

HEAD remains `314d45a1785bb1501e1199c24a94bb1e95a4cf43` on `milestone-4.3`. The index has no staged changes. All 10,803 incoming status entries appear in the final inventory of 10,946 entries. The 153 R2 paths, including review evidence, remain local and uncommitted.

Exact changed paths (original reference: `_playtest/m43/cp4/m-r2/changed-files.txt`) · Final Git status (original reference: `_playtest/m43/cp4/m-r2/final-git-status.txt`) · Final source SHA-256 (original reference: `_playtest/m43/cp4/m-r2/final-sha256.txt`)
