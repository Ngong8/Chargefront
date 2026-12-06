// CP4-E-R2 Mission 4 finale browser evidence (Edge or `firefox`). Native proximity trigger driven by real
// W/S key input and the real 60 Hz update loop; Save/Continue through the product's own snapshot and UI paths.
// Fixture state (explicit, test-only): the M4 REACH_LZ checkpoint is applied with the squad positioned near
// the player, one squadmate deliberately downed and far away, and the pursuit timer parked so only the
// ambush source is counted. Nothing forces the encounter: the boss exists only after the player walks in.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {openSession} from './helpers/cp4d-session.mjs';
const baseline=process.argv.includes('--baseline');
const R1='_playtest/m43/cp4/e-r2-20261110/r1-candidate-snapshot/chargefront.html';
const only=process.argv.find(a=>a.startsWith('--only='))?.slice(7),run=s=>!only||only.split(',').includes(s);
const T=await openSession({tag:'r2-m4',sourceHtml:baseline?readFileSync(R1,'utf8'):undefined,expose:`window.__r2={mix:sfxMixStats};`}),{page,report}=T;
const info=()=>page.evaluate(()=>__cf.harvesterInfo());
const shot=async name=>{await page.locator('#cf-perf-diagnostics').evaluate(el=>el.style.display='none').catch(()=>{});await page.screenshot({path:resolve(T.out,name+'.png')});};
async function fixture({x=452,y=150,phase=25,main=1,downedFar=true}={}){
 await page.evaluate(({x,y,phase,main,downedFar})=>{
  const c=__cf;c.startMission('break_contact','mission_select');c.pause(true);c.setNoSpawn(true);c.setNoAggro(false);c.setInvulnerable(true);c.clearTestEnemies();c.suppressAbilityAutonomy(1e6);
  const s=c.createMission4Snapshot();s.extraction.phase=phase;s.extraction.mainIndex=main;s.hostiles=[];s.securityPortalSealed=true;s.securityPortalRecovery=false;
  s.player.position={x,y};s.squad.forEach((m,i)=>{m.position={x:x-3-i*2,y:y+5};m.downed=false;m.hp=Math.max(m.hp,40);});
  if(downedFar){s.squad[2].downed=true;s.squad[2].position={x:380,y:300};}
  c.applyMission4Snapshot(s);c.clearTestEnemies();c.campaignRun.encounter.spawnT=1e9;
  const dx=450-x,dy=80-y;c.player.yaw=Math.atan2(dy,dx);c.player.lastMoveYaw=c.player.yaw;
 },{x,y,phase,main,downedFar});
}
const states=()=>page.evaluate(()=>{const c=__cf,p=c.player;return {phase:c.phaseName,pos:[+p.pos.x.toFixed(2),+p.pos.y.toFixed(2)],dist:+Math.hypot(p.pos.x-450,p.pos.y-80).toFixed(2),obj:c.objectiveText};});
async function hold(key,ms){await page.keyboard.down(key);await page.waitForTimeout(ms);await page.keyboard.up(key);}
const valid=h=>page.evaluate(h=>{const c=__cf,out=[],b=h.sites;if(!b)return null;
 const list=[{type:'boss',...b.boss,r:3.4},...b.elites.map(e=>({...e,r:2.2}))];
 for(const a of list){const hull=a.x>450-6.5-a.r&&a.x<450+8.5+a.r&&a.y>74-2.25-a.r&&a.y<74+2.25+a.r;
  out.push({type:a.type,x:a.x,y:a.y,inSolid:c.insideSolid(a.x,a.y,a.r),hull,fromPlayer:+Math.hypot(a.x-c.player.pos.x,a.y-c.player.pos.y).toFixed(1),
   fromSquad:Math.min(...c.squad.map(m=>Math.hypot(a.x-m.pos.x,a.y-m.pos.y))).toFixed(1)});}
 return out;},h);
try{
 await T.boot();await T.startCampaign();
 if(baseline){
  // R1 candidate (before R2): record the old node-purge gate with the same native walk. No Harvester API exists here.
  await fixture();
  const old=()=>page.evaluate(()=>({phase:__cf.phaseName,objective:__cf.objectiveText,prompt:__cf.interactionPrompt,info:__cf.infestationInfo(),enemies:__cf.enemies.filter(e=>!e.dead&&!e.dying).map(e=>e.type+(e.extractionInfestationNode?':'+e.extractionInfestationNode:''))}));
  await page.evaluate(()=>__cf.pause(false));await page.keyboard.down('w');
  const trace=[];let arrived=false;
  for(let i=0;i<260;i++){await page.waitForTimeout(100);const s=await states();if(i%20===0)trace.push({dist:s.dist,phase:s.phase});if(s.dist<=4){arrived=true;break;}}
  await page.keyboard.up('w');await page.waitForTimeout(500);
  const atShip=await old();await shot('old-1-at-ship-no-boss');
  // Old gate: stand at the beacon, hold E to start the purge, then four nodes with defenders must be cleansed.
  await page.evaluate(()=>{const c=__cf;c.pause(true);c.player.pos.set(466,94);});
  const prompt=await page.evaluate(()=>{__cf.interact(.1);return __cf.interactionPrompt;});
  await page.evaluate(()=>{__cf.startExtraction();});
  const purge=await old();await shot('old-2-node-purge');
  T.rec('old-node-purge-flow',{trace,arrived,atShip,prompt,purge});
 }
 if(!baseline&&run('native')){
  await fixture();
  const start=await info();assert.equal(start.phase,'M4_REACH_LZ');assert.equal(start.state,'idle');assert.equal(start.live.total,0);
  T.rec('before-walk',{start,s:await states()});
  await page.evaluate(()=>__cf.pause(false));await page.waitForTimeout(300);await shot('1-approach-far');
  const trace=[];let hit=null;
  await page.keyboard.down('w');
  for(let i=0;i<200&&!hit;i++){
   await page.waitForTimeout(100);const s=await states(),h=await info();
   if(i%10===0||h.state!=='idle')trace.push({i,phase:s.phase,dist:s.dist,state:h.state,boss:h.live.boss});
   if(h.state!=='idle')hit={s,h};
   if(s.phase==='M4_CALL_EXTRACTION'&&!trace.some(t=>t.shot)){trace.push({armed:true,dist:s.dist,obj:s.obj,shot:true});await shot('2-armed-spore-blocked-transport');}
   else if(s.phase==='M4_CALL_EXTRACTION')trace.push({armed:true,dist:s.dist,obj:s.obj});
  }
  await page.keyboard.up('w');if(!hit)console.log('TRACE',JSON.stringify(trace.slice(-6)),JSON.stringify(await states()));assert(hit,'The native approach triggered the ambush');
  const settle=async()=>{await page.waitForTimeout(1500);return info();};
  await shot('3-trigger');const after=await settle(),pos=await states();await shot('4-ambush-live');
  T.rec('native-trigger',{trace,at:hit.s,after,pos,valid:await valid(after)},r=>{
   assert(r.trace.some(t=>t.armed&&t.dist>15),'Armed (approach phase) strictly before the ambush radius');
   assert(r.at.dist<=15.9,'Trigger distance '+r.at.dist);assert.equal(r.after.phase,'M4_HOLD_LZ');
   assert.equal(r.after.triggers,1);assert.deepEqual(r.after.spawns,{boss:1,elite:3});assert.deepEqual(r.after.live,{boss:1,brute:2,shielded:1,total:4});
   assert(/Harvester/.test(r.after.objective));
   for(const a of r.valid){assert(!a.inSolid&&!a.hull,'valid spawn '+JSON.stringify(a));assert(a.fromPlayer>=12&&a.fromSquad>=12-.01,'party clearance '+JSON.stringify(a));}
   assert(r.after.roars.length===1&&r.after.roars[0].context==='m4_ambush','Exactly one ambush roar receipt');
  });
  // Boundary dithering: leave the radius and cross it repeatedly. No second encounter.
  await hold('s',2500);await hold('w',2500);await hold('s',1500);await hold('w',1500);
  const dither=await info();
  T.rec('boundary-dither',{dither,s:await states()},r=>{assert.equal(r.dither.triggers,1);assert.deepEqual(r.dither.spawns,{boss:1,elite:3});assert.equal(r.dither.live.boss,1);assert.equal(r.dither.roars.length,1);});
  // The fight blocks extraction; one downed far squadmate never mattered.
  const gate=await page.evaluate(()=>{const c=__cf;c.boardExtraction();return {phase:c.phaseName,allowed:c.harvesterInfo().extractionAllowed,downed:c.squad.filter(m=>m.downed).length};});
  T.rec('extraction-blocked-during-boss',gate,r=>{assert.equal(r.phase,'M4_HOLD_LZ');assert(!r.allowed);assert(r.downed>=1);});
  // Simultaneous lethal damage (two sources in one tick) + elites still alive: no softlock, no elite gate.
  const win=await page.evaluate(()=>{const c=__cf,b=c.enemies.find(e=>e.type==='boss'&&!e.dead);b.takeDamage(99999);b.takeDamage(99999);b.die();return c.harvesterInfo().live.boss;});
  await page.waitForTimeout(400);await shot('5-harvester-defeated-extraction-ready');
  const done=await info(),ship=await page.evaluate(()=>__cf.spacecraftInfo());
  T.rec('boss-defeat-unlock',{win,done,ship,infest:await page.evaluate(()=>__cf.infestationInfo())},r=>{
   assert.equal(r.done.phase,'M4_BOARD');assert.equal(r.done.state,'defeated');assert(r.done.extractionAllowed);assert.equal(r.done.nodesCleared,4);
   assert.equal(r.ship.campaignState,'LANDED_EXTRACTION_READY');assert(r.infest.cleared);assert.equal(r.done.roars.length,1,'No roar on defeat');
  });
  const end=await page.evaluate(()=>{const c=__cf;c.boardExtraction();const dep=c.phaseName;const fin=c.completeExtractionDeparture();return {dep,fin,phase:c.phaseName};});
  T.rec('extraction-flow-and-completion',end,r=>{assert.equal(r.dep,'M4_DEPART');assert.equal(r.phase,'DONE');});
 }
 if(!baseline&&run('persistence')){
  const snap=()=>page.evaluate(()=>JSON.parse(JSON.stringify(__cf.createMission4Snapshot())));
  const reapply=s=>page.evaluate(s=>{__cf.applyMission4Snapshot(s);__cf.pause(true);return __cf.harvesterInfo();},s);
  // 1. Save before the approach (armed, within the arming ring but outside the trigger).
  await fixture({x:452,y:112,phase:26,main:2});
  const pre=await snap();assert.equal(pre.extraction.harvester.state,'idle');
  const preApplied=await reapply(pre);
  T.rec('continue-before-approach',preApplied,r=>{assert.equal(r.state,'idle');assert.equal(r.phase,'M4_CALL_EXTRACTION');assert.equal(r.live.total,0);assert.equal(r.spawns.boss,0);});
  // 2. Ambush triggered; boss hurt mid-fight; save during the fight; restore twice.
  await page.evaluate(()=>{__cf.pause(false);});
  await page.evaluate(()=>{const c=__cf;c.player.pos.set(451,91);c.clearHarvesterRoarLog();});
  await page.waitForFunction(()=>__cf.harvesterInfo().state==='active',undefined,{timeout:10000});
  await page.evaluate(()=>{__cf.pause(true);const b=__cf.enemies.find(e=>e.type==='boss'&&!e.dead);b.hp=Math.round(b.maxHp*.42);const e=__cf.enemies.find(e=>e.type==='brute');if(e)e.hp=60;});
  const fight=await snap();const before=await info();
  assert.equal(fight.extraction.harvester.state,'active');assert.equal(fight.extraction.phase,27);
  const a1=await reapply(fight);const a2=await reapply(fight);
  T.rec('continue-during-fight',{before,a1,a2},r=>{
   for(const a of [r.a1,r.a2]){assert.equal(a.state,'active');assert.equal(a.phase,'M4_HOLD_LZ');assert.deepEqual(a.live,r.before.live,'No duplicated or missing ambush actors');
    assert(Math.abs(a.boss.hp-r.before.boss.hp)<2,'Boss HP preserved');assert.equal(a.roars.length,r.before.roars.length,'No synthetic roar on restore');assert.equal(a.respawns,0);}
  });
  // 3. Real UI Continue (page reload) during the fight.
  await page.evaluate(s=>{const profile=JSON.parse(localStorage.cf_campaign_v1);profile.lastMission='break_contact';profile.operation={worldSnapshot:'break_contact',spacecraftState:'LANDED_INFESTED',continuedState:s};localStorage.cf_campaign_v1=JSON.stringify(profile);},fight);
  await page.reload({waitUntil:'domcontentloaded'});await page.waitForFunction(()=>!!window.__cf?.renderer,undefined,{timeout:120000});
  await page.locator('#btn-campaign').click();await page.locator('#btn-continue-campaign').click();await page.locator('#btn-sound-start').click();
  await page.waitForFunction(()=>__cf.missionId==='break_contact'&&__cf.phaseName==='M4_HOLD_LZ',undefined,{timeout:120000});
  await page.waitForTimeout(1500);const ui=await info();
  T.rec('continue-ui-during-fight',ui,r=>{assert.equal(r.state,'active');assert.deepEqual(r.live,before.live);assert(Math.abs(r.boss.hp-before.boss.hp)<2);assert.equal(r.roars.length,0);assert.equal(r.triggers,0,'Restore is not a trigger');});
  // 4. Boss defeated, then save/restore.
  await page.evaluate(()=>{const b=__cf.enemies.find(e=>e.type==='boss'&&!e.dead);b.takeDamage(1e6);});await page.waitForTimeout(500);
  const defeated=await snap();assert.equal(defeated.extraction.harvester.state,'defeated');
  const d1=await reapply(defeated);
  T.rec('continue-after-defeat',d1,r=>{assert.equal(r.state,'defeated');assert.equal(r.phase,'M4_BOARD');assert(r.extractionAllowed);assert.equal(r.live.boss,0);assert.equal(r.nodesCleared,4);});
  // 5. Legacy node-purge checkpoint (phase 27, no harvester block, defenders tagged with a node).
  const legacy=JSON.parse(JSON.stringify(fight));delete legacy.extraction.harvester;legacy.hostiles=legacy.hostiles.map(h=>({...h,extractionNode:'north_west',source:'m4_infestation'}));
  const l1=await reapply(legacy);
  T.rec('continue-legacy-purge-checkpoint',l1,r=>{assert.equal(r.state,'idle');assert.equal(r.phase,'M4_CALL_EXTRACTION');assert.equal(r.live.total,0);});
 }
 if(!baseline&&run('angles')){
  // The ambush must find clear, party-distant sites whichever side of the ship the player arrives from.
  const rows=[];
  for(let k=0;k<12;k++){
   const a=k*Math.PI/6,x=450+Math.cos(a)*15,y=80+Math.sin(a)*15;
   const solid=await page.evaluate(([x,y])=>__cf.insideSolid(x,y,.6),[x,y]);if(solid){rows.push({k,x:+x.toFixed(1),y:+y.toFixed(1),skipped:'player position inside a solid'});continue;}
   await fixture({x,y,phase:26,main:2,downedFar:false});
   await page.evaluate(()=>{const c=__cf;c.pause(true);});
   const h0=await info();await page.evaluate(()=>__cf.startExtraction());const h=await info();
   rows.push({k,x:+x.toFixed(1),y:+y.toFixed(1),before:h0.state,state:h.state,spawns:h.spawns,authoredBoss:h.sites?.boss.authored,sites:await valid(h)});
  }
  T.rec('approach-angles',{rows},r=>{
   const tested=r.rows.filter(x=>!x.skipped);assert(tested.length>=8,'Most approach angles testable');
   for(const row of tested){assert.equal(row.state,'active','angle '+row.k);assert.deepEqual(row.spawns,{boss:1,elite:3},'angle '+row.k);
    for(const a of row.sites){assert(!a.inSolid&&!a.hull,'clear site '+JSON.stringify(a));assert(a.fromPlayer>=12-.01&&Number(a.fromSquad)>=12-.01,'party clearance '+JSON.stringify(a));}}
  });
 }
 if(!baseline&&run('retry')){
  await fixture({x:451,y:92,phase:26,main:2,downedFar:false});
  await page.evaluate(()=>{__cf.pause(false);__cf.clearHarvesterRoarLog();});
  await page.waitForFunction(()=>__cf.harvesterInfo().state==='active',undefined,{timeout:10000});
  await page.evaluate(()=>{__cf.pause(true);const b=__cf.enemies.find(e=>e.type==='boss'&&!e.dead);b.hp=Math.round(b.maxHp*.5);});
  const mid=await info();
  await page.evaluate(()=>{__cf.setInvulnerable(false);__cf.player.shield=0;__cf.damagePlayer(10000);});
  await page.locator('#btn-result-retry').click();
  await page.waitForFunction(()=>window.__cf?.renderer&&!__cf.player.dead&&document.querySelector('#start-screen').classList.contains('hidden'),undefined,{timeout:120000});
  await page.evaluate(()=>{__cf.pause(true);});await page.waitForTimeout(300);
  const retried=await info();
  // The product's player-death Retry is a fresh mission start (fresh:true, no continuedState): the old encounter must not survive it.
  T.rec('death-retry',{mid,retried},r=>{assert.equal(r.mid.live.boss,1);assert.equal(r.retried.state,'idle');assert(['DEPLOY','M4_BREAK_CONTACT'].includes(r.retried.phase));assert.equal(r.retried.live.total,0,'No Harvester or elite carried across Retry');assert.equal(r.retried.nodesCleared,0);assert.equal(r.retried.triggers,0);});
  await page.evaluate(()=>{__cf.startMission('break_contact','mission_select');__cf.pause(true);});
  const reentry=await info();
  T.rec('mission-select-reentry',reentry,r=>{assert.equal(r.state,'idle');assert(['DEPLOY','M4_BREAK_CONTACT'].includes(r.phase));assert.equal(r.live.total,0);assert.equal(r.nodesCleared,0);assert.equal(r.triggers,0);});
 }
 if(!baseline&&run('transition')){
  // M3 -> M4 chapter transition with a clean run: the finale begins idle and untriggered.
  await page.evaluate(()=>{const c=__cf;c.resetCampaignProgress();});
  await T.boot();await T.startCampaign();
  const t=await info();
  T.rec('chapter-transition-clean',t,r=>{assert.equal(r.state,'idle');assert.equal(r.live.total,0);assert.equal(r.triggers,0);assert.equal(r.nodesCleared,0);});
 }
}catch(e){console.log('FAIL',e.stack);report.failure=e.message;}
finally{await T.close();}
