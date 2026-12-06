// CP4-B: physical fixtures plus native input and normal-speed actor updates.
// Every run requires a fresh evidence directory; prior artifacts are never overwritten.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs';
import {resolve,sep} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createServer} from 'node:http';
import {createHash} from 'node:crypto';
import {campaignClick} from './menu-helpers.mjs';
const arg=(key,fallback)=>process.argv.find(s=>s.startsWith('--'+key+'='))?.split('=').slice(1).join('=')??fallback;
const name=process.argv.includes('firefox')?'firefox':'edge',baseline=process.argv.includes('--baseline'),section=arg('section','all');
const out=resolve(process.env.CF_ARTIFACT_DIR||'_playtest/m43/cp4/b-20261108/'+name+'-'+(baseline?'before':'after')+'-'+section);
assert(!existsSync(out),'Use a fresh evidence directory');mkdirSync(out,{recursive:true});
const pkg=process.env.PLAYWRIGHT_PACKAGE||'C:/Program Files/WindowsApps/OpenAI.CodexPrimaryRuntime.v26-1105-1297-0_26.1105.1297.0_x64__3k8sg7r9htsxt/dependencies/node/node_modules/playwright/index.mjs';
const {chromium,firefox}=await import(pathToFileURL(pkg).href);
let html=readFileSync(baseline?'_playtest/m43/cp4/b-20261108/chargefront.html':'chargefront.html','utf8');
const sourceHashes={html:createHash('sha256').update(html).digest('hex'),navigation:baseline?null:createHash('sha256').update(readFileSync('src/squad-navigation.js')).digest('hex')};
html=html.replace('https://unpkg.com/three@0.160.0/build/three.module.js','/_playtest/m43/cp3/e-a/runtime/three.js').replace('https://cdn.jsdelivr.net/npm/littlejsengine@1.18.25/dist/littlejs.esm.min.js','/_playtest/m43/cp3/e-a/runtime/littlejs.js');
// Deterministic fixtures override only navigation time/frame while simulation is paused.
// Native movement and performance sections do not use that override.
html=html.replace(/(<script type="module">[\s\S]*?)(<\/script>)/,(_,body,end)=>body+'\nwindow.__cp4nav = '+(baseline?'null':'squadNavigation')+';\n'+end);
const root=resolve('.'),server=createServer((req,res)=>{try{
 const path=resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(!path.startsWith(root+sep))throw Error('Outside root');
 res.setHeader('Content-Type',path.endsWith('.html')?'text/html':path.endsWith('.js')?'text/javascript':path.endsWith('.wav')?'audio/wav':path.endsWith('.ogg')?'audio/ogg':path.endsWith('.mp3')?'audio/mpeg':'application/octet-stream');
 res.end(path===resolve('chargefront.html')?html:readFileSync(path));
}catch{res.statusCode=404;res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const browser=await(name==='edge'?chromium:firefox).launch(name==='edge'?{headless:!process.argv.includes('--headed'),executablePath:process.env.CHROME_PATH||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',args:['--enable-unsafe-swiftshader']}:{headless:!process.argv.includes('--headed'),executablePath:process.env.FIREFOX_PATH||'C:/Users/User/AppData/Local/ms-playwright/firefox-1572/firefox/firefox.exe',...(process.env.CF_PRECISE_TIMERS?{firefoxUserPrefs:{'privacy.reduceTimerPrecision':false}}:{})});
const page=await browser.newPage({viewport:{width:1280,height:720}}),report={name,baseline,section,version:browser.version(),sourceHashes,preciseTimers:!!process.env.CF_PRECISE_TIMERS,errors:[],fixtures:[],native:[],performance:[],protected:{}};
page.on('pageerror',e=>report.errors.push(e.message));
const url=`http://127.0.0.1:${server.address().port}/chargefront.html?perfDiagnostics=1&endlessFixture=1`;
const quiet=()=>page.evaluate(()=>{const c=__cf;c.setNoSpawn(true);c.setNoAggro(true);c.setInvulnerable(true);c.clearTestEnemies();c.suppressAbilityAutonomy(1e6);});
const snap=()=>page.evaluate(()=>({player:[__cf.player.pos.x,__cf.player.pos.y],squad:__cf.squadInfo(),nav:__cf.squadNavigationInfo?.()}));
async function boot(){await page.goto(url);await page.waitForFunction(()=>!!window.__cf?.renderer,undefined,{timeout:120000});}
async function capture(label){await page.screenshot({path:resolve(out,label+'.png')});}
try{
 await boot();await campaignClick(page);await page.locator('[data-sound-mode="full"]').click();await page.locator('#btn-sound-start').click();
 await page.waitForFunction(()=>__cf.intro&&!__cf.intro.prewarmPending,undefined,{timeout:120000});await page.keyboard.press('Enter');await quiet();
 report.nativeDeployment=await page.evaluate(()=>({mission:__cf.missionId,phase:__cf.phaseName,squad:__cf.squad.length}));
 // Unlock the authored mission-select fixtures through existing completion hooks.
 await page.evaluate(()=>{for(let i=0;i<3;i++)__cf.completeMission();});await quiet();
 if(section==='all'||section==='fixtures'){
  for(const scenario of ['wall','wall-touch','concave-props','prop-goal','corridor','door-change','three-interruptions']){
   const row=await page.evaluate(({scenario,baseline})=>{
    const c=__cf;c.pause(true);const all=c.solidsForTest(),kept=all.slice();all.length=0;
    const box=(x0,y0,x1,y1)=>({x0,y0,x1,y1,topY:9,bottomY:-100});
    const fixtures=scenario==='concave-props'?[box(400,410,425,412),box(400,428,425,430),box(423,412,425,428)]:scenario==='corridor'?[box(410,414,445,418),box(410,422,445,426)]:scenario==='door-change'?[box(420,400,421,418),box(420,422,421,440),box(420,418,421,422)]:[box(420,410,422,430)];
    all.push(...fixtures);const actors=c.squad,goals=actors.map((m,i)=>({x:435,y:420+(i-1)*(scenario==='corridor'?1:3)}));
    if(scenario==='prop-goal')goals.forEach((g,i)=>{g.x=421;g.y=418+i*2;});
    actors.forEach((m,i)=>{m.pos.set(scenario==='wall-touch'?419.6:scenario==='concave-props'?415:410,420+(i-1)*1.2);m.z=c.terrainHeight(m.pos.x,m.pos.y);m.squadNav=null;});
    const nav=window.__cp4nav,steer=nav?.steer;
    if(nav){nav.reset();nav.steer=(a,g)=>steer(a,g,window.__fixtureTime,window.__fixtureFrame,1/60);}
    const history=[],cost=[],start=performance.now();let maxPlans=0;
    try{
     for(let tick=0;tick<900;tick++){
      window.__fixtureTime=tick/60;window.__fixtureFrame=tick;
      if(scenario==='door-change'&&tick===180)fixtures[2].disabled=true;
      if(scenario==='door-change'&&tick===390)fixtures[2].disabled=false;
      if(scenario==='door-change'&&tick===450)fixtures[2].disabled=true;
      if(scenario==='three-interruptions'&&tick>=240&&tick<480)goals.forEach(g=>g.x=Math.floor(tick/60)%2?410:435);
      if(scenario==='three-interruptions'&&tick===480)goals.forEach(g=>g.x=435);
      const before=nav?.stats().plans||0,t=performance.now();
      for(let i=0;i<actors.length;i++)actors[i].moveToward(goals[i],1/60,1,.15);
      cost.push(performance.now()-t);maxPlans=Math.max(maxPlans,(nav?.stats().plans||0)-before);
      if(tick%60===0)history.push(actors.map(m=>[m.pos.x,m.pos.y]));
     }
     cost.sort((a,b)=>a-b);
     return {scenario,secondsSimulated:15,wallMs:performance.now()-start,maxPlans,history,goals,end:actors.map(m=>({pos:[m.pos.x,m.pos.y],inside:c.insideSolid(m.pos.x,m.pos.y),nav:m.squadNav?{status:m.squadNav.status,goal:m.squadNav.goal,blocked:m.squadNav.blockedFor,recoveries:m.squadNav.recoveries}:null})),stats:nav?.stats(),timing:{p95:cost[Math.floor(cost.length*.95)],p99:cost[Math.floor(cost.length*.99)],max:cost.at(-1)}};
    }finally{if(nav)nav.steer=steer;all.length=0;all.push(...kept);actors.forEach(m=>m.squadNav=null);}
   },{scenario,baseline});
   report.fixtures.push(row);console.log('FIXTURE',name,baseline?'before':'after',JSON.stringify(row));
   if(!baseline){assert(row.maxPlans<=1);assert(row.end.every(m=>!m.inside));assert(row.end.every((m,i)=>Math.hypot(m.pos[0]-(m.nav?.goal?.x??row.goals[i].x),m.pos[1]-(m.nav?.goal?.y??row.goals[i].y))<1.1),scenario+' arrival');}
  }
 }
 if(section==='all'||section==='native'){
  for(const mission of (arg('mission','')?[arg('mission','')]:['power_through','sample_zero','break_contact'])){
   await page.evaluate(mission=>{const c=__cf;c.startMission(mission,'mission_select');if(c.missionId!==mission)throw Error('Mission fixture denied: '+c.missionId);c.skipIntro();c.pause(true);if(mission==='power_through')c.setPhase(18);c.setNoSpawn(true);c.setNoAggro(true);c.clearTestEnemies();c.suppressAbilityAutonomy(1e6);const m4=mission==='break_contact';c.move((m4?456:360)-c.player.pos.x,(m4?752:608)-c.player.pos.y);c.player.yaw=m4?Math.PI:Math.PI/2;c.player.pitch=0;for(let i=0;i<3;i++){const m=c.squad[i];m.pos.set(m4?468+i:400+i*1.2,m4?748+i*2:638+i*2);m.z=c.terrainHeight(m.pos.x,m.pos.y);m.squadNav=null;m.target=null;m.lastSeenTarget=null;}c.pause(false);},mission);
   // Real command key, native walking through the front door, real actor updates.
   await page.keyboard.down('4');await page.waitForTimeout(180);await page.keyboard.up('4');
   await page.keyboard.down('w');try{await page.waitForFunction(mission=>mission==='break_contact'?__cf.player.pos.x<395:__cf.player.pos.y>638,mission,{timeout:22000});}finally{await page.keyboard.up('w');}
   await page.waitForTimeout(17000);let state=await snap();
   state.diagnostics=await page.evaluate(()=>({doors:__cf.facilityDoors.map(d=>({id:d.id,base:d.base,open:d.openT,locked:d.locked,disabled:d.solid.disabled})),frontSolids:__cf.solidsForTest().filter(s=>!s.disabled&&!s.overhead&&s.x0<375&&s.x1>345&&s.y0<625&&s.y1>612).map(s=>({...s})),approachPoints:[[360,610],[360,615],[360,621],[360,625]].map(([x,y])=>({x,y,inside:__cf.insideSolid(x,y)})),plans:__cf.squad.map(m=>window.__cp4nav?.plan(m.pos,m.formationSpot(),m.slot))}));
   report.native.push({mission,leg:'ingress',...state});await capture(mission+'-ingress');
   console.log('NATIVE',name,mission,'ingress',JSON.stringify({player:state.player,squad:state.squad.map(m=>m.position),plans:state.nav?.plans,timing:state.nav?.timing}));
   if(!baseline)assert(state.squad.every(m=>mission==='break_contact'?m.position.x>330&&m.position.x<409:m.position.x>331&&m.position.x<389&&m.position.y>619&&m.position.y<659),mission+' squad ingress');
   if(mission==='sample_zero'){
    await page.keyboard.down('w');try{await page.waitForFunction(()=>__cf.player.pos.y>710,undefined,{timeout:22000});}finally{await page.keyboard.up('w');}
    await page.waitForTimeout(10000);const inner=await snap();report.native.push({mission,leg:'vault-decon-lab',...inner});await capture(mission+'-inner');
    if(!baseline)assert(inner.squad.every(m=>m.position.y>691&&m.position.y<735),'M3 inner doors');
   }
   // Native turn/reversal and exit, with no follower relocation.
   await page.evaluate(mission=>{__cf.player.yaw=mission==='break_contact'?0:-Math.PI/2;},mission);await page.keyboard.down('w');try{await page.waitForFunction(mission=>mission==='break_contact'?__cf.player.pos.x>465:__cf.player.pos.y<602,mission,{timeout:32000});}finally{await page.keyboard.up('w');}
   await page.waitForTimeout(14000);state=await snap();report.native.push({mission,leg:'exit',...state});await capture(mission+'-exit');
   if(!baseline)assert(state.squad.every(m=>mission==='break_contact'?m.position.x>451:m.position.y<618),mission+' squad exit');
  }
 }
 if(section==='all'||section==='perf'){
  // Same live actors, terrain and viewport. Wrapping measures the entire existing
  // moveToward call in both versions, including steering/collision/separation.
  await page.evaluate(()=>{const c=__cf;c.startMission('sample_zero','mission_select');c.skipIntro();c.pause(true);c.setNoSpawn(true);c.setNoAggro(false);c.clearTestEnemies();c.suppressAbilityAutonomy(1e6);c.move(450-c.player.pos.x,160-c.player.pos.y);c.commandSquad('hold');for(let i=0;i<3;i++){c.squad[i].pos.set(446+i*3,155);c.squad[i].z=c.terrainHeight(446+i*3,155);c.squad[i].targetT=1e8;c.squad[i].target=null;c.squad[i].lastSeenTarget=null;c.squad[i].fireT=1e8;}const proto=c.squad[0].constructor.prototype,move=proto.moveToward;window.__navCosts=[];window.__renderId=0;window.__perfStart=performance.now();const frame=()=>{__renderId++;const t=(performance.now()-__perfStart)/1000;for(let i=0;i<3;i++)c.squad[i].holdPos.set(450+Math.sin(t*.7)*8+(i-1)*3,160+Math.cos(t*.7)*8);requestAnimationFrame(frame)};requestAnimationFrame(frame);proto.moveToward=function(...args){const t=performance.now();try{return move.apply(this,args)}finally{const last=__navCosts.at(-1);if(last?.frame===__renderId)last.ms+=performance.now()-t;else __navCosts.push({frame:__renderId,ms:performance.now()-t});}};});
  for(const count of [0,12,24]){
   await page.evaluate(count=>{const c=__cf;c.pause(true);c.clearTestEnemies();for(let i=0;i<count;i++){const e=c.spawnTestEnemy(['skitter','drone','brute'][i%3],Math.cos(i)*30,Math.sin(i)*30);e.hp=e.maxHp=1e8;e.attackT=e.spitT=e.specialT=1e8;}c.pause(false);},count);
   await page.waitForTimeout(2500);await page.evaluate(()=>{__navCosts.length=0;__cfPerf.reset();});await page.waitForTimeout(8000);
   const row=await page.evaluate(count=>{const c=__cf;c.pause(true);const values=__navCosts.map(s=>s.ms).sort((a,b)=>a-b);return {enemies:count,moveSamples:values.length,navigation:{p95:values[Math.floor((values.length-1)*.95)]||0,p99:values[Math.floor((values.length-1)*.99)]||0,max:values.at(-1)||0},frames:__cfPerf.summary(),nav:c.squadNavigationInfo?.(),squad:c.squadInfo()};},count);report.performance.push(row);console.log('PERF',name,baseline?'before':'after',JSON.stringify({enemies:count,navigation:row.navigation,frameP95:row.frames.p95Ms,worst:row.frames.worstMs,counters:row.frames.counters}));
  }
 }
 if(section==='all'||section==='protected'){
  await page.evaluate(()=>{const c=__cf;c.startMission('sample_zero','new_campaign');c.skipIntro();c.setNoSpawn(true);c.setNoAggro(true);c.clearTestEnemies();c.suppressAbilityAutonomy(1e6);c.move(360-c.player.pos.x,644-c.player.pos.y);c.player.yaw=Math.PI/2;c.player.pitch=0;c.combat.cartridges=3;c.squad.forEach((m,i)=>{m.pos.x=c.player.pos.x+[2,-2,0][i];m.pos.y=c.player.pos.y+[-2,-2,-3][i];m.z=c.terrainHeight(m.pos.x,m.pos.y);m.reserve=1;m.hp=m.maxHp;m.shield=m.maxShield;});c.pause(false);});   // CP4-M-R1: T serves only a squadmate within 5 m and in sight
  for(const [key,command] of [['5','spread'],['6','hold'],['4','assist']]){await page.keyboard.down(key);await page.waitForTimeout(180);await page.keyboard.up(key);assert.equal(await page.evaluate(()=>__cf.command),command);}
  const before=await page.evaluate(()=>({player:__cf.combat.cartridges,squad:__cf.squad.map(m=>m.reserve)}));await page.keyboard.down('t');await page.waitForTimeout(180);await page.keyboard.up('t');
  const after=await page.evaluate(()=>({player:__cf.combat.cartridges,squad:__cf.squad.map(m=>m.reserve)}));assert.equal(before.player-after.player,1);assert.equal(after.squad.reduce((a,b)=>a+b)-before.squad.reduce((a,b)=>a+b),1);report.protected.transfer={before,after};
  await page.keyboard.down('6');await page.waitForTimeout(150);await page.keyboard.up('6');const mag=await page.evaluate(()=>__cf.player.weapon.mag);await page.mouse.down();await page.waitForTimeout(600);await page.mouse.up();assert(await page.evaluate(()=>__cf.player.weapon.mag)<mag);report.protected.playerFired=true;
  await page.keyboard.down('z');await page.waitForTimeout(180);await page.keyboard.up('z');assert(await page.evaluate(()=>__cf.squad[0].bulwarkT)>0);report.protected.manualBulwark=true;
  await page.evaluate(()=>{const c=__cf;c.commandSquad('hold');for(let i=0;i<3;i++){const m=c.squad[i];m.pos.set(356+i*2,640);m.holdPos.set(m.pos.x,m.pos.y);m.z=c.terrainHeight(m.pos.x,m.pos.y);m.hp=m.maxHp-40;m.shield=0;m.fireT=0;m.targetT=0;}c.player.hp=50;c.player.shield=0;window.__protectedEnemy=c.spawnTestEnemy('brute',0,9);__protectedEnemy.hp=__protectedEnemy.maxHp=1e5;__protectedEnemy.speed=0;__protectedEnemy.attackT=1e6;window.__protectedMags=c.squad.map(m=>m.mag);});
  for(const key of ['f','x','y']){await page.keyboard.down(key);await page.waitForTimeout(180);await page.keyboard.up(key);}
  await page.waitForTimeout(2200);
  report.protected.abilitiesAndSquadCombat=await page.evaluate(()=>({commanderCd:__cf.player.abilityCd,playerHp:__cf.player.hp,medicCd:__cf.squad[1].abilityCd,designatorCd:__cf.squad[2].abilityCd,marked:__protectedEnemy.markedT,mags:__cf.squad.map(m=>m.mag),before:__protectedMags}));
  assert(report.protected.abilitiesAndSquadCombat.commanderCd>0&&report.protected.abilitiesAndSquadCombat.playerHp>50&&report.protected.abilitiesAndSquadCombat.medicCd>0&&report.protected.abilitiesAndSquadCombat.designatorCd>0&&report.protected.abilitiesAndSquadCombat.marked>0);
  assert(report.protected.abilitiesAndSquadCombat.mags.every((mag,i)=>mag<report.protected.abilitiesAndSquadCombat.before[i]),'All three default squad roles fire');
  const saved=await page.evaluate(()=>{const c=__cf;c.clearTestEnemies();if(!c.checkpoint())throw Error('Persistent checkpoint rejected');return {combat:c.combat.snapshot(),squad:c.squad.map(m=>({mag:m.mag,reserve:m.reserve})),command:c.command};});
  await page.reload();await page.waitForFunction(()=>!!window.__cf?.renderer,undefined,{timeout:120000});await campaignClick(page,'btn-continue-campaign');await page.locator('#btn-sound-start').click();await page.waitForFunction(()=>__cf.missionId==='sample_zero'&&__cf.runOrigin==='continue_campaign',undefined,{timeout:120000});
  const restored=await page.evaluate(()=>({combat:__cf.combat.snapshot(),squad:__cf.squad.map(m=>({mag:m.mag,reserve:m.reserve})),command:__cf.command}));assert.deepEqual(restored,saved);report.protected.continue={saved,restored};
 }
 if(section==='endless'){
  report.endless=[];
  for(const arena of ['valley','crater','ridges']){
   const savedArena=await page.evaluate(arena=>{const c=__cf;c.startEndlessMode();c.pause(true);const save=c.endlessSaveInfo();save.arena=arena;save.run.worldSeed=430040;return save;},arena);
   await page.reload();await page.waitForFunction(()=>!!window.__cf?.renderer,undefined,{timeout:120000});
   // Install the explicit fixture after the old document's legitimate unload
   // save, so that save ownership cannot overwrite the requested test arena.
   await page.evaluate(save=>{localStorage.cf_endless_v1=JSON.stringify(save);},savedArena);
   await page.locator('#btn-endless').click();await page.locator('#btn-endless-continue').click();await page.locator('#btn-sound-start').click();
   await page.waitForFunction(()=>__cf.mode==='endless',undefined,{timeout:120000});await page.evaluate(()=>__cf.waitCombatPreparation());await quiet();
   const initial=await page.evaluate(()=>({arena:__cf.endless.arena.id,combat:__cf.combat.snapshot(),squad:__cf.squad.map(m=>({mag:m.mag,reserve:m.reserve}))}));assert.equal(initial.arena,arena);
   await page.keyboard.down('4');await page.waitForTimeout(180);await page.keyboard.up('4');
   for(const [x,y] of [[400,410],[413,405],[430,442],[455,435]]){
    const deadline=Date.now()+20000;await page.keyboard.down('w');await page.keyboard.down('Shift');
    try{while(Date.now()<deadline){const d=await page.evaluate(({x,y})=>{__cf.player.yaw=Math.atan2(y-__cf.player.pos.y,x-__cf.player.pos.x);__cf.player.pitch=0;return Math.hypot(x-__cf.player.pos.x,y-__cf.player.pos.y);},{x,y});if(d<1)break;await page.waitForTimeout(100);}assert(Date.now()<deadline,'Endless native walk '+arena+' '+x+','+y);}
    finally{await page.keyboard.up('w');await page.keyboard.up('Shift');}
   }
   await page.waitForTimeout(7000);const state=await snap();const after=await page.evaluate(()=>({arena:__cf.endless.arena.id,combat:__cf.combat.snapshot(),squad:__cf.squad.map(m=>({mag:m.mag,reserve:m.reserve}))}));
   assert.deepEqual(after,initial,'Walking never refills or consumes ammunition');assert(state.squad.every(m=>Math.hypot(m.position.x-state.player[0],m.position.y-state.player[1])<12),'Endless squad recovery '+arena);
   report.endless.push({arena,initial,after,...state});await capture('endless-'+arena);console.log('ENDLESS',name,arena,'native walk and squad recovery PASS');
  }
 }
 assert.deepEqual(report.errors,[]);report.passed=true;
}catch(e){report.failure=e.stack;throw e;}finally{writeFileSync(resolve(out,'report.json'),JSON.stringify(report,null,2));await browser.close();await new Promise(r=>server.close(r));}
console.log('PASS CP4-B browser',name,baseline?'before':'after',section);
