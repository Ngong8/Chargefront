# Charge Front · Milestone 4.3 CP4-M-R1

## ARC-9 lightning window

The supplied screenshot shows a readable rear capacitor and an incomplete-looking trace in the forward window. I reproduced the reported input order in the CP4-M build with each of the other three weapons. With native fire and slot inputs, the window returned with energy at 1.0, a visible mesh and material independent of the other weapon. The trace was conspicuous at some pulse phases and faint at the trough. The exact intermittent disappearance from the manual report did not recur in these controlled runs.

The incoming front window used two separate transparent extrusions with depth writes enabled. The bolt geometry oscillated through a narrow framed area and coupled animation to opacity. That arrangement let ordinary camera and pulse changes reduce contrast and exposed the effect to depth and transparent sorting. Ray probes cleared the opaque receiver in the sampled ready views, so those samples do not show receiver occlusion. The incoming checks found no evidence of another weapon changing the ARC-9 material or leaving its reload energy in the wrong state.

The forward light now uses explicitly separated planar lens and bolt surfaces, with a trace on each side of the receiver. Both use opaque depth-tested material. The trace stays in place and pulses through RGB intensity. The same equipped update handles its restored ready brightness and reload power-down, including after cancellation. The rear capacitor remains with its existing cartridge attachment, fixed stops, seat and reload clock. The ray fixture sampled all 26 near-side trace triangles at ready, ADS and after repeated switches. Incoming captures (original reference: `_playtest/m43/cp4/m-r1/before-full/report.json`)

## Depth conflict audit

The geometry audit intersected different-color triangles on coincident lateral planes in each authored assembly. It identified 12 pairs across the incoming first-person models and seven across their simplified squad variants. The candidate samples returned zero of those pairs. The audit tests lateral coplanarity directly. Recessed muzzles, sights, bevels, markings, and moving poses were also reviewed separately through captures and live recordings. Geometry receipt (original reference: `_playtest/m43/cp4/m-r1/geometry-audit.json`)

| Area | Confirmed or inspected surface | Correction |
|---|---|---|
| Shared grips | Grip inset and parent bevel ended at the same lateral plane on all four beveled viewmodels | Give the pad and bar details distinct depths on the grip. The grip assembly and hand target keep their dimensions. |
| BUL-117 | Cyan side strip shared depth with the lower receiver | Move the strip and stock accent onto intentional outer planes. Keep the muzzle insert inside the bore with clearance from the trim. |
| CRW-8 | The low cell’s two filament strips coincided with its cyan sleeve in both model variants | Move the strips just outside the sleeve. Separate the eight emitter cores from their collars with radial and axial clearance. |
| ARC-9 | The rear filament shared depth with the capacitor bands. Three grip marks also coincided with the field version’s gripping pad. Front lens and trace had unnecessary transparent cap and side faces. | Separate the filament and grip marks, and use planar front inlays with explicit depth separation. |
| PX-4 | Three amber muzzle accent surfaces overlapped the cartridge mount plane | Relocate the bore accent depths. Give the long plasma chamber strips distinct planes through the retention bands. |
| Stencils, sights and rails | Actual armor and detail planes were checked where the attachments meet. Thin rail and lens overlays were sensitive to local bevel depth. | Place the stencil on the authored face as a depth-tested alpha mask. Seat the sight lenses and rail details at local offsets. Geometry still renders with normal model depth testing and the existing batching. |

## CRW-8 proportions

The forward housing is about 11% wider in sheet space, the two receiver plates about 7–9% wider, and the front collar about 10% wider at its maximum station. The complete weapon envelope changes from **.972 × .161 × .404** to **.972 × .177 × .404** game units, length × width × height. The casing is thicker around the front and upper receiver. Overall height remains governed by the unchanged rear grip. The support socket sits slightly farther out and lower against the new front housing. The horizontal cell, reload target and eight emitters retain their placement. The same updates flow into the squad model. Matched model and first-person views (original reference: `_playtest/m43/cp4/m-r1/INDEX.html`)

## UI and HUD terminology audit

**Universal Cartridge** remains the item name because it explains that any equipped weapon can draw from one reserve, even though the model shows weapon-specific cells. **Cartridge** is the short combat and pickup term. **Magazine** means the rounds currently loaded and the weapon’s capacity. “Energy Cartridge” identifies the setting but does less to explain why the two equipped weapons share the same resource. Renaming the reserve, weapon cells or save identifiers would add ambiguity. “Give cartridge” remains the short contextual action. The Guide now distinguishes the aimed transfer from the lowest-reserve fallback.

| Screen or location | Incoming wording or layout | Problem | Final wording or decision | Status |
|---|---|---|---|---|
| Main menu, browser quit fallback | Keep this tab as a trophy | Obscures how to quit after the browser denies the close request | “Close this browser tab to quit Charge Front.” | Implemented |
| Campaign and Mission Select | Start New Game, Select Mission, Continue Last Checkpoint | Labels correspond to distinct save and mission entry points | Retain the labels and authored mission identities | Retained |
| Endless resume menu | Continue Last Saved Wave | A saved intermission can also resume | “Continue Saved Run” | Implemented |
| Sound selection, options | Play Sound Setting, Start Now, Sound Effects | Awkward heading and unclear button purpose | “Mission Audio”, “Deploy”, “Sound effects volume” | Implemented |
| Endless deployment | Full magazines + 8 universal cartridges | A fresh run grants six | Show six from the same starting value used by deployment. Explain operator loadouts and the effect of Restart. | Implemented |
| Endless weapon selector | Close / mid pressure, chain disruption | Descriptions conceal how shots behave | “Close-range spread”, “chain lightning” | Implemented |
| Combat HUD | Empty, Readying, [V] Ammo | Ambiguous magazine state and reserve crafting | “Mag empty”, “Switching”, “[V] Cartridge” | Implemented |
| Combat HUD / relay header | Cells or Cell | Competes with the Auxiliary Field Cell and weapon-cell vocabulary | “Power Cells” | Implemented |
| Vitals | RES, DOWN, OUT, RELOAD, AFAR, Surge | Abbreviations obscure the squad status and Commander ability | “Reserve”, “Downed”, “Out of ammo”, “Reloading”, “Distant”, “Surge Pulse” | Implemented |
| Aimed squad prompt | Down | “Downed” clarifies that the operator can be revived | “Downed” | Implemented |
| Armour / health icons | Health, shields and stamina represented by distinct icons | They correspond to three existing resources. Extra labels would crowd the panel. | Keep the icons; explain recovery and shield values in the Guide | Retained |
| Guide and README transfer controls | Give to the neediest squadmate, aim within 5 m | Omits range and line of sight for fallback and fails to define “neediest” | Give to the eligible squadmate with the lowest reserve within 5 m and in sight; aimed aid names the valid crosshair target | Implemented |
| Guide, crafting and combat | Universal Cartridge, one magazine replacement | Blurs the distinction between the carried reserve and the loaded magazine | Universal Cartridge adds one reserve unit. Reload consumes it on completion. Switching cancels an unfinished reload and keeps it. | Implemented |
| Crafting toast | Crafted Universal Cartridge — +1 magazine replacement | Crafting adds reserve without filling an equipped magazine | “Crafted Universal Cartridge — +1 reserve” | Implemented |
| Guide supplies | Fixed costs/carrying limits without upgrade caveat; creatures described as “downed” | Endless upgrades can alter the limits and prices; “downed” is a revivable squad state | Explain upgrades and use “defeated hostiles” for loot | Implemented |
| Supply Locker | Reserve Cartridges, Electric Grenades, collected wording tied to internal kind names | Inconsistent names and inflection | Universal Cartridges, ESG-180 Grenades, and singular/plural amounts | Implemented |
| Pickup toasts | + Scrap xN, + Power Cell (rare), + Grenades x2 | Uneven notation and an overstated grenade amount at capacity | “+N Scrap”, “+1 Power Cell”, actual granted grenades or “Grenade storage full” | Implemented |
| Guide weaponry | Collision-authorized chain disruption; Electricshock grenades, homing | Implementation jargon and awkward wording | Explain instant ARC-9 hits and nearby arcs; explain homing ESG-180 grenades and stun/slow behavior | Implemented |
| Guide shield / health | Campaign shield 80; regenerates to full after 10 s; HP regen | Wrong capacity and implies instant full refill after the delay | Commander starts at 56 in Campaign and 100 in Endless; recharge starts after 10 s; “Health recovery” | Implemented |
| Guide abilities | Medic Pulse consumes one medkit | Suggests rejected presses can spend supplies | “A successful Medic Pulse spends 1 shared medkit” | Implemented |
| Guide mutators | Randomly receives … NONE; pay their existing survival reward | Awkward and assumes an active effect every eligible wave | Each Wave 6+ can roll a mutator or none. Active mutators end at wave clear and grant a survival reward. | Implemented |
| Relay upgrade terminal | All Upgrades Maxed | An empty offer list can occur before all upgrades are owned | “No eligible upgrades” | Implemented |
| Targeting Uplink, DNA Sync, Auto-Craft Matrix | dmg, scrap/cell, ammo 2 scrap | Abbreviations obscure affected resources and the crafted item | Spell out damage, DNA milestone rewards, Scrap, Power Cells and Cartridge | Implemented |
| Relay turret cards | Deploy Turret, next offer at a wave | Upgrade wave gates are separate from extraction eligibility | Keep the wave/count/price vocabulary and authored turret mechanics | Retained |
| DNA vial waypoint and progress | DNA Vial, Banked, Carrying, Next M | Unclear action and ambiguous progression shorthand | “Bank DNA”; “Banked DNA”, “Carried DNA” and “Next Milestone” | Implemented |
| Extraction HUD and Guide | Extraction Available — [K] at the relay | Eligibility can be earned during an active wave, when K cannot extract | Wait for wave completion, then press K near the relay. Guide states 8 m and DNA Milestone 50 / 150 banked DNA. | Implemented |
| Wave-clear toast and transfer confirmation | Rest, upgrade, go again; Gave 1 cartridge | Both identify established actions; copy variants added little clarity | Retain accepted short copy | Retained |
| Campaign objectives and waypoint text | Restore Security Turret; sealing entrances; dropship ready | A console restores two turrets; containment and bay access have distinct door states; device name varies | “Restore Lab Security Turrets”, “Securing Bay Access”, “Transport Ready” | Implemented |
| Campaign briefing and credits | Broadcasting sample; local obstruction; vial-pendrive | Misidentifies the transmitter and confuses sample/object identity | The cradle transmits; the squad overrides containment security; the item is the clone-DNA sample | Implemented |
| Pause | Restart Mission during Endless | Wrong mode noun | “Restart Run” in Endless, “Restart Mission” in Campaign | Implemented |
| Campaign Results / Endless Survival Debrief | Hostile eliminations, mission/operation totals, DNA banked | Distinguish operation history, all hostile eliminations and banked DNA. The current labels already do so. | Retain stat labels and Retry / Play Again behavior | Retained |
| Ending cinematics and debrief | Extraction Secured, Game Over — Commander Down, DNA Objective Achieved — Commander Lost | Distinct authored outcomes. Emergency recovery still follows defeat progression. | Retain the accepted ending phrases, classification and rewards | Retained |
| Waypoints and narrow HUD | World labels could cover Combat, Vitals or the minimap; two side-by-side left panels covered the crosshair at 960 × 540 | Important information overlaps | Measure labels and place them clear of existing panels. Stack vertically with tighter Vitals spacing at narrow landscape sizes. | Implemented |
| Larger naming projects | Bio-lab / laboratory, Dropship / transport in character dialogue, squad command names | Character voice and major naming are outside this copy pass | Keep authored names and dialogue except the targeted briefing clarifications above | Deferred |

## Regression audit, benchmark and manual acceptance

| Check | Result |
|---|---|
| Native ARC-9 input matrix | Edge and Firefox passed 44 checks each, including both slot orders against BUL-117, CRW-8 and PX-4. The matrix exercised fire and recoil recovery, repeated switches, ADS, reload cancellation, reload completion, and sprint return. Both browsers exercised Retry and Continue with the ARC-9 and PX-4 pairing. Ready samples used 65°, 75° and 85° base FOV across the three pairings. |
| Fire, reload, and hand contact | The Edge CP4-L handling fixture passed all 25 checks, including all four Commander weapons, cartridge and glove alignment, near-plane checks, and a squad engagement. At 75° the CRW-8 ready frame measured 22.1% × 37.5% of the viewport, versus 21.9% × 37.3% on entry. |
| Hitscan and effects | The existing ARC presentation regression passed its hitscan, chain, reload power-down, cancellation and resource-allocation checks. The first loopback run tripped its strict console gate on browser resource requests. Adding an inline favicon to the fixture reproduced the file-launch behavior and passed without changing the console assertion. |
| Squad binding | Firefox verified actual installed geometry, cartridge and muzzle references for all twelve operator/weapon combinations. Live squad fire and reload passed each pairing. |
| Wording and layout | Edge and Firefox each passed 15 checks, including the Guide, all four Campaign objective states, Endless deployment, the relay and measured waypoint layout at 1280 × 720, 1366 × 768, 1920 × 1080 and 960 × 540. Both exercised Campaign failure and Endless emergency recovery. |
| Progression and combat guards | Eight Node suites passed. The CP3-B director check retains its exact economy comparison with three narrowly enumerated copy changes. The older CP4-E-R3-R exact-snapshot gate rejected both incoming and revised sources at its historical turret-wave boundary. The existing Edge debrief and Continue regression passed. |
| Alien props | The faceted geometry and the alien materials match the incoming implementation. The render fixture retained the same seeded Campaign placement fingerprint and Endless scene setup. |
| Gallery | Checked 35 images and all local links. Edge and Firefox played all five 1280 × 720 clips, cycled the weapon selector, and passed the gallery layout check at 390 px. The gameplay recordings are silent. |

Edge weapons (original reference: `_playtest/m43/cp4/m-r1/weapons-edge/report.json`) · Firefox weapons (original reference: `_playtest/m43/cp4/m-r1/weapons-firefox/report.json`) · Edge UI (original reference: `_playtest/m43/cp4/m-r1/ui-final-edge/report.json`) · Firefox UI (original reference: `_playtest/m43/cp4/m-r1/ui-final-firefox/report.json`) · Handling and contact (original reference: `_playtest/m43/cp4/m-r1/handling/report.json`) · Debrief and Continue (original reference: `_playtest/m43/cp4/m-r1/results/report.json`) · Squad binding and combat (original reference: `_playtest/m43/cp4/m-r1/squad-final/report.json`) · ARC compatibility (original reference: `_playtest/m43/cp4/m-r1/arc-final/report.json`) · Node results (original reference: `_playtest/m43/cp4/m-r1/node.json`) · Gallery QA (original reference: `_playtest/m43/cp4/m-r1/gallery-check.json`)

### Matched Edge render benchmark
Both builds ran back to back at 1280 × 720 with the same Shattered Ridges seed, camera, three operators and sixteen hostiles at setup. Each window ran 4.2 seconds. Timings are milliseconds, CP4-M → CP4-M-R1.
| Window | Draw calls | Triangles | CPU submission median / p95 | Frame interval median / p95 |
|---|---:|---:|---:|---:|
| Fixed 1 | 344 → 344 | 280,230 → 280,158 | 14.3 / 17.7 → 12.9 / 16.8 | 29.9 / 55.2 → 18.7 / 40.4 |
| Fixed 2 | 344 → 344 | 280,230 → 280,158 | 13.9 / 18.8 → 13.2 / 16.9 | 17.9 / 38.2 → 16.8 / 22.1 |
| Fixed 3 | 344 → 344 | 280,230 → 280,158 | 11.5 / 14.1 → 13.6 / 16.8 | 16.6 / 21.0 → 16.9 / 25.1 |
| Active combat | 360 → 375 | 273,360 → 274,076 | 10.9 / 15.6 → 12.0 / 16.9 | 21.0 / 32.7 → 23.0 / 40.0 |

Fixed submissions held at 344 draws and shed 72 triangles. CPU and frame intervals varied by window. The active candidate submitted 15 more draws and measured a slower median and p95 frame interval. The live scene evolves during capture, and the result leaves sustained performance open on target hardware. The ARC-9 window uses four opaque single-pass surfaces in place of two double-sided transparent surfaces with two passes each. The standard benchmark starts with a Commander rifle and evaluates the integrated scene. There are no additional weapon lights or post effects. CP4-M trace (original reference: `_playtest/m43/cp4/m-r1/paired-before/report.json`) · CP4-M-R1 trace (original reference: `_playtest/m43/cp4/m-r1/paired-after/report.json`)

The controlled tests identified contrast and depth issues plus factual UI discrepancies. Scattergun bulk is a visual preference. The precise intermittent hardware symptom from the attached screenshot, fast mouse flicks at other FOVs, and extended frame pacing on the target GPU remain manual review items. The ARC-9 seat and gloves still use the CP4-M simplified hand geometry. Extreme aspect ratios and the full range of dynamic Campaign/Endless states were not exhausted. The longer DNA strain list at late milestones is a separate layout limitation.

## Files and working tree

The local branch is `milestone-4.3` at `314d45a1785bb1501e1199c24a94bb1e95a4cf43`. The index has no staged changes. All 10,672 incoming status entries appear in the final inventory of 10,805 entries. Production edits are in `chargefront.html` and `src/weapon-models.js`. The README, test changes and gallery assets are listed in the exact path inventory. The refinement remains uncommitted and unpushed.

Incoming source fingerprints (original reference: `_playtest/m43/cp4/m-r1/incoming-sha256.json`) · Incoming Git status (original reference: `_playtest/m43/cp4/m-r1/incoming-status.txt`) · Final source fingerprints (original reference: `_playtest/m43/cp4/m-r1/final-sha256.json`) · Exact changed paths (original reference: `_playtest/m43/cp4/m-r1/changed-files.txt`) · Final Git status (original reference: `_playtest/m43/cp4/m-r1/final-status.txt`)
