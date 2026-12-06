import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {openSession} from './helpers/cp4d-session.mjs';
const incoming=process.argv.includes('--incoming'),turretOnly=process.argv.includes('--turret-only');
const S=await openSession({tag:'h-motion-review',recordVideo:true,sourceHtml:incoming?readFileSync('_playtest/m43/cp4/h-20261115/baseline/chargefront.html','utf8'):undefined,expose:readFileSync('tests/helpers/cp4gr1-scene.js','utf8')+`
window.__hr={traces:[],t:null,e:null};
__hr.quiet=()=>{__cf.setNoSpawn(true);__cf.setNoAggro(true);__cf.setInvulnerable(true);__cf.suppressAbilityAutonomy(1e6);__cf.setHud(false);__cf.hideViewmodel(true);__cf.clearTestEnemies();};
__hr.turret=()=>{
 __cf.startMission('sample_zero','mission_select');__cf.skipIntro();__hr.quiet();__cf.pause(true);
 campaignRun.worldState.securityTurret=true;const t=labTurrets()[0];t.active=true;t.hp=120;t.destroyed=false;t.fireT=0;t.aimYaw.rotation.z=Math.PI;t.aimPitch.rotation.y=0;
 player.pos.set(360,770);player.zPos=0;squadMembers.forEach((m,i)=>{m.pos.set(370+i*2,790);m.holdPos.set(m.pos.x,m.pos.y)});
 const ground=new Infested('skitter',LJS.vec2(t.pos.x+10,t.pos.y),player),fly=new Infested('drone',LJS.vec2(t.pos.x+200,t.pos.y),player);
 for(const e of [ground,fly]){e.skySpawnT=0;e.unburrowing=false;e.speed=0;e.hp=e.maxHp=1e6;e.shield=0;e.attackT=999;e.z=0;e.syncMesh();}
 __hr.t=t;__hr.ground=ground;__hr.fly=fly;__hr.traces=[];
 const render=t.barrel.onBeforeRender;t.barrel.onBeforeRender=function(...args){render.apply(this,args);const dir=new THREE.Vector3(0,1,0).transformDirection(this.matrixWorld);__hr.traces.push({ms:performance.now(),yaw:Math.atan2(dir.y,dir.x),pitch:Math.atan2(dir.z,Math.hypot(dir.x,dir.y)),logical:t.aimYaw.rotation.z,base:t.group.quaternion.toArray(),shots:t.shots,target:t.target?.type});};
 __cf.setCoverPose([t.pos.x+5,t.pos.y-10,5.8,t.pos.x,t.pos.y,1.6]);__hr.switch(0,false);__cf.pause(false);
};
__hr.switch=(angle,flying,missing=false)=>{
 const t=__hr.t,e=flying?__hr.fly:__hr.ground,other=flying?__hr.ground:__hr.fly;
 other.pos.set(t.pos.x+200,t.pos.y);other.syncMesh();e.pos.set(t.pos.x+Math.cos(angle)*10,t.pos.y+Math.sin(angle)*10);e.z=terrainHeight(e.pos.x,e.pos.y)+(flying?5:0);e.syncMesh();e.dead=missing;t.scanT=0;
};
__hr.endless=()=>{
 campaignProfile.campaignComplete=true;campaignProfile.missions.break_contact.completed=true;startEndless({});__hr.quiet();__cf.pause(true);endlessRun.wave=10;endlessRun.waveActive=true;endlessRun.budgetLeft=1;
 const t=buildEndlessTurret({x:400,y:420},false);t.fireT=0;t.yaw=t.head.rotation.z=Math.PI;__hr.t=t;__hr.traces=[];
 __hr.ground=new Infested('skitter',LJS.vec2(410,420),player);__hr.fly=new Infested('drone',LJS.vec2(600,420),player);
 for(const e of [__hr.ground,__hr.fly]){e.skySpawnT=0;e.unburrowing=false;e.speed=0;e.hp=e.maxHp=1e6;e.attackT=999;e.syncMesh();}
 const render=t.barrel.onBeforeRender;t.barrel.onBeforeRender=function(...args){render.apply(this,args);const dir=new THREE.Vector3(1,0,0).transformDirection(this.matrixWorld);__hr.traces.push({ms:performance.now(),yaw:Math.atan2(dir.y,dir.x),pitch:Math.atan2(dir.z,Math.hypot(dir.x,dir.y)),logical:t.yaw,base:t.group.quaternion.toArray(),shots:t.shots,target:t.target?.type});};
 __hr.switch(0,false);__cf.setCoverPose([408,408,t.ground+6,400,420,t.ground+1.5]);__cf.pause(false);
};
__hr.drone=()=>{__anim.setup('drone');activeMissionId='sample_zero';__anim.e.beginSkySpawn(1);__cf.setCoverPose([418,399,22,400,420,18]);__cf.setHud(false);__cf.hideViewmodel(true);__anim.live();};
__hr.bay=()=>{
 __cf.startMission('sample_zero','mission_select');__cf.skipIntro();__hr.quiet();__cf.pause(true);
 phase=P.M3_STABILIZE;campaignRun.encounter={active:true,state:'defence',t:0,stage:0,spawnT:999,duration:90,transferT:0};resetDroneBays();resetEncounterDirector();debugNoSpawn=false;
 const e=deployBayDrone('m3','m3_stabilization');debugNoSpawn=true;__hr.e=e;
 player.pos.set(364,774);player.zPos=0;squadMembers.forEach((m,i)=>{m.pos.set(360+i*3,770);m.holdPos.set(m.pos.x,m.pos.y)});
 const p=e?.bayLaunch.slot.home;__cf.setCoverPose([p.x+6,p.y+10,6,p.x,p.y,2]);__cf.pause(false);return !!e;
};
__hr.defence=()=>{
 __cf.startMission('power_through','mission_select');__cf.skipIntro();__hr.quiet();const r=relays[2];r.offline=false;r.powered=false;r.powering=false;
 player.pos.set(r.pos.x+10,r.pos.y-7);player.zPos=terrainHeight(player.pos.x,player.pos.y);squadMembers.forEach((m,i)=>{m.pos.set(r.pos.x+40+i*3,r.pos.y+30);m.holdPos.set(m.pos.x,m.pos.y)});
 startDefense(r);r.defenseT=.4;r.budgetLeft=0;const e=new Infested('skitter',r.pos.copy().add(LJS.vec2(12,6)),player);e.unburrowing=false;e.hp=1e6;e.aggroT=99;e.canSeeTarget=true;e.reactionT=0;e.focus=e.target=player;e.lastSeen={x:player.pos.x,y:player.pos.y};
 __hr.e=e;__hr.r=r;__hr.before={x:e.pos.x,y:e.pos.y};debugNoAggro=false;__cf.setCoverPose([r.pos.x+20,r.pos.y-18,player.zPos+6,r.pos.x+11,r.pos.y-2,player.zPos+1]);__cf.pause(false);
};`});
const start=Date.now(),marks=[];
async function label(text){await S.page.addStyleTag({content:'#cf-perf-diagnostics{display:none!important}'});await S.page.evaluate(text=>{let d=document.getElementById('h-review-label');if(!d){d=document.createElement('div');d.id='h-review-label';d.style='position:fixed;top:12px;left:12px;color:white;background:#071321df;padding:12px;font:16px system-ui;z-index:99';document.body.append(d)}d.textContent=text},text)}
const mark=key=>{const m={key,start:(Date.now()-start)/1000};marks.push(m);return m};
async function finish(m){await S.page.evaluate(()=>__cf.pause(true));m.end=(Date.now()-start)/1000;await S.page.screenshot({path:S.out+'/'+m.key+'.png'});}
try{
 await S.boot();await S.page.evaluate(()=>{for(const m of Object.values(__cf.campaignProfile.missions))m.unlocked=true;__cf.startMission('sample_zero','mission_select');__cf.skipIntro();__cf.pause(true)});await S.page.addStyleTag({content:'#cf-perf-diagnostics{display:none!important}'});
 await S.page.evaluate(()=>__hr.turret());await S.page.waitForFunction(()=>__hr.traces.length>=30,undefined,{timeout:120000});await S.page.evaluate(()=>{__cf.pause(true);__hr.t.aimYaw.rotation.z=Math.PI;__hr.t.aimPitch.rotation.y=0;__hr.traces=[];__cf.pause(false)});await label('Turret: rendered barrel yaw/pitch — ground, airborne, 90° and 180° switches');let m=mark('turret');
 await S.page.waitForTimeout(1900);await S.page.evaluate(()=>__hr.switch(Math.PI/2,true));await S.page.waitForTimeout(1800);await S.page.evaluate(()=>__hr.switch(-Math.PI/2,false));await S.page.waitForTimeout(1900);
 for(let i=0;i<18;i++){await S.page.evaluate(i=>__hr.switch(Math.PI-i*.1,true),i);await S.page.waitForTimeout(70)}
 await S.page.evaluate(()=>__hr.switch(0,true,true));await S.page.waitForTimeout(300);await S.page.evaluate(()=>__hr.switch(0,true));await S.page.waitForTimeout(1500);await finish(m);
 const trace=await S.page.evaluate(()=>__hr.traces);let max=0;for(let i=1;i<trace.length;i++)max=Math.max(max,Math.abs(Math.atan2(Math.sin(trace[i].yaw-trace[i-1].yaw),Math.cos(trace[i].yaw-trace[i-1].yaw))));
 S.rec('actual_rendered_barrel',{frames:trace.length,maxYawStep:max,shots:trace.at(-1)?.shots},r=>{assert(r.frames>20);assert(r.maxYawStep<.7);assert(r.shots>0);assert(trace.every(f=>JSON.stringify(f.base)===JSON.stringify(trace[0].base)))});writeFileSync(S.out+'/rendered-transforms.json',JSON.stringify(trace,null,2));
 if(!incoming&&!turretOnly){
 console.log('STAGE drone fresh');writeFileSync(S.out+'/stage.txt','drone fresh');await S.page.reload({waitUntil:'domcontentloaded',timeout:120000});await S.page.waitForFunction(()=>window.__cf?.renderer,undefined,{timeout:120000});await S.page.evaluate(()=>{__cf.campaignProfile.missions.sample_zero.unlocked=true;__cf.startMission('sample_zero','mission_select');__cf.skipIntro();__cf.pause(true)});await S.page.evaluate(()=>__hr.drone());await label('Drone: sky arrival → hover → real burst attack → mechanical destruction');m=mark('drone');await S.page.waitForTimeout(1800);
 await S.page.evaluate(()=>{const e=__anim.e;__cf.setCoverPose([409,407,e.z+4.1,400,420,e.z+1.25])});await S.page.waitForTimeout(3800);await S.page.evaluate(()=>__anim.e.takeDamage(1e9));await S.page.waitForTimeout(2400);
 console.log('STAGE bay');writeFileSync(S.out+'/stage.txt','bay');await label('Drone: physical bay launch → continuous hover; existing cradle and route');assert(await S.page.evaluate(()=>__hr.bay()));await S.page.waitForTimeout(4600);await finish(m);
 S.rec('drone_bay',await S.page.evaluate(()=>({launchComplete:!__hr.e.bayLaunch,z:__hr.e.z,dead:__hr.e.dead})),r=>assert(r.launchComplete&&!r.dead));
 console.log('STAGE defence');writeFileSync(S.out+'/stage.txt','defence');await S.page.evaluate(()=>__hr.defence());await label('Campaign relay online: surviving hostile continues pursuit and combat');m=mark('post-defence');await S.page.waitForTimeout(6500);await finish(m);
 S.rec('post_defence',await S.page.evaluate(()=>({powered:__hr.r.powered,scatter:!!__hr.e.scatter,dead:__hr.e.dead,removed:__hr.e.destroyed,position:[__hr.e.pos.x,__hr.e.pos.y],player:[__cf.player.pos.x,__cf.player.pos.y],attacks:__hr.e.attackCount,moved:Math.hypot(__hr.e.pos.x-__hr.before.x,__hr.e.pos.y-__hr.before.y)})),r=>{assert(r.powered&&!r.scatter&&!r.dead&&!r.removed);assert(r.moved>1&&r.attacks>0)});
 console.log('STAGE endless fresh');writeFileSync(S.out+'/stage.txt','endless fresh');await S.page.reload({waitUntil:'domcontentloaded',timeout:120000});await S.page.waitForFunction(()=>window.__cf?.renderer,undefined,{timeout:120000});await S.page.evaluate(()=>__hr.endless());await label('Endless turret: actual rendered head/barrel, ground and airborne switches');m=mark('turret-endless');await S.page.waitForTimeout(1800);await S.page.evaluate(()=>__hr.switch(Math.PI/2,true));await S.page.waitForTimeout(1800);await S.page.evaluate(()=>__hr.switch(-Math.PI/2,false));await S.page.waitForTimeout(2200);await finish(m);
 const et=await S.page.evaluate(()=>__hr.traces);S.rec('endless_rendered_barrel',{frames:et.length,shots:et.at(-1)?.shots},r=>{assert(r.frames>20&&r.shots>0);assert(et.every(f=>JSON.stringify(f.base)===JSON.stringify(et[0].base)))});writeFileSync(S.out+'/rendered-transforms-endless.json',JSON.stringify(et,null,2));
 }
 S.report.data.videoPath=await S.page.video().path();writeFileSync(S.out+'/marks.json',JSON.stringify(marks,null,2));
}catch(e){S.report.failure=e.stack;console.error(e)}finally{await S.close()}

