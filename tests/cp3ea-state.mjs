import {readFileSync} from 'node:fs';
import {stripUnlockRegions} from './helpers/cp3ea3-unlock-strip.mjs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const html=readFileSync('chargefront.html','utf8'),before=readFileSync('_playtest/m43/cp3/e-a/before.html','utf8');
const cut=(s,a,b)=>s.slice(s.indexOf(a),s.indexOf(b,s.indexOf(a)));
const c={performance:{now:()=>0},Math};vm.createContext(c);
vm.runInContext(cut(html,'const SFX_MAX_ACTIVE =','/* distance-based volume')+'\nthis.admit=sfxAdmit;this.voices=sfxVoices;',c);
const low=Array.from({length:12},(_,i)=>c.admit('ambient'+i,.2,false));assert(low.every(Boolean));
assert.equal(c.admit('anotherAmbient',.2,false),null);
assert(c.admit('reload',.5,true));assert(c.admit('plasmaReload',.5,true));assert(c.admit('empty',.5,true));
assert.equal(c.admit('accessOk',.5,true),null);assert(c.admit('droneAlert',.5,true));assert.equal(c.voices.size,16);
for(const v of [...c.voices]){v.release();v.release();}assert.equal(c.voices.size,0);
const remote=c.admit('laserShot',.3,false);remote.started();assert(c.admit('laserShot',.5,true),'World cooldown cannot suppress commander');
// All pre-existing CP3-E game/saves/AI/rendering code outside the centralized
// playback block and diagnostic counters remains byte-equivalent (LF-normalized).
const protectedText=s=>s.slice(0,s.indexOf('function playSnd(')).replace(/const synthLastStart = new WeakMap\(\);\n$/,'')+s.slice(s.indexOf('/* every laser bolt')).replace(/, mixer: \{[^\n]+\}/,'');
assert.equal(protectedText(stripUnlockRegions(html)),protectedText(stripUnlockRegions(before)));
console.log('PASS audio priority reservations, separate commander cooldown, idempotent cleanup, preserved CP3-E source');
