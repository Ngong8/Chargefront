// CP4-E performance smoke: integrated candidate vs the pre-CP4-D snapshot (CP4-C final source), same workloads,
// viewport (1280x720), graphics settings and browser. Workloads: Campaign M2 facility front, Campaign M3 lab,
// one Endless arena. Each: squad follows a scripted player walk with 12 stationary hostile targets that never
// die (so squad combat, navigation and ammunition logic stay active for the whole window).
//   node tests/m43-integrated-perf.mjs [firefox] [--baseline] [--seconds=15] [--only=m2,m3,endless]
// `--baseline` serves _playtest/m43/cp4/d-20261109/prepatch/chargefront.html. Set CF_ARTIFACT_DIR to a fresh directory.
import {openSession,arg} from './helpers/cp4d-session.mjs';
const T=await openSession({tag:'e-perf'});
const {page,baseline}=T;
const seconds=+arg('seconds','15'),only=arg('only','m2,m3,endless').split(',');
const enemies=`for(let i=0;i<12;i++){const e=c.spawnTestEnemy(['skitter','drone','brute'][i%3],-30+Math.cos(i*2)*14,22+Math.sin(i*2)*8);e.hp=e.maxHp=1e8;e.attackT=e.spitT=e.specialT=1e8;e.speed=0;}`;
const WORKLOADS={
 m2:`const c=__cf;c.startMission('power_through','mission_select');c.skipIntro();c.pause(true);c.setNoSpawn(true);c.setNoAggro(false);c.setInvulnerable(true);c.clearTestEnemies();c.suppressAbilityAutonomy(1e6);
  c.move(360-c.player.pos.x,638-c.player.pos.y);c.player.yaw=Math.PI/2;for(let i=0;i<3;i++){const s=c.squad[i];s.pos.set(356+i*3,630);s.z=c.terrainHeight(s.pos.x,s.pos.y);s.squadNav=null;}${enemies}c.pause(false);`,
 m3:`const c=__cf;c.startMission('sample_zero','mission_select');c.skipIntro();c.pause(true);c.setNoSpawn(true);c.setNoAggro(false);c.setInvulnerable(true);c.clearTestEnemies();c.suppressAbilityAutonomy(1e6);
  c.move(360-c.player.pos.x,710-c.player.pos.y);c.player.yaw=Math.PI/2;for(let i=0;i<3;i++){const s=c.squad[i];s.pos.set(356+i*3,702);s.z=c.terrainHeight(s.pos.x,s.pos.y);s.squadNav=null;}${enemies}c.pause(false);`,
 endless:`const c=__cf;c.startEndlessMode();c.pause(true);c.setNoSpawn(true);c.setNoAggro(false);c.setInvulnerable(true);c.clearTestEnemies();c.suppressAbilityAutonomy(1e6);${enemies}c.pause(false);`,
};
try{
 await T.boot();await T.startCampaign();
 for(const name of only){
  await page.evaluate(new Function(WORKLOADS[name]));
  await page.evaluate(()=>{
   const proto=__cf.squad[0].constructor.prototype;
   if(!proto.__upd){proto.__upd=proto.update;proto.__shoot=proto.shoot;window.__frameId=0;const f=()=>{__frameId++;requestAnimationFrame(f)};requestAnimationFrame(f);
    proto.update=function(){const t=performance.now();try{return proto.__upd.apply(this,arguments)}finally{const last=__costs.at(-1),ms=performance.now()-t;if(last?.frame===__frameId)last.ms+=ms;else{__costs.push({frame:__frameId,ms});if(__costs.length>20000)__costs.shift();}}};
    proto.shoot=function(){window.__rounds=(window.__rounds||0)+1;return proto.__shoot.apply(this,arguments)};}
   window.__costs=[];window.__rounds=0;});
  await page.waitForTimeout(2500);
  await page.evaluate(()=>{__costs.length=0;__rounds=0;__cfPerf.reset();window.__nav0=__cf.squadNavigationInfo();window.__dmg0=0;window.__heap=[];window.__shots=[];
   window.__enemyHp0=__cf.enemies?__cf.enemies.reduce((a,e)=>a+(e.hp||0),0):null;});
  const t0=Date.now();let i=0;
  while(Date.now()-t0<seconds*1000){
   await page.evaluate(i=>{__cf.player.yaw=(Math.floor(i/6)%2)?Math.PI:0;if(performance.memory)__heap.push(performance.memory.usedJSHeapSize);const p=__cf.performanceInfo();__shots.push(p.entities.shots+p.entities.enemyShots);},i++);
   await page.keyboard.down('w');await page.waitForTimeout(500);await page.keyboard.up('w');
  }
  const row=await page.evaluate(name=>{
   const v=__costs.map(s=>s.ms).sort((a,b)=>a-b),q=p=>v[Math.floor((v.length-1)*p)]||0,f=__cfPerf.summary(),nav=__cf.squadNavigationInfo(),perf=__cf.performanceInfo();
   const plans=nav.members.reduce((a,m)=>a+(m?.plans||0),0),plans0=(window.__nav0.members||[]).reduce((a,m)=>a+(m?.plans||0),0),rec=nav.members.reduce((a,m)=>a+(m?.recoveries||0),0);
   const hp1=__cf.enemies?__cf.enemies.reduce((a,e)=>a+(e.hp||0),0):null;
   return {workload:name,frames:v.length,squadUpdateMs:{mean:v.reduce((a,b)=>a+b,0)/Math.max(1,v.length),p50:q(.5),p95:q(.95),p99:q(.99),max:v.at(-1)||0},
    frame:{meanMs:f.averageMs,p95Ms:f.p95Ms,p99Ms:f.p99Ms,worstMs:f.worstMs,frames:f.frames},navTiming:nav.timing,navPlans:plans-plans0,navRecoveries:rec,navTotals:(({members,timing,frame,...rest})=>rest)(nav),navTotals0:(({members,timing,frame,...rest})=>rest)(window.__nav0),
    squadRounds:__rounds,damageDealt:window.__enemyHp0!=null&&hp1!=null?window.__enemyHp0-hp1:null,
    resources:{heapMB:__heap.length?+(__heap.at(-1)/1048576).toFixed(1):null,heapGrowthMB:__heap.length?+((__heap.at(-1)-__heap[0])/1048576).toFixed(2):null,calls:perf.render.calls,triangles:perf.render.triangles,
     meshes:perf.counts.meshes,visibleMeshes:perf.counts.visibleMeshes,lights:perf.counts.visibleLights,entities:perf.entities,gpuMem:null}};
  },name);
  T.rec('perf-'+name,row);
 }
}catch(e){T.report.failure=e.stack;process.exitCode=1;console.log(e.stack);}finally{await T.close();}
