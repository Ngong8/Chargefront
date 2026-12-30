# CP3-E-A — Audio playback stabilization

Implemented on `milestone-4.3`, HEAD `b2aae3a`, continuing the uncommitted CP3-E
tree. Stop for manual listening review. No commit, merge, push or CP4 work.

## Findings

The decoded WAV path already reuses one AudioContext and 56 decoded buffers;
repeated decoding/context creation was not the demonstrated combat problem.
The HTML fallback has 168 reusable media elements. Both mechanisms are retained.

Confirmed implementation problems:

- Independent per-key limits permitted **45 concurrent counted effects** in the
  baseline combat/burst test. There was no shared mixing budget/headroom bus.
- Web Audio voices connected directly to the destination with abrupt gain onset
  and no release envelope. Some original assets have nonzero edge samples:
  `LaserGunEmpty.wav` ~0.0484 and `Unburrow0.wav` ~0.0279 full scale. This is a
  potential click source, not proof that each audible snap came from those assets.
- Voice accounting used wall-clock expiry, including a fixed 520 ms fallback
  estimate despite clips lasting several seconds. Browser stalls could make that
  count inaccurate. Failed starts could leave temporary reservations.
- A busy fallback pool selected an already playing element and rewound it to
  zero. That is an explicit abrupt-interruption path during dense effects.

**Hard clipping was not reproduced at default volume in the measured baseline:**
its captured peak was 0.812, with zero samples at/above full scale. Unbounded
cross-key overlap is a clipping risk, especially with higher user volume, but the
evidence does not establish clipping as the sole cause of the user's symptoms.
Main-thread/renderer stalls can also bunch/delay triggers; this pass does not fix
the CP3-E Firefox/world-startup performance qualifications.

## Changes

All production changes are centralized in `chargefront.html`'s playback block
and its existing read-only SFX diagnostics:

- Shared **16 file-voice budget**, allowing at most two short Web Audio release
  tails. Background effects use a lower admission ceiling, reserving capacity for
  commander guns, damage, reloads and objective cues. One slot is reserved for
  the once-only Campaign alarm. Distant gunfire cannot occupy every gun slot.
- Independent world/important cooldown histories prevent a nearby drone from
  consuming the commander's trigger cooldown. Short per-key cooldowns coalesce
  repetitive impacts/ambience; synthesized identical events coalesce within 40 ms.
- Higher-priority Web Audio effects can retire a lower-priority voice using a
  12 ms gain release and a stop after 15 ms. Busy fallback voices finish naturally;
  they are never rewound to steal their slot. Stale effects are dropped, not queued.
- Existing spatial attenuation remains (inaudible beyond 130 m). All asset choices,
  pitch variation, weapon identities, user sliders and sound-mode filtering remain.
- Decoded voices have 4 ms attack / 8 ms release envelopes. A shared gain bus
  supplies fixed mixing headroom (.45 input × .8 output), followed by a compressor
  configured at −6 dB threshold / 12:1 ratio / 3 ms attack / 120 ms release.
  The user's SFX slider still controls each voice. Fallback uses the same .36
  headroom factor; it cannot use the Web Audio compressor on file-origin media.
- Actual source/media `ended` or error/rejection releases reservations exactly
  once; completed source and gain nodes disconnect. Decoded assets/pools remain
  reusable. Counters expose requests, starts, drops, steals and peak/live voices.

Music, synthesized audio and intro playback remain on their existing engine paths;
the limiter covers file SFX, not the entire operating-system output mix. No assets
were edited. The CP3-E M4 alarm serialization/restore correction is preserved.

## Focused verification

Headed Edge and Firefox ran actual squad/drone/brute AI, alongside 60 deliberately
excessive burst rounds (12 positioned file effects + commander shots every 150 ms,
plus explosions). The test uses an invulnerable commander and high enemy health
to sustain the load; it is not a difficulty playtest. AudioWorklet taps captured
the rendered file-SFX bus while forwarding it to the real audio destination.
WAVs are mono 48 kHz; they do not capture the independent music/synth/intro buses.

| Capture | Captured peak | RMS | Samples >= full scale | Sampled active effects |
|---|---:|---:|---:|---:|
| Original Edge | .8116 | .1487 | 0 | 45 |
| Final Edge | .3814 | .0497 | 0 | 14 |
| Final Firefox | .3788 | .0521 | 0 | 14 |

Final decoded-burst peak admitted count was 15 in both browsers; the separate
fallback burst reached 16. Both returned to **zero voices** after tails ended.
The hostile burst generated 1,027 / 1,088 requests in Edge / Firefox, admitting
101 / 121 and dropping 926 / 967. These intentionally excessive tests demonstrate
load shedding, not normal-play rejection rates. The fallback burst admitted the
reserved `droneAlert` in both browsers and returned to zero after eight seconds.
All 56 buffers / 168 pooled elements remained reusable; no page errors occurred.

Frame receipts contain startup, shader/prewarm and capture handoff costs. Their
large worst frames (several seconds) are not a clean combat-only CPU benchmark;
no FPS improvement or elimination of performance-driven audio stutter is claimed.
AudioWorklet capture avoids a ScriptProcessor callback on the game's main thread.

PASS:

- `tests/cp3ea-state.mjs`: background saturation leaves important/alarm capacity;
  world cooldown does not consume commander cooldown; cleanup is idempotent;
  all pre-existing CP3-E source outside the playback/diagnostics region is exact.
- `tests/cp3ea-audio.mjs`: headed Edge and Firefox, non-silent rendered capture,
  bounded voices, no captured hard clipping, decoded/fallback ended cleanup.
- `tests/cp3r.mjs`: Edge and Firefox; 32 guard configurations evaluated twice,
  actual once-only transfer alarm, saved latch, silent Continue and legacy resume,
  no Endless drone alarm, supplies and relay purchases preserved.
- Existing `cp2r-state`, `progression-state`, `results-state`; HTML module and new
  test syntax; `git diff --check`.

Files: `chargefront.html`, new `tests/cp3ea-state.mjs`,
`tests/cp3ea-audio.mjs`, this report and `_playtest/m43/cp3/e-a/` evidence.
Earlier CP3-E changes/evidence, archive and stash remain intact.

## Evidence and remaining listening review

Evidence index (original reference: `_playtest/m43/cp3/e-a/INDEX.html`) links the captured WAVs and JSON
measurements. The `before.html` snapshot preserves the starting CP3-E source.
Tests cache the exact pinned Three.js/LittleJS versions locally because initial
CDN startup stalled; production imports are unchanged. Early capture setup waits
were corrected (DOM-ready startup, bounded native audio activation, HTTP shutdown).

These are **rendered playback measurements, not an assertion of artifact-free
audible output**. Headed browsers forwarded sound to the output device, but the
assistant cannot subjectively hear this session. Listen to the WAVs and play a
normal desktop session before acceptance:

1. Commander guns amid squad/drone volleys: confirm distinct identity, acceptable
   loudness versus music, and that repeated low-priority suppression is unobtrusive.
2. Explosions, hits and dense Carrier/death bursts: listen for clicks/crackle with
   default and maximum SFX settings; check volume pumping from limiting.
3. Native `file://` fallback on the target machine: verify audio starts after the
   sound gesture, long cues finish and occupied voices are not restarted. The
   automated forced fallback used HTTP and does not certify every file-origin or
   device/autoplay configuration. Fallback starts cannot receive sample-accurate
   gain envelopes, so residual asset-edge clicks remain possible on that path.
4. M3 transfer/M4 alarm exactly once and silent Continue; sound-mode/volume changes.
5. Firefox with actual gameplay rendering: delayed/bunched triggers from long
   main-thread or GPU stalls can remain even when the mixer is bounded.

Do not accept based solely on successful dispatch, zero clipped samples, or the
capture being non-silent. Subjective device/headphone playback remains the final gate.
