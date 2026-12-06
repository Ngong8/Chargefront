// Real actor displacement and real ARC primary/chain damage (not a policy mock).
import assert from 'node:assert/strict';
import {openSession} from './helpers/cp4d-session.mjs';
const T=await openSession({tag:'r1-drone',expose:'window.__arcApply=applyArcStatus;'});
try{
 await T.boot();await T.startCampaign();
 const row=await T.page.evaluate(()=>{
  const c=__cf;c.startMission('sample_zero','mission_select');c.skipIntro();c.pause(true);c.clearTestEnemies();c.setNoSpawn(true);c.setNoAggro(false);c.setInvulnerable(true);
  c.player.pos.set(400,420);c.player.zPos=c.terrainHeight(400,420);
  const e=c.spawnTestEnemy('drone',30,0);e.skySpawnT=0;e.hp=e.maxHp=10000;e.specialT=1e8;
  const setup=()=>{
   e.pos.set(430,420);e.z=c.terrainHeight(430,420)+3.2;e.arcSlowT=0;e.attackT=1e8;e.navT=0;e.navGoal=null;e.navRequest=null;e.navHistory=[];e.stuckT=0;e.stuckSide=undefined;
   e.focus=c.player;e.observedFocus=c.player;e.lastSeen={x:400,y:420};e.canSeeTarget=true;e.losT=1e8;e.memoryT=5;e.reactionT=0;e.scatter=null;e.ambient=false;
  };
  const distances=[];
  for(const slowed of [false,true]){setup();if(slowed)__arcApply(e);e.update();distances.push(Math.hypot(e.pos.x-430,e.pos.y-420));}
  const transient={slow:e.arcSlowT,stun:e.stunT};
  // Aim directly through the primary actor using the shipped ARC hitscan entry.
  c.clearTestEnemies();c.setNoAggro(true);
  const a=c.spawnTestEnemy('brute',10,0),b=c.spawnTestEnemy('skitter',14,1);
  for(const enemy of [a,b]){enemy.skySpawnT=0;enemy.hp=enemy.maxHp=10000;enemy.z=c.terrainHeight(enemy.pos.x,enemy.pos.y);}
  c.spawnTestShot(400,420,a.z+.8,1,0,0,'arc');
  const hit=c.arcHitInfo(),damage=[10000-a.hp,10000-b.hp];
  return {distances,ratio:distances[1]/distances[0],baseSpeed:e.speed,transient,hit,damage,secondaryStun:b.stunT};
 });
 T.rec('actual-drone-motion-and-arc',row,r=>{assert(r.distances[0]>.01);assert(Math.abs(r.ratio-.75)<1e-6);assert.equal(r.baseSpeed,8);assert.equal(r.transient.stun,0);assert.equal(r.hit.mechanism,'hitscan');assert(r.damage.every(d=>d>0));assert(Math.abs(r.damage[1]/r.damage[0]-.72)<1e-6);assert.equal(r.secondaryStun,.65);});
}catch(e){T.report.failure=e.stack;console.log(e.stack);process.exitCode=1;}finally{await T.close();}
