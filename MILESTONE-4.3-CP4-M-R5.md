# Charge Front · Milestone 4.3 CP4-M-R5

Percentage wording on stat cards, a slower NANO REGEN that heals the squad, a dedicated pause key (P) and an Enter-only intro skip, on top of the uncommitted CP4-M-R4 tree. Nothing is committed or pushed, and CP5 is not started. The name CP4-M-R5 is a label chosen for this checkpoint; rename it if you track it differently.

Placeholder sound effects were **not changed**, as requested. A gameplay clip with sound is in `_playtest/m43/cp4/m-r5/clip/Charge-Front-CP4-M-R5-placeholder-sfx.mp4` (61 s, captioned).

## What changed

### 1 · Card text: "Increase xxx by xx%"

All the vague "More ..." cards now state a percentage. No exact numbers are shown.

| Card | Old text | New text |
|---|---|---|
| DENSE MUSCLE | More max health for the fireteam | Increase fireteam max health by 8% |
| ELECTROPLATED | More shield capacity for the fireteam | Increase fireteam max shield by 8% |
| HARDENED PLATING | More max health for the fireteam | Increase fireteam max health by 20% |
| CAPACITOR BANK | More shield capacity for the fireteam | Increase fireteam max shield by 20% |
| CORE OVERRIDE | +2% damage and more max health | Increase damage by 2% and max health by 5% |
| ADRENAL (DNA) | +0.25 move speed | Increase move speed by 5% |
| MOBILITY SERVOS | Move speed +0.3 | Increase move speed by 6% |
| HASTE SERUM | Move speed +0.5 | Increase move speed by 10% |
| NANO REGEN | Continuous health recovery | Slow continuous health recovery at any threshold, 6 s after the last hit |

CORE OVERRIDE's real effect was a flat max health bonus plus +2% damage for the player and the squad. The text now shows both.

### 2 · Percentages are true for every operator (small squad buff, please note)

The old health and shield cards gave flat amounts, so the printed percentage could not be true for all four operators (the Commander has 100 health, ROOK has 130). Each of those cards now adds the stated percentage of the operator's **own base**, rounded to whole points (new helper `boostFireteamVitals`). The Commander gets exactly what he got before. The squad gets a little more or the same:

| Card | Commander | ROOK | VEX | KADE |
|---|---|---|---|---|
| DENSE MUSCLE, max health | +8 (was +8) | +10 (was +8) | +8 (was +8) | +9 (was +8) |
| ELECTROPLATED, max shield | +8 (was +8) | +8 (was +6) | +6 (was +6) | +7 (was +6) |
| HARDENED PLATING, max health | +20 (was +20) | +26 (was +20) | +20 (was +20) | +22 (was +20) |
| CAPACITOR BANK, max shield | +20 (was +20) | +21 (was +15) | +16 (was +15) | +18 (was +15) |
| CORE OVERRIDE, max health | +5 (was +5) | +7 (was +5) | +5 (was +5) | +6 (was +5) |

This is a deliberate, small balance shift. If you prefer the old flat squad numbers, only the helper's base values need to change; the card text would then not be exactly true for the squad.

Move speed percentages are against the base walking speed of 5.2: 0.25 is 4.8% (shown 5%), 0.3 is 5.8% (shown 6%), 0.5 is 9.6% (shown 10%). The effects are unchanged. Speed cards affect **walking** speed only; sprint is a fixed 8.4 and is unchanged.

### 3 · NANO REGEN

- Heals the Commander and all three squadmates at **0.5 HP per second per stack**, at any health level. It was 1 HP/s per stack with no delay.
- Starts only after **6 s without taking damage**. Any new hit restarts the 6 s.
- It stacks with REGENERATIVE CELLS (the "below 60% after 6 s" gene), which is unchanged. Both use the same 6 s timer.
- Downed squadmates are not healed (they are revived, as before).

### 4 · P pauses and unpauses

- P opens the pause menu and P closes it again. It keeps fullscreen, unlike Esc.
- It is ignored during the intro, the death and finish overlays, result and ending screens, a confirmation dialog, the Guide and Options panels, and text fields.
- It works while a pause-menu button has focus (the menu stops key events from bubbling, so the handler listens in the capture phase; a first version missed this and the test caught it).
- The Guide lists the P key. The pause button reads `RESUME (P)`.
- Esc still pauses by releasing mouse lock, and the browser still exits fullscreen on Esc. That is browser behaviour and cannot be blocked by the page.

### 5 · Intro skip is Enter only

Only Enter skips the intro cutscene. Clicks and every other key are ignored (Space, Shift, W, F, E, 1, Esc, Tab, P, F8, Ctrl+Enter, a mouse click). The on-screen hint reads `PRESS ENTER TO SKIP`.

## Placeholder SFX

No sound was changed. The clip plays each trigger in a real Campaign Mission 4 session:

| Trigger | Sound | What the capture shows |
|---|---|---|
| T give cartridge | `sfx.command` synth blip | Audible, three presses |
| Spitter acid hits ground or cover | `sfx.impact` synth thump at 30% volume | Audible but very quiet |
| Runner arming | `sfx.runnerArm` rising beeps, then the real explosion file | Audible |
| Harvester ambush start | the same `sfx.command` blip at 90%, then the roar | Audible |
| Menu ambient wind | `sfx.wind` loop | **Not audible** in this capture; not shown |

The audio is the game's real output, tapped from its audio contexts. The squadmates are standing in front of the commander but are mostly out of frame, and the HUD is not captured.

## Tests

New: `tests/cp4mr5-changes.mjs` (Edge and Firefox) and `tests/helpers/cp4mr5-scene.js`. It checks:

- the exact card strings after a reload;
- the measured growth of every operator against the printed percentage (within 0.5 points);
- core damage +2%;
- the speed percentages;
- the NANO REGEN timeline (no healing inside 6 s, 0.5 HP/s per stack afterwards, healing stops after another hit);
- the intro ignoring all other input and Enter skipping it;
- P pausing, resuming, keeping fullscreen, and respecting the confirmation dialog, including after Cancel.

| Result | Suites |
|---|---|
| Pass, browser (Edge) | `cp4mr5-changes`, `cp4mr2-ui`, `cp4mr4-defense`, `cp4fr5-defence`, `squad-formation-browser`, `runtime-stability`, `cp4fr1-state`, `cp4er1-browser`, `cp4fr3-state`, `campaign-economy`, `sprint-recovery`, `screecher-wings`, `cp4mr3-medic --no-media` |
| Pass, browser (Firefox) | `cp4mr5-changes` |
| Pass, Node | `combat-state`, `progression-state`, `results-state`, `squad-navigation-state`, `squad-formation-state`, `squad-support-state`, `endless-director-state`, `endless-replayability-state`, `cp4er3r-economy`, `cp4h-economy`, `cp4h-ending-state`, `endless-debug-hotkeys`, `campaign-terrain-state`, `cp3ea4-state`, `cp4er1-state`, `cp4er3-esg-state`, `enemy-tactics-state`, `environment-placement-state`, `objective-hud-state`, `relay-routing-state`, `squad-navigation-correction-state`, `squad-support-checks`, `squad-formation-checks` |
| Fail, same first assertion on the CP4-M-R3 comparison copy | `additional-refinement` (cartridge count after Endless restart, 6 against 8), `hud-navigation` (`[F] SURGE READY` label), `corrective-refinement` (squad ammunition labels), `hud-refinement` (`MEDKITS` label), `objective-hud-flow` (objective row text) |
| Fail, inherited | `endless-terrain-state` ("Preserve accepted function buildEndlessRelay"), as recorded in earlier reports |

Test files changed for this checkpoint:

- `tests/endless-director-state.mjs`: the pinned upgrade-text normaliser knows the reviewed new wording and the two reviewed vitals apply bodies.
- `tests/helpers/endless-economy-model.mjs`: loads the new vitals helper into the economy model. Two Node suites failed without it and pass with it.
- About twenty browser tests and `tests/helpers/cp4d-session.mjs`: they skipped the intro with Space; they now press Enter. Space presses for the death screen, result replay and ending were left alone.

`cp4mr4-defense` (the squad self-defence suite) is slow: it passed in a separate run with a longer time limit (67 checks, no failures).

## Disclosures

- The checkpoint name is mine.
- Squad max health and shield upgrades now scale with each squadmate's own base (a small buff, table above). The Commander is unchanged.
- Speed percentages are rounded and apply to walking only.
- P may fail to re-lock the mouse pointer in some browsers after unpausing, exactly like the Resume button; click the game to re-lock.
- The menu wind could not be demonstrated in the clip.
- Everything is uncommitted and unpushed.
