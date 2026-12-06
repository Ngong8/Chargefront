// One bounded comparable workload, RC versus R1; 1280x720, isolated browser.
import {openSession} from './helpers/cp4d-session.mjs';
import {revertCandidate} from './helpers/cp4er1-source.mjs';
const before=process.argv.includes('--baseline');
const T=await openSession({tag:'r1-perf',sourceHtml:before?revertCandidate():undefined,
 expose:`window.__cost={on:false,rows:[],frame:0};
 requestAnimationFrame(function frame(){__cost.frame++;requestAnimationFrame(frame)});
 for(const [kind,proto] of [['squad',SquadMember.prototype],['enemy',Infested.prototype]]){
  const original=proto.update;proto.update=function(){if(!__cost.on)return original.call(this);const start=performance.now();try{return original.call(this)}finally{let row=__cost.rows.at(-1);if(!row||row.frame!==__cost.frame){row={frame:__cost.frame,squad:0,enemy:0};__cost.rows.push(row);}row[kind]+=performance.now()-start;}};
 }`});
try{
 await T.boot();await T.startCampaign();
 await T.page.evaluate(()=>{
  const c=__cf;c.startMission('power_through','mission_select');c.skipIntro();c.pause(true);c.clearTestEnemies();c.setNoSpawn(true);c.setNoAggro(false);c.setInvulnerable(true);c.suppressAbilityAutonomy(1e6);
  const r=c.relays[0];c.player.pos.set(r.pos.x-20,r.pos.y-5);c.player.zPos=c.terrainHeight(c.player.pos.x,c.player.pos.y);c.player.yaw=0;c.player.pitch=0;c.player.lastMoveYaw=0;
  c.squad.forEach((m,i)=>{m.pos.set(r.pos.x-17-i*3,r.pos.y-10);m.z=c.terrainHeight(m.pos.x,m.pos.y);m.squadNav=null;});c.commandSquad('assist');c.startDefense(0);
  for(let i=0;i<12;i++){const a=i*Math.PI/6,e=c.spawnTestEnemy(['drone','screecher','brute'][i%3],20+Math.cos(a)*27,5+Math.sin(a)*27);e.hp=e.maxHp=1e8;e.speed=0;e.skySpawnT=0;e.attackT=e.spitT=e.specialT=1e8;}
  c.pause(false);
 });
 await T.page.waitForTimeout(2500);await T.page.evaluate(()=>{__cfPerf.reset();__cost.rows=[];__cost.on=true;});await T.page.waitForTimeout(8000);
 const row=await T.page.evaluate(()=>{__cost.on=false;const q=(v,p)=>v.sort((a,b)=>a-b)[Math.floor((v.length-1)*p)]||0;
  const timing=k=>{const v=__cost.rows.map(r=>r[k]);return{mean:v.reduce((a,b)=>a+b,0)/Math.max(1,v.length),p95:q(v,.95),p99:q(v,.99)};};
  return{seconds:8,viewport:[1280,720],workload:'Alpha defence, 12 stationary durable contacts, original attacks disabled in both sources',frame:__cfPerf.summary(),actorFrames:__cost.rows.length,squadMs:timing('squad'),enemyMs:timing('enemy'),nav:__cf.squadNavigationInfo().timing};
 });T.rec('bounded-performance',row);
}catch(e){T.report.failure=e.stack;console.log(e.stack);process.exitCode=1;}finally{await T.close();}
