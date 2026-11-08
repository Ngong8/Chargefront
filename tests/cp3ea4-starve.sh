#!/usr/bin/env bash
# CP3-E-A4: CPU-starvation test (Edge exposes AudioContext.playbackStats underruns). Busy node
# processes compete with the browser so the audio/main threads are starved; heavy scripted combat.
#   tests/cp3ea4-starve.sh
run(){ l=$1; shift; node tests/cp3ea4-bench.mjs edge --seconds=20 --stress --enemies --sfx=.55 --label="edge-starve-$l" "$@" >/dev/null 2>&1 || echo "FAILED $l"; }
for load in 16 32; do
  run cur-load$load  --cpuload=$load --query="sfxMix=current"
  run lat-load$load  --cpuload=$load --query="sfxMix=current&sfxLatency=150"
  run lead-load$load --cpuload=$load --query="sfxMix=current&sfxLead=150"
done
echo STARVE_DONE
