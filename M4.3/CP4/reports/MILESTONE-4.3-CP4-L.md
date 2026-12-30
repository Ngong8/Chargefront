# Charge Front — Milestone 4.3 CP4-L

28 November 2026 · `milestone-4.3` · uncommitted review

The four player weapons use newly drawn three-dimensional shells based on the side profiles of the supplied concept sheets. The gallery pairs each production mesh with its first-person view and the original sheet. It also shows an ARC-9 cartridge exchange, all three operators and scenery on both maps. Open the visual review gallery (original reference: `_playtest/m43/cp4/l-20261128/INDEX.html`).

## Weapons

| Weapon and supplied sheet | Geometry and first-person landmarks | Capacity / reload clock |
|---|---|---|
| A · BUL-117 (original reference: `Images/BUL-117_concept_art.png`) | Long pale shell on a narrow graphite frame, stepped optic rail, cyan fore-end strip, recessed three-bar cartridge and a slim dropped butt pad. The single emitter sits inside a stepped muzzle rim. | 50 / 1.70 s |
| B · CRW-8 (original reference: `Images/CRW-8_concept_art.png`) | Wide shroud with eight individually recessed cyan emitters, three slanted vents and a compact stock. Braces flank the low horizontal cell. The muzzle indicators retain their staggered reload pulse. | 20 / 2.05 s |
| C · ARC-9 (original reference: `Images/ARC-9_concept_art.png`) | An open triangular stock frames a raked grip. The forward lightning window pulses independently of the raised, banded rear capacitor. Both clamps move with the removable capacitor. | 32 / 1.90 s |
| D · PX-4 (original reference: `Images/PX-4_concept_art.png`) | Broad octagonal mouth with recessed amber segments, a long orange cartridge with retention bands and filament detail, and a low ridge rail above the chamber. | 15 / 2.20 s |

The bevelled armour, structural frame and fixed light panels are batched. Separate meshes carry moving parts and animated indicators. The sight lenses, butt-pad grooves and model markings give the player features to recognize from the rear quarter. All geometry ships as local JavaScript with the existing no-build game.

## Hands and handling

The firing hand meets the rear grip from the right. The support hand rests against each fore-end, then reaches to a grip attached to the removable cell. The glove uses a tapered palm, curved knuckle plate, thumb and palm pad. The cuff follows the forearm to the wrist. The PX-4 retains its one-handed ready pose.

The rifle and scattergun roll to expose the left-side cartridge during the exchange. The existing controller performs the withdrawal, offscreen replacement, insertion and return. The hands inherit weapon movement through aiming, recoil and switching. The visual muzzle socket follows the model in its equipped pose. The combat module continues to own fire, ammunition, switching and reload completion.

## Squad

ROOK has broader pauldrons, a reinforced helmet and front ammunition carriers. VEX has a slimmer chest, paired medical canisters and a radio aerial. KADE has a lighter shoulder profile, side-mounted optics and the longer standard rifle. All three have a shaped waist, segmented legs, projecting boots, a visor band and cheek protection.

The shoulder and forearm now bend at the elbow. The firing glove follows the grip through low ready, aim and recoil. The opposite glove moves from the fore-end to the withdrawing squad cell. Rigid torso equipment and each leg are combined before rendering. The weapon pivot used by squad aim authorization remains in place.

## Alien props

Fluted, overlapping canopy caps share a ribbed profile with the hanging pods and stem-grown bulbs. The short, wide bulb variant reads as a mushroom. Ground-cover bushes use folded leaf rosettes with alternating facets. Rock outcrops use irregular corners, a tilted mineral seam and an inset crystal. The original scatter samples still feed the placement stream. Bulbs and rosettes use the existing instanced populations.

The gallery includes the native night exposure plus inspection-lit rock and leaf details on the game terrain. The latter lighting belongs to the review fixture. Campaign populated 36 trees, 50 rocks, 170 bulbs and 340 rosettes. The sampled Endless deployment populated 24 trees, 20 rocks, 130 bulbs and 220 rosettes.

## Browser validation

Edge 158.0.4370.45 and Firefox 159.0 each passed 25 focused checks at 1280 × 720 with zero page errors. Each weapon fired from its actual equipped state, entered aim, reloaded through the R binding, returned its cartridge to its starting position, and restored its magazine while consuming one reserve. Both slot pairs used the native switch input. Edge results (original reference: `_playtest/m43/cp4/l-20261128/edge/report.json`) · Firefox results (original reference: `_playtest/m43/cp4/l-20261128/firefox/report.json`).

- The fixture also sampled the production reload pose at 65° and 85° FOV. From grip acquisition through seating, the palm target and glove origin agreed within floating-point precision for all four weapons. The palm origin fell inside the cartridge’s world-aligned bounds at the sampled contact poses. The three withdrawal and insertion images use the ARC-9’s authored pose at 75° FOV.
- In the recorded aim, fire and switch samples, the nearest visible hand or weapon vertex was at least 0.325 game units from the camera. The near plane was 0.05. The switch probe samples the first active animation frame, which accounts for browser differences in when a keypress reaches the game tick.
- ROOK, VEX and KADE each started with two loaded rounds in a fixed-step Campaign engagement. All three emptied their magazines and reloaded from reserve using their normal update. Both browsers rendered the tagged flora populations in Campaign and Endless.
- Five existing Node regressions passed (`combat-state`, `progression-state`, `endless-director-state`, `results-state` and `squad-support-state`). The director check covered 72 old/new seeded compositions.

## Render cost and placement

The comparison uses the incoming uncommitted CP4-K HTML and the CP4-L candidate. Each serial browser run uses the same Shattered Ridges seed, first-person rifle, three squadmates and 16 creatures. The fixed view has three 4.2-second sampling windows. The table gives the median across windows, followed by a separate 4.2-second sample with simulation and aggro active. Values run from CP4-K to CP4-L.

| Browser / scene | Draw calls | Triangles | Median render CPU | p95 render CPU | Median frame interval |
|---|---:|---:|---:|---:|---:|
| Edge · fixed | 437 → 347 | 258,294 → 277,196 | 7.2 → 5.6 ms | 10.1 → 8.7 ms | 16.7 → 16.7 ms |
| Edge · live | 395 → 368 | 259,062 → 273,480 | 9.0 → 8.4 ms | 12.0 → 13.5 ms | 16.6 → 17.0 ms |
| Firefox · fixed | 437 → 347 | 258,294 → 277,196 | 9.0 → 8.0 ms | 12.0 → 11.0 ms | 17.0 → 17.0 ms |
| Firefox · live | 395 → 367 | 258,886 → 273,172 | 10.0 → 9.0 ms | 14.0 → 14.0 ms | 18.0 → 18.0 ms |

The fixed view submitted fewer draws and more triangles. Live actors and effects evolve during the second window, so its submission counts vary. These are short desktop traces. Edge CP4-K (original reference: `_playtest/m43/cp4/l-20261128/before-edge/report.json`) · Edge CP4-L (original reference: `_playtest/m43/cp4/l-20261128/after-edge/report.json`) · Firefox CP4-K (original reference: `_playtest/m43/cp4/l-20261128/before-firefox/report.json`) · Firefox CP4-L (original reference: `_playtest/m43/cp4/l-20261128/after-firefox/report.json`).

The transforms for all 44 trees and rocks in the measured Endless seed matched CP4-K. On a fresh Campaign page, the fingerprint covering 86 tree and rock transforms, 170 bulb XY positions and 340 ground-cover XY positions also matched in both browsers.

The gallery decoded all 24 images at desktop and narrow widths, including the four supplied sheets, with no horizontal overflow. Gallery check (original reference: `_playtest/m43/cp4/l-20261128/gallery-check.json`).

## Manual acceptance

The close-ups use simplified gloves. The contact measurements test target alignment and bounds. A player can still judge whether the palm reads as gripping a curved surface during rapid mouse movement, and whether the PX-4 return clears the preferred field of view. Check cyan and amber brightness on the intended display and frame pacing on target GPU hardware. The render traces measure browser CPU submission time and frame intervals. The focused run covers representative scenes and encounters. Full mission playthroughs and every loadout/terrain combination remain outside this evidence set.

The active chat provided no control to select or confirm GPT-6.2 Astra at High reasoning. The work ran in the current session.

## Files and Git state

- `chargefront.html` integrates the model factories and contains the glove, squad, prop and pose changes. `src/weapon-models.js` contains the four weapon designs. `src/faceted-geometry.js` contains the shared loft, cap, pod and leaf mesh builders.
- `tests/cp4l-review.mjs` drives gameplay, pose sampling and image capture. `tests/cp4l-render.mjs` drives the matched render and placement measurements. `README.md` links this report and gallery.
- The gallery, captures, exact path inventory and validation receipts live under `_playtest/m43/cp4/l-20261128/`. The four incoming PNGs are the original references. Local scratch and the CP4-K comparison input are under the Git-ignored `test-results/cp4l-prepass-1128/` directory.

The branch is `milestone-4.3` at `314d45a1785bb1501e1199c24a94bb1e95a4cf43`. The original 10,381 Git status entries are still present. CP4-L edited two already-modified files and added 36 untracked paths. The index is empty of staged changes. The work remains local and uncommitted for manual review. Exact CP4-L changed files (original reference: `_playtest/m43/cp4/l-20261128/changed-files.txt`) · Full final Git status (original reference: `_playtest/m43/cp4/l-20261128/final-status.txt`) · Runtime, fixture and reference hashes (original reference: `_playtest/m43/cp4/l-20261128/source-sha256.txt`).

