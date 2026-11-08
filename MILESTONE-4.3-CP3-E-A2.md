# CP3-E-A2 — Residual audio snapping investigation

Branch `milestone-4.3`, HEAD `b2aae3a`, on top of the uncommitted CP3-E / CP3-E-A tree.
No commit, merge, push or CP4. **Stopped for manual listening review.**
Baseline for this pass: `_playtest/m43/cp3/e-a2/before.html` (the CP3-E-A tree).

## Summary

One production change (4 lines, `playFileSfxAudio` in `chargefront.html`) for one
confirmed defect. The more important result is a correction to CP3-E-A's coverage:

1. **Edge on native `file://` never uses the Web Audio mixer.** Chromium blocks the
   XHR used to decode buffers (`origin 'null'` CORS error, reproduced). `sfxDebug.mode`
   is `fallback(audio)` with 0 buffers; every effect plays through pooled `<audio>`
   elements, with none of the CP3-E-A envelopes, bus headroom or compressor. CP3-E-A
   tested over HTTP (and a forced fallback over HTTP), so it did not exercise this.
   **Firefox on `file://` does decode** (`mode: web-audio`, 56 buffers), so Firefox
   gets the CP3-E-A mixer.
2. **Confirmed fallback defect:** the fallback set `playbackRate` for pitch variation
   but left the element default `preservesPitch=true`, so every pitch-varied clip was
   time-stretched, not pitch-shifted as the Web Audio path (and the design) does. Drone
   fire at 1.12–1.25 never got its higher pitch either. Fix: `el.preservesPitch=false`.

## Measurements

Element-level (`tests/cp3ea2-element.mjs`, 8 combat clips × rates .96/1.04/1.18, tapped
sample-accurately, correlated against an OfflineAudioContext pitch-shifted reference):

| Mode | Edge mean corr | Firefox mean corr |
|---|---:|---:|
| preservesPitch default, rate ±4–18% | .27 – .47 | .33 – .43 |
| preservesPitch=false, rate ±4–18% | .69 – .85 | .68 – .90 |
| rate 1.0 (both) | .957 | .957 |

Onset latency was ~16–17 ms in Edge and 11–17 ms in Firefox in all modes (no change).

Ruled out as the cause (measured):

- **Combined-mix clipping.** `tests/cp3ea2-mix.mjs` sums music + file SFX during sustained
  real-input combat (hold-fire, weapon swaps, reloads, 14 drone/brute enemies, squad AI;
  `--stress` adds bursts). Music files peak .39–.72 (RMS .06–.12). Mix peak ≤ .24 and
  **0 samples at full scale** in Edge/Firefox, Web Audio and fallback paths. The CP3-E-A
  compressor barely engages at realistic levels (reduction ≈ −0.0001 dB).
- **Main-thread cost of the media path.** 161–175 `play()` + seek calls per 20 s,
  avg 0.20 / 0.26 ms, max 0.7 ms; peak 13 simultaneous elements. Frame p99 33 ms, 1 frame
  >50 ms in 20 s (software WebGL). Audio calls are not the stall source.
- **Web Audio underruns (Edge, `playbackStats`):** 0 events over ~31 s of combat, before
  and after. (The fallback runs show hundreds of "underruns", but that context is fed
  by 168 `MediaElementSource`s purely for measurement; it is a harness artifact, not
  evidence about native playback, and is not used as such.)

## What could not be established

- **Real device output was not captured.** `tests/helpers/cp3ea2-loopback.ps1` (WASAPI
  loopback) works, but the machine's default output is muted at volume 0, so loopback
  records digital silence from any app (verified with Windows' own SoundPlayer). I did
  not change system audio settings. Consequently the earlier "headed browsers forwarded
  sound to the output device" statement is also moot: Playwright launches Chromium with
  `--mute-audio` unless overridden (the new tests override it). CP3-E-A's worklet-bus
  captures remain valid; they just were never audible.
- **My click detector does not discriminate.** Captures show 3–7 flagged events per 20 s
  in every configuration, before and after (e.g. Edge fallback 3 → 5, Web Audio 7 → 4),
  consistent with natural transients. I do **not** claim a measured drop in clicks.
- **Whether the pitch-stretch fix removes the audible snapping is unproven.** It is a
  verified deviation from intended sound that runs a stretch algorithm on dense gunfire,
  so it is a plausible contributor, not a demonstrated sole cause. Edge fallback voices
  still have no sample-accurate envelope or limiter (a media element cannot be routed
  through Web Audio on `file://`).
- Asset edge clicks (`LaserGunEmpty` .048, `Unburrow0` .028) were left alone: at current
  gain staging they are roughly −40 dBFS.

## Options not taken (need your decision)

- Bundling the ~30 MB of used WAVs as base64 classic scripts would let `file://` Edge use
  Web Audio, but duplicates assets (~40 MB text) and slows startup: not minimal.
- Serving over HTTP (e.g. `python -m http.server` in the project folder) or launching Edge
  with `--allow-file-access-from-files` engages the CP3-E-A mixer in Edge. This is the
  quickest A/B for your listening test.

## Verification (all pass)

`tests/cp3ea2-state.mjs` (new): fallback voices resample, busy elements never rewound,
only `playFileSfxAudio` differs from the pre-A2 tree. Also passing: `cp3ea-state`,
`cp3ea-audio` (Edge, Firefox; peak .35 / .31, zero clipped, voices return to 0),
`cp3r` (Edge, Firefox; alarm guards, once-only transfer alarm, silent Continue),
`cp2r-state`, `progression-state`, `results-state`, module syntax, new-test syntax,
`git diff --check`. Assets, Music and the stash are untouched.

## Files

`chargefront.html` (4 lines), new `tests/cp3ea2-{state,element,mix,device,analyze}.mjs`,
`tests/helpers/cp3ea2-loopback.ps1`, this report, evidence in `_playtest/m43/cp3/e-a2/`
(`before.html`, `element/`, `mix/`, `device/`). Re-running `cp3ea-audio` overwrites its
own e-a output, so CP3-E-A evidence was backed up first, restored byte-identical, and the
rerun outputs kept in `e-a2/regression-rerun/`.

## Listening review

1. Edge on `file://`: heavy fire with default and high SFX. Drone shots should now sound
   higher-pitched; shot pitch jitter now audible as pitch, not tempo. Report any
   remaining snaps and which sound.
2. Same session over HTTP in Edge, then Firefox on `file://`: if those are clean and
   `file://` Edge is not, the remaining cause is the unprotected media-element path and
   the HTTP or flag route is the practical fix.
3. Confirm Campaign M3→M4 alarm and music are unchanged.

---

# Addendum A3 — silent until the first click (audio unlock)

Reported after the listening session: the game starts silent until something is clicked.

## Cause

Browsers refuse audio until the page has had a user gesture, and the game handled that badly:

1. **No autoplay attempt, no cue.** Nothing tried to start the menu music, and nothing told the
   player a click was needed, so a fresh load looked broken.
2. **One-shot, fragile unlock.** The first-gesture handler listened for `pointerdown`/`keydown`,
   removed itself after one run, and called `music.play()`, whose `play()` rejection was swallowed.
   `music.play(sameName)` also returned early without retrying, so a refused track stayed paused
   forever. A mouse `pointerdown` is not an activating event in Chromium (`mousedown`/`click` are).
3. **LittleJS' own AudioContext was never resumed from the menu.** LittleJS resumes it on
   document-level `mousedown`/touch, but the menu overlays stop `mousedown` propagating. ZzFX
   sounds and the ambient wind therefore stayed muted until a gameplay click, and the wind was
   marked "started" even though LittleJS had silently dropped it.
4. **Test blind spot.** Every audio harness in CP3-E-A/A2 launched with
   `--autoplay-policy=no-user-gesture-required` (Edge) or `media.autoplay.default=0` (Firefox), which
   hides all of this.

## Fix (`chargefront.html`)

- `music`: `resume()` retries a refused track; `play(sameName)` retries a paused element; `playing` getter.
- Boot: the menu tries `music.play('safe')` immediately (plays when the browser allows it).
  Otherwise any of `pointerdown/pointerup/mousedown/click/touchend/keydown` (capture phase, so before
  menu input isolation) unlocks: creates/resumes the SFX context, resumes LittleJS' context, retries
  music, and starts the wind only once LittleJS' context is actually running. Listeners detach only
  once music, the SFX context and LittleJS' context are all running.
- A small hint, `CLICK OR PRESS ANY KEY TO ENABLE SOUND`, shows at the top of the menu only while
  music is not playing.
- No asset, volume, sound-identity, mixer or alarm change. The A2 `preservesPitch` change is unchanged.

## Verification (real autoplay policy)

`tests/audio-unlock.mjs` (new; native `file://`, no autoplay override; Firefox with
`media.autoplay.default=5`): before any gesture, then after a real click and after a real key press,
records the current music element, every AudioContext, and the hint.

| build | browser | before gesture | after first click / key |
|---|---|---|---|
| pre-fix | Edge | silent, no hint, no music track | music plays, contexts running after ~5–6.5 s (software WebGL) |
| fixed | Edge | autoplay refused, hint visible | music playing, both contexts running, hint hidden; later clicks add no second track |
| pre-fix | Firefox (autoplay blocked) | silent, no hint | music plays, contexts running (~1.3 s) |
| fixed | Firefox (autoplay blocked) | autoplay refused, hint visible | music playing, contexts running (~0.5 s), hint hidden |
| fixed | Firefox (Playwright default, autoplay allowed) | music already playing, no hint | contexts running (~0.26 s) |

Honest reading: the pre-fix build did start music on the first click in Edge and Firefox, so the
defect was "no autoplay attempt, no cue, no retry, LittleJS context left to chance", not "never
unlocks". Timings are from the software-rendered test setup and are not desktop measurements.
Evidence: `_playtest/m43/cp3/e-a3/` (`unlock/*/report.json`, menu screenshots, `regression-rerun/`).

A browser cannot be forced to play sound with no gesture at all; where autoplay is blocked the
earliest possible moment is the first click or key press, which is now handled for every input type.

Also passing after the change: `cp3ea2-state`, `cp3ea-state` (both now strip the four intended A3
regions from their snapshot comparison via `tests/helpers/cp3ea3-unlock-strip.mjs`), `cp3ea-audio`
(Edge peak .296, Firefox .307, 0 clipped; CP3-E-A evidence restored byte-identical),
`cp3r` (Edge, Firefox; Campaign alarm guards unchanged), `cp2r-state`, `progression-state`,
`results-state`, `intro-smoke`, `git diff --check`. Nothing committed; stash, `SFX/`, `Music/` untouched.
