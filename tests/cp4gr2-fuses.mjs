import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {openSession} from './helpers/cp4d-session.mjs';
const S=await openSession({tag:'gr2-fuses',expose:readFileSync('tests/helpers/cp4gr1-scene.js','utf8')+`
window.__fuseProbe=(type,killed=false)=>{
 __anim.setup(type);const e=__anim.e,legs=e.mesh.userData.legs.map(l=>l.position.toArray()),scale=e.mesh.scale.toArray();
 e.armed=true;e.armT=RUNNER_FUSE;e.armPosition={x:e.pos.x,y:e.pos.y,z:e.z};let blasts=0;
 const orig=radiateFriendlyBlast;radiateFriendlyBlast=(...args)=>{blasts++;orig(...args)};
 const stages=[];for(let i=0;i<3;i++){e.updateArming(RUNNER_FUSE/4);stages.push(e.mesh.userData.parts.fuse.scale.toArray());}
 if(killed)e.die();else e.updateArming(RUNNER_FUSE/4);e.detonate();e.detonate();radiateFriendlyBlast=orig;
 return {stages,blasts,dead:e.dead,detonated:e.detonated,scale,finalScale:e.mesh.scale.toArray(),legs,finalLegs:e.mesh.userData.legs.map(l=>l.position.toArray()),reset:e.mesh.userData.parts.fuse.scale.toArray()};
};`});
try{await S.boot();await S.startCampaign();for(const type of ['runner','tunneler'])for(const killed of [false,true]){
const row=await S.page.evaluate(({type,killed})=>__fuseProbe(type,killed),{type,killed});S.rec(type+'_'+killed,row,r=>{assert.equal(r.blasts,killed?0:1);assert(r.dead);assert.deepEqual(r.scale,r.finalScale);assert.deepEqual(r.legs,r.finalLegs);assert(r.stages[0][1]<r.stages[1][1]&&r.stages[1][1]<r.stages[2][1]);assert.deepEqual(r.reset,[1,1,1]);});
}}catch(e){S.report.failure=e.stack;console.error(e)}finally{await S.close()}
