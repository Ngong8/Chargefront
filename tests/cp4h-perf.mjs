// Matched R5 foundation vs GR1: live priority attackers plus isolated transform-update CPU cost.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {openSession} from './helpers/cp4d-session.mjs';
const before=process.argv.includes('--before'),endless=process.argv.includes('--endless');
const S=await openSession({tag:'h-perf',sourceHtml:before?readFileSync('_playtest/m43/cp4/h-20261115/baseline/chargefront.html','utf8'):undefined,
 expose:`window.__stressEndless=()=>{campaignProfile.campaignComplete=true;campaignProfile.missions.break_contact.completed=true;const random=Math.random,rng=ChargefrontProgression.seedRandom(430012);let draw=0;try{Math.random=()=>{draw++;return draw===1?(.5/ENDLESS_ARENAS.length):draw===2?(430012.5/4294967295):rng();};startEndless({});}finally{Math.random=random;}};window.__stressInfo=()=>({mode,arena:endlessRun.arena.id,seed:endlessRun.worldSeed,terrainMeshes:scene.children.filter(o=>o.isMesh&&o.geometry?.type==='PlaneGeometry'&&o.geometry.parameters?.width===WORLD).length});window.__stressReady=()=>typeof endingResources==='undefined'||endingResources.ready;window.__ap={anim:animateInfestedVisuals,renderer:()=>threeJS.renderer,clear:()=>{for(const s of [...enemyShots,...acid,...acidPools])s.removeSelf();updateImpacts(20);updateSparks(20);if(typeof clearInfestedActionFx==='function')clearInfestedActionFx()},fx:()=>typeof infestedActionFx==='undefined'?null:{count:infestedActionFx.mesh.count,visible:infestedActionFx.mesh.visible}};`}),{page}=S;
try{
 await S.boot();S.rec('renderer',await S.page.evaluate(()=>{const gl=__cf.renderer.getContext(),e=gl.getExtension('WEBGL_debug_renderer_info');return {vendor:gl.getParameter(e?e.UNMASKED_VENDOR_WEBGL:gl.VENDOR),renderer:gl.getParameter(e?e.UNMASKED_RENDERER_WEBGL:gl.RENDERER)};}));if(!endless)await page.evaluate(()=>{for(const m of Object.values(__cf.campaignProfile.missions))m.unlocked=true;__cf.startMission('sample_zero','mission_select');__cf.skipIntro();__cf.pause(true)});
 if(endless){await page.evaluate(()=>__stressEndless());if(!before)await page.waitForFunction(()=>__stressReady(),undefined,{timeout:120000});S.rec('arena_seed',await page.evaluate(()=>__stressInfo()),r=>{assert.equal(r.arena,'valley');assert.equal(r.seed,430012);assert.equal(r.terrainMeshes,1)});}
 await page.evaluate(()=>{const c=__cf;c.pause(true);c.setNoSpawn(true);c.setNoAggro(false);c.setInvulnerable(true);c.clearTestEnemies();c.suppressAbilityAutonomy(1e6);c.commandSquad('hold');c.squad.forEach((m,i)=>{m.pos.set(480+i*3,450);m.holdPos.set(m.pos.x,m.pos.y)});c.player.pos.set(420,420);c.player.zPos=c.terrainHeight(420,420);c.setHud(false);c.hideViewmodel(true);c.setCoverPose([402,390,14,402,420,5]);
  const types=['spitter','artillery','support','drone'];for(let i=0;i<24;i++){const e=c.spawnTestEnemy(types[i%4],-26+(i%6)*3,Math.floor(i/6)*4-6);e.skySpawnT=0;e.unburrowing=false;e.speed=0;e.hp=100;e.maxHp=1e9;e.attackT=0;e.specialT=.5+(i%4)*.3;e.ambient=false;e.aggroT=100;e.reactionT=0;}c.pause(false)});
 await page.waitForTimeout(8000);await page.evaluate(()=>{__cfPerf.reset();window.__perfSamples=[];window.__onPerf=true;const tick=()=>{if(!__onPerf)return;const r=__ap.renderer();__perfSamples.push({calls:r.info.render.calls,triangles:r.info.render.triangles,fx:__ap.fx()});requestAnimationFrame(tick)};requestAnimationFrame(tick)});
 await page.waitForTimeout(5000);
 const live=await page.evaluate(()=>{__onPerf=false;const rows=__perfSamples,summary=__cfPerf.summary();return {frames:rows.length,meanCalls:rows.reduce((s,r)=>s+r.calls,0)/rows.length,maxCalls:Math.max(...rows.map(r=>r.calls)),meanTriangles:rows.reduce((s,r)=>s+r.triangles,0)/rows.length,fxPeak:Math.max(0,...rows.map(r=>r.fx?.count||0)),frame:summary}});
 S.rec('live_24_priority_attackers',live);
 await page.evaluate(()=>{__cf.pause(true);__ap.clear();for(const e of __cf.enemies){e.attackWindupT=.1;e.specialT=.1;e.cgCharge=.8;__ap.anim(e,false,0)};});await page.waitForTimeout(800);
 await page.evaluate(()=>{__cfPerf.reset();window.__staticCalls=[];window.__onStatic=true;const tick=()=>{if(!__onStatic)return;__staticCalls.push(__ap.renderer().info.render.calls);requestAnimationFrame(tick)};requestAnimationFrame(tick)});await page.waitForTimeout(3000);
 const staticPose=await page.evaluate(()=>{__onStatic=false;const a=__staticCalls;return {n:a.length,meanCalls:a.reduce((s,x)=>s+x,0)/a.length,min:Math.min(...a),max:Math.max(...a),frame:__cfPerf.summary()}});S.rec('isolated_attack_pose_render',staticPose);
 const cpu=await page.evaluate(()=>{__cf.pause(true);const es=__cf.enemies.filter(e=>!e.dead&&!e.dying),times=[];
  for(let run=0;run<7;run++){const t=performance.now();for(let i=0;i<600;i++)for(const e of es)__ap.anim(e,true,1/60);times.push(performance.now()-t);}times.sort((a,b)=>a-b);return {n:es.length,updates:es.length*600,ms:times,medianMs:times[3],usPerEnemyUpdate:times[3]*1000/(es.length*600)};});
 S.rec('transform_cpu',cpu);
 const droneCpu=await page.evaluate(()=>{
  const e=__cf.enemies.find(e=>e.type==='drone'),times=[],count=24000;if(!e)return null;const x=e.pos.x;
  for(let run=0;run<7;run++){const t=performance.now();for(let i=0;i<count;i++){e.pos.x=x+Math.sin(i/24)*.05;__ap.anim(e,true,1/60);}times.push(performance.now()-t);}e.pos.x=x;times.sort((a,b)=>a-b);
  return {updates:count,medianMs:times[3],usPerDroneAnimation:times[3]*1000/count,times};
 });S.rec('drone_animation_cpu',droneCpu);
 await page.screenshot({path:S.out+'/priority-stress.png'});
}catch(e){S.report.failure=e.stack;console.error(e)}finally{await S.close()}
