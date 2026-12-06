// CP4-E-R2 Endless Horde Harvester-roar evidence (Edge or `firefox`; `--baseline` runs the R1 candidate for the
// before/after table). Every bossRoar request is intercepted at the single playFileSfx entry point, so the
// measurement is independent of the R2 receipt log. Real startEndlessWave()/spawnEndlessGroup()/Director plan;
// test fixture only advances the fixed-step encounter systems and removes non-boss contacts to avoid caps.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {openSession} from './helpers/cp4d-session.mjs';
const baseline=process.argv.includes('--baseline');
const R1='_playtest/m43/cp4/e-r2-20261110/r1-candidate-snapshot/chargefront.html';
const expose=`window.__r2e={log:[],mute:false,drop:0};const __orig=playFileSfx;playFileSfx=function(key,vol,pitch,px,py){
 if(key==='bossRoar'){const e={key,wave:endlessRun.wave,t:Math.round(performance.now()),vol,bossAlive:enemies.filter(x=>x.type==='boss'&&!x.dead&&!x.dying).length,waveT:+endlessRun.waveT.toFixed(2),admittedBefore:sfxMixStats.started};
  if(window.__r2e.mute){e.muted=true;window.__r2e.drop++;window.__r2e.log.push(e);return;}window.__r2e.log.push(e);const r=__orig.apply(this,arguments);e.admittedAfter=sfxMixStats.started;return r;}
 return __orig.apply(this,arguments);};window.__r2m={restore:restorePersistentHostiles,helper:typeof playHarvesterSpawnRoar==='undefined'?null:playHarvesterSpawnRoar,roars:typeof harvesterRoarLog==='undefined'?null:harvesterRoarLog};`;
const T=await openSession({tag:'r2-endless',expose,sourceHtml:baseline?readFileSync(R1,'utf8'):undefined}),{page,report}=T;
const log=()=>page.evaluate(()=>window.__r2e.log.map(e=>({...e})));
async function boot(){await T.boot();await page.evaluate(()=>{__cf.startEndlessMode();__cf.pause(true);__cf.setNoAggro(true);__cf.setInvulnerable(true);});}
async function runWave(w,{keepBoss=false}={}){
 return page.evaluate(async({w,keepBoss})=>{
  const c=__cf;c.pause(true);if(!keepBoss)c.clearTestEnemies();c.endless.waveActive=false;c.endless.intermissionT=0;c.setWave(w-1);
  const before=__r2e.log.length;c.startWave();const atStart=__r2e.log.length-before;
  const plan=ChargefrontEndlessDirector.plan(c.endless.wave,c.endless.encounterSeed,c.endless.directorVersion);
  let spawnedBoss=0,seen=new Set();
  for(let i=0;i<4000&&c.endless.budgetLeft>0;i++){
   c.endless.spawnT=0;c.advanceEncounterSystems(.5);
   for(const e of c.enemies)if(e.type==='boss'&&!e.dead&&!seen.has(e)){seen.add(e);spawnedBoss++;}
   for(const e of [...c.enemies])if(e.type!=='boss')e.destroy(true);
  }
  return {wave:c.endless.wave,planHasBoss:plan.queue.includes('boss'),elites:plan.queue.filter(t=>['brute','carrier','artillery','support','shielded'].includes(t)).length,roarsAtWaveStart:atStart,roarsTotal:__r2e.log.length-before,spawnedBoss,budgetLeft:c.endless.budgetLeft,bossesAlive:c.enemies.filter(e=>e.type==='boss'&&!e.dead).length};
 },{w,keepBoss});
}
try{
 await boot();
 const table=[];
 for(let w=1;w<=17;w++)table.push(await runWave(w));
 T.rec('wave-sweep',{table},r=>{
  for(const row of r.table){
   assert.equal(row.budgetLeft,0,'Wave '+row.wave+' emitted its whole queue');
   assert.equal(row.planHasBoss,row.wave%8===0,'Director authors the Harvester on multiples of 8');
   assert.equal(row.spawnedBoss,row.planHasBoss?1:0);
   assert.equal(row.roarsAtWaveStart,0,'No wave-start roar, wave '+row.wave);
   assert.equal(row.roarsTotal,row.spawnedBoss,'Roars equal real Harvester spawns, wave '+row.wave);
  }
  for(const w of [5,10])assert.equal(r.table[w-1].roarsTotal,0,'Wave '+w+' has no Harvester and no roar');
  assert(r.table[7].roarsTotal===1&&r.table[15].roarsTotal===1,'Waves 8 and 16 each roar once');
  assert(r.table.filter(x=>x.elites>0&&!x.planHasBoss).every(x=>x.roarsTotal===0),'Elite waves without a Harvester are silent');
 });
 T.rec('requests',{log:await log()});
 if(!baseline){
  const L=await log();
  T.rec('receipts',{log:L,helper:await page.evaluate(()=>__r2m.roars.map(e=>({...e})))},r=>{
   assert.equal(r.helper.length,2);for(const e of r.helper){assert.equal(e.context,'endless_spawn');assert([8,16].includes(e.wave));}
  });
  // Harvester alive across later waves: no replay; its death and a later distinct boss: one fresh roar.
  await boot();
  const w8=await runWave(8),aliveAcross=[];
  const base=(await log()).length;
  for(const w of [9,10,11]){const r=await runWave(w,{keepBoss:true});aliveAcross.push({wave:w,roarsTotal:r.roarsTotal,bossesAlive:r.bossesAlive});}
  const afterAlive=(await log()).length;
  await page.evaluate(()=>{for(const e of __cf.enemies)if(e.type==='boss')e.takeDamage(1e6);});
  const w12=await runWave(12,{keepBoss:true});const w16=await runWave(16,{keepBoss:true});
  T.rec('alive-death-later-boss',{w8,aliveAcross,logBeforeOthers:base,logAfterAlive:afterAlive,w12,w16,total:(await log()).length},r=>{
   assert.equal(r.w8.roarsTotal,1);assert.equal(r.logAfterAlive,r.logBeforeOthers,'Living Harvester is never re-announced on later waves');
   for(const a of r.aliveAcross){assert.equal(a.roarsTotal,0);assert.equal(a.bossesAlive,1);}
   assert.equal(r.w12.roarsTotal,0);assert.equal(r.w16.roarsTotal,1);assert.equal(r.total,2,'Exactly one roar per distinct Harvester');
  });
  // Continue: the saved wave boundary carries the queued Harvester; after resume it roars exactly once.
  await boot();
  const saved=await page.evaluate(()=>{const c=__cf;c.clearTestEnemies();c.endless.waveActive=false;c.endless.intermissionT=0;c.setWave(7);c.startWave();return c.endlessSaveInfo();});
  assert.equal(saved.run.wave,8);
  await T.boot();
  await page.evaluate(s=>{localStorage.cf_endless_v1=JSON.stringify(s);if(!__cf.continueEndless())throw Error('Continue failed');__cf.pause(true);__cf.setNoAggro(true);__cf.setInvulnerable(true);window.__r2e.log.length=0;},saved);
  const resumeStart=(await log()).length;
  const resumed=await page.evaluate(()=>{const c=__cf,seen=new Set();let boss=0;for(let i=0;i<4000&&c.endless.budgetLeft>0;i++){c.endless.spawnT=0;c.advanceEncounterSystems(.5);for(const e of c.enemies)if(e.type==='boss'&&!e.dead&&!seen.has(e)){seen.add(e);boss++;}for(const e of [...c.enemies])if(e.type!=='boss')e.destroy(true);}return {boss,roars:__r2e.log.length};});
  T.rec('continue-boundary',{resumeStart,resumed},r=>{assert.equal(r.resumeStart,0,'Resume itself is silent');assert.equal(r.resumed.boss,1);assert.equal(r.resumed.roars,1,'One roar for the one real post-Continue spawn');});
  // Restoring an already-existing boss never roars (restorePersistentHostiles builds actors directly).
  const restored=await page.evaluate(()=>{const c=__cf;c.clearTestEnemies();__r2e.log.length=0;const h=__r2m.roars.length;
   __r2m.restore([{type:'boss',x:400,y:420,hp:2000,maxHp:4200,shield:0,speed:4,dmg:40,ambient:false,scale:1,focus:-1,enemyFocus:-1,relayFocus:-1,source:'endless_boss'}]);
   const boss=c.enemies.find(e=>e.type==='boss');return {boss:!!boss,requests:__r2e.log.length,receipts:__r2m.roars.length-h,hp:boss?.hp};});
  T.rec('restore-existing-boss',restored,r=>{assert(r.boss);assert.equal(r.requests,0);assert.equal(r.receipts,0);assert.equal(r.hp,2000);});
  // Audio unavailable at spawn time (mixer path dropped): one request, never replayed after availability returns.
  await boot();
  const lost=await page.evaluate(()=>{const c=__cf;c.clearTestEnemies();__r2e.log.length=0;__r2e.mute=true;c.endless.waveActive=false;c.endless.intermissionT=0;c.setWave(7);c.startWave();
   const seen=new Set();let boss=0;for(let i=0;i<4000&&c.endless.budgetLeft>0;i++){c.endless.spawnT=0;c.advanceEncounterSystems(.5);for(const e of c.enemies)if(e.type==='boss'&&!e.dead&&!seen.has(e)){seen.add(e);boss++;}for(const e of [...c.enemies])if(e.type!=='boss')e.destroy(true);}
   const during=__r2e.log.length;__r2e.mute=false;for(let i=0;i<120;i++)c.advanceEncounterSystems(.5);
   return {boss,requestsWhileUnavailable:during,requestsAfterAvailable:__r2e.log.length,receipt:__r2m.roars.at(-1)};});
  T.rec('audio-unavailable',lost,r=>{assert.equal(r.boss,1);assert.equal(r.requestsWhileUnavailable,1);assert.equal(r.requestsAfterAvailable,1,'No deferred/synthetic replay');assert.equal(r.receipt.admitted,false);});
 }
}catch(e){console.log('FAIL',e.stack);report.failure=e.message;}
finally{await T.close();}
