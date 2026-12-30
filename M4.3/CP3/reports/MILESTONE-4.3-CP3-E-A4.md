# CP3-E-A4 — Audio delay and volume restoration experiment

`milestone-4.3`, HEAD `b2aae3a`, on top of the uncommitted CP3-E / CP3-E-A / A2 / A3 tree.
Nothing committed, merged or pushed; CP4 not started. **Stop for manual listening acceptance.**

## Verdict

| Item | Result |
|---|---|
| 150 ms delay (TUNAS-style output latency, and a selective scheduling lead) | **Rejected, reverted.** No measurable benefit (0 underruns before and after, even CPU-starved); it only adds latency. |
| SFX loudness restoration (separate change) | **Kept.** Default-volume SFX are within ~0.7 dB RMS of the pre-CP3-E-A level (were ~6.7 dB lower), with the compressor, voice limits and headroom retained. |
| A2 `preservesPitch` fix, A3 audio unlock, CP3-E-A mixer | Retained, untouched. |

## 1. What TUNAS actually did

Found locally: `C:\Game projects\Godot projects\AIBrowserGameJam5_TUNAS_Last_Archive\release\AUDIO_WEB_FIX_REPORT.md`
(same setting in `project.godot` of the Last_Archive and `TUNAS_R8_DLG_FIX_01` trees; not in the
`..._ClaudeCode` tree).

* The change is `[audio] driver/output_latency.web=150` (Godot default 50 ms). **No sound was delayed
  individually and no code changed.** It enlarges the engine's *output ring buffer*, so every sound
  (music and SFX) leaves ~100 ms later.
* Why it worked there: the Godot Web export is single-threaded. The engine **mixes audio on the main
  thread** and hands chunks to an AudioWorklet. Frames of 33–67 ms were longer than the 50 ms buffer,
  so the worklet ran dry (instrumented underruns: 2,000–6,400 per 40 s at 50 ms; ~0–27 at 150 ms).
  The report's own caveat: it adds ~100 ms to all audio including gunfire, and no listening test was done.

## 2. Does that mechanism apply to Charge Front?

Not as measured. Charge Front does **not** mix on the main thread: file SFX are decoded
`AudioBuffer`s played by the browser's audio thread (Web Audio), and music/fallback SFX are media
elements decoded off-thread. A late JS frame can delay *when a sound is requested*, but cannot starve
the mix. Measured, not assumed (Edge `AudioContext.playbackStats`, the same device-level counter used in A2):

* Baseline (CP3-E-A/A2/A3 mix), heavy scripted combat, 20 s: **0 underruns** (Edge), frames p95 17 ms.
* With the game and machine starved (16 and 32 busy processes on 16 logical cores, 20 s, stress burst,
  enemies, frames p95 33–50 ms, max up to 150 ms): **0 underruns** in baseline, in `latencyHint 150`
  and in the 150 ms lead. Nothing for a delay to fix. (One 32-process lead run hung the page and was
  discarded as invalid; its rerun is clean. Both outputs are in `bench*/`.)

## 3. The two isolated timing experiments (flag-gated, default off, since reverted)

Saved build: `_playtest/m43/cp3/e-a4/experiment-build.html`; re-apply to the shipped file with
`patch chargefront.html < _playtest/m43/cp3/e-a4/delay-experiment.patch`.

* **`?sfxLatency=150`** — `new AudioContext({latencyHint:0.15})`, the direct TUNAS analogue.
  Affects *all* SFX on the context, so it cannot spare player gunfire.
* **`?sfxLead=150`** — schedule only latency-tolerant world sounds (remote/squad gunfire, steps,
  creatures, wing flaps, acid, unburrow, screech) 150 ms ahead on the audio clock. Player guns, damage,
  hit feedback, explosions, reloads, UI and alarms were excluded. Voices stayed inside the shared
  16-voice budget and no JS timers were used, so nothing queues or accumulates.
* Not attempted for the HTML fallback: a JS-timer delay there would itself be a delayed queue that
  re-bunches after a stall, and media elements have no output-latency control.

Measured (Web Audio over HTTP, Edge and Firefox; `tests/cp3ea4-bench.mjs`):

| Probe: call → first audible sample (ms) | current | `latencyHint 150` | `lead 150` |
|---|---|---|---|
| local player gun | 11 | 11 | 11 |
| remote/squad gun | 11 | 11 | **161** |
| enemy hit (asset has ~35 ms lead-in) | 47 | 46 | 47 |
| Edge `ctx.outputLatency` (device side) | 0.040 s | **0.184 s (+144 ms, all sounds)** | 0.040 s |

Firefox ignores a numeric `latencyHint` (output latency unchanged at ~0.035 s). In Edge the latency
hint also coincided with **23–27 music "stalled intervals" of 80** (music clock running <0.8× real time;
0 in every other condition). Possibly a measurement artifact of coarser device buffering, but it is a
negative, not a benefit.

**Conclusion: the 150 ms delay does not improve playback here; it only adds latency** (everything with
the hint, remote gunfire with the lead). It also would not have addressed the likelier residual causes
found in A2 (Edge `file://` using the unprotected HTMLAudio path; time-stretching).

## 4. Volume restoration

Why the SFX got quiet: CP3-E-A inserted input ×.45 → compressor → output ×.8 (nominal −8.9 dB; the
compressor's automatic makeup recovers some) and the HTML fallback factor ×.36 (−8.9 dB). The original
path was unity to the destination, fallback ×1, no limiter.

Profiles are now a small table (`SFX_MIX_PROFILES`, `chargefront.html`): `current` (A2 mix), `original`
(unity, reference only) and `restore` (default):

| Parameter | current | **restore** |
|---|---|---|
| bus input / output | .45 / .8 | **.8 / .9** |
| compressor | −6 dB, knee 6, 12:1, 3 ms / 120 ms | **unchanged (retained)** |
| HTML fallback voice factor | .36 | **.6, scaled by √(.6/slider) above 60 %** |

The compressor was not removed and not every gain was raised: I tried unity-ish (1.0/.95) and
stronger-limiting candidates first; they came out louder than the original at default (the browser
compressor adds makeup gain as the threshold drops) or left too little peak margin, so the table keeps
the existing compressor and moves only the bus gain. The fallback has no limiter, so the top of the
slider gives headroom back progressively (the slider still gets louder all the way up). A flat .6
clipped 8 samples at 100 % under the extreme stress; the slider-aware factor did not (see below).

Test signal: a deterministic scripted combat (`tests/cp3ea4-bench.mjs`): player gun, plasma, three squad
shooters, scatter volleys, drone fire, drone hits, damage, deaths, sparks, explosions; seeded RNG; tapped
sample-accurately before the device. "Stress" adds a 9-key burst every 250 ms plus 14 enemies at 100 %
SFX. RMS = mean power over active 100 ms windows (dBFS); peak is SFX only; "mix" includes music.

**Web Audio (HTTP), shipped build `final-*` vs reference**

| Browser, scenario | original (reference) | current (A2) | **restore (shipped)** |
|---|---|---|---|
| Edge, default 55 % RMS / peak | −20.6 / −5.2 dB | −27.3 / −12.5 | **−21.3 / −6.7** |
| Edge, 100 % stress: RMS / peak / clipped | −13.0 / **+2.8** / **291** | −19.9 / −3.6 / 0 | **−14.2 / −0.9 / 0** (mix .92) |
| Firefox, default 55 % | −20.6 / −5.6 | −27.4 / −12.4 | **−21.4 / −6.0** |
| Firefox, 100 % stress | −13.4 / **+1.4** / **83** | −20.4 / −6.3 / 0 | **−15.3 / −2.2 / 0** (mix .80) |

Restored default loudness: −0.7 dB (Edge) / −0.8 dB (Firefox) vs the original, +6.0 dB vs current; peaks
stay 1.5 dB under the original at default, and at 100 % the limiter removes the original's clipping.

**HTML fallback (what native Edge `file://` plays; measured over HTTP with Web Audio buffers forced
off, because file-origin media cannot be tapped), Edge**

| Scenario | current (.36) | **restore** |
|---|---|---|
| default 55 % RMS / peak | −31.3 / −14.7 dB | **−25.2 / −9.4** (+6.1 dB; original −20.6 would be +4.6 dB more) |
| 100 % stress RMS / peak / mix / clipped | −23.4 / −5.1 / .60 / 0 | **−21.5 / −3.4 and −4.1 / .66–.74 / 0** (two runs) |

The fallback is intentionally ~4.6 dB below the original at default because there is no limiter to
catch dense fire. Native Firefox `file://` (first pass, before the slider-aware factor): default
−27.1 → −21.4 RMS, 100 % stress peak −3.1, 0 clipped. Native-file Edge cannot be sample-tapped
(`blob:`/media on `file://` are cross-origin), so the fallback numbers come from the forced-fallback
HTTP run, and the pitch/element behaviour is the same code path.

## 5. Latency, voices, music, clipping (shipped build)

* Start latency (call → first sample, tap): **11 ms** local and remote guns, unchanged by the restore
  (fallback path ~9–12 ms; hit sounds ~45–55 ms from the assets' own lead-in).
* Concurrent voices: peak **15** of the 16 budget in every run; unchanged by A4. Underruns: **0** (Edge
  Web Audio). Music: 0 stalled intervals in Edge; 1–4 in Firefox under 33–50 ms software-render frames.
* Clipping: none at default or 100 % in the shipped mix. The `original` reference clips at 100 %.
* Worth noting for a separate decision, **unchanged here**: in the dense scripted combat the existing
  admission rules (per-key active caps, cooldowns, 16-voice budget) drop many requests (about 880 of
  ~1,140 requests at default, ~3,000 of ~3,700 under stress; the stress is far above real fire). That
  suppression predates A4; I did not alter it.

## 6. Regression (final tree)

Pass: `cp3ea4-state` (new), `cp3ea2-state`, `cp3ea-state` (both guard tests now also ignore the
intentionally changed A3/A4 regions), `cp2r-state`, `progression-state`, `results-state`,
`audio-unlock` (Edge, Firefox; real autoplay policy; hint, music and both contexts unlock on first click
and key), `cp3ea-audio` (Edge peak .65, Firefox .56, 0 clipped; the louder mix is expected),
`cp3r` Edge and Firefox (once-only Campaign alarm guards unchanged), `intro-smoke`,
`git diff --check` (no whitespace errors). CP3-E-A evidence was backed up before the rerun and
restored byte-identical; rerun output kept in `_playtest/m43/cp3/e-a4/regression-rerun/`. The git
stash, `SFX/` and `Music/` are untouched.

## 7. Files

* `chargefront.html`: `SFX_MIX_PROFILES` + `?sfxMix=current|restore|original` listening switch, bus built
  from the profile, `sfxFallbackFactor()`, a diagnostics field. **No delay code.**
* New: `tests/cp3ea4-state.mjs`, `tests/cp3ea4-bench.mjs`, `tests/cp3ea4-matrix.sh`,
  `tests/cp3ea4-starve.sh`, `tests/cp3ea4-summary.py`; updated `tests/cp3ea-state.mjs`,
  `tests/cp3ea2-state.mjs`, `tests/helpers/cp3ea3-unlock-strip.mjs`.
* Evidence `_playtest/m43/cp3/e-a4/`: `bench/*/report.json` (every run), `bench-first-pass/` (superseded
  gain/fallback variants, kept for traceability), `experiment-build.html`, `delay-experiment.patch`,
  `regression-rerun/`.

## 8. Listening acceptance

Compare in the same fight at default and 100 % SFX. `?sfxMix=` works on `file://` too:

* `chargefront.html` (shipped, restored volume) vs `chargefront.html?sfxMix=current` (the A2 level) —
  the restored mix should sound close to how it did before CP3-E-A, minus the clipping at high settings.
* `?sfxMix=original` is the unprotected reference; expect harshness/clipping at 100 % in dense fire.
* Native Edge `file://` is the quietest path (no limiter, headroom reduced at the top of the slider).
  If it feels too quiet there, raising `SFX_MIX_PROFILES.restore.fallback` is a one-number change; the
  trade-off is clipping at 100 % in dense fire.

Limits: all results are instrumented (tap before the device); I could not hear them, and the system
output is muted at volume 0, which I did not change. Software-WebGL frame times, not desktop FPS.
