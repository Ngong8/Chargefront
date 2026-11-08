#!/usr/bin/env bash
# CP3-E-A4 comparison matrix.  Each factor is isolated:
#   cur   = CP3-E-A/A2/A3 mix (baseline)            lat = cur + 150 ms latencyHint (TUNAS analogue)
#   lead  = cur + 150 ms lead on tolerant sounds    rest = restored volume only (no delay)
#   orig  = pre-CP3-E-A level (loudness REFERENCE; no headroom)
# usage: tests/cp3ea4-matrix.sh <edge|firefox> [scheme=http|file] [seconds=20]
B=${1:-edge}; SCHEME=${2:-http}; SEC=${3:-20}
run(){ l=$1; shift; node tests/cp3ea4-bench.mjs $B --scheme=$SCHEME --seconds=$SEC --label="$B-$SCHEME-$l" "$@" >/dev/null 2>&1 || echo "FAILED $l"; }
declare -A Q=( [cur]="sfxMix=current" [lat]="sfxMix=current&sfxLatency=150" [lead]="sfxMix=current&sfxLead=150" [rest]="sfxMix=restore" [orig]="sfxMix=original" )
for c in ${CONDS:-cur lat lead rest orig}; do
  run $c-v55 --query="${Q[$c]}" --sfx=.55
  run $c-v100-stress --query="${Q[$c]}" --sfx=1 --stress --enemies
done
