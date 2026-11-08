// CP3-E-A4 state test.
//  * shipped build: restored SFX mix profile is the default, keeps the compressor and voice limits,
//    fallback voices keep slider-aware headroom, and there is NO delay/lead/latency-hint code.
//  * saved experiment build (the rejected 150 ms timing experiment, kept as evidence): its lead
//    rules never delay player gunfire, damage feedback, UI or alarms and use no timers/queue.
import {readFileSync,existsSync} from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const norm=f=>readFileSync(f,'utf8').replaceAll('\r\n','\n');
const html=norm('chargefront.html');
const blockOf=h=>{const a=h.indexOf('/* ── CP3-E-A4 SFX mix profiles')>=0?h.indexOf('/* ── CP3-E-A4 SFX mix profiles'):h.indexOf('/* ── CP3-E-A4 mix profile'),b=h.indexOf('function ensureSfxBus(');assert(a>0&&b>a,'A4 block present');return h.slice(a,b);};
const load=(block,search,opts={sfxVol:.55},extra='')=>{const ctx={location:{search},URLSearchParams,Math,Number,opts};vm.createContext(ctx);vm.runInContext(block+';this.out={SFX_EXP,SFX_MIX,SFX_MIX_PROFILES,sfxFallbackFactor'+extra+'}',ctx);return ctx;};

// 1. shipped defaults and profiles
let c=load(blockOf(html),'');
const m=c.out,P=m.SFX_MIX_PROFILES,nominal=p=>p.input*p.output;
assert.deepEqual({...m.SFX_EXP},{mix:'restore'});
assert.equal(m.SFX_MIX,P.restore);
assert(P.current.ratio>1&&P.restore.ratio>1,'compressor retained in shipped profiles');
assert(P.restore.threshold<=-6&&P.restore.knee>0,'limiting still engages near the top');
assert(nominal(P.restore)>nominal(P.current)&&nominal(P.restore)<=1,'restore louder than current, bounded by unity');
assert(P.restore.fallback>P.current.fallback&&P.restore.fallback<1,'fallback restored but keeps headroom');
assert.equal(nominal(P.original),1,'original is the unity reference');
assert.equal(load(blockOf(html),'?sfxMix=original').out.SFX_EXP.mix,'original');
assert.equal(load(blockOf(html),'?sfxMix=current').out.SFX_EXP.mix,'current');
assert.equal(load(blockOf(html),'?sfxMix=bogus').out.SFX_EXP.mix,'restore');
assert.equal(load(blockOf(html),'?sfxLatency=150&sfxLead=150').out.SFX_EXP.mix,'restore','timing switches are not part of the shipped build');

// 2. fallback factor: unchanged up to 60% slider, progressively smaller above, slider monotonic
{const ctx=load(blockOf(html),'',{sfxVol:.55}),f=ctx.out.sfxFallbackFactor,fin=v=>{ctx.opts.sfxVol=v;return v*f();};
 ctx.opts.sfxVol=.55;assert.equal(f(),P.restore.fallback);ctx.opts.sfxVol=.6;assert.equal(f(),P.restore.fallback);
 ctx.opts.sfxVol=1;assert(f()<P.restore.fallback&&f()>.7*P.restore.fallback,'headroom given back only at the top of the slider');
 let prev=0;for(let v=0;v<=1.0001;v+=.05){const x=fin(v);assert(x>=prev-1e-9,'slider stays monotonic at '+v);prev=x;}}

// 3. no delay machinery in the shipped build
for(const bad of ['latencyHint','sfxLead','SFX_LEAD','leadMs','latencyMs'])assert(!html.includes(bad),'shipped build has no '+bad);
const play=html.slice(html.indexOf('function playFileSfx('),html.indexOf('/* every laser bolt'));
assert(/src\.start\(\)/.test(play)&&!/setTimeout/.test(play),'playback starts immediately, never via a JS timer');
assert(/sfxAdmit\(key,finalVol,/.test(play),'shared voice budget unchanged');

// 4. rejected experiment build (evidence): lead only for tolerant world sounds, inside the voice budget
const exp='_playtest/m43/cp3/e-a4/experiment-build.html';
if(existsSync(exp)){
 const eh=norm(exp),eb=blockOf(eh),e=load(eb,'?sfxLatency=150&sfxLead=150',{sfxVol:.55},',sfxLeadSeconds').out;
 assert.equal(e.SFX_EXP.latencyMs,150);assert.equal(e.SFX_EXP.leadMs,150);
 assert.equal(load(eb,'?sfxLead=99999',{sfxVol:.55},',sfxLeadSeconds').out.SFX_EXP.leadMs,400,'lead clamped');
 for(const k of ['laserShot','scatterShot','arcShot','plasmaShot'])assert.equal(e.sfxLeadSeconds(k,true),0,'player gun never delayed: '+k);
 for(const k of ['unitHit','armorHit','droneHit','enemyDie','laserSparks','explode','reload','plasmaReload','empty','accessOk','accessDeny','droneAlert','uiClick','resultCount','bossRoar'])
  for(const local of [true,false])assert.equal(e.sfxLeadSeconds(k,local),0,'feedback/UI/alarm never delayed: '+k);
 const ep=eh.slice(eh.indexOf('function playFileSfx('),eh.indexOf('/* every laser bolt'));
 assert(/sfxAdmit\(key,finalVol,local\)/.test(ep)&&!/setTimeout/.test(ep),'experiment lead rode the admitted voice, no timer queue');
}
console.log('PASS CP3-E-A4 state: restored mix default, compressor/limits retained, fallback headroom, no delay code shipped'+(existsSync(exp)?', experiment rules verified':''));
