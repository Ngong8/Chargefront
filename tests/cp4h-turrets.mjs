import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {openSession} from './helpers/cp4d-session.mjs';
const baseline=process.argv.includes('--incoming');
const S=await openSession({tag:'h-turrets',sourceHtml:baseline?readFileSync('_playtest/m43/cp4/h-20261115/baseline/chargefront.html','utf8'):undefined,expose:`
window.__turretTrace=(system,dt)=>{
 __cf.pause(true);__cf.clearTestEnemies();const solids=__cf.solidsForTest(),kept=solids.slice();solids.length=0;solidGridCount=-1;
 const lab=system==='lab';mode=lab?'campaign':'endless';endlessRun.waveActive=true;
 const t=lab?labTurrets()[0]:buildEndlessTurret({x:400,y:420},false);
 if(lab){campaignRun.worldState.securityTurret=true;t.active=true;t.destroyed=false;t.hp=120;}
 const yaw=lab?t.aimYaw:t.head,pitch=lab?t.aimPitch:t.barrel;
 yaw.rotation.z=0;pitch.rotation.y=0;if(!lab)t.yaw=0;
 const e=new Infested('drone',LJS.vec2(t.pos.x+12,t.pos.y),player);e.skySpawnT=0;e.hp=1e6;e.z=lab?3.2:t.ground+3.2;e.unburrowing=false;
 const base=t.group.quaternion.toArray(),trace=[];let shots=0,badShots=0;
 for(let i=0;i<Math.ceil(7/dt);i++){
  const time=i*dt,angle=time<1?0:time<2.8?Math.PI/2:time<4.6?-Math.PI/2:Math.sin(time*2)*2;
  e.pos.set(t.pos.x+Math.cos(angle)*12,t.pos.y+Math.sin(angle)*12);e.z=(lab?0:t.ground)+(time<2?0:5+Math.sin(time)*2);
  if(time>4.3&&time<4.5){e.dead=true}else e.dead=false;
  t.scanT=0;if(lab)updateLaboratoryTurret(dt,t);else updateEndlessTurrets(dt);
  t.group.updateWorldMatrix(true,true);
  const bore=new THREE.Vector3(lab?0:1,lab?1:0,0).transformDirection((lab?t.barrel:t.barrel).matrixWorld);
  const origin=lab?t.muzzle.getWorldPosition(new THREE.Vector3()):t.barrel.localToWorld(new THREE.Vector3(.9,0,0));
  const target=new THREE.Vector3(e.pos.x,e.pos.y,e.z+(lab?.8:1.2));
  const err=bore.angleTo(target.sub(origin).normalize());
  if(t.shots>shots){if(err>.09)badShots++;shots=t.shots;}
  trace.push({time,logical:lab?yaw.rotation.z:t.yaw,yaw:Math.atan2(bore.y,bore.x),pitch:Math.atan2(bore.z,Math.hypot(bore.x,bore.y)),error:err,shots:t.shots,base:t.group.quaternion.toArray()});
 }
 solids.length=0;solids.push(...kept);solidGridCount=-1;
 if(!lab)clearEndlessTurrets();return {system,dt,base,trace,badShots};
};`});
try{await S.boot();await S.page.evaluate(()=>{for(const m of Object.values(__cf.campaignProfile.missions))m.unlocked=true;__cf.startMission('sample_zero','mission_select');__cf.skipIntro();__cf.pause(true)});for(const system of ['lab','endless'])for(const dt of [1/120,1/60,1/30,1/20]){
const r=await S.page.evaluate(({system,dt})=>__turretTrace(system,dt),{system,dt});
let maxYaw=0,maxPitch=0;for(let i=1;i<r.trace.length;i++){const a=r.trace[i-1],b=r.trace[i];maxYaw=Math.max(maxYaw,Math.abs(Math.atan2(Math.sin(b.yaw-a.yaw),Math.cos(b.yaw-a.yaw))));maxPitch=Math.max(maxPitch,Math.abs(b.pitch-a.pitch));assert.deepEqual(b.base,r.base)}
S.rec(system+dt,{...r,maxYaw,maxPitch},baseline?undefined:r=>{assert(r.maxYaw<=2.4*dt+1e-6);assert(r.maxPitch<=4*dt+1e-6);assert.equal(r.badShots,0);assert(r.trace.at(-1).shots>0)});
}}catch(e){S.report.failure=e.stack;console.error(e)}finally{await S.close()}
