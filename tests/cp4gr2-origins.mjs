import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {openSession} from './helpers/cp4d-session.mjs';
const S=await openSession({tag:'gr2-origins',expose:readFileSync('tests/helpers/cp4gr1-scene.js','utf8')+`
window.__mouthCheck=(type,angle,scale)=>{
 __anim.setup(type);const e=__anim.e;e.angle=angle;player.pos.set(e.pos.x+Math.cos(angle)*16,e.pos.y-Math.sin(angle)*16);player.zPos=terrainHeight(player.pos.x,player.pos.y);e.firePitch=Math.atan2(enemyTargetHeight(player)-e.z-.9,16);e.mesh.scale.setScalar(scale);e.syncMesh();
 e.attackVictim=player;e.attackKind='normal';e.attackWindupT=0;e.updateAttack(0,player,1);
 const shot=type==='spitter'?acid.at(-1):enemyShots.at(-1),p=e.mesh.userData.parts;
 e.mesh.updateWorldMatrix(true,true);
 const mouth=(type==='spitter'?p.maw:p.head).localToWorld(new THREE.Vector3(...(type==='spitter'?[.115,0,0]:[.50,0,-.06])));
 return {distance:mouth.distanceTo(shot.position),pos:shot.position.toArray(),mouth:mouth.toArray(),events:__anim.events.length};
};`});
try {await S.boot();await S.startCampaign();
 for(const type of ['spitter','screecher'])for(const angle of [0,1.4,-2.8])for(const scale of [1,2.2]){
 const row=await S.page.evaluate(({type,angle,scale})=>__mouthCheck(type,angle,scale),{type,angle,scale});
 S.rec(`${type}_${angle}_${scale}`,row,r=>{assert.equal(r.events,1);assert(r.distance<1e-6)});
 }
}catch(e){S.report.failure=e.stack;console.error(e)}finally{await S.close()}
