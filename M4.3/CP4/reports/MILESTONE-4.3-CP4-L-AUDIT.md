# Charge Front · CP4-L visual audit

29 November 2026 · `milestone-4.3` · audit only

**The first fix should be squad weapon selection.** In two fresh Endless deployments, ROOK's combat loadout changed from CRW-8 to PX-4 while his visible gun remained the CRW-8. The other major finding is the Commander's PX-4 ready pose. The game deliberately parks the left hand below the screen, making the heavy launcher look unsupported. These two findings have different causes and can be verified independently. Squad comparison (original reference: `_playtest/m43/cp4/l-audit-20261129/squad.jpg`) · First-person comparison (original reference: `_playtest/m43/cp4/l-audit-20261129/ready.jpg`)

| Issue | Verdict | Severity | Primary fix |
|---|---|---|---|
| A · Commander weapon proportions | Confirmed, strongest on PX-4 relative to BUL-117 | Moderate | Scale/proportion + pose |
| B · ARC-9 reload cartridge | Confirmed visually. Transfer and seating work | Moderate | Mesh/silhouette + socket/attachment alignment + pose |
| C · PX-4 support hand | Confirmed throughout normal ready handling | Major | Animation/pose + socket/attachment alignment |
| D · Commander glove | Confirmed, most apparent when the palm overlaps the ARC-9 collar | Moderate | Mesh/silhouette + contact pose |
| E · Alien prop color and emission | Confirmed selectively, principally on ground cover and at middle distance | Moderate | Material/emissive/color tuning |
| F · Squad weapon identity | Confirmed, including a reproducible selection-to-mesh mismatch | Major | Visual attachment selection + mesh/silhouette |

## A · First-person scale and proportion

The BUL-117 makes a good long-rifle reference. Its continuous rail, long stock and dropped heel follow sheet A, although the near butt pad occupies a large part of the frame. The CRW-8 is usefully shorter and physically wider than the rifle. From behind, the player sees little of its eight-emitter face, so its squat front and low cell have to communicate most of its mass. ARC-9 falls between them in length. Its rear tube identifies it at ready even though its open stock is foreshortened. PX-4 has the widest mesh, but also the shortest length, smallest vertical span on screen and smallest nominal grip thickness. Its orange chamber identifies the weapon more strongly than its proportions convey the heavy role in sheet D. Matched ready views (original reference: `_playtest/m43/cp4/l-audit-20261129/ready.jpg`) · CP4-L model views and original sheets (original reference: `_playtest/m43/cp4/l-20261128/INDEX.html`)

| Weapon | Mesh length × max width, game units | Nominal grip thickness | Ready frame width × height | Aimed frame width × height |
|---|---:|---:|---:|---:|
| BUL-117 | 1.250 × 0.138 | 0.074 | 30.7% × 39.7% | 33.8% × 37.2% |
| CRW-8 | 0.908 × 0.151 | 0.061 | 19.5% × 35.7% | 22.5% × 31.5% |
| ARC-9 | 1.050 × 0.147 | 0.067 | 25.4% × 36.7% | 28.7% × 32.8% |
| PX-4 | 0.890 × 0.171 | 0.058 | 21.4% × 33.2% | 26.3% × 27.9% |

Ready measurements use the equipped mesh at rest, matching 1280 × 720 framing and 75° vertical FOV. A separate run used the normal aim input on all four weapons and sampled each above 90% aim blend at approximately 55.46°. PX-4 still had the shallowest vertical footprint in aim. Each weapon subsequently fired one round and registered recoil. Length and width are local mesh extents. Screen percentages are the clipped projected bounding rectangle of weapon vertices, excluding gloves and empty screen beyond the rectangle. They describe framing, not opaque pixel area. Grip thickness is the 43-unit grip extrusion multiplied by each sheet's conversion factor, before bevel and trim. The same Commander glove serves all four. Idle sway can move the screen bounds slightly. The sheets have no common physical scale or hand reference, so the figures diagnose the perceived hierarchy rather than prescribe exact dimensions.

**Likely cause and direction.** Each sheet is scaled independently and each model has an additional camera-relative translation and rotation. The PX-4 sits lowest and furthest back along the viewing direction of the four view origins. Start from a common hand-to-grip fit, then establish the family silhouette at one FOV. Keep the rifle long and scattergun compact. Give PX-4 more visible vertical body and fore-end, with enough space beneath for a supporting glove. Preserve the ARC stock opening and both energy landmarks. Judge the ready and aimed poses together before changing all mesh scales or moving the camera.

## B · ARC-9 cartridge and reload

At 20% the glove reaches a plausible location on the near side of the rear capacitor. At 32% the whole bright tube comes out sideways with both thick dark collars. Its exposed octagonal end cap dominates the hand. At 49% the exchange is offscreen and the empty bay reads as a black bridge above a white shelf. At 76% the hand guides the replacement back, but the near collar obscures the contact and the bay offers little visible guidance. The forward lightning window stays with the gun. Sheet C supports a long, banded rear capacitor and a distinct forward energy window. It does not specify which parts detach. Four reload frames (original reference: `_playtest/m43/cp4/l-audit-20261129/arc-reload.jpg`) · ARC-9 sheet (original reference: `Images/ARC-9_concept_art.png`)

**Likely cause and direction.** The core, filament and both collar meshes belong to one moving group. The controller preserves its orientation, withdraws it 0.22 local units laterally and returns it to the seat. At withdrawal and insertion the observed glove-origin error from its prescribed grip was below 0.000001 units. That confirms targeting, while the close-up shows why the assembly still looks awkward. Retain the full rear-tube silhouette when seated. Use a visibly removable core, a compact graspable lip, and fixed open-sided saddles that leave clearance for the sideways path. Put the pale inner seat or alignment stripe where it becomes visible during withdrawal. Reposition the palm on the new lip, then check first contact, full clearance and final seating on the existing 1.90-second reload. The fresh run observed all four sampled stages. The original CP4-L report separately verified completed reloads and ammunition restoration.

## C · PX-4 support hand

This is an authored one-handed pose. The left arm exists and is enabled. During ordinary handling the code overrides its fore-end target with a point below the camera boundary. Reload acquisition blends it back to the moving cartridge, and release sends it below frame again. The ready capture shows the unsupported length below the orange chamber. A player can reasonably read this as a missing arm despite the intended animation. Sheet D gives the launcher a heavy shroud and a long chamber, which makes that pose especially conspicuous. PX-4 ready and hand crop (original reference: `_playtest/m43/cp4/l-audit-20261129/contact.jpg`) · PX-4 sheet (original reference: `Images/PX-4_concept_art.png`)

**Direction.** Author an underside grip just forward of the chamber, with a visible wrist-to-forearm line below the shroud. Let the ordinary hand solver follow it through carry, aim, recoil and switching. Blend from that supported position to the existing side-cell reach during reload. Simply disabling the one-handed flag would leave the old left-grip coordinates in place. Re-author and inspect both together.

## D · Glove silhouette and surface contact

The supporting sleeve is legible on BUL-117, but the glove nearly merges with its dark lower rail. On ARC-9, the palm, wrist plate and knuckle pads form a series of similar angular lobes against the collar. The light wrist plate catches the eye before the grasp does. The issue is strongest in close reload frames. There is no corresponding measured gap between the prescribed grip and hand origin. The firing-hand grip is largely obscured by the receiver at this rear angle, so these frames give stronger evidence for the support/reload palm. Enlarged contact views (original reference: `_playtest/m43/cp4/l-audit-20261129/contact.jpg`)

**Likely cause and direction.** One rigid, faceted mitten carries a separate knuckle plate, dark grip pad, thumb and bright wrist plate. The same shape serves both a cradled fore-end and a side grasp. Simplify the outside contour into a tapered palm and a single readable thumb, recess or merge the pads, and reduce the prominence of the wrist plate. Set the palm contact plane for a cradle and a side pinch individually. Check for a visible outside thumb, a clear cuff break and a tangent between glove and housing in the actual camera. Detailed fingers would add little here.

## E · Alien props and emissive color

Matched night views show that both revisions already share a purple landscape. CP4-L's fluted cap edges remain visible and hanging pods still pick out cyan and pink. Near the player, the three stemmed variants also remain distinguishable: pink bulb, cool blue bulb and a broad lilac mushroom. The more convincing loss is low-level separation across the ground and middle distance. Bush rosettes turn dark away from the near light. Under the beam they can wash almost white. The rock reads as a stratified mass, but its shard and seam contribute little color from farther away. The evidence supports selective tuning, with no case for making every surface brighter. Matched Campaign and Endless night views (original reference: `_playtest/m43/cp4/l-audit-20261129/night.jpg`) · Bulbs, mushroom, rosette and rock (original reference: `_playtest/m43/cp4/l-audit-20261129/specimens.jpg`)

**Likely cause and direction.** CP4-K ground cover had plum emission at 0.48 intensity. Both CP4-L rosette materials rely on reflected light and use a narrow family of mauve facets. The canopy retained plum emission, reduced from 0.35 to 0.30. The bulb family still shares one dark red emissive color at 0.45 across its different instance tints. The rock shard retains 0.36 intensity with a changed tint. Fog, flashlight exposure and distance strongly affect the result. Keep bark and most rock dark, restore restrained emission on selected leaf tips or veins, distinguish cool and warm bulb cores, and give an occasional mineral seam a complementary hue. Keep the pale band on the canopy and the ribbed forms. Evaluate the same Campaign and Endless views with the beam on and off. Maintain instancing, scatter transforms and the existing lighting budget.

## F · Squad weapon identity

The operators themselves are distinguishable. ROOK's broader armor, VEX's medical equipment and KADE's lighter profile read more readily than their guns. Two independent Endless starts gave stronger evidence than a gallery lineup alone. The comparison below matches installed weapon mesh vertex positions and colors against models built by the current squad model factory. Both ROOK crops use the same actor, camera and carry pose. Squad evidence (original reference: `_playtest/m43/cp4/l-audit-20261129/squad.jpg`)

| Actor | Selected combat loadout | Actual visual match |
|---|---|---|
| ROOK, first deployment | CRW-8 | Scattergun |
| ROOK, second deployment | PX-4 | Same scattergun, including cyan muzzle array |
| VEX, both deployments | ARC-9 | Role-default compact model |
| KADE, both deployments | BUL-117 | Rifle |

**Root cause and direction.** Squad actors build their gun once from the initial role. Endless then assigns the selected combat definition without replacing that actor's installed mesh. Even the squad factory's dedicated plasma variant shares the scattergun's broad housing and eight front emitters. It mainly changes length and charge color. First synchronize the visual attachment with the resolved weapon on launch, resume and return to Campaign, including the cached gun and cell references. Then give the PX-4 a deep single mouth and long amber side panel. Reserve the eight-emitter face for CRW-8, the rear tube and open stock for ARC-9, and the narrow rail and dropped heel for BUL-117. Fit both hands to each third-person gun. Check the same actor with all four selections, close up and at typical squad distance. Combat definitions, effects and aim authorization can keep their current behavior.

## Recommended refinement order

Split the work into **two reviewable passes**. Weapon scale, glove shape, fore-end sockets, reload ownership and squad identity all depend on shared landmarks. Alien materials can be judged independently against matched scenes and lighting.

1. **Weapons, hands and squad.** First correct the squad loadout-to-mesh binding so subsequent screenshots show the selected gun. Establish grip scale and camera framing for all four. Fit the supported PX-4 ready pose and ARC-9 removable core. Finish the shared glove contour and third-person gun landmarks against the resulting contact surfaces. Review ready, aim, recoil, switch, withdrawal and seating at 65°, 75° and 85°, then repeat the ROOK selection comparison.
2. **Alien materials.** Tune rosettes first, then bulb families and occasional rock accents. Compare near and middle distance on the same two maps before adjusting canopy values. Keep an inspection-lit detail for shape, and use native lighting for color acceptance.

| Likely edit area in a follow-up | Scope |
|---|---|
| `src/weapon-models.js` · `create`, `transforms`, `grip`, ARC `cellAt` branch | Hand-relative scale, detachable core and fixed seat geometry |
| `chargefront.html` · `FPS_WEAPON_PRESENTATION`, `configureWeaponPresentation`, `buildFpsArm`, `buildFpsArms`, `poseFpsArm`, `updateFpsArms` | Ready/aim framing, glove outline, support and reload contacts |
| `src/fps-reload.js` · `create/update` | Inspect the clear/approach path after the ARC remodel. Existing per-gun withdrawal and grip settings may suffice |
| `chargefront.html` · `makeSoldier`, `SquadMember`, `resetEndlessRun`, `resetCampaignRun`, `poseSquadHands` | Rebind the visual gun and moving cell on loadout changes, simplify weapon-specific third-person shapes and maintain the aim pivot |
| `chargefront.html` · `makeWeirdRock`, `makeInfestedTree`, `ALIEN_BULBS`, `placeAlienBulb`, `buildDecor`, `buildEndlessDecor`; `src/faceted-geometry.js` · `cap`, `pod`, `rosette` | Per-family base colors, facet colors and targeted emissive areas across both modes |
| `tests/cp4l-review.mjs` | Extend visual review to cover selected versus installed squad gun, supported PX-4 ready, and visible ARC-9 clearance |

## Review basis and limits

The six linked plates are the review gallery. New captures use local Edge 158.0.4370.45. The four ready views and their measurements are live game views. ARC-9 timings use paused samples of the production pose. The squad studio uses posed copies of equipped game actors, with an archived Campaign frame for distance context. The native night comparison uses identical camera coordinates per map and the saved CP4-K HTML whose hash matches the original before-run. The specimen gallery labels the one inspection-lit panel. These are desktop samples from one Endless seed and one Campaign mission. They do not establish color on every display, minimum hardware performance, or all possible camera angles.

The original gallery was captured from HTML `21c7f864…`, while this audit used the current `5a8ae151…` working copy. The four supplied concept sheets, archived model and gameplay views, recorded gameplay frame samples, and milestone report informed the comparison. The four concept sheets were the only chat image attachments visible for this audit. No separate issue screenshots were available to match shot for shot. Existing Firefox and gameplay regression results belong to CP4-L. This visual audit did not repeat that suite. [Milestone report](MILESTONE-4.3-CP4-L.md) · Original gallery (original reference: `_playtest/m43/cp4/l-20261128/INDEX.html`) · Recorded gameplay clip (original reference: `_playtest/m43/cp4/l-20261128/gameplay-video-20261129/video/page@7b54a6e2535feb58a7dbf6f03379d77d.webm`)

## Final Git status

Branch `milestone-4.3`, HEAD `314d45a1785bb1501e1199c24a94bb1e95a4cf43`. The 21 previously modified tracked files and 10,406 previously untracked paths retain their original status. The index is empty of staged changes. The tracked working diff has the same before/after fingerprint, `4a9eb0602bc5ef2018de09376e5ef18d924a4cbe`. All audit additions are untracked. No implementation file was edited and no commit was made.

The complete audit delta is this report and six JPEGs in `_playtest/m43/cp4/l-audit-20261129/`: `ready.jpg`, `arc-reload.jpg`, `contact.jpg`, `squad.jpg`, `night.jpg` and `specimens.jpg`. Temporary browser captures and review helpers are confined to the ignored `test-results/` directory.
