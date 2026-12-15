# Charge Front · Milestone 4.3 CP5 — Unified Manual Owner Verification Guide (G4)

This is the single consolidated manual pass for CP5 (planning §13, OMV-01 to OMV-08). Automated results are in `MILESTONE-4.3-CP5.md`. Record each check as **PASS / FAIL / NOT TESTED / ACCEPTED LIMITATION**. Write feedback down and send it in one batch at the end; fixes are then made in one consolidated round.

**Candidate under test:** `chargefront.html` SHA-256 `afc4fc49ab79cceb478ed97350591d402c65c2204878a6977cc5d5955bdfb13b` (branch `milestone-4.3`, HEAD `4e7fe18` + uncommitted CP5 changes; `src/` unchanged). Check it in PowerShell with `Get-FileHash chargefront.html` from the project folder before you start. If the hash differs, the build changed after this guide was written.

## 0. Set-up (do this once)

1. **Keep your real saves safe.** Every session below runs in a private window: **Edge → New InPrivate window** (Ctrl+Shift+N) or **Firefox → New private window** (Ctrl+Shift+P). Private windows have their own storage and discard it on close, so your normal-profile Campaign and Endless saves are never read or overwritten. Do not use your everyday window for the debug checks.
2. **Open the game.** In the private window press Ctrl+O and open `C:\Game projects\GenAI projects\Chargefront\chargefront.html` (or drag the file onto the window). The page loads Three.js and LittleJS from unpkg / jsDelivr, so stay online.
3. **Note your setup** at the top of your notes: browser and version (Edge `edge://version`, Firefox `about:support`), window size, power mode (plugged in / balanced), graphics settings in the game menu.
4. **Fresh state.** A new private window starts with no saves: Campaign shows only *Start New Game* / *Select Mission*; Endless is locked until the Campaign is completed in that window, or use the Endless fixture in §OMV-04.
5. **Developer hotkeys (Endless only, hold Alt):** Alt+1…6 start wave 1 / 5 / 10 / 20 / 30 / 50; Alt+D toggles DNA milestone 50 (eligibility only); Alt+T deploys up to three relay turrets. These are test aids. Anything you see after using them is not natural progression. **Backquote** teleports the squad to the objective and **F8** toggles debug lighting, so avoid pressing them by accident.

Suggested order (overlapping checks, about 3–4 hours in total): **Session A** (Edge): OMV-01 + 02 + 05 + 07 normal + 08. **Session B** (Edge): OMV-03 + 04 + 07 emergency + 06. **Session C** (Firefox): a shorter repeat of OMV-07 and OMV-08, plus anything that felt wrong in Edge.

---

## OMV-01 · Full natural Campaign M1 → M4 (Session A, Edge)

Start New Game and play all four missions without hotkeys.

| # | Check | Expected | Result |
|---|---|---|---|
| 1.1 | Mission flow | Dead Signal → Power Through → Sample Zero → Break Contact continue without an intermediate results screen or reload | |
| 1.2 | Carry-over | Cartridges, Scrap, squad health / downed state and world changes carry from mission to mission; nothing resets to fresh reserves on a continuous transition | |
| 1.3 | M4 gate | The transport cannot be boarded before the Harvester and the spore lock are dealt with | |
| 1.4 | Normal extraction | Boarding plays the new longer cinematic (see OMV-07). **No suppression pulse ring and no "TRANSPORT SUPPRESSION PULSE" text** on a normal extraction | |
| 1.5 | Result and unlock | Debrief shows CAMPAIGN COMPLETE; back at the menu, Endless Horde is unlocked | |

## OMV-02 · Critical Campaign moments (Session A, Edge)

Use Mission Select in the same private window (Mission Select never overwrites the normal checkpoint).

| # | Check | Expected | Result |
|---|---|---|---|
| 2.1 | M2 relay defence | During each relay defence the three squadmates spread to separate sectors around the relay instead of bunching; they keep shooting and do not stand inside each other, including when they sidestep enemy fire (CP5 fix) | |
| 2.2 | M3 entry (Mission Select) | No drones fall from the sky on entry; the four idle drones and the two security turrets are where CP4 left them | |
| 2.3 | M3 doors | The Drone Bay approach door seals behind you only after the override, once everyone is through; the containment doorway stays open through the defence | |
| 2.4 | M3 defence | 90-second stabilization; drone bays launch from outside containment; no new launches in the last ~5 s, while drones already out keep fighting | |
| 2.5 | Turret loss | Let one turret be destroyed (or both): the defence still completes, no softlock | |
| 2.6 | Squad at M3 | Squad stands behind the turret line facing the ingress and actually engages | |
| 2.7 | M3 → M4 | Seamless handoff once; note any hitch length at the handoff | |
| 2.8 | Harvester | Close-range area attack with a readable wind-up; roar plays; no ranged spit | |

## OMV-03 · Natural Endless from wave 1 (Session B, Edge)

Endless → Start New Run, any arena, no hotkeys. Play at least to wave 8–10 or until you decide to stop.

| # | Check | Expected | Result |
|---|---|---|---|
| 3.1 | Starting supply | 6 Commander cartridges, 3 for each squadmate | |
| 3.2 | Pressure | Waves escalate; mutators appear from wave 6 and are shown on the HUD | |
| 3.3 | Squad | Squad survives sensibly, runs out of ammo only through real use; T gives a cartridge only within 5 m and in sight | |
| 3.4 | Economy | Scrap feels limited but workable; upgrade costs and effects match their cards | |
| 3.5 | DNA | Banking at the vial raises the DNA milestone (3 banked = 1 milestone point) | |

## OMV-04 · Advanced Endless with test aids (Session B, Edge)

In the same run, use the Alt hotkeys. These results are **not** natural progression.

| # | Check | Expected | Result |
|---|---|---|---|
| 4.1 | Wave 10 / 18 / 30 | Alt+3 (wave 10), then play to an intermission: the Relay Turret offer appears at 24 Scrap; at wave 18 it costs 50 Scrap + 3 Cells; at wave 30 80 Scrap + 5 Cells; never more than three | |
| 4.2 | Arenas | Over Sessions B and C, start runs in Lumen Valley, Impact Crater and Shattered Ridges at least once each; the transport is parked on the ground in each | |
| 4.3 | Eligibility | Before milestone 50, K at the relay says EXTRACTION LOCKED. Alt+D → between waves at the relay, K starts the withdrawal | |
| 4.4 | Continue after goal | With milestone 50 you can keep fighting further waves instead of extracting | |

## OMV-05 · Weapons, interaction, squad, HUD (during Sessions A and B)

| # | Check | Expected | Result |
|---|---|---|---|
| 5.1 | Four weapons | BUL-117, CRW-8, ARC-9, PX-4 fire, reload (cartridge spent on completion), switching cancels an unfinished reload without spending | |
| 5.2 | Cartridge give | T near a squadmate: one cartridge moves, Give Cartridge cue plays; out of range: refusal tone, nothing spent | |
| 5.3 | Grenade | Throw cue on the actual throw only; empty: refusal tone, no throw cue | |
| 5.4 | Arming cue | Runner / Tunneller arming cue once when the fuse starts, with the glow | |
| 5.5 | Deferred sounds | Shield hits and ground pickups still use the **old** sounds (new Shield Hit / Ground Pickup files deliberately not adopted) | |
| 5.6 | Revive and death | E revives a downed squadmate (30 % health, full shield); losing all squadmates does not end the game while you live | |
| 5.7 | Commands and HUD | 4/5/6 Assist/Spread/Hold shown correctly; health, shield, magazine, reserve, reload and squad states readable | |
| 5.8 | Rate the candidate cues | Quality of the Arming, Give Cartridge and Throw sounds (these are your hand-authored files; their source line is still a TODO in Credits) | |

## OMV-06 · Saves and sessions (private window only)

| # | Check | Expected | Result |
|---|---|---|---|
| 6.1 | Checkpoint vs Mission Select | Play part of M2 from Start New Game, quit to menu, play M3 from Mission Select, quit: *Continue Last Checkpoint* still returns to your M2 progress | |
| 6.2 | Continue | Continue restores the saved mission state, not the Mission Select default | |
| 6.3 | Retry | After a Campaign failure, Retry restarts the mission; completed earlier chapter stats remain on the debrief | |
| 6.4 | Endless resume | Quit during a wave, Continue Saved Run: the run restarts at that wave's start; gains made after it are not kept | |
| 6.5 | Play Again | After an Endless result, Play Again keeps the arena but starts wave 1 with fresh supplies | |
| 6.6 | Settings | Change volume and sensitivity, reload the page: settings persist | |

## OMV-07 · Extraction cinematics and audio/visual quality (owner amendment)

Trial timing (owner decides the final value): with three survivors and the Commander about 10.9 s; three survivors after an emergency about 10.4 s; one survivor about 9.4 s; nobody to recover about 7.0 s.

| # | Check | Expected | Result |
|---|---|---|---|
| 7.1 | Camera before boarding | The camera reaches the transport shot **before** anyone starts walking to it; squadmates are clearly outside when the shot settles | |
| 7.2 | Boarding | Each eligible survivor walks in on the near side of the hull, one after another, and disappears into the stern hatch; the Commander boards last on a normal extraction | |
| 7.3 | Emergency pulse | Endless emergency recovery (let the Commander die after Alt+D): the pulse ring and "TRANSPORT SUPPRESSION PULSE" appear **once**, right after the shot settles and **before anyone is aboard**; nearby hostiles freeze | |
| 7.4 | Normal = no pulse | Campaign and Endless voluntary extraction: no pulse at all | |
| 7.5 | Downed excluded | Downed squadmates do not board; with nobody eligible the text reads "No life signs. Recovery aborted." and the transport leaves without boarders | |
| 7.6 | Lift-off | Lift-off only after the last boarder; landing gear retracts during the climb; the ship keeps climbing while the debrief fades in | |
| 7.7 | Skip / pause | Space or Enter skips after a moment; Esc pauses and resumes the cinematic; the HUD stays hidden until the debrief | |
| 7.8 | Audio | Pulse sound aligned with the ring; engine sound continues through the takeoff; no crackle or cut-off you would not accept | |
| 7.9 | Your judgement | Is the overall length right? Too long / right / too short, and where | |

## OMV-08 · Your laptop, Edge and Firefox (Sessions A and C)

Hardware evidence cannot be produced automatically (the agent only had software-rendered headless browsers).

| # | Check | Expected | Result |
|---|---|---|---|
| 8.1 | Smoothness | Normal combat feels near 60 FPS; M3 defence and late Endless waves stay playable (around 30 FPS or better); note any repeatable stalls and where | |
| 8.2 | First-use hitch | The first time a squad ability fires in a session (especially KADE's Target Designator) there may be one short hitch while its effect is prepared; note whether you can feel it | |
| 8.3 | M3 → M4 | Hitch at the handoff, if any | |
| 8.4 | Audio | Listen for crackle or snaps in Edge and in Firefox (Firefox had occasional accepted snaps historically: are they the same, better or worse?) | |
| 8.5 | Input | Pointer lock, Esc, Alt-Tab and back, held keys after refocus behave normally | |
| 8.6 | Long session | If practical, 30+ minutes of Endless: no growing stutter | |
| 8.7 | Endless start time | From pressing Start on an Endless run to being able to move: note the seconds (it blocks about 10 s in the agent's software-rendered browser; expected to be much shorter on your GPU) | |

---

## Reporting template

```
Candidate: <hash from the top of this guide>
Browser / version / settings:
OMV-xx.y  PASS | FAIL | NOT TESTED | ACCEPTED LIMITATION  — note (scene, what you did, expected vs actual)
Owner decisions (see MILESTONE-4.3-CP5.md "Decisions for the owner"):
```
