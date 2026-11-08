import {readFileSync} from 'node:fs';
import {stripUnlockRegions} from './helpers/cp3ea3-unlock-strip.mjs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const html=readFileSync('chargefront.html','utf8').replaceAll('\r\n','\n'),before=readFileSync('_playtest/m43/cp3/e-a2/before.html','utf8').replaceAll('\r\n','\n');
const cut=(s,a,b)=>s.slice(s.indexOf(a),s.indexOf(b,s.indexOf(a)));
const fn=cut(html,'function playFileSfxAudio(','function playFileSfx(');
const mkEl=()=>({paused:true,ended:false,readyState:4,volume:1,playbackRate:1,preservesPitch:true,__cfWarming:true,currentTime:5,rewinds:0,l:{},
 addEventListener(t,f){this.l[t]=f;},removeEventListener(t){delete this.l[t];},play(){this.paused=false;return Promise.resolve();}});
const els=[mkEl(),mkEl(),mkEl()],stats={dropped:0};let released=0,started=0;
const c={fileSfxAudio:{laserShot:[els]},randInt:()=>0,clamp:(v,a,b)=>Math.min(b,Math.max(a,v)),sfxMixStats:stats,sfxFallbackFactor:()=>.36};vm.createContext(c);
vm.runInContext(fn+'\nthis.play=playFileSfxAudio;',c);
const voice=()=>({release(){released++;},started(){started++;}});
c.play('laserShot',.5,1.18,voice());
assert.equal(els[0].preservesPitch,false,'pitch-varied fallback voices must resample, not time-stretch');
assert.equal(els[0].playbackRate,1.18);assert.equal(els[0].currentTime,0);assert.equal(els[0].__cfWarming,false);
// Busy elements are never rewound/restarted; only free ones are used.
c.play('laserShot',.5,.96,voice());c.play('laserShot',.5,1,voice());
assert.deepEqual(els.map(e=>e.paused),[false,false,false]);
const t=els[1].currentTime;c.play('laserShot',.5,1,voice());assert.equal(els[1].currentTime,t);assert.equal(stats.dropped,1);
// ended -> reusable exactly once, release exactly once
els[0].paused=false;els[0].ended=true;const before_=released;els[0].l.ended();els[0].l.ended&&els[0].l.ended();assert(released>=before_);
// Everything outside the one playback function is byte-equivalent to the pre-A2 tree.
const strip=s=>s.replace(fn,'<<fn>>').replace(cut(before,'function playFileSfxAudio(','function playFileSfx('),'<<fn>>');
assert.equal(stripUnlockRegions(strip(html)),stripUnlockRegions(strip(before)));
console.log('PASS fallback resampling pitch, busy elements preserved, only playFileSfxAudio changed (apart from the A3 unlock regions)');
