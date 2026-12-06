import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {openSession} from './helpers/cp4d-session.mjs';
const S=await openSession({tag:'gr2-rings',expose:readFileSync('tests/helpers/cp4gr1-scene.js','utf8')});
try{await S.boot();await S.startCampaign();const row=await S.page.evaluate(()=>{
 const rows=[];for(const type of ['skitter','shielded','runner','tunneler','spitter','artillery','support','brute','carrier','screecher','drone','boss']){__anim.setup(type);const names=[];__anim.e.mesh.traverse(p=>{if(p.isMesh&&(p.geometry.type==='RingGeometry'||p.name==='supportAura'||p.name==='threatRing'))names.push(p.name)});rows.push({type,rings:names})}
 __anim.setup('support');__anim.step(30);return {rows,healed:__anim.ally.hp>50,releases:__anim.e.cgReleaseSerial};
 });S.rec('no_hostile_ground_rings',row,r=>{assert(r.rows.every(s=>s.rings.length===0));assert(r.healed);assert(r.releases>0)});
}catch(e){S.report.failure=e.stack;console.error(e)}finally{await S.close()}
