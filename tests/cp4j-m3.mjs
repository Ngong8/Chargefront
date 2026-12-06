import assert from 'node:assert/strict';
import {openSession} from './helpers/cp4d-session.mjs';
const video=process.argv.includes('--video');
const S=await openSession({tag:'j-m3',recordVideo:video,expose:`
window.__i={shots:[],droneShots:0,marks:[]};
const originalEnemyShot=spawnEnemyShot;
spawnEnemyShot=function(...args){if(args[4]?.kind==='droneLaser')__i.droneShots++;return originalEnemyShot(...args);};

__i.setup=()=>{
 campaignProfile.missions.sample_zero.unlocked=true;__cf.startMission('sample_zero','continue_campaign');__cf.skipIntro();__cf.clearTestEnemies();
 __cf.setInvulnerable(true);__cf.suppressAbilityAutonomy(1e6);__cf.setNoSpawn(true);__cf.setNoAggro(true);
 const lab=campaignContent.lab;
 player.pos.set(360,736);for(let i=0;i<120;i++)updateFacilityDoors(1/60);
 const beforeOverride={locked:lab.securityDoor.locked,open:lab.securityDoor.solid.disabled,authorized:campaignRun.worldState.labOverride};
 player.pos.set(373,718);phase=P.M3_OVERRIDE;heldInteract=2;updateInteract(0);
 squadMembers.forEach((m,i)=>m.pos.set(350+i*10,770));
 player.pos.set(360,738);for(let i=0;i<120;i++)updateFacilityDoors(1/60);
 const doors=[lab.securityDoor,lab.accessDoor].map(d=>({id:d.id,base:d.base,locked:d.locked,open:d.solid.disabled,forced:d.forceOpen}));
 player.pos.set(364,774);phase=P.M3_REACH_SAMPLE;startMission3Stabilization();
 for(const m of squadMembers){const fn=m.shoot.bind(m);m.shoot=()=>{const ammo=m.mag;fn();if(m.mag<ammo)__i.shots.push({name:m.def.name,target:m.target.type,t:LJS.time});};}
 __cf.setHud(false);__cf.hideViewmodel(true);return {beforeOverride,doors};
};
__i.posture=()=>({slots:relayDefense.info(),squad:squadMembers.map(m=>({pos:[m.pos.x,m.pos.y],angle:m.angle,hold:m.holdPos,downed:m.downed})),turrets:labTurrets().map(t=>({x:t.pos.x,y:t.pos.y,active:t.active}))});
__i.drone=()=>{const e=new Infested('drone',LJS.vec2(353,753),player);e.skySpawnT=0;e.unburrowing=false;e.z=3.2;e.speed=0;e.hp=e.maxHp=1e6;e.attackT=999;e.syncMesh();return e.tacticalId;};
__i.nearA=()=>{player.pos.set(360,742);__cf.setCoverPose([359,745,4,360,732,2.5]);};
__i.openA=()=>{player.pos.set(360,738);};
__i.nearB=()=>{player.pos.set(360,693);__cf.setCoverPose([357,703,4.5,355,691,2.2]);};
__i.resume=()=>{player.pos.set(364,774);__cf.setCoverPose([378,783,8,359,757,1.6]);};
__i.handoff=()=>{
 __cf.pause(true);
 __cf.damageLabTurret(0,120);
 __cf.damageLabTurret(1,41);
 campaignRun.encounter.t=89.999;
 updateFinalCampaignEncounter(1/60);
 const before=__cf.createCheckpointForTest();
 const transfer={posts:squadMembers.map(m=>relayDefenseSpot(m)),state:campaignRun.encounter.state};
 squadMembers[0].pos.set(360,728);
 updateFinalCampaignEncounter(SAMPLE_TRANSFER_SECONDS);
 const carried={mission:activeMissionId,turrets:__cf.labTurretStates(),locked:campaignContent.lab.securityDoor.locked,squadY:squadMembers[0].pos.y};
 const mixed=JSON.parse(localStorage.cf_campaign_v1).operation.continuedState;
 const resumed=__cf.startMission('break_contact','continue_campaign');
 const mixedTurrets=__cf.labTurretStates();
 __cf.damageLabTurret(1,120);
 const afterDamage=JSON.parse(localStorage.cf_campaign_v1).operation.continuedState;
 __cf.startMission('break_contact','continue_campaign');
 const shotCounts=__cf.labTurretStates().map(t=>t.shots);
 __cf.clearTestEnemies();
 __i.drone();
 for(let i=0;i<12;i++)updateLabSystems(.25);
 const destroyed=__cf.labTurretStates();
 const legacy={...mixed,securityPortalSealed:true,securityPortalRecovery:false};
 delete legacy.labTurretHp;
 __cf.applyMission4Snapshot(legacy);
 const door=campaignContent.lab.securityDoor;
 const approaches=[];
 for(const y of [742,738,728,732]){
    player.pos.set(360,y);
    updateFacilityDoors(2);
    approaches.push({y,locked:door.locked,passable:!__cf.probeBlocked(360,732,1.7,360,738,1.7)});
 }
 __cf.startMission('sample_zero','mission_select');
 __cf.restoreCheckpointForTest(before);
 __cf.damageLabTurret(1,120);
 updateFinalCampaignEncounter(SAMPLE_TRANSFER_SECONDS);
 const bothCarried=__cf.labTurretStates();
 const selected=__cf.startMission('break_contact','mission_select');
 const fresh={locked:campaignContent.lab.securityDoor.locked,turrets:__cf.labTurretStates(),squad:squadMembers.map(m=>[m.pos.x,m.pos.y])};
 return {transfer,carried,mixedHp:mixed.labTurretHp,resumed,mixedTurrets,afterDamageHp:afterDamage.labTurretHp,destroyed,shotCounts,approaches,bothCarried,selected,fresh};
};
__i.live=()=>{__cf.clearTestEnemies();__cf.commandSquad('assist');__cf.setNoSpawn(false);__cf.setNoAggro(false);__i.droneShots=0;__i.shots=[];};
__i.liveRead=()=>({phase:CF_NAMES[phase],shots:__i.droneShots,squadShots:__i.shots.length,turrets:__cf.labTurretStates()});
`});
const marks=[],start=Date.now();
async function segment(key,ms){const mark={key,start:(Date.now()-start)/1000};await S.page.waitForTimeout(ms);mark.end=(Date.now()-start)/1000;marks.push(mark);}
try{
 await S.boot();
 await S.page.addStyleTag({content:'#cf-perf-diagnostics{display:none!important}'});
 const doors=await S.page.evaluate(()=>__i.setup());
 S.rec('doors',doors,r=>{assert.deepEqual(r.beforeOverride,{locked:false,open:true,authorized:false});assert.deepEqual(r.doors.map(x=>[x.id,...x.base,x.locked,x.open,x.forced]),[['lab_security',360,735,false,true,false],['lab_access',360,690,true,false,false]]);});
 if(video){
  await S.page.evaluate(()=>__i.nearA());
  await S.page.waitForTimeout(1100);
  const mark={key:'door-a',start:(Date.now()-start)/1000};
  await S.page.waitForTimeout(400);await S.page.evaluate(()=>__i.openA());
  await S.page.waitForTimeout(3700);mark.end=(Date.now()-start)/1000;marks.push(mark);
 }
 if(video){await S.page.evaluate(()=>__i.nearB());await segment('door-b',3500);}
 await S.page.evaluate(()=>__i.resume());await S.page.waitForTimeout(7000);
 const posts=[[354,775],[359,767],[366,773]];
 const checkPosture=r=>{
  assert.equal(r.slots.filter(Boolean).length,3);
  for(const [i,p] of r.slots.entries()){
   assert(Math.hypot(p.x-posts[i][0],p.y-posts[i][1])<=2);
   assert.equal(r.squad[i].downed,false);
   assert(Math.hypot(p.x-r.squad[i].pos[0],p.y-r.squad[i].pos[1])<2);
   const [x,y]=r.squad[i].pos, angle=r.squad[i].angle+Math.atan2(739-y,360-x);
   assert(Math.abs(Math.atan2(Math.sin(angle),Math.cos(angle)))<.25);
   for(const q of r.slots.slice(i+1))assert(Math.hypot(p.x-q.x,p.y-q.y)>=3);
  }
 };
 S.rec('without_turrets',await S.page.evaluate(()=>__i.posture()),r=>{checkPosture(r);assert(r.turrets.every(t=>!t.active));});
 await S.page.evaluate(()=>__cf.restoreLabTurret());await S.page.waitForTimeout(1000);
 S.rec('with_turrets',await S.page.evaluate(()=>__i.posture()),r=>{checkPosture(r);assert(r.turrets.every(t=>t.active));});
 if(video)await segment('posture',2800);
 await S.page.evaluate(()=>__i.drone());await segment('engagement',5400);
 S.rec('drone_engagement',await S.page.evaluate(()=>__i.shots),r=>assert(r.some(s=>s.target==='drone')));
 const hold=await S.page.evaluate(()=>{__cf.commandSquad('hold');return __i.posture();});await S.page.waitForTimeout(1000);
 S.rec('hold',await S.page.evaluate(()=>__i.posture()),r=>assert(r.squad.every((m,i)=>Math.hypot(m.pos[0]-hold.squad[i].pos[0],m.pos[1]-hold.squad[i].pos[1])<1)));
 if(video){
  await S.page.evaluate(()=>__i.live());
  await S.page.waitForFunction(()=>__i.droneShots>0,undefined,{timeout:65000});
  await segment('pressure',18500);
  S.rec('live_pressure',await S.page.evaluate(()=>__i.liveRead()),r=>{
   assert(r.shots>3&&r.squadShots>0);assert(r.turrets.some(t=>t.hp<120));assert.equal(r.phase,'M3_STABILIZE');
  });
 }
 const mark={key:'handoff',start:(Date.now()-start)/1000};
 const handoff=await S.page.evaluate(()=>{__cf.commandSquad('assist');__cf.setHud(true);return __i.handoff();});
 S.rec('transfer_keeps_squad_posts',handoff.transfer,r=>{
  assert.equal(r.state,'transfer');
  r.posts.forEach((p,i)=>assert(p&&Math.hypot(p.x-posts[i][0],p.y-posts[i][1])<=2));
 });
 S.rec('turret_health_across_m4',handoff,r=>{
  const turretState=turrets=>turrets.map(t=>[t.hp,t.destroyed,t.active]);
  assert.equal(r.carried.mission,'break_contact');
  assert.equal(r.carried.squadY,728);
  assert.deepEqual(turretState(r.carried.turrets),[[0,true,false],[79,false,true]]);
  assert.deepEqual(r.mixedHp,[0,79]);
  assert(r.resumed);
  assert.deepEqual(turretState(r.mixedTurrets),turretState(r.carried.turrets));
  assert.deepEqual(r.afterDamageHp,[0,0]);
  for(const turrets of [r.destroyed,r.bothCarried]) assert.deepEqual(turretState(turrets),[[0,true,false],[0,true,false]]);
  assert.deepEqual(r.destroyed.map(t=>t.shots),r.shotCounts);
 });
 S.rec('containment_door_and_fresh_m4',handoff,r=>{
  assert.equal(r.carried.locked,false);
  assert.deepEqual(r.approaches.map(a=>[a.locked,a.passable]),[[false,false],[false,true],[false,false],[false,true]]);
  assert(r.selected);
  assert.equal(r.fresh.locked,false);
  assert(r.fresh.turrets.every(t=>!t.active));
  assert.deepEqual(r.fresh.squad,posts);
 });
 await S.page.evaluate(()=>{__cf.clearTestEnemies();__cf.pause(false);});
 await S.page.waitForFunction(()=>__cf.phaseName==='M4_BREAK_CONTACT',undefined,{timeout:15000});
 S.rec('selected_m4_squad_by_vial',await S.page.evaluate(()=>__i.posture()),r=>{
  assert(r.squad.every((m,i)=>Math.hypot(m.pos[0]-posts[i][0],m.pos[1]-posts[i][1])<2));
 });
 await S.page.evaluate(()=>{const c=__cf;c.move(385-c.player.pos.x,765-c.player.pos.y);});
 await S.page.waitForFunction(()=>__cf.squad.every(m=>m.pos.x>372),undefined,{timeout:15000});
 S.rec('squad_follows_evacuation',await S.page.evaluate(()=>__i.posture()),r=>{
  assert(r.squad.every(m=>m.pos[0]>372));
 });
 if(video){await S.page.waitForTimeout(4800);mark.end=(Date.now()-start)/1000;marks.push(mark);}
 if(video)S.report.data.videoPath=await S.page.video().path();S.report.data.marks=marks;
}catch(e){S.report.failure=e.stack;console.error(e)}finally{await S.close()}
