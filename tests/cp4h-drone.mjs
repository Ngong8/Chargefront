import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {openSession} from './helpers/cp4d-session.mjs';
const S=await openSession({tag:'h-drone',expose:readFileSync('tests/helpers/cp4gr1-scene.js','utf8')+`
window.__droneDeath=(height,platform=false)=>{
 __anim.setup('drone');const e=__anim.e,g=terrainHeight(e.pos.x,e.pos.y);e.z=g+height;e.syncMesh();
 const floor=platform?addSolid(398,418,402,422,g+2,g+1.7):null;
 const k=kills,loot=pickups.length,count=enemyTypeCounts.drone;const xyz=[e.pos.x,e.pos.y,e.z],pose=e.mesh.userData.detail.rotation.toArray();
 e.die();e.die();const immediate={kills:kills-k,active:enemies.includes(e),population:enemyTypeCounts.drone-count,shots:!!e.droneBurst};
 const frames=[];for(let i=0;i<480&&!e.destroyed;i++){e.update();frames.push({z:e.z,scale:e.mesh.scale.x,rot:e.mesh.userData.detail.rotation.toArray(),rotor:e.mesh.userData.rotors.children[0].rotation.z,impact:e.droneDeath.impact,x:e.pos.x,y:e.pos.y});}
 if(floor)floor.disabled=true;
 return {height,platform,xyz,pose,ground:g,immediate,frames,kills:kills-k,loot:pickups.length-loot,removed:e.destroyed,visuals:dyingDroneVisuals.length};
};
window.__droneHover=()=>{
 __anim.setup('drone');const e=__anim.e;e.speed=8;let last=e.z,maxStep=0;const zs=[];
 for(let i=0;i<240;i++){if(i===120)e.stunT=.3;e.update();maxStep=Math.max(maxStep,Math.abs(e.z-last));last=e.z;zs.push(e.z);}
 e.beginSkySpawn(1);const arrival=[];for(let i=0;i<180;i++){e.update();arrival.push(e.z)}
 return {zs,maxStep,arrival};
};
window.__bayDeath=()=>{
 __cf.clearTestEnemies();phase=P.M3_STABILIZE;campaignRun.encounter={active:true,state:'defence',t:0,stage:0,duration:90,spawnT:999};resetDroneBays();resetEncounterDirector();droneBayRuntime.cursor.m3=6;debugNoSpawn=false;
 const e=deployBayDrone('m3','m3_stabilization');debugNoSpawn=true;if(!e)throw Error('bay death fixture admission failed');
 const slot=e.bayLaunch.slot,start=e.z,k=kills;e.die();const held=slot.busy&&slot.target===1,floor=e.droneDeath.floor;
 let min=e.z;for(let i=0;i<300&&!e.destroyed;i++){e.update();min=Math.min(min,e.z);}
 return {start,floor,min,shelf:slot.home.z-.81*slot.scale,held,removed:e.destroyed,busy:slot.busy,kills:kills-k};
};`});
try{await S.boot();await S.page.evaluate(()=>{for(const m of Object.values(__cf.campaignProfile.missions))m.unlocked=true;__cf.startMission('sample_zero','mission_select');__cf.skipIntro();__cf.pause(true)});for(const height of [.6,3.2,10,52])for(const platform of height>3?[false,true]:[false]){
const r=await S.page.evaluate(({height,platform})=>__droneDeath(height,platform),{height,platform});S.rec('death'+height+platform,r,r=>{assert.equal(r.kills,1);assert(!r.immediate.active);assert.equal(r.immediate.population,-1);assert(!r.immediate.shots);assert(r.frames[0].z>r.xyz[2]-.02);assert(r.removed&&r.visuals===0);assert(r.frames.length>30);assert(r.frames.every(f=>f.x===r.xyz[0]&&f.y===r.xyz[1]&&f.z>=r.ground+(platform?2.49:0)));assert(r.frames.some(f=>f.impact));assert(r.frames.at(-1).scale<.01)});
}const h=await S.page.evaluate(()=>__droneHover());S.rec('hover',h,r=>{assert(r.maxStep<.1);assert(Math.abs(r.arrival[96]-r.arrival[97])<.1)});
const b=await S.page.evaluate(()=>__bayDeath());S.rec('bay_death',b,r=>{assert(r.start>3);assert(r.min>=r.shelf+.49);assert(r.held&&r.removed&&!r.busy);assert.equal(r.kills,1)});
}catch(e){S.report.failure=e.stack;console.error(e)}finally{await S.close()}
