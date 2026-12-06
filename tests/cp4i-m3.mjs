import assert from 'node:assert/strict';
import {openSession} from './helpers/cp4d-session.mjs';
const video=process.argv.includes('--video');
const S=await openSession({tag:'i-m3',recordVideo:video,expose:`
window.__i={shots:[],marks:[]};
__i.setup=()=>{
 campaignProfile.missions.sample_zero.unlocked=true;__cf.startMission('sample_zero','mission_select');__cf.skipIntro();__cf.clearTestEnemies();
 __cf.setInvulnerable(true);__cf.suppressAbilityAutonomy(1e6);__cf.setNoSpawn(true);__cf.setNoAggro(true);
 const lab=campaignContent.lab;
 player.pos.set(360,736);for(let i=0;i<120;i++)updateFacilityDoors(1/60);
 const beforeOverride={locked:lab.securityDoor.locked,open:lab.securityDoor.solid.disabled,authorized:campaignRun.worldState.labOverride};
 player.pos.set(373,718);phase=P.M3_OVERRIDE;heldInteract=2;updateInteract(0);
 squadMembers.forEach((m,i)=>m.pos.set(350+i*10,770));
 player.pos.set(360,736);for(let i=0;i<120;i++)updateFacilityDoors(1/60);
 const doors=[lab.securityDoor,lab.accessDoor].map(d=>({id:d.id,base:d.base,locked:d.locked,open:d.solid.disabled}));
 player.pos.set(364,774);phase=P.M3_REACH_SAMPLE;startMission3Stabilization();
 for(const m of squadMembers){const fn=m.shoot.bind(m);m.shoot=()=>{const ammo=m.mag;fn();if(m.mag<ammo)__i.shots.push({name:m.def.name,target:m.target.type,t:LJS.time});};}
 __cf.setHud(false);__cf.hideViewmodel(true);return {beforeOverride,doors};
};
__i.posture=()=>({slots:relayDefense.info(),squad:squadMembers.map(m=>({pos:[m.pos.x,m.pos.y],angle:m.angle,hold:m.holdPos,downed:m.downed})),turrets:labTurrets().map(t=>({x:t.pos.x,y:t.pos.y,active:t.active}))});
__i.drone=()=>{const e=new Infested('drone',LJS.vec2(360,742),player);e.skySpawnT=0;e.unburrowing=false;e.z=3.2;e.speed=0;e.hp=e.maxHp=1e6;e.attackT=999;e.syncMesh();return e.tacticalId;};
__i.nearA=()=>{player.pos.set(360,742);__cf.setCoverPose([359,745,4,360,732,2.5]);};
__i.openA=()=>{player.pos.set(360,738);};
__i.nearB=()=>{player.pos.set(360,693);__cf.setCoverPose([357,703,4.5,355,691,2.2]);};
__i.resume=()=>{player.pos.set(364,774);__cf.setCoverPose([378,783,8,359,757,1.6]);};
__i.handoff=()=>{campaignRun.encounter.t=89.999;updateFinalCampaignEncounter(1/60);campaignRun.encounter.transferT=999;updateFinalCampaignEncounter(1/60);return __cf.missionId;};
`});
const marks=[],start=Date.now();
async function segment(key,ms){const mark={key,start:(Date.now()-start)/1000};await S.page.waitForTimeout(ms);mark.end=(Date.now()-start)/1000;marks.push(mark);}
try{
 await S.boot();
 await S.page.addStyleTag({content:'#cf-perf-diagnostics{display:none!important}'});
 const doors=await S.page.evaluate(()=>__i.setup());
 S.rec('doors',doors,r=>{assert.deepEqual(r.beforeOverride,{locked:false,open:true,authorized:false});assert.deepEqual(r.doors.map(x=>[x.id,...x.base,x.locked,x.open]),[['lab_security',360,735,false,true],['lab_access',360,690,true,false]]);});
 if(video){
  await S.page.evaluate(()=>__i.nearA());
  await S.page.waitForTimeout(1100);
  const mark={key:'door-a',start:(Date.now()-start)/1000};
  await S.page.waitForTimeout(400);await S.page.evaluate(()=>__i.openA());
  await S.page.waitForTimeout(3700);mark.end=(Date.now()-start)/1000;marks.push(mark);
 }
 if(video){await S.page.evaluate(()=>__i.nearB());await segment('door-b',3500);}
 await S.page.evaluate(()=>__i.resume());await S.page.waitForTimeout(7000);
 const checkPosture=r=>{
  assert.equal(r.slots.filter(Boolean).length,3);
  for(const [i,p] of r.slots.entries()){
   assert(p.y>Math.max(...r.turrets.map(t=>t.y))+2);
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
 S.rec('drone_engagement',await S.page.evaluate(()=>__i.shots),r=>assert(new Set(r.filter(s=>s.target==='drone').map(s=>s.name)).size>=2));
 const hold=await S.page.evaluate(()=>{__cf.commandSquad('hold');return __i.posture();});await S.page.waitForTimeout(1000);
 S.rec('hold',await S.page.evaluate(()=>__i.posture()),r=>assert(r.squad.every((m,i)=>Math.hypot(m.pos[0]-hold.squad[i].pos[0],m.pos[1]-hold.squad[i].pos[1])<1)));
 if(video){const mark={key:'handoff',start:(Date.now()-start)/1000};await S.page.evaluate(()=>{__cf.setHud(true);__i.handoff()});await S.page.waitForFunction(()=>__cf.missionId==='break_contact',undefined,{timeout:8000});await S.page.waitForTimeout(4800);mark.end=(Date.now()-start)/1000;marks.push(mark);}
 if(video)S.report.data.videoPath=await S.page.video().path();S.report.data.marks=marks;
}catch(e){S.report.failure=e.stack;console.error(e)}finally{await S.close()}
