# Charge Front · Milestone 4.3 CP4-M-R6

Four ZzFX placeholder sounds are replaced by generated sound files and the old menu wind one-shot is removed, on top of the uncommitted CP4-M-R5 tree. Nothing is committed or pushed, and CP5 is not started. The name CP4-M-R6 is my label for this checkpoint.

Replacement was requested after the owner reviewed the CP4-M-R5 placeholder clip ("Replace all five"). The owner then asked for the wind gust to be removed ("this was never intended"), so the wind is gone instead of replaced. A before/after clip is in `_playtest/m43/cp4/m-r6/clip/Charge-Front-CP4-M-R6-before-after-sfx.mp4` (98 s, captioned, with the game's own audio). **Its first section (menu wind) shows a sound that no longer exists:** the clip was recorded before the wind was removed. Sections 2 to 5 are unchanged and still accurate.

## What changed

| Trigger | Old placeholder | New cue | Character |
|---|---|---|---|
| T: give cartridge to a squadmate | `sfx.command` ZzFX blip | `SFX/CartridgeGive.wav` (0.36 s) | two dry clacks, then a soft sine pip (a fifth) |
| Acid hits ground or cover | `sfx.impact` ZzFX thump at 30% | `SFX/AcidImpact0.wav`, `AcidImpact1.wav` (0.45 s) | wet slap, falling thump, droplet spray, short hiss and drips; two variants |
| Kamikaze Runner arming | `sfx.runnerArm` square beep | `SFX/RunnerArm.wav` (0.15 s) | clean urgent double-pip with a relay tick |
| Harvester ambush start | `sfx.command` blip at 90% | `SFX/AmbushAlert.wav` (1.25 s) | sub boom, two falling horn pulses, metal rattle, fading 55 Hz drone |

All five files are original, procedural, 16-bit mono at 48 kHz, rendered by `tools/generate-sfx.mjs` (new functions `cartridgeGive`, `acidImpact`, `runnerArm`, `ambushAlert`). Re-running the generator leaves every existing SFX file byte-identical (checked by hash; `git diff -- SFX` is empty).

### Wiring (`chargefront.html`)

- `SYNTH_TO_FILE` maps `sfx.command`, `sfx.impact` and `sfx.runnerArm` to the new files, so the call sites that other tests pin (`playSnd(sfx.runnerArm, 0.7 * beepGain, ...)`, the acid impact calls, the T give call) are unchanged. `runnerArm` is marked "no pitch jitter", so the rising beep series (+3.5 % pitch per beep) stays an exact countdown. `playSnd` accepts that optional flag.
- The ambush start now calls `playFileSfx('ambushAlert', 0.9)` directly. It no longer shares the T cartridge sound.
- **Menu wind removed:** the first-audio-unlock wind call (`startWind`, the `windStarted` flag) is deleted, so nothing plays there. The LittleJS audio context is still resumed at the unlock, as before. The `sfx.wind` ZzFX object stays defined but unused, because the pinned source region before `playSnd` is left alone. `MenuWind.wav`, its generator function and its `HIGHLIGHT_FILE_SFX` entry were added in the first pass of this checkpoint and removed again; no wind file ships.
- Level: the acid impact request stays 0.3, with a 2.2 factor in the map (0.66 final) so it is no longer nearly silent. The other requests are unchanged (0.7, 0.7 x distance gain, 0.9, 0.6).
- Sound modes: `HIGHLIGHT_FILE_SFX` gains `cartridgeGive`, `runnerArm` and `ambushAlert`, which were highlight sounds before. The acid impact was not, and stays a full-mode-only sound. Music-only mutes all four. `sfxPriority` rates `cartridgeGive`, `runnerArm` and `ambushAlert` as important (3), so a dense fight does not drop them.
- `Credits.txt` and `README.md` were updated.

### Things worth knowing

- **The menu wind was a ZzFX one-shot of about 2 s at 35% volume** that played once at the first audio unlock (the code comment called it a loop, which it never was). The owner did not know it existed and did not want it, so it was removed.
- **The acid thump is now audible** by design (request level raised about 7 dB: 0.3 to 0.66). The long sizzle is still the separate `AlienAcidPool` cue.
- Level and character are my judgement from generated audio, not from listening. The clip is the review material.

## The before/after clip

The clip runs the five triggers in a real Campaign Mission 4 session with real hotkeys, each as old placeholder then new sound:

1. wind gust (no longer in the game), 2. T (three presses each), 3. acid (three splashes each), 4. runner arming (two runners), 5. Harvester ambush (two starts).

How "before" is produced: one continuous recording cannot swap game builds, so the test harness (`_playtest/m43/cp4/m-r6/clip/tools/scene6.js`) routes the new cue requests back to the original ZzFX sound objects at the volumes and pitches the old code requested. The game code that triggers the sounds is the real one, and the cue log in `...mp4.marks.json` shows 3/3 T, 3/3 acid, 7/7 runner beeps, 1/1 ambush (and the since-removed wind) for each pass. The audio timeline was verified against the event marks. In the clip the old acid thump is much quieter than the new splat.

## Tests

New: `tests/cp4mr6-sfx.mjs` (Edge and Firefox). It checks:

- the five files: mono, 48 kHz, 16-bit, expected length, peak between -14 and -3 dBFS, not near-silent, silent first and last sample;
- that no existing SFX file changed;
- that the four keys decode into audio buffers;
- the real triggers: nothing is requested by the audio unlock apart from the button click sounds and no wind file exists, T give (`cartridgeGive`, 0.7, mixer started a voice), three acid splashes (0.66), seven runner beeps with pitches exactly 1.000 to 1.210, ambush alert 0.9 with no cartridge sound and the roar still playing;
- sound modes and priorities, and no page errors.

Results (run 1 of the regression script; some browser suites were interrupted when the session ended, see run 2):

| Result | Suites |
|---|---|
| Pass, `cp4mr6-sfx` | Edge and Firefox |
| Pass, Node | `combat-state`, `progression-state`, `results-state`, `squad-navigation-state`, `squad-formation-state`, `squad-support-state`, `endless-director-state`, `endless-replayability-state`, `cp4er3r-economy`, `cp4h-economy`, `cp4h-ending-state`, `endless-debug-hotkeys`, `campaign-terrain-state`, `cp3ea4-state`, `cp4er3-esg-state`, `enemy-tactics-state`, `environment-placement-state`, `objective-hud-state`, `relay-routing-state`, `squad-navigation-correction-state`, `squad-support-checks`, `squad-formation-checks` |
| Pass, browser | `cp4mr5-changes` (Edge and Firefox), `cp3ea-audio`, `cp4f-audio`, `cp4mr2-ui`, `cp4fr5-defence`, `squad-formation-browser`, `runtime-stability`, `cp4fr1-state`, `cp4er1-browser`, `cp4fr3-state`, `campaign-economy`, `sprint-recovery` |
| Fail, also fails with my changes reverted | `audio-unlock` ("autoplay refused but no hint shown"), `cp4fr1-audio-routing` (`drone_destroyed`) |
| Fail, inherited (same first assertion as in CP4-M-R5) | `hud-refinement`, `objective-hud-flow`, `additional-refinement`, `endless-terrain-state` |
| Fail, not yet traced | `squad-navigation-audio` (whole-source diff check on a CSS region), `cp4er3r-state` and `cp4er3-state` ("Exact boundary" checks about the squad-ammo alert and arc chain range). None of them concern the sounds, but I have not run them against the CP4-M-R5 state |

Run 2 (the suites interrupted or skipped in run 1, run on the final files):

| Result | Suites |
|---|---|
| Pass | `cp4er1-state` (run 1 had a pre-created evidence folder), `cp4er3r-transition-audio`, `cp4fr1-transition-audio`, `screecher-wings`, `cp4mr3-medic --no-media` (68 checks), `cp4mr4-defense` (on a 25 min limit; it timed out on the 7 min limit in run 1, as in CP4-M-R5) |
| Fail, inherited (same first assertion as in CP4-M-R5: `[F] SURGE READY` label, squad ammunition labels) | `hud-navigation`, `corrective-refinement` |

The run logs are in `_playtest/m43/cp4/m-r6/reg-summary-run1.txt` and `reg-summary-run2.txt`.

## Disclosures

- The checkpoint name is mine.
- For the two baseline checks I temporarily reverted the three wiring edits in `chargefront.html`, ran the two tests, and restored the file; the SHA-256 matched before and after. The browser regression run that was going at that moment was interrupted by the end of the session, so its affected suites were run again (run 2).
- The clip was recorded before the wind removal (see above).
- The "before" half of the clip is the original ZzFX sound objects routed by the harness, as explained above.
- Nothing is committed or pushed.

## Wind removal check

After the removal, `cp4mr6-sfx` (Edge and Firefox), `cp4mr5-changes`, `cp4f-audio`, `cp4er3r-transition-audio`, `endless-director-state`, `cp4er3r-economy` and `cp4er3-esg-state` pass. The generator output is byte-identical to the SFX folder (no wind file).
