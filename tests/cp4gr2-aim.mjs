import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {openSession} from './helpers/cp4d-session.mjs';
const html=readFileSync('chargefront.html','utf8');
const ctx=vm.createContext({Math,clamp:(x,a,b)=>Math.max(a,Math.min(b,x))});
vm.runInContext(html.match(/function combatAngleError[^\n]+\nfunction combatTurn[^\n]+/)[0],ctx);
for(const dt of [1/120,1/60,1/30,1/20]){
 let a=3;for(let i=0;i<Math.round(.1/dt);i++)a=ctx.combatTurn(a,-3,2,dt);
 assert(Math.abs(ctx.combatAngleError(a,3.2))<1e-8);
}
console.log('PASS Node shortest arc and step-rate independence');
const S=await openSession({tag:'gr2-aim',expose:readFileSync('tests/helpers/cp4gr1-scene.js','utf8')+`
window.__aimProbe=(type,dt,moving=false)=>{
 __anim.setup(type);const e=__anim.e;e.angle=Math.PI;if(type==='brute')player.pos.x=e.pos.x+3;let bad=0,maxTurn=0,first=-1;const shots=[];
 const old=noteInfestedRelease;noteInfestedRelease=(actor,...args)=>{if(actor===e){const yaw=-Math.atan2(player.pos.y-e.pos.y,player.pos.x-e.pos.x);shots.push(Math.abs(combatAngleError(e.angle,yaw)));}old(actor,...args)};
 for(let i=0;i<Math.round(6/dt);i++){
  if(moving){const angle=Math.sin(i*dt*2)*1.1;player.pos.set(e.pos.x+Math.cos(angle)*16,e.pos.y+Math.sin(angle)*16);}
  const a=e.angle;e.updateAttack(dt,player,4.2);maxTurn=Math.max(maxTurn,Math.abs(combatAngleError(a,e.angle)));
  if(e.attackCount&&first<0)first=i*dt;animateInfestedVisuals(e,false,dt);
 }
 noteInfestedRelease=old;return {type,dt,maxTurn,first,shots};
};
window.__aimUnits=()=>{
 __anim.setup('drone');activeMissionId='sample_zero';const e=__anim.e;for(let i=0;i<40&&!e.droneBurst;i++)e.updateAttack(1/60,player,1);
 const hadBurst=!!e.droneBurst,initial=__anim.events.length;player.pos.set(e.pos.x,e.pos.y+16);e.updateAttack(1/60,player,1);const burstCancelled=!e.droneBurst&&__anim.events.length===initial;
 const m=squadMembers[0];m.pos.set(400,420);m.z=terrainHeight(400,420);e.pos.set(416,420);e.z=terrainHeight(416,420)+3.2;e.syncMesh();m.target=e;m.angle=Math.PI;m.mag=10;const rifle=m.mesh.getObjectByName('squadRifle');rifle.rotation.y=Math.PI/2;
 m.shoot();const blocked=m.mag===10;for(let i=0;i<90;i++){m.turnTo(0);m.motionStartX=m.pos.x;m.motionStartY=m.pos.y;m.updatePose(1/60,true)}m.shoot();
 const squadFired=m.mag===9;
 mode='endless';endlessRun.waveActive=true;const et=buildEndlessTurret({x:400,y:420},false);et.yaw=Math.PI;et.head.rotation.z=Math.PI;et.fireT=0;et.scanT=0;
 updateEndlessTurrets(1/60);const endlessBlocked=et.shots===0,ey=et.yaw;
 for(let i=0;i<120;i++)updateEndlessTurrets(1/60);const endlessFired=et.shots>0;
 const wall=addSolid(407,418,409,422,30),prior=et.shots;et.fireT=0;et.scanT=100;et.target=e;updateEndlessTurrets(1/60);wall.disabled=true;const endlessOcclusion=et.shots===prior;
 __cf.startMission('sample_zero','mission_select');__cf.skipIntro();__cf.pause(true);__cf.clearTestEnemies();
 const t=labTurrets()[0];t.active=true;t.destroyed=false;t.fireT=0;t.scanT=0;t.aimYaw.rotation.z=Math.PI;t.aimPitch.rotation.y=0;
 const enemy=new Infested('drone',LJS.vec2(t.pos.x+12,t.pos.y),player);enemy.skySpawnT=0;enemy.z=3.2;enemy.hp=1e5;
 const n=t.shots;updateLaboratoryTurret(1/60,t);const turretBlocked=t.shots===n;const firstYaw=t.aimYaw.rotation.z;
 for(let i=0;i<120;i++)updateLaboratoryTurret(1/60,t);
 return {hadBurst,burstCancelled,blocked,squadFired,endlessBlocked,endlessFired,endlessOcclusion,ey,turretBlocked,firstYaw,turretFired:t.shots>n};
};`});
try{await S.boot();await S.startCampaign();for(const type of ['spitter','screecher','drone','artillery','brute'])for(const dt of [1/120,1/60,1/30,1/20]){
const row=await S.page.evaluate(({type,dt})=>__aimProbe(type,dt),{type,dt});S.rec(type+'_'+dt,row,r=>{assert(r.first>0&&r.first<2);assert(r.shots.length>0);assert(r.shots.every(a=>a<.121));assert(r.maxTurn<=({drone:9,screecher:8,spitter:6,artillery:4,brute:4}[type])*dt+1e-8)});
}
const moving=await S.page.evaluate(()=>__aimProbe('drone',1/60,true));S.rec('moving',moving,r=>{assert(r.shots.length>1);assert(r.shots.every(a=>a<.121))});
const units=await S.page.evaluate(()=>__aimUnits());S.rec('squad_drone_turret',units,r=>{assert(r.hadBurst&&r.burstCancelled&&r.blocked&&r.squadFired&&r.turretBlocked&&r.turretFired&&r.endlessBlocked&&r.endlessFired&&r.endlessOcclusion);assert(Math.abs(r.firstYaw-Math.PI)<.101);assert(Math.abs(r.ey-Math.PI)<.101)});
}catch(e){S.report.failure=e.stack;console.error(e)}finally{await S.close()}
