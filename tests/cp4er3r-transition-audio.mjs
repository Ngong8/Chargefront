// CP4-E-R3-R package A: audio event requests around the real M2 -> M3 transition (Edge or `firefox`). `--before` runs the preserved R3 candidate.
// Probes wrap playSnd/playFileSfx in the test page only; the game runs its real update loop, real E hold at the facility terminal.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {initScript,startCapture,stopCapture} from './helpers/audio-capture.mjs';
import {openSession} from './helpers/cp4d-session.mjs';
const SNAP='_playtest/m43/cp4/e-r3-r-20261113/r3-candidate-snapshot/chargefront.html';
const before=process.argv.includes('--before');
const expose=`window.__tr={P,get phase(){return phase},set phase(v){phase=v},get run(){return campaignRun},get consoleUnit(){return campaignContent.commandConsole},get enemies(){return enemies}};
window.__au=[];window.__auT0=0;{const a=playSnd,b=playFileSfx;
 playSnd=function(s,v,p){const k=Object.keys(sfx).find(n=>sfx[n]===s)||'?';window.__au.push({t:performance.now()-window.__auT0,k:'snd:'+k,vol:+(v||0).toFixed(2),spatial:false,mission:activeMissionId,phase:CF_NAMES[phase]});return a.apply(this,arguments);};
 playFileSfx=function(k,v,p,x,y){window.__au.push({t:performance.now()-window.__auT0,k:'file:'+k,vol:+(v||0).toFixed(2),spatial:x!==undefined,d:x===undefined?null:+Math.hypot(player.pos.x-x,player.pos.y-y).toFixed(1),mission:activeMissionId,phase:CF_NAMES[phase]});return b.apply(this,arguments);};}`;
const T=await openSession({tag:'r3r-transition-audio',expose,sourceHtml:before?readFileSync(SNAP,'utf8'):undefined}),{page}=T;
async function toTransition(label){
 await page.evaluate(()=>{const c=__cf;c.startMission('power_through','mission_select');c.skipIntro();c.pause(true);c.setNoSpawn(true);c.setNoAggro(true);c.setInvulnerable(true);c.clearTestEnemies();
  for(const r of c.relays)r.powered=true;Object.assign(__tr.run.worldState,{relaysOnline:true,labAccess:true,shortcutOpen:true});__tr.phase=__tr.P.M2_CONFIRM;__tr.run.mainIndex=4;
  const u=__tr.consoleUnit.pos;c.player.pos.set(u.x,u.y+2);c.setNoAggro(false);c.pause(false);});
 await page.waitForTimeout(500);
 await page.evaluate(()=>{window.__au.length=0;window.__auT0=performance.now();});
 if(REC)await startCapture(page);
 await page.keyboard.down('e');await page.waitForFunction(()=>__cf.missionId==='sample_zero',undefined,{timeout:20000}).catch(()=>{});await page.keyboard.up('e');
 await page.evaluate(()=>{const t=performance.now()-window.__auT0;window.__au.push({t,k:'--- transition done ---'});});
 await page.waitForTimeout(14000);
 if(REC){const a=await stopCapture(page);writeFileSync(resolve(T.out,'m2-to-m3-'+(before?'before':'after')+'.wav'),Buffer.from(a.wav,'base64'));T.rec('recorded-audio',{contexts:a.contexts,seconds:+a.seconds.toFixed(1),peak:+a.peak.toFixed(3),rms:a.rms});}
 const r=await page.evaluate(()=>({events:window.__au.filter(e=>!/^file:(footstep|step)/.test(e.k)),mission:__cf.missionId,phase:__cf.phaseName,player:[__cf.player.pos.x,__cf.player.pos.y],
  runners:__cf.runnerInfo(),enemies:__cf.enemies.map(e=>({type:e.type,x:+e.pos.x.toFixed(0),y:+e.pos.y.toFixed(0),d:+Math.hypot(e.pos.x-__cf.player.pos.x,e.pos.y-__cf.player.pos.y).toFixed(0),armed:!!e.armed}))}));
 T.rec(label,r);return r;
}
const log=()=>page.evaluate(()=>window.__au.filter(e=>!/^file:(footstep|step)/.test(e.k)));
const beeps=ev=>ev.filter(e=>/runnerArm/.test(e.k));
const REC=process.argv.includes('--record');
if(REC)await page.addInitScript(initScript);
try{
 await T.boot();await T.startCampaign();
 // 1. Natural M2 -> M3 with the authored lab conflict (Runner vs Drone, 59-71 m from the player) and aggression ON.
 const r=await toTransition('m2-to-m3');
 const natural=beeps(r.events);
 T.rec('natural-transition',{runnerBeepsInWindow:natural.length,runnerBeeps:natural.slice(0,3),mission:r.mission,runnerDistance:r.enemies.find(e=>e.type==='runner')?.d},s=>{assert.equal(s.mission,'sample_zero');if(!before)assert.equal(s.runnerBeepsInWindow,0,'No Runner arming cue from a 70 m authored fight');});
 // 2. A Runner armed in M2 at the instant of completion never sounds in M3.
 await page.evaluate(()=>{const c=__cf;c.startMission('power_through','mission_select');c.skipIntro();c.pause(true);c.setNoSpawn(true);c.setInvulnerable(true);c.clearTestEnemies();c.setNoAggro(false);
  for(const r of c.relays)r.powered=true;Object.assign(__tr.run.worldState,{relaysOnline:true,labAccess:true,shortcutOpen:true});__tr.phase=__tr.P.M2_CONFIRM;__tr.run.mainIndex=4;
  const u=__tr.consoleUnit.pos;c.player.pos.set(u.x,u.y+2);const e=c.spawnTestEnemy('runner',4,0);e.skySpawnT=0;e.unburrowing=false;e.hp=e.maxHp=1e6;e.mesh.scale.setScalar(e.finalScale||1);e.armed=true;e.armT=1.6;e.armBeep=0;e.armPosition={x:e.pos.x,y:e.pos.y,z:e.z};window.__armed=e;c.pause(false);});   // arm it exactly as the game does (fuse running when the mission completes)
 await page.waitForFunction(()=>__cf.runnerInfo().some(r=>r.armed),undefined,{timeout:12000}).catch(()=>{});
 await page.evaluate(()=>{window.__au.length=0;window.__auT0=performance.now();});
 const armedBefore=await page.evaluate(()=>__cf.runnerInfo().map(r=>({armed:r.armed,beeps:r.beeps})));
 await page.keyboard.down('e');await page.waitForFunction(()=>__cf.missionId==='sample_zero',undefined,{timeout:20000}).catch(()=>{});await page.keyboard.up('e');
 const tMark=await page.evaluate(()=>performance.now()-window.__auT0);
 await page.waitForTimeout(6000);
 const evA=await log();
 T.rec('armed-runner-at-completion',{armedBefore,tMark,afterTransition:evA.filter(e=>e.t>tMark+20&&/runnerArm|explode/.test(e.k)&&e.mission==='sample_zero').map(e=>e.k+'@'+Math.round(e.t))},s=>{assert(s.armedBefore.some(r=>r.armed),'The fixture armed a Runner in M2');if(!before)assert.equal(s.afterTransition.filter(x=>/runnerArm/.test(x)).length,0,'Cleanup cancels the fuse: no beeps in M3: '+s.afterTransition);});
 // 3. Legitimate Runner arming and detonation still sound near the player (Campaign M3 world, then Endless).
 const legit=async()=>page.evaluate(async()=>{const c=__cf;c.pause(true);c.clearTestEnemies();c.setNoSpawn(true);c.setNoAggro(false);c.setInvulnerable(true);window.__au.length=0;
  const e=c.spawnTestEnemy('runner',6,0);e.skySpawnT=0;e.unburrowing=false;e.hp=e.maxHp=1e6;e.mesh.scale.setScalar(e.finalScale||1);c.pause(false);
  for(let i=0;i<260&&!e.dead&&!e.dying;i++)await new Promise(r=>setTimeout(r,50));
  c.pause(true);return {beeps:window.__au.filter(x=>x.k==='file:runnerArm').map(x=>x.vol),explode:window.__au.filter(x=>x.k==='file:explode'&&x.d!==null&&x.d<25).length,dead:!!(e.dead||e.dying)};});
 const campaignLegit=await legit();
 T.rec('legit-campaign-runner',campaignLegit,s=>{assert(s.beeps.length===1,'The arming cue still plays once near the player: '+s.beeps);assert(s.beeps.every(v=>v>.6),'At full volume within 20 m');assert(s.explode>=1&&s.dead,'Detonation sound and death');});
 await page.evaluate(()=>{__cf.startEndlessMode();__cf.pause(true);});
 const endlessLegit=await legit();
 T.rec('legit-endless-runner',endlessLegit,s=>{assert(s.beeps.length===1);assert(s.explode>=1&&s.dead);});
 // 4. Retry / Mission Select / rapid re-entry: no Runner cue at M3 start from the staged fight.
 const reentry=[];
 for(const how of ['mission_select','retry-immediate','continue']){
  const res=await page.evaluate(async how=>{const c=__cf;window.__au.length=0;window.__auT0=performance.now();
   if(how==='mission_select'){c.startMission('sample_zero','mission_select');c.skipIntro();}
   else if(how==='retry-immediate'){c.startMission('sample_zero','mission_select');c.skipIntro();await new Promise(r=>setTimeout(r,600));c.startMission('sample_zero','mission_select');c.skipIntro();}
   else{c.startMission('sample_zero','mission_select');c.skipIntro();c.pause(true);c.saveCampaign&&c.saveCampaign();c.startMission('sample_zero','continue_campaign');c.skipIntro();}
   c.setNoAggro(false);c.setNoSpawn(true);c.setInvulnerable(true);c.pause(false);await new Promise(r=>setTimeout(r,9000));
   return {mission:c.missionId,beeps:window.__au.filter(x=>x.k==='file:runnerArm').length,runnerD:+(c.enemies.find(e=>e.type==='runner')?Math.hypot(c.enemies.find(e=>e.type==='runner').pos.x-c.player.pos.x,c.enemies.find(e=>e.type==='runner').pos.y-c.player.pos.y):-1).toFixed(0)};},how);
  reentry.push({how,...res});
 }
 T.rec('reentry-paths',{reentry},s=>{for(const x of s.reentry)if(!before)assert.equal(x.beeps,0,x.how+' start: no Runner cue from the distant fight');});
}catch(e){T.report.failure=String(e.stack||e);console.error(e);}
await T.close();
