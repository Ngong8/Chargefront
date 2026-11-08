# Summarise _playtest/m43/cp3/e-a4/bench/*/report.json as a compact table.
#   python tests/cp3ea4-summary.py [glob-pattern ...]   (default: every run)
import json,sys,glob,os
pats=sys.argv[1:] or ['*']
rows=[]
for pat in pats:
    for f in sorted(glob.glob(os.path.join('_playtest','m43','cp3','e-a4','bench',pat,'report.json'))):
        r=json.load(open(f));x=r.get('result');lab=os.path.basename(os.path.dirname(f))
        if not x: print(lab,'NO RESULT',r.get('errors'));continue
        pr=r.get('probes') or {};g=lambda k:(pr.get(k) or {}).get('median')
        e=r.get('experiment') or {}
        rows.append((lab,r['path'][:7],r['sfxVol'],round(x['sfxPeakDb'],1),round(x['sfxActiveRmsDb'],1),round(x['sfxP95RmsDb'],1),round(x['mixPeak'],3),x['clipSamples'],
            (x['underruns'] or {}).get('events'),x['mixer']['dropped'],x['mixer']['started'],x['mixer']['peakVoices'],x['frames']['p95'],x['frames']['max'],x['music']['stalledIntervals'],g('local'),g('remote'),g('hit'),e.get('outputLatency')))
hdr=('run','path','vol','peakdB','rmsdB','p95dB','mixPk','clip','underr','drop','start','pkVox','fr95','frMax','musStall','Lms','Rms','Hms','outLat')
print(' | '.join(hdr))
for r in rows: print(' | '.join(str(v) for v in r))
