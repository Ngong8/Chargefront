# CHARGE FRONT

**First-person tactical shooter.** Land on a purple-spotted alien world, restore an abandoned bio-research facility with your squad, recover its lost clone-DNA vial, and fight to extract before the horde overwhelms you.

> Recover the sample · Restore the relays · Survive the horde.

Built with [LittleJS](https://github.com/KilledByAPixel/LittleJS) + [Three.js](https://github.com/mrdoob/three.js). No build step or game dependencies to install — keep `chargefront.html` and the `src/` folder together and open the HTML file to play.

## Milestone 4.3 CP5 candidate (7 December 2026, owner verification pending)

CP5 is a finishing pass on top of the accepted CP4 build. Report: [MILESTONE-4.3-CP5.md](MILESTONE-4.3-CP5.md); manual guide: [MILESTONE-4.3-CP5-OWNER-VERIFICATION-GUIDE.md](MILESTONE-4.3-CP5-OWNER-VERIFICATION-GUIDE.md). Changes in the candidate:

- **Extraction cinematic (owner amendment).** The camera settles on the transport before anyone boards; eligible survivors then walk in one after another on the near side of the hull; lift-off waits for the last boarder. The emergency-recovery suppression pulse now fires once at the boarding approach, before anyone is aboard; voluntary extraction still has no pulse. Trial length 7.0 s (nobody to recover) to about 10.9 s (three squadmates and the Commander).
- **Squad spacing.** A squadmate no longer sidesteps onto, or through, a teammate, and squadmates walking into each other pass side by side (relay defence crowding).
- **Enemy projectiles** (drone shots, acid) release their GPU geometry when they disappear, so long Endless sessions no longer accumulate it.

The CP4 description below still describes everything else.

## Current build: Milestone 4.3 CP4 (closed 6 December 2026)

**Status.** The owner completed manual playtesting on 6 December 2026 and accepted the CP4-M-R6 build, including every CP4 refinement from CP4-B through CP4-M-R6. The CP4 refinement phase is closed. No further gameplay, visual, audio or balance refinement is authorised, and CP5 has not started. The closure record, regression results, test reconciliation and proposed commit scope are in [MILESTONE-4.3-CP4-CLOSURE.md](MILESTONE-4.3-CP4-CLOSURE.md). Asset provenance gaps are listed in [PRE-RELEASE-LICENSING-CHECKLIST.md](PRE-RELEASE-LICENSING-CHECKLIST.md). Nothing from CP4 is committed or pushed yet.

**What the build does now** (the Gameplay, Controls, Survival Systems and Squadmates sections below describe it in detail; the dated entries after this section are history):

- **Campaign:** four missions (Dead Signal, Power Through, Sample Zero, Break Contact). Fresh Campaign reserves are 4 / 4 / 4 / 3 player cartridges and 3 / 2 / 2 / 2 per operator. Campaign Scrap drops are 15% more likely than before CP4-H.
- **Mission 3:** four idle security drones, two optional restorable security turrets, a 90-second containment defence with the squad holding separate sectors, then a seamless handoff to Mission 4.
- **Endless Horde:** unlocked by completing the Campaign. Three terrain arenas, wave mutators from wave 6, relay upgrades (including up to three Relay Turrets at waves 10 / 18 / 30), DNA banking, extraction after DNA Milestone 50, and a one-time Milestone 50 celebration. Fresh runs start with 6 player cartridges and 3 per squadmate. Endless Scrap drops are 15% less likely than before CP4-H. NANO REGEN heals the Commander and squad at 0.5 HP/s per stack, starting 6 s after the last hit.
- **Weapons:** BUL-117, CRW-8, ARC-9 and PX-4 follow their concept sheets. Shots leave the equipped weapon's muzzle while the crosshair chooses the target. The support hand lies along the underside of each weapon.
- **Squad:** self-defence in every command (12 m, whatever hit them in the last 4 s, and spotted ranged hostiles up to weapon range), cartridge sharing with **T**, revival with **E**, and an adaptive squad Medic Pulse that needs enough injured operators in range and one shared Medkit.
- **Endings:** Campaign epilogue, Endless withdrawal, emergency recovery and ordinary defeat each have their own ending and debrief. Retry, Continue, Restart and Play Again follow the rules in Gameplay below.
- **Controls:** **Enter** skips the intro, **P** pauses, **Esc** releases the mouse and pauses.
- **Audio:** music plays after the first click or key press with no on-screen prompt. Sound effects come from Soundly files, locally generated files and owner-authored files (see Credits). There is no menu ambience.

**Known limitations** (recorded, not blocking):

- Sustained frame pacing on the owner's target GPU is not measured. Automated timings come from software-rendered Edge and Firefox on one machine.
- The first-person glove is still a rigid mitten with a shallow overlap into the weapon shell at the support grip.
- Projectiles cross the crosshair line at the aim point and then follow the muzzle line. A muzzle grazing a wall edge can stop a shot that looks marginally clear.
- Squad self-defence and Medic Pulse use more ammunition and medkits than before. Long-run balance feel has had manual review only.
- Several older automated checks encode wording, numbers or whole-source snapshots from earlier checkpoints and still fail. The closure report classifies each one (62 of 85 Edge suites and 24 of 35 Firefox suites pass; the 20 failing Node suites are source-preservation gates).
- Two findings are open for review: the first walk through the Mission 3 approach creates a few scene objects and links one shader program (a short one-time hitch, not measured), and under relay pressure two squadmates can stand closer than 1 m in some runs. See section 7 of the closure report.
- Some shipped music, font, sound, texture and concept-sheet files have no recorded source or licence. They block a commercial release until resolved.

**Deferred by the owner, not started:**

- Additional menu ambient sound effects. The old menu wind gust was removed on purpose.
- Debug hotkey changes. The Alt, Backquote and F8 hotkeys are still active in every build.
- Browser modifier-key conflicts. The game still ignores Ctrl, Alt and Meta, so some browser shortcuts also trigger game actions.
- Unnecessary cosmetic improvements.

## Implementation history

The dated entries below record what each checkpoint changed when it was made. Where a later checkpoint changed the same behaviour, the section above and the Gameplay, Controls and Survival sections describe the current rule. Known supersessions: the intro skips with **Enter** only since CP4-M-R5 (CP4-H says Space / Enter), and the first-audio-unlock prompt and menu wind gust no longer exist.

### Milestone 4.3 CP4-M-R6 changes

Four placeholder sounds are replaced with sound files (T give cartridge, acid hitting ground or cover, Runner arming beeps, Harvester ambush alarm), and the old menu wind gust at first audio unlock is removed. CP4-M-R6 generated the replacements. After the report, the owner supplied hand-authored files for the T give cartridge (`CartridgeGive_0-2.wav`), Runner and Tunneller arming (`RunnerArm_0-2.wav`, `TunnellerArm_0-1.wav`) and the ESG throw (`GrenadeThrow.wav`), and the game now plays those. The generated acid impact and ambush alarm remain. Details in [MILESTONE-4.3-CP4-M-R6.md](MILESTONE-4.3-CP4-M-R6.md) and the closure report.

### Milestone 4.3 CP4-M-R5 changes

Percentage wording for stat upgrades, NANO REGEN made slow and delayed, **P** pause key and an Enter-only intro skip. Details in [MILESTONE-4.3-CP4-M-R5.md](MILESTONE-4.3-CP4-M-R5.md). The intro cutscene now skips only with **Enter**.

### Milestone 4.3 CP4-M-R4 review

Squadmates now defend themselves in every command, during relay defences and
elsewhere. They return fire on hostiles close to them, on whatever just hit
them, and on ranged hostiles that have spotted the team, as far as their
weapon reaches. They do not chase those targets, and Hold keeps its position.

[Squad self-defence report](MILESTONE-4.3-CP4-M-R4.md) ·
[Playtest clips](_playtest/m43/cp4/m-r4/INDEX.html).

### Milestone 4.3 CP4-M-R3 review

The Commander's support hand now lies along the underside of each weapon with
a straighter wrist. Shots leave the equipped weapon's muzzle while the
crosshair still chooses the target, and a barrel pushed into cover stops the
round there. Squad Medic Pulse adapts to how many operators are injured.

[Handling, firing and balance report](MILESTONE-4.3-CP4-M-R3.md) ·
[Visual review gallery](_playtest/m43/cp4/m-r3/INDEX.html).

### Milestone 4.3 CP4-M-R2 review

First-person wrists and cartridge exchanges have more clearance. Restart
confirms before resetting the current attempt, and equivalent menu actions
share one text style. The Combat HUD keeps the resource counters and moves
the permanent key references to Controls & Guide.

[Refinement and validation](MILESTONE-4.3-CP4-M-R2.md) ·
[Gameplay and UI gallery](_playtest/m43/cp4/m-r2/INDEX.html).

### Milestone 4.3 CP4-M-R1 review

The ARC-9 lightning trace uses a depth-tested opaque inlay with a brightness
pulse. The CRW-8 has a fuller front housing and receiver. The Guide explains
Universal Cartridges as the shared reserve for both magazines, and the
Endless deployment screen shows the six starting cartridges.

[Audit and validation](MILESTONE-4.3-CP4-M-R1.md) ·
[Visual review gallery](_playtest/m43/cp4/m-r1/INDEX.html).

### Milestone 4.3 CP4-M visual review

Endless squadmates carry the weapon selected at deployment. The Commander
supports the PX-4 with both hands and removes the ARC-9 capacitor from a fixed
mount. Alien leaf tips, canopy rims, bulbs and mineral seams have distinct
night colors across Campaign and the three Endless arenas.

[Matched captures and gameplay recordings](_playtest/m43/cp4/m-20261129/INDEX.html) ·
[Implementation and validation](MILESTONE-4.3-CP4-M.md).

### Milestone 4.3 CP4-L visual review

Each player weapon now follows its supplied concept sheet. The gallery pairs
the production mesh with its first-person view and shows the ARC-9 cartridge
exchange, all three squad operators and alien terrain in Campaign and Endless.

[Visual review gallery](_playtest/m43/cp4/l-20261128/INDEX.html) ·
[Implementation and validation](MILESTONE-4.3-CP4-L.md).

### Milestone 4.3 CP4-K review

The M3 containment entrance opens by proximity and closes after the doorway
clears. It stays unlocked through defence and transfer. The separate Drone Bay
approach seals behind the party. ROOK, VEX and KADE take closer staggered
positions behind both turrets.

The parked Endless transport fits its four skids to the selected terrain.
Emergency recovery after reaching the extraction threshold shows
**DNA OBJECTIVE ACHIEVED — COMMANDER LOST**. The recovery still uses the defeat
path for gameplay and progression. This pass also refines alien flora, squad
equipment and handling, and all four first-person weapons.

[Implementation and validation](MILESTONE-4.3-CP4-K.md) ·
[Gameplay gallery and weapon boards](_playtest/m43/cp4/k-20261127/INDEX.html).

### Milestone 4.3 CP4-J review

The M3 containment entrance opens on approach and stays open after the
retrieval console is authorized, including during sample transfer. The separate
bay approach door still seals after the party clears it. The squad spreads
across staggered rear positions and contests Drones deeper inside the room.

Endless starts with a parked transport near the relay. Voluntary extraction
in either mode boards and departs without a pulse. In emergency recovery,
survivors board while nearby enemies advance, then the transport stuns the
hostiles before liftoff. Recovery still counts as a defeat.

[Implementation and validation](MILESTONE-4.3-CP4-J.md) ·
[Gameplay recording gallery](_playtest/m43/cp4/j-20261127/INDEX.html).

### Milestone 4.3 CP4-I review

The M3 containment entrance remains usable through sample defence. The lab
access door seals behind the party after console authorization and once everyone
has cleared the threshold. Both Drone
Bay groups still enter through the containment doorway. ROOK, VEX and KADE
take separate positions behind the turret line and watch that doorway. HOLD
keeps its existing priority.

Campaign and Endless extraction now start with the transport on station.
Survivors board before a battlefield suppression pulse. The transport lifts
and retracts its landing gear, then keeps climbing during the debrief crossfade.
Eligible Commander death still produces an emergency recovery and failed debrief.

[Implementation and validation](MILESTONE-4.3-CP4-I.md) ·
[Gameplay recording gallery](_playtest/m43/cp4/i-20261126/INDEX.html).

### Milestone 4.3 CP4-H review

Campaign Scrap drop chances are 15% higher (the guaranteed boss drop stays guaranteed);
Endless chances are 15% lower, including late-wave and brood drops. Bundle values,
Power Cells, crafting, upgrades and DNA dividends retain their existing rules.
Turrets ease their visible yaw/pitch before firing. Drones use continuous hover,
launch/attack reactions and a short mechanical fall on destruction. Campaign
relay and containment survivors keep fighting after their defence ends.

Successful Campaign extraction plays the DNA recovery epilogue; Endless has its
own withdrawal cinematic. Final Commander death after the DNA extraction threshold
plays emergency recovery while retaining a failed outcome. Other defeats fade into
the existing debrief. The entire HUD stays hidden during endings. **Space / Enter**
skips after the first moment; **Escape** pauses/resumes a cinematic.

[Implementation, measurements and acceptance notes](MILESTONE-4.3-CP4-H.md) ·
[Gameplay recording gallery](_playtest/m43/cp4/h-20261115/INDEX.html).
Changes remain uncommitted for manual review; CP5 is not started.

### Milestone 4.3 debrief review

Campaign debriefs show recorded operation totals across completed chapters and the
final mission attempt, with per-mission main/optional completion. Retry starts the
failed mission fresh while retaining earlier completed-chapter statistics. Older
checkpoints without optional history say **Not recorded**; missing earlier chapter
statistics are explicitly labelled as recorded totals.

Endless uses a matching **Survival Debrief** with final wave reached, waves cleared,
survival time (including intermissions), all-hostile eliminations, crafting and
banked DNA. Play Again keeps the deployment and arena with fresh supplies.
Eliminations are not player-attributed kills. Neither mode claims unsupported
accuracy/damage or personal-best records.

Implementation/audit, reproduction commands, verification and manual-review
handoff: [Milestone 4.3 CP0 / CP0-R](MILESTONE-4.3-CP0-RESULTS.md).

**Endless unlock:** complete the Campaign to unlock new Endless deployments and
Play Again. ENDLESS HORDE stays visible with its requirement while locked.
Campaign results return to Mission Select or the main menu; enter Endless from
the main menu. Earned completion survives reload and starting a new Campaign.
Previously saved valid Endless runs may continue through **Continue Saved Endless
Run** without granting the unlock; a fresh run still requires Campaign completion.

**CP1/CP2 tactical review:** enemies now use staggered height-aware sight,
last-known-position searches, existing-geometry detours and role-specific
engagement with attack wind-ups. Mortar splash respects intervening cover.
Campaign objectives, fixed loadouts and the 90-second Drone defence retain their
accepted configuration. The carried laboratory turret's
activation/range/LOS and actual firing are independently verified.
See [CP1/CP2 implementation and evidence](MILESTONE-4.3-CP1-CP2.md).

**CP2-R corrections:** new Campaign starts use modestly lower reserves and
Campaign-only scrap/power-cell income; Continue preserves stored quantities.
Existing finite locker/cache supplies remain, with the M4 cache kept single-use
through legacy portal recovery. Unseen Endless enemies advance toward the relay,
then engage detected operators, investigate lost contact and resume advancement.
The relay gains no health/damage or failure mechanic. Full Endless economy tuning
remains deferred to CP3.

The [consolidated implementation snapshot](_playtest/m43/implementation-snapshot/README.md)
lists curated text receipts, the portable quick-test baseline, locally retained
evidence and outstanding manual-review qualifications.

**CP3-A terrain review:** the existing Lumen Valley, Impact Crater and Shattered
Ridges arenas now have smooth lowland, impact-basin and crossing-ridge geometry,
with the accepted mossy-earth, mineral/ash and weathered-scree surfaces. The old
occasionally flat crater floor is corrected. Random arena selection and v1 saves
retain the selected profile; scenery and actors are grounded to the rendered mesh.
See [CP3-A implementation and focused checks](MILESTONE-4.3-CP3-A.md)
and the [three representative captures](_playtest/m43/cp3/README.md).

---

## ▶ Play it

```bash
# just open the file in any modern browser
open chargefront.html
```

- No server required — it runs directly from `file://`.
- Add `?preview=1` to the URL for a cinematic flyover of the terrain.

---

## 🎮 Gameplay

Four independently replayable operations share one hostile frontier while using distinct deployment points, routes, objectives, and combat rhythms:

1. **Dead Signal** — land at the old LZ, follow the abandoned facility road, recover the Emergency Maintenance Battery, restore local power, and discover why the clone-DNA sample remains sealed inside the bio-lab. An optional Auxiliary Field Cell can power either tactical sensors or a field-gear locker.
2. **Power Through** — deploy from the facility staging yard, traverse the lowland Alpha yard, elevated Beta ridge, and contaminated Gamma crater, survive distinct enemy responses, and reopen laboratory access. A service-dock Survey Drone provides an optional forward escort and tactical scan without blocking relay progress.
3. **Sample Zero** — breach the reopened laboratory, bypass corrupted containment security, retrieve the DNA sample, and protect its portable containment sync. An optional security-turret restoration provides automated support and local hostile intel.
4. **Break Contact** — continue seamlessly from Sample Zero or deploy from Mission Select with the sample already secured, escape through the east maintenance breach, return to the restoration LZ, defeat The Harvester (and its elite escort) to break the spore lock on the transport, and board it.

Open **CAMPAIGN** for **Start New Game**, **Select Mission**, or **Continue Last Checkpoint**. Mission Select starts with a fresh squad and the selected mission's supplies. Campaign uses BUL-117 and CRW-8 with ROOK, VEX and KADE. **Endless Horde** offers **Continue Saved Run** and **Start New Run** when a saved run exists. Choose two weapons, each operator's ability and squad posture. Commander, ROOK, VEX and KADE can each choose Surge Pulse, Bulwark, Medic Pulse or Target Designator. Slot 1 is equipped at deployment. Press U near the relay between waves for upgrades and hold E at the DNA vial to bank samples.

**Restart Mission** restores the Campaign checkpoint or mission start. **Restart
Run** resets waves, DNA, upgrades and supplies in the same arena with the current
loadout. Both ask for confirmation from the pause menu. Cancel or Escape returns
to the paused attempt. Starting over from a saved Campaign or Endless run also
asks before proceeding. The save is replaced when the new deployment begins.

Endless saves at wave starts and completed-wave intermissions. Leaving during a
wave resumes that wave's saved start, including its resources and chosen mutator;
completed rewards are not replayed. Browser reload preserves valid progress where
storage is available. Game Over clears only the Endless resume record.

Ordinary objective waypoints show **direction and distance**, not a guaranteed
walkable straight line. Mission 1 **Sensors** unlocks a cyan adaptive route out of
the Hall to Relay Alpha in Mission 2. Choosing the **Supply Locker** instead releases
3 Universal Cartridges and 2 ESG-180 grenades as ground items: hold E to collect,
with full/partial inventory handled safely. Completing Mission 2's Survey Drone
retains tactical contact indicators and unlocks a cyan adaptive bypass route to Relay Gamma.
Rewarded guidance replans from the Commander about once every second while moving,
uses the authored safe corridors as preferences, and retires at relay interaction range.

Native lifeforms burrow up from the ground and attack on sight. Automated security drones still patrol the facility. Expect contact.

---

## 🕹 Controls

### Movement & Combat

| Key | Action |
|---|---|
| `W A S D` | Move |
| `MOUSE` | Look around |
| `LMB` | Fire the equipped weapon — the crosshair picks the aim point and the shot leaves the muzzle |
| `RMB` | Aim down sights (zoom) |
| `SHIFT` | Sprint (uses stamina) |
| `SPACE` | Jump |
| `R` | Reload (spends 1 shared cartridge on completion) |
| `E` | Interact — hold to use consoles, power relays, revive squadmates, secure the sample, and board extraction |
| `G` | Throw an **ESG-180** grenade |
| `1 / 2` | Equip Slot 1 / Slot 2 (Campaign: **BUL-117** / **CRW-8**) |
| `Q` | Cycle the two weapons |
| `F` | Use the Commander ability (SURGE PULSE in Campaign; selected ability in Endless) |
| `M` | Cycle sound mode — music / highlights / all sounds |
| `P` | Pause or unpause during gameplay (keeps fullscreen) |
| `ESC` | Release mouse lock and pause during gameplay (browsers also leave fullscreen). Cancel an open confirmation. |

### Squad

| Key | Action |
|---|---|
| `4 / 5 / 6` | Squad command — ASSIST / SPREAD / HOLD |
| `Z / X / Y` | Use ROOK / VEX / KADE squad abilities |
| `K` | Extract from Endless near the relay, between waves, after DNA milestone 50 (150 banked DNA) |
| `T` | Give a cartridge to the eligible squadmate with the lowest reserve (within 5 m and in sight) |
| `T` (aiming) | Give a cartridge to the squadmate under your crosshair (within 5 m and in sight) |
| `H` (aiming) | Use a medkit on the hurt squadmate under your crosshair (within 5 m and in sight) |

### Crafting

| Key | Action |
|---|---|
| `C` | Craft **MEDKIT** — 6 scrap (+60 HP, up to 3 stored) |
| `H` | Use MEDKIT |
| `V` | Craft **UNIVERSAL CARTRIDGE** — 4 scrap (adds 1 to the shared reserve) |
| `B` | Craft **GRENADE** — 1 power cell (+1, up to 5) |

> Scrap drops from downed creatures. Power cells are rare drops from the strongest hostiles. Each equipped weapon keeps its own magazine; both share one reserve of Universal Cartridges. Reload replaces the magazine and spends one cartridge on completion; switching cancels an unfinished reload without spending it. BUL-117 holds 50 rounds / 153 m reach; CRW-8 holds 20 eight-pellet bursts / 60 m reach.

Fresh Campaign player reserves are **4 / 4 / 4 / 3** cartridges in Missions 1–4;
each operator starts with **3 / 2 / 2 / 2**. Magazines remain full. Continue keeps
earned ammunition. Stronger hostiles offer better scrap bundles; ordinary enemy
deaths do not spawn reserve-cartridge objects. Fresh Endless runs and Replay start
with 6 player cartridges and 3 per squadmate; Continue keeps saved ammunition.

The Endless **RELAY TURRET** (up to three) joins the Tier 3 random offer pool at
**waves 10 / 18 / 30**, costing **24 scrap**, **50 scrap + 3 power cells** and
**80 scrap + 5 power cells** respectively. Open the central relay terminal with `U`
nearby between waves; when offered, buy its card with `1`, `2` or `3`. Only three
weighted offers appear per intermission, so this epic upgrade is not guaranteed at
its unlock wave.

Sprint interrupts held fire. Clicking fire while sprinting returns to weapon-ready
movement and retains that shot until the weapon is eligible; release Shift before
sprinting again. **Options** in the main/pause menus includes Fullscreen. Controls
& Guide scrolls inside its panel with its heading and Back button kept accessible.

Endless deployment chooses **two of four**: BUL-117, CRW-8, **ARC-9** (32 rounds,
72 m instant hitscan, chain disruption) and **PX-4** (15 rounds, 110 m, explosive plasma).
Waves 1–5 have no mutators. From wave 6, each wave can roll a mutator or none.

---

## 🛡 Survival Systems

- **Vitals** — aimed squad readouts and Medkit recovery notices show rounded percentages of the relevant current maximum, including Endless upgrades. The Vitals panel uses bars.
- **Shield** — absorbs damage before health. Damage that reaches health is reduced by 40%. Recharge starts after 10 seconds without damage.
- **Health recovery** — critical health starts recovering after 15 seconds without damage.
- **Squad revival** — hold `E` near a downed squadmate. They return with **30% of their current maximum health** and a full shield.
- **Medic Pulse (squad)** — a squadmate (manually or on their own) casts only when enough operators less than **24 m** from them are injured. The Commander and the caster count. Health is compared with each operator's current maximum, including Endless upgrades, and a threshold must be passed, not just reached. The largest group that qualifies decides the heal:

  | Injured operators in range | Each strictly below | Health each of them recovers |
  |---|---|---|
  | Two | 40% | Largest |
  | Three | 50% | Medium |
  | All four | 60% | Smallest |

  Only those injured operators are treated, and they also regain some shield. Healthy operators neither block nor receive the pulse; downed, eliminated and out-of-range operators do not count. A successful pulse spends one shared Medkit and starts the cooldown; a refused one costs nothing. The Vitals panel shows **READY**, **WAIT: INSUFFICIENT INJURIES**, **WAIT: OUT OF RANGE**, **NO MEDKIT** or the cooldown.
- **Medic Pulse (Commander)** — the **20 m** pulse activates as soon as someone in range would benefit, subject to cooldown and Medkit availability.

---

## 🤖 Your Squadmates

You're the **fourth operator** — together with ROOK, VEX and KADE you make up a four-person fireteam. These are the authored Campaign identities; Endless lets every operator choose any supported gun and any of the four abilities:

| Member | Role | Loadout |
|---|---|---|
| **ROOK** | Heavy | Eight-pellet laser, closes toward 13 m; intercepts close threats, quick reaction, Bulwark survivability |
| **VEX** | Medic | Fast 70-round SMG, prefers 22 m. Protects vulnerable allies, evades more often and carries Medic Pulse. |
| **KADE** | Rifleman | Precise long-range rifle, prefers 34 m; prioritizes dangerous targets, longer commitment, Target Designator |

**Mission 3 laboratory (CP4-F-R3):** the facility starts with exactly four idle security drones (two in the research wing, two beside the turret terminal); the old Runner-vs-Drone "internal contact" is gone. The optional *Restore Laboratory Security Turret* console powers **two** turrets (120 HP each, 14 damage per 1.1 s) at the edge of the DNA containment area; hostile drones prefer a visible active turret, and a destroyed turret stays destroyed. During the 90-second defence ROOK, VEX and KADE hold separate sectors between the vial and the entrances/Drone Bays (HOLD still overrides). Squad abilities show brief, restrained effects: Bulwark (green dome + ground ring, faint halo while armoured), Medic Pulse (pink pulse and "+" over healed allies), Target Designator (scan beam + contracting reticle) and Surge (cyan shockwave with arcs).

**Hostile creature models (CP4-G):** every hostile family has a rebuilt low-poly model with attached, animated limbs and a distinct silhouette — spider-tick Skitter, armoured Shielded, lean bounding Runner, drill-headed Tunneler, acid-sac Spitter, tendril-crowned stilt-legged Support, mortar-backed Artillery, membrane-winged Screecher, knuckle-walking Brute, six-legged brood Carrier and a scythe-armed Harvester. Creatures rear back before an attack, lunge on the hit and topple when killed. Each model is merged into one mesh per moving part (≈6–8 draw calls instead of 6–29). Stats, hit radii, AI and attacks are unchanged. See `MILESTONE-4.3-CP4-G.md`.

**Combat refinement (CP4-G-R2 / CP4-F-R6):** Spitter and Screecher projectiles leave their animated mouths; Artillery fires barrel-aligned ballistic explosives. The Harvester replaces its ranged glob with a warned close-range slam and closes distant targets faster. Runner/Tunneler organs swell before detonation, Brutes choose a left or right arm per strike, and hostile ground rings are removed. Squad, hostile and turret attacks require smooth aim alignment. M3 bay launches stop at 85 seconds while the defence continues to 90. [Implementation, audit and live review evidence](MILESTONE-4.3-CP4-G-R2-F-R6.md).

**Hostile attack presentation (CP4-G-R1):** Spitter swells its sac and opens its maw, Artillery braces and recoils along its barrel, Support gathers its crown and pulses only when an ally actually gains health, and every Drone projectile gets a brief discharge and recoil. These visual phases follow the existing attack/heal events; combat timings and R5 balance are unchanged. [Before/after motion evidence and validation](MILESTONE-4.3-CP4-G-R1.md).

**Mission 3 defence refinement (CP4-F-R5):** security Drones fire readable 1–3-shot bursts, with longer recovery keeping sustained damage close to the previous version. Both six-cradle bay groups now launch outside containment, from the decontamination/research approach, and advance through the existing security doorway. Paired waves escalate through live limits of 4/5/6. M4 and Endless retain single-shot Drones. Coordinates, combat measurements, browser checks and review captures: [CP4-F-R5 report](MILESTONE-4.3-CP4-F-R5.md).

Squadmates fight alongside you, obey your formation commands, and carry their own shield/HP/regen. Keep them alive — they're the difference between extraction and a shallow grave on this planet.

**Self-defence (CP4-M-R4):** in Assist, Spread and Hold a squadmate with a clear line of fire answers any hostile within 12 m, anything that hit them in the last 4 s, and any ranged hostile (Spitter, Screecher, Drone, Artillery) that has spotted the team, up to their weapon's range. Other distant creatures still respect the command's engagement distance. These answers never start a chase.

---

## ⚙ Tech Stack

| | |
|---|---|
| **Engine** | [LittleJS](https://github.com/KilledByAPixel/LittleJS) (MIT) by Frank Force — 2D game loop, input, audio |
| **Rendering** | [Three.js](https://github.com/mrdoob/three.js) (MIT) — full 3D world via the LittleJS Three.js plugin |
| **Distribution** | `chargefront.html` and its local facility script; terrain artwork is inlined |

The campaign, AI, squad behavior, crafting, cutscene and audio integration remain in `chargefront.html`. Facility geometry/navigation live in `src/world/facility.js`; canonical weapon definitions, two-slot action/shared-ammo ownership and sanitized Endless configuration live in `src/combat.js`. `src/progression.js` provides pure save validation/backup, durable-state helpers, seeded scenery and centralized reserve/scrap balance. See `MILESTONE-4.1-ENDLESS-HUD.md` for the original architecture, `MILESTONE-4.1-CORRECTIVE-REFINEMENT.md` for combat/animation/HUD corrections, and `MILESTONE-4.1-ADDITIONAL-REFINEMENT.md` for current menus, persistence, mission rewards, navigation and validation.

`src/relay-routing.js` provides player-only adaptive A* guidance; `src/fps-reload.js`
owns continuous cartridge/hand presentation driven by the existing combat clock.
See [MILESTONE-4.1-ROUTE-RELOAD-REFINEMENT.md](MILESTONE-4.1-ROUTE-RELOAD-REFINEMENT.md)
for the route/reload follow-up, validation and visual evidence.

The final 4.1 combat/presentation follow-up is documented in
[MILESTONE-4.1-COMBAT-VFX-ABILITY-REFINEMENT.md](MILESTONE-4.1-COMBAT-VFX-ABILITY-REFINEMENT.md):
three-second/thicker relay guidance, flat ARC magazine display, robust electrical
ribbons/contact timing, 15-shot PX-4 and universal Endless abilities.

The subsequent [route/hitscan correction](MILESTONE-4.1-ROUTE-HITSCAN-CORRECTION.md)
restores one-second A*, independently reconnects guidance from the Commander,
uses a visibly 3–4-pixel ground ribbon, and resolves ARC-9 hits immediately within
72 m. Continuous reloads, PX-4 and universal abilities retain their accepted settings.

---

## 📁 Project Structure

```
Chargefront/
├── chargefront.html       ← game entry point (open this to play)
├── src/                   ← game modules loaded by chargefront.html
│   ├── combat.js, progression.js, results.js          ← weapon and ability state, saves and balance, debrief data
│   ├── squad-formation.js, squad-navigation.js, squad-support.js ← squad positioning, pathing, ammunition and medic support
│   ├── enemy-tactics.js, endless-director.js          ← hostile tactics and the Endless wave director
│   ├── fps-reload.js, weapon-models.js, faceted-geometry.js, presentation-ribbons.js ← first-person weapons and shared geometry
│   ├── hud-objectives.js, relay-routing.js, render-visibility.js ← objective HUD, guidance and visibility culling
│   └── world/             ← facility, Campaign terrain and exterior, Endless terrain, prop placement
├── tests/                 ← Node and Playwright regression suites, helpers and boundary fixtures (see the closure report)
├── convert_wav_16bit.js   ← dev tool: converts 24-bit SFX to 16-bit in place
├── tools/generate-sfx.mjs ← dev tool: generates the original procedural SFX (`--measure` prints loudness)
├── Images/                ← textures, HUD icons and weapon concept sheets
├── Music/                 ← soundtrack (see Credits.txt for attribution)
├── SFX/                   ← sound effects (Soundly, generated and owner-authored files)
│   └── original/          ← original 24-bit Soundly SFX (backups)
├── screenshots/           ← cover art + in-game screenshots
├── _playtest/             ← retained test evidence and receipts
├── MILESTONE-*.md         ← one report per checkpoint; the newest is MILESTONE-4.3-CP4-CLOSURE.md
├── PRE-RELEASE-LICENSING-CHECKLIST.md ← open asset provenance records
└── Credits.txt            ← full asset attribution & licenses
```

---

## 📜 Credits & Licensing

Full attribution lives in [`Credits.txt`](Credits.txt)

- **Engine:** LittleJS (MIT), Three.js (MIT)
- **Music** includes three CC0 tracks by Tsorthan Grove and “Corrupt Data Stream.” Track credits and license records appear in `Credits.txt`.
- **Font and icons** use Glitch Slap by Chequered Ink and Game-icons.net art by sbed and Lorc. [Glitch Slap](https://www.dafont.com/glitch-slap.font)
- **SFX** mix Soundly recordings, effects generated locally with `tools/generate-sfx.mjs`, hand-authored files supplied by the project owner (source line still to be added) and LittleJS/ZzFX synthesis. The Drone, Runner and plasma explosions adapt the Soundly ESG blast with synthesized layers. [SFX provenance audit](MILESTONE-4.3-CP4-F-AUDIT.md). Unresolved music, font, sound, texture and concept-sheet records are tracked in [PRE-RELEASE-LICENSING-CHECKLIST.md](PRE-RELEASE-LICENSING-CHECKLIST.md).

### Endless manual playtest hotkeys

These are developer aids and are active in every build, with no release gate. Changing them is deferred (owner decision, 6 December 2026). The backquote key (teleport to objective) and **F8** (visual lighting debug) are also developer aids. During active Endless gameplay, hold **Alt**:

| Shortcut | Action |
|---|---|
| Alt+1 / 2 / 3 / 4 / 5 / 6 | Start wave 1 / 5 / 10 / 20 / 30 / 50 |
| Alt+D | Toggle DNA milestone 50 (150 banked) / restore prior DNA counts |
| Alt+T | Deploy up to three relay turrets / restore prior turret setup |

Wave jumps clear current hostiles, projectiles and loose pickups, then use the normal wave-start handler. DNA toggling tests extraction eligibility only; it does not grant ladder passives or Scrap dividends. Normal relay proximity and between-wave extraction rules still apply. Turrets use normal valid placement slots. Toggle snapshots reset on a fresh run. These shortcuts change the current run; normal wave/checkpoint saves can persist debug state, so use a disposable playtest run.
