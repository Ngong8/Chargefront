// Bounded accelerated queue/lifecycle soak and a separate real-time CPU sample.
// Instant fixture deaths are not a survival, difficulty or collection claim.
import assert from 'node:assert/strict';
import {existsSync,mkdirSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const {chromium,firefox}=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_PACKAGE)).href);
const name=process.argv.includes('firefox')?'firefox':'edge';
const out=resolve(process.env.CF_ARTIFACT_DIR||'_playtest/m43/cp3/e/extended',name);
assert(!existsSync(out));mkdirSync(out,{recursive:true});
const browser=await(name==='firefox'?firefox:chromium).launch(name==='firefox'?{headless:true}:{headless:true,executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',args:['--enable-unsafe-swiftshader','--allow-file-access-from-files']});
const page=await browser.newPage({viewport:{width:1280,height:720}});
const report={browser:name,version:browser.version(),scope:'Accelerated boundary/death soak; separate 24-actor normal-speed CPU sample',errors:[],waves:[],cycles:[],performance:[]};
page.on('pageerror',e=>report.errors.push(e.message));
async function installGeometryProbe(){await page.evaluate(()=>{window.cp3eGeometry=()=>{const a=__cf.scene.getObjectByName('EndlessGround').geometry.attributes.position.array;let h=2166136261;for(const v of new Uint32Array(a.buffer,a.byteOffset,a.byteLength/4)){h^=v;h=Math.imul(h,16777619);}return h>>>0;};});}
async function continueAfterReload(){
 // Native Main Menu exits reload the document; diagnostic in-place Continue
 // deliberately bypasses that lifecycle and would stack unrelated world builds.
 await page.reload({waitUntil:'domcontentloaded',timeout:120000});
 await page.waitForFunction(()=>window.__cf?.renderer,undefined,{timeout:120000});
 await page.evaluate(()=>{if(!__cf.continueEndless())throw Error('Continue after reload');__cf.pause(true);__cf.setNoSpawn(true);});
 await page.evaluate(()=>__cf.waitCombatPreparation());
 await page.waitForFunction(()=>__cf.scene.getObjectByName('EndlessGround')?.material.map?.image?.width===2048,undefined,{timeout:15000});
 await installGeometryProbe();
}
try{
 const url=pathToFileURL(resolve('chargefront.html'));url.searchParams.set('perfDiagnostics','1');url.searchParams.set('endlessFixture','1');
 await page.goto(url.href,{waitUntil:'domcontentloaded',timeout:120000});
 await page.waitForFunction(()=>window.__cf?.renderer,undefined,{timeout:120000});
 await page.evaluate(()=>{const c=__cf;c.startEndlessMode({player:{slot1:'arc',slot2:'plasma'}});c.pause(true);c.setNoSpawn(true);c.setNoAggro(true);c.setInvulnerable(true);});
 await page.evaluate(()=>__cf.waitCombatPreparation());
 await installGeometryProbe();
 report.start=await page.evaluate(()=>({arena:__cf.endless.arena.id,seed:__cf.endless.worldSeed,encounterSeed:__cf.endless.encounterSeed,geometry:cp3eGeometry()}));
 // Exercise real queue admission, failed retries, death rewards and clear handler.
 for(let wave=1;wave<=40;wave++){
  const row=await page.evaluate(wave=>{
   const c=__cf;c.advanceEncounterSystems(12);c.startWave();assertWave();
   function assertWave(){if(c.endless.wave!==wave||!c.endless.waveActive)throw Error('Wave did not start '+wave);}
   const plan=ChargefrontEndlessDirector.plan(wave,c.endless.encounterSeed,c.endless.directorVersion);
   const mutator=c.endless.mutator?.id||null;
   const types=[];let maxLive=0,maxThreat=0,iterations=0;
   while(c.endless.waveActive&&iterations++<500){
    c.endless.spawnT=0;c.advanceEncounterSystems(1);
    const live=c.enemies.filter(e=>!e.dead&&!e.dying),pressure=ChargefrontEndlessDirector.live(c.enemies);
    if(c.endless.alive!==live.length)throw Error('Active HUD count mismatch');
    maxLive=Math.max(maxLive,pressure.count);maxThreat=Math.max(maxThreat,pressure.cost);
    if(pressure.count>plan.activeCap||pressure.cost>plan.threatCap)throw Error('Pressure overflow');
    for(const e of live){if(e.encounterSource!=='carrier_spawn')types.push(e.type);e.die();}
    if(c.endless.budgetLeft!==plan.queue.length-types.length)throw Error('Incoming HUD count mismatch');
    c.clearTestEnemies();
   }
   c.advanceEncounterSystems(0);
   if(c.endless.waveActive)throw Error('Queue deadlocked '+wave);
   c.bankDna();const before=JSON.stringify(c.craft);c.advanceEncounterSystems(0);if(JSON.stringify(c.craft)!==before)throw Error('Double rewards');
   const saved=c.endlessSaveInfo();if(!saved||saved.run.waveActive)throw Error('Missing clear boundary');
   return {wave,types,expected:plan.queue,pattern:plan.pattern,mutator,iterations,maxLive,maxThreat,cap:plan.activeCap,threatCap:plan.threatCap,boss:c.endless.bossSpawned,rest:c.endless.intermissionT,craft:{...c.craft},kills:c.resultInfo().current.kills,entities:c.performanceInfo().entities,render:c.renderer.info.memory};
  },wave);
  assert.deepEqual(row.types,row.expected);assert.equal(row.boss,wave%8===0);assert.equal(row.rest,wave<=2?6:wave%8===0?12:8);
  assert.notEqual(row.mutator,'storm');if(wave<=5)assert.equal(row.mutator,null);
  delete row.expected;report.waves.push(row);
 }
 console.log('PASS 40-wave accelerated native queues, caps, bosses, rewards and intermissions',name);
 // Reach the existing randomized card through native U / numbered-key input.
 const slot=await page.evaluate(()=>{const c=__cf;let rolls=0;c.setWave(40);while(!c.offers.some(x=>x.startsWith('r_turret:'))&&rolls++<1000)c.setWave(40);const slot=c.offers.findIndex(x=>x.startsWith('r_turret:'));if(slot<0)throw Error('No eligible turret offer');c.craft.scraps=24;c.move(406-c.player.pos.x,400-c.player.pos.y);c.pause(false);return slot;});
 await page.keyboard.down('u');try{await page.waitForFunction(()=>__cf.upgradeMenu,undefined,{timeout:10000});}finally{await page.keyboard.up('u');}
 await page.locator('#cf-perf-diagnostics').evaluate(el=>el.style.display='none');await page.screenshot({path:resolve(out,'relay-turret-offer.png')});
 await page.keyboard.down(String(slot+1));try{await page.waitForFunction(()=>__cf.turretReady,undefined,{timeout:10000});}finally{await page.keyboard.up(String(slot+1));}
 assert.equal(await page.evaluate(()=>__cf.craft.scraps),0);report.nativePurchase={slot:slot+1,cost:24};
 if(await page.evaluate(()=>__cf.upgradeMenu)){await page.keyboard.down('u');try{await page.waitForFunction(()=>!__cf.upgradeMenu,undefined,{timeout:10000});}finally{await page.keyboard.up('u');}}
 // Save/restore actual turret ownership, offers and reserves; observe firing.
 await page.evaluate(()=>{__cf.pause(true);__cf.combat.cartridges=9;__cf.saveEndless();});
 await continueAfterReload();
 await page.evaluate(()=>{const c=__cf;c.clearTestEnemies();c.setNoAggro(true);c.suppressAbilityAutonomy(1e8);c.move(400-c.player.pos.x,640-c.player.pos.y);for(const m of c.squad){m.pos.set(400,640);m.holdPos.set(400,640);m.fireT=m.abilityCd=1e8;}c.advanceEncounterSystems(12);c.startWave();c.endless.budgetLeft=0;const e=c.spawnTestEnemy('brute',0,-215);e.unburrowing=false;e.skySpawnT=0;e.speed=0;e.hp=e.maxHp=5000;e.shield=0;window.turretSubject=e;window.turretBefore=e.hp;c.pause(false);});
 await page.waitForFunction(()=>turretSubject.hp<turretBefore,undefined,{timeout:15000});
 report.turret=await page.evaluate(()=>{__cf.pause(true);return {damage:turretBefore-turretSubject.hp,owned:__cf.endless.turretOwned,ready:__cf.turretReady,reserve:__cf.combat.cartridges};});
 assert(report.turret.owned&&report.turret.ready&&report.turret.damage>=14);assert.equal(report.turret.reserve,9);
 for(let cycle=0;cycle<6;cycle++){
  const before=await page.evaluate(cycle=>{const c=__cf;c.pause(true);const previous=c.scene.getObjectByName('EndlessGround').geometry.uuid;c.restartEndless();c.pause(true);c.setNoSpawn(true);c.setNoAggro(true);const uuid=c.scene.getObjectByName('EndlessGround').geometry.uuid;
   if(c.turretReady||c.endless.upgrades.length||c.endless.wave!==0||c.combat.cartridges!==6||c.squad.some(m=>m.reserve!==3))throw Error('Replay did not reset');
   c.combat.cartridges=7+cycle%3;c.saveEndless();return {replayRetainedGeometry:uuid===previous,reserve:c.combat.cartridges,offers:[...c.offers]};
  },cycle);
  await continueAfterReload();
  const row=await page.evaluate(cycle=>{const c=__cf;return {cycle,reserve:c.combat.cartridges,offers:[...c.offers],restoredGeometry:cp3eGeometry(),seed:c.endless.worldSeed,encounterSeed:c.endless.encounterSeed,worlds:c.scene.children.filter(o=>o.name==='EndlessGround').length,render:{...c.renderer.info.memory},heap:performance.memory?.usedJSHeapSize??null,entities:c.performanceInfo().entities};},cycle);
  assert.equal(row.reserve,before.reserve);assert.deepEqual(row.offers,before.offers);assert.equal(row.worlds,1);
  row.replayRetainedGeometry=before.replayRetainedGeometry;report.cycles.push(row);
 }
 assert(report.cycles.every(x=>x.replayRetainedGeometry&&x.restoredGeometry===report.start.geometry&&x.seed===report.start.seed));
 await page.evaluate(()=>__cf.waitCombatPreparation());
 // Fixed load, warm up first. Disable fixture firing to isolate enemy updates.
 await page.evaluate(()=>{const c=__cf;c.clearTestEnemies();c.setNoAggro(false);c.setInvulnerable(true);c.suppressAbilityAutonomy(1e8);c.commandSquad('hold');c.move(400-c.player.pos.x,640-c.player.pos.y);for(const m of c.squad){m.pos.set(400,640);m.holdPos.set(400,640);m.fireT=m.abilityCd=1e8;}
  const types=['skitter','shielded','brute','spitter','drone','tunneler','support','artillery'];for(let i=0;i<24;i++){const a=i*Math.PI/12,e=c.spawnTestEnemy(types[i%types.length],Math.cos(a)*65,Math.sin(a)*65-240);e.hp=e.maxHp=1e5;}
  const proto=c.enemies[0].constructor.prototype,update=proto.update;window.cp3eCost={calls:0,ms:0,maxMs:0};proto.update=function(...args){const t=performance.now();try{return update.apply(this,args);}finally{const d=performance.now()-t;cp3eCost.calls++;cp3eCost.ms+=d;cp3eCost.maxMs=Math.max(cp3eCost.maxMs,d);}};c.pause(false);});
 await page.waitForTimeout(2500);
 for(let interval=0;interval<6;interval++){
  await page.evaluate(()=>{__cfPerf.reset();cp3eCost={calls:0,ms:0,maxMs:0};});await page.waitForTimeout(5000);
  const row=await page.evaluate(()=>{const s=__cfPerf.summary(),frames=__cfPerf.report().frames,operations={};for(const f of frames)for(const [k,v] of Object.entries(f.ops)){const target=operations[k]||={calls:0,ms:0};target.calls+=v.calls;target.ms+=v.ms;}return {frames:s.frames,averageMs:s.averageMs,p95Ms:s.p95Ms,p99Ms:s.p99Ms,worstMs:s.worstMs,over33:s.over33,over50:s.over50,over100:s.over100,operations,renderMs:frames.reduce((n,f)=>n+f.renderMs,0),counters:s.counters,cost:cp3eCost,actors:ChargefrontEndlessDirector.live(__cf.enemies).count,entities:__cf.performanceInfo().entities,render:{...__cf.renderer.info.memory},heap:performance.memory?{used:performance.memory.usedJSHeapSize,total:performance.memory.totalJSHeapSize}:null};});
  assert.equal(row.actors,24);assert(row.cost.calls>100);row.perActorMs=row.cost.ms/row.cost.calls;assert(row.perActorMs<.5);
  for(const key of ['buildEndlessWorld','buildTerrain','buildFacility','collisionNavRebuild','linkProgram'])assert.equal(row.counters[key]||0,0,key);
  report.performance.push(row);
 }
 // Separate short live-combat observation with normal enemy health/damage and
 // squad fire. Actor count may fall; this is not the stationary paired protocol.
 await page.evaluate(()=>{const c=__cf;c.pause(true);c.clearTestEnemies();c.setWave(19);c.endless.intermissionT=0;c.startWave();c.endless.budgetLeft=0;c.move(400-c.player.pos.x,435-c.player.pos.y);c.commandSquad('assist');c.setNoAggro(false);for(const [i,m] of c.squad.entries()){m.pos.set(408+i*3,435);m.holdPos.set(408+i*3,435);m.fireT=0;m.abilityCd=1e8;}
  const types=['skitter','shielded','brute','spitter','drone','screecher','support','artillery'];for(let i=0;i<12;i++){const a=i*Math.PI/6;c.spawnTestEnemy(types[i%types.length],Math.cos(a)*32,Math.sin(a)*32);}
  __cfPerf.reset();cp3eCost={calls:0,ms:0,maxMs:0};c.pause(false);});
 report.combatSamples=[];for(let i=0;i<8;i++){await page.waitForTimeout(1000);report.combatSamples.push(await page.evaluate(()=>({actors:ChargefrontEndlessDirector.live(__cf.enemies).count,entities:__cf.performanceInfo().entities})));}
 report.combatPerformance=await page.evaluate(()=>{__cf.pause(true);return {...__cfPerf.summary(),cost:cp3eCost,render:{...__cf.renderer.info.memory}};});
 assert(report.combatPerformance.cost.calls>100);
 for(const key of ['buildEndlessWorld','buildTerrain','buildFacility','collisionNavRebuild'])assert.equal(report.combatPerformance.counters[key]||0,0,key);
 // Three bounded normal-speed native wave windows. Real queue/AI/projectiles,
 // automated aim and ordinary squad fire; invulnerable commander and explicit
 // stocked reserves are fixtures, so these are not difficulty/survival wins.
 report.nativeWindows=[];
 for(const wave of [12,24,40]){
  const initial=await page.evaluate(wave=>{const c=__cf;c.pause(true);c.clearTestEnemies();c.endless.waveActive=false;c.endless.intermissionT=0;c.setWave(wave-1);c.move(406-c.player.pos.x,400-c.player.pos.y);c.combat.cartridges=12;c.setNoAggro(false);c.setInvulnerable(true);c.commandSquad('assist');for(const [i,m] of c.squad.entries()){m.pos.set(411+i*3,402);m.holdPos.set(411+i*3,402);m.fireT=0;m.reserve=3;m.mag=m.magSize;}
   c.startWave();__cfPerf.reset();cp3eCost={calls:0,ms:0,maxMs:0};const plan=ChargefrontEndlessDirector.plan(wave,c.endless.encounterSeed,c.endless.directorVersion);c.pause(false);return {wave,plan,kills:c.resultInfo().current.kills};},wave);
  const start=Date.now(),samples=[];let firing=false;
  try{while(Date.now()-start<20000){
   await page.waitForTimeout(250);
   const s=await page.evaluate(()=>{const c=__cf,e=c.enemies.filter(e=>!e.dead&&!e.dying&&!e.unburrowing&&e.skySpawnT<=0).sort((a,b)=>a.pos.distance(c.player.pos)-b.pos.distance(c.player.pos))[0];if(e){c.player.yaw=Math.atan2(e.pos.y-c.player.pos.y,e.pos.x-c.player.pos.x);c.player.pitch=Math.atan2(e.z+.8-c.player.zPos-c.player.eye,e.pos.distance(c.player.pos));}return {active:c.endless.waveActive,live:ChargefrontEndlessDirector.live(c.enemies),incoming:c.endless.budgetLeft,hud:c.endless.alive,simSeconds:c.endless.waveT,fire:!!e&&c.enemySightForTest(e,c.player),reload:c.player.weapon.mag===0&&!c.player.weapon.reloading};});
   assert(s.live.count<=initial.plan.activeCap&&s.live.cost<=initial.plan.threatCap);assert(s.incoming>=0&&s.incoming<=initial.plan.queue.length);samples.push(s);
   if(s.fire&&!firing){await page.mouse.down();firing=true;}else if(!s.fire&&firing){await page.mouse.up();firing=false;}
   if(s.reload)await page.keyboard.press('r');if(!s.active)break;
  }}finally{await page.mouse.up();}
  const final=await page.evaluate(()=>{__cf.pause(true);return {kills:__cf.resultInfo().current.kills,boss:__cf.endless.bossSpawned,mutator:__cf.endless.mutator?.id||null,performance:__cfPerf.summary(),cost:cp3eCost};});
  assert(samples.length>10);assert(final.cost.calls>100);assert(samples.some(s=>s.live.count>0));
  report.nativeWindows.push({wave,scope:'20-second normal-speed window; invulnerability/stocked-ammo fixtures; no complete-wave claim',seconds:(Date.now()-start)/1000,family:initial.plan.pattern,cap:initial.plan.activeCap,threat:initial.plan.threatCap,killsBefore:initial.kills,...final,eliminationsDuringWindow:final.kills-initial.kills,samples});
 }
 assert.deepEqual(report.errors,[]);report.passed=true;
 console.log('PASS CP3-E extended',name,JSON.stringify({cycles:report.cycles.length,turret:report.turret,performance:report.performance.map(x=>({p95:x.p95Ms,worst:x.worstMs,actor:x.perActorMs,heap:x.heap}))}));
}finally{writeFileSync(resolve(out,'extended.json'),JSON.stringify(report,null,2));await browser.close();}
