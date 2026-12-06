import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {openSession} from './helpers/cp4d-session.mjs';
const S=await openSession({tag:'j-ship-perf',expose:readFileSync('tests/helpers/cp4h-endings.js','utf8')+`
window.__shipPerfSetup=()=>{
 __setupEnding('endless','valley');__cf.clearTestEnemies();__cf.pause(true);__cf.setHud(false);__cf.hideViewmodel(true);
 const model=endingResources.ship,p=model.position,renderer=threeJS.renderer,original=renderer.render.bind(renderer);
 __cf.setCoverPose([p.x-26,p.y-18,p.z+9,p.x,p.y,p.z]);
 for(const [i,type] of Array.from({length:24},(_,i)=>[i,['spitter','artillery','drone','support'][i%4]])){
  const x=p.x+5+i%8*2,y=p.y+7+Math.floor(i/8)*2,e=new Infested(type,LJS.vec2(x,y),player);
  e.skySpawnT=0;e.unburrowing=false;e.z=terrainHeight(x,y)+(type==='drone'?3.2:0);e.syncMesh();
 }
 window.__measureShip=async visible=>{
  model.visible=visible;
  await new Promise(ok=>setTimeout(ok,450));
  const rows=[];
  renderer.render=(...args)=>{const t=performance.now();try{return original(...args)}finally{rows.push([t,performance.now()-t,renderer.info.render.calls,renderer.info.render.triangles]);}};
  await new Promise(ok=>setTimeout(ok,2500));renderer.render=original;
  const sorted=rows.map(row=>row[1]).sort((a,b)=>a-b);
  const mean=index=>rows.reduce((s,r)=>s+r[index],0)/rows.length;
  return {visible,frames:rows.length,renderMean:mean(1),renderP95:sorted[Math.floor(sorted.length*.95)],calls:mean(2),triangles:mean(3),rows};
 };
 return {enemies:enemies.length,arena:endlessRun.arena.id,collider:!model.userData.hullSolid.disabled};
};`});
try{
 await S.boot();
 S.rec('matched_world',await S.page.evaluate(()=>__shipPerfSetup()),r=>{assert.equal(r.enemies,24);assert(r.collider);});
 await S.page.waitForTimeout(3000);
 const rows=[];
 for(const visible of [false,true,true,false])rows.push(await S.page.evaluate(visible=>__measureShip(visible),visible));
 S.rec('draw_cost',rows,r=>{
  assert(r.every(row=>row.frames>20));
  const hidden=r.filter(x=>!x.visible),shown=r.filter(x=>x.visible);
  assert(shown.every(row=>row.calls>hidden[0].calls&&row.calls-hidden[0].calls<45));
 });

}catch(e){S.report.failure=e.stack;console.error(e)}finally{await S.close()}
