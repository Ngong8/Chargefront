import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {openSession} from './helpers/cp4d-session.mjs';
const S=await openSession({tag:'gr2-life',expose:readFileSync('tests/helpers/cp4gr1-scene.js','utf8')+`
window.__lifeProbe=type=>{
 __anim.setup(type);const e=__anim.e;e.setSpawnScale(1);const start=e.z;let wingMin=Infinity,wingMax=-Infinity,maxStep=0,last=e.z;
 for(let i=0;i<150;i++){e.update();maxStep=Math.max(maxStep,Math.abs(e.z-last));last=e.z;for(const w of e.mesh.userData.wings){wingMin=Math.min(wingMin,w.rotation.x);wingMax=Math.max(wingMax,w.rotation.x);}}
 const arrival={start,end:e.z,maxStep,wingRange:wingMax-wingMin,sky:e.skySpawnT,burrow:e.unburrowing,attacks:e.attackCount};
 const ground=terrainHeight(e.pos.x,e.pos.y);if(type==='screecher')e.z=ground+6;
 const from=e.z,k=kills;e.die();e.die();const zs=[];for(let i=0;i<240&&!e.destroyed;i++){e.update();zs.push(e.z);}
 return {type,arrival,ground,from,zs,removed:e.destroyed,kills:kills-k,dead:e.dead};
};`});
try{await S.boot();await S.startCampaign();const rows=[];for(const type of ['skitter','shielded','runner','tunneler','spitter','artillery','support','brute','carrier','screecher','drone','boss']){
 const row=await S.page.evaluate(type=>__lifeProbe(type),type);rows.push(row);S.rec(type,row,r=>{assert(!r.arrival.burrow&&r.arrival.sky<=0);assert.equal(r.arrival.attacks,0);assert(r.dead&&r.removed);assert.equal(r.kills,1);if(type==='screecher'){assert(r.arrival.wingRange>.5);assert(r.zs[0]>r.from-.02);assert(r.zs.every((z,i)=>i===0||z<=r.zs[i-1]+1e-6));assert(r.zs.at(-1)<=r.ground+.11)}});
}writeFileSync(S.out+'/audit.json',JSON.stringify(rows,null,2));
}catch(e){S.report.failure=e.stack;console.error(e)}finally{await S.close()}
