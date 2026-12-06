// Focused RC-vs-R1 browser evidence. Real actors/navigation/collision at 60 Hz;
// isolated profiles, explicit fixture setup, plus native rendered frame samples.
import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {openSession} from './helpers/cp4d-session.mjs';
import {revertCandidate,hashes} from './helpers/cp4er1-source.mjs';
const before=process.argv.includes('--baseline');
const expose=`window.__r1={
 defense:typeof relayDefense==='undefined'?null:relayDefense,
 arc:typeof applyArcStatus==='undefined'?null:applyArcStatus,
 tick:typeof tickArcStatus==='undefined'?null:tickArcStatus,
 chain:chainArcShot,attack:Infested.prototype.updateAttack,
 startWave:startEndlessWave,stopWave(){endlessRun.waveActive=false;},
 clearRecovery(){encounterDirector.pressure='COMBAT';},
 stats:ENEMY_STATS,dt:()=>LJS.timeDelta,
};`;
const T=await openSession({tag:'r1',sourceHtml:before?revertCandidate():undefined,expose}),{page,report}=T;
report.candidateHashes=hashes();report.method='Paused real actor updates at engine dt; real navigation/collision; native render performance window. No listening/audio-quality claim.';
try{
 await T.boot();await T.startCampaign();await T.installSim();
 await page.evaluate(()=>{
  if(__r1.defense){const o=__r1.defense.resolve;__r1.defense.resolve=function(t,c){return o.call(this,__sim.active?__sim.t:t,c);};}
  window.__r1Fixture=(index=0)=>{
   const c=__cf;c.pause(true);c.setNoSpawn(true);c.setNoAggro(true);c.setInvulnerable(true);c.clearTestEnemies();c.suppressAbilityAutonomy(1e6);
   const r=index==='endless'?null:c.relays[index],center=r?r.pos:{x:400,y:400};
   if(r){r.offline=false;r.powered=false;r.powering=false;c.startDefense(index);}else __r1.startWave();
   __r1.clearRecovery();
   const free=(x,y)=>!c.insideSolid(x,y,.6);
   const find=(x,y)=>{for(let rr=0;rr<=10;rr+=1)for(let j=0;j<16;j++){const a=j*Math.PI/8,p=[x+Math.cos(a)*rr,y+Math.sin(a)*rr];if(free(...p))return p;}throw Error('No fixture start');};
   c.player.pos.set(...find(center.x-20,center.y-5));c.player.zPos=c.terrainHeight(c.player.pos.x,c.player.pos.y);c.player.lastSpeed=0;c.player.yaw=0;c.player.lastMoveYaw=0;
   c.squad.forEach((m,i)=>{const p=find(center.x-17-i*3,center.y-10);m.pos.set(...p);m.z=c.terrainHeight(...p);m.holdPos.set(...p);m.squadNav=null;m.target=null;m.lastSeenTarget=null;m.aiMode='FOLLOW';m.tacticalT=0;m.downed=false;m.hp=m.maxHp;m.shield=m.maxShield;m.evadeT=0;m.reloading=false;m.mag=m.magSize;m.reserve=4;m.engageT=0;m.breakT=0;});
   c.commandSquad('assist');__sim.begin(173);__r1.defense?.reset();
   return {x:center.x,y:center.y};
  };
  window.__r1Metrics=center=>{
   const c=__cf,s=c.squad.map(m=>({x:m.pos.x,y:m.pos.y})),slots=c.squad.map(m=>m.formationSpot());
   const minPair=Math.min(...s.flatMap((p,i)=>s.slice(i+1).map(q=>Math.hypot(p.x-q.x,p.y-q.y))));
   const ang=s.map(p=>(Math.atan2(p.y-center.y,p.x-center.x)+Math.PI*2)%(Math.PI*2)).sort((a,b)=>a-b);
   const maxGap=Math.max(...ang.map((a,i)=>(ang[(i+1)%3]+(i===2?Math.PI*2:0)-a)*180/Math.PI));
   return {positions:s,slots:slots.map(p=>({x:p.x,y:p.y})),minPair,angularCoverage:360-maxGap,slotErrors:s.map((p,i)=>Math.hypot(p.x-slots[i].x,p.y-slots[i].y)),modes:c.squad.map(m=>m.aiMode)};
  };
 });
 for(const index of [0,1,2,'endless']){
  if(index==='endless'){await page.evaluate(()=>{__sim.end();__cf.startEndlessMode();__cf.pause(true);});await page.evaluate(()=>__cf.waitCombatPreparation());}
  else await page.evaluate(()=>{__sim.end();__cf.startMission('power_through','mission_select');__cf.skipIntro();__cf.pause(true);});
  const row=await page.evaluate(index=>{
   const center=__r1Fixture(index),c=__cf;const tr=__sim.track();let assignedAt=null,stable=null,changes=0,settledMin=Infinity,first=[];
   __sim.step(60*20,(tick,t)=>{
    if(tick%30===0){const slots=c.squad.map(m=>m.formationSpot());
     if(c.squad.every(m=>m.aiMode==='DEFEND_OBJECTIVE')&&assignedAt===null){assignedAt=t;first=slots.map(p=>({x:p.x,y:p.y}));}
     const s=JSON.stringify(slots.map(p=>[p.x,p.y]));if(tick>60&&stable!==null&&stable!==s)changes++;if(tick>60)stable=s;
    }
    if(tick>60*14)settledMin=Math.min(settledMin,__r1Metrics(center).minPair);
   },tr);
   const out={center,assignedAt,changes,first,settledMin,...__r1Metrics(center),maxStep:tr.maxStep,inSolid:tr.inSolid,nav:__cf.squadNavigationInfo().members};
   const holdBefore=c.squad.map(m=>[m.pos.x,m.pos.y]);c.commandSquad('hold');__sim.step(180);out.holdDrift=c.squad.map((m,i)=>Math.hypot(m.pos.x-holdBefore[i][0],m.pos.y-holdBefore[i][1]));
   c.commandSquad('spread');__sim.step(600);out.spread=__r1Metrics(center);c.commandSquad('assist');__sim.step(600);out.assist=__r1Metrics(center);
   if(index==='endless')__r1.stopWave();else c.completeRelay(index);
   __sim.step(300);out.after=c.squad.map(m=>m.aiMode);out.completed=index==='endless'||c.relays[index].powered;
   __sim.end();return out;
  },index);
  T.rec('relay-'+index,row,r=>{assert(r.assignedAt<.7);assert.equal(r.changes,0);assert(r.settledMin>3);assert(r.angularCoverage>140);assert.equal(r.inSolid,0);assert(r.maxStep<.5);assert(r.slotErrors.every(d=>d<3));assert(r.holdDrift.every(d=>d<.01));assert(r.spread.minPair>3);assert(r.after.every(m=>m!=='DEFEND_OBJECTIVE'));assert(r.completed);});
 }
 // Block a freshly assigned target before its owner can arrive. A narrow fixture
 // is covered independently by the deterministic policy test and CP4-B corridor suite.
 await page.evaluate(()=>{__cf.startMission('power_through','mission_select');__cf.skipIntro();__cf.pause(true);});
 const blocked=await page.evaluate(()=>{
  const center=__r1Fixture(0);__sim.step(40);const first=__r1Metrics(center).slots;
  const p=first[0],solid=__cf.addTestSolid(p.x-1,p.y-1,p.x+1,p.y+1);__sim.step(900);const after=__r1Metrics(center);
  solid.disabled=true;__sim.end();return{first,...after,moved:Math.hypot(first[0].x-after.slots[0].x,first[0].y-after.slots[0].y),inSolid:__cf.squad.filter(m=>__cf.insideSolid(m.pos.x,m.pos.y)).length};
 });T.rec('blocked-target',blocked,r=>{assert(r.moved>1);assert.equal(r.inSolid,0);assert(r.slotErrors.every(d=>d<3));});
 // Real threat acquisition from several directions, with stable defensive sectors.
 const threats=await page.evaluate(()=>{
  const center=__r1Fixture(0);__sim.step(600);const first=__r1Metrics(center).slots;
  for(const [x,y] of [[25,0],[-25,0],[0,-25]]){const e=__cf.spawnTestEnemy('skitter',center.x+x-__cf.player.pos.x,center.y+y-__cf.player.pos.y);e.hp=e.maxHp=1e8;e.speed=0;}
  __cf.setNoAggro(false);__sim.step(1200);const row={first,...__r1Metrics(center),targets:__cf.squad.map(m=>!!m.target)};__cf.clearTestEnemies();__sim.end();return row;
 });T.rec('multi-direction',threats,r=>{assert(r.minPair>3);assert(r.slotErrors.every(d=>d<7));assert.equal(JSON.stringify(r.slots),JSON.stringify(r.first));assert(r.targets.some(Boolean));});
 if(!before){
  const narrow=await page.evaluate(()=>{
   const c=__cf,r=c.relays[0];r.offline=false;r.powered=false;r.powering=false;c.startDefense(0);__r1.clearRecovery();
   __sim.setup({boxes:[[160,545,240,573.8],[160,576.2,240,605],[202.4,572.4,207.6,577.6]],player:[185,575],squad:[[187,575],[191,575],[195,575]]});__r1.defense.reset();
   const tr=__sim.track();__sim.step(1800,null,tr);const out={...__r1Metrics(r.pos),inSolid:tr.inSolid,maxStep:tr.maxStep};__sim.end();return out;
  });T.rec('narrow-relay',narrow,r=>{assert.equal(r.inSolid,0);assert(r.minPair>1.8);assert(r.maxStep<.5);assert(r.slotErrors.every(d=>d<3));});
  const unreachable=await page.evaluate(()=>{
   const center=__r1Fixture(0);__sim.step(40);const first=__r1Metrics(center).slots;
   const solid=__cf.addTestSolid(201,0,202,1200);__sim.step(1800);const out={first,...__r1Metrics(center),slotStillFree:!__cf.insideSolid(first[1].x,first[1].y),changed:Math.hypot(first[1].x-__r1Metrics(center).slots[1].x,first[1].y-__r1Metrics(center).slots[1].y)};
   solid.disabled=true;__sim.end();return out;
  });T.rec('unreachable-relay',unreachable,r=>{assert(r.slotStillFree);assert(r.changed>1);assert(r.slotErrors.every(d=>d<3));});
 }
 await page.evaluate(()=>{__cf.startMission('sample_zero','mission_select');__cf.skipIntro();__cf.pause(true);__cf.clearTestEnemies();__cf.setNoAggro(false);__cf.commandSquad('hold');});
 for(const type of ['screecher','drone']){
  const row=await page.evaluate(type=>{
   const c=__cf;c.clearTestEnemies();c.player.pos.set(400,420);c.player.zPos=c.terrainHeight(400,420);c.player.yaw=0;
   const e=c.spawnTestEnemy(type,20,0);e.skySpawnT=0;e.unburrowing=false;e.hp=e.maxHp=1e8;e.ambient=false;e.reactionT=0;e.attackT=0;e.specialT=1e8;
   const dt=__r1.dt(),rand0=Math.random;let seed=471;Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2**32;};
   let priorAttack=e.attackCount,activeAttackEvade=0,firstEvade=null,shots=[],starts=[],moving=0,inside=0,prevActive=false;
   try{for(let i=0;i<60*120;i++){
    e.update();if(e.attackCount>priorAttack){shots.push(i*dt);priorAttack=e.attackCount;}
    const active=e.flyingEvasion?.state.active>0;
    if(active&&(e.attackWindupT>0||e.attackVictim||e.flyingEvasion.state.recovery>0))activeAttackEvade++;
    if(active&&!prevActive){starts.push(i*dt);if(firstEvade===null)firstEvade=i*dt;}
    prevActive=active;if(e.moveBlend>.2)moving++;if(c.insideSolid(e.pos.x,e.pos.y,.39))inside++;
   }}finally{Math.random=rand0;}
   const result={type,dt,seconds:120,attacks:e.attackCount,shots,starts,firstEvade,activeAttackEvade,moving,inside,policy:e.flyingEvasion?.state||null,attackPose:e.attackPose,finite:Number.isFinite(e.mesh.rotation.x)};
   // Aim at an actor whose attack is unavailable: no completed cycle exists.
   c.clearTestEnemies();const idle=c.spawnTestEnemy(type,20,0);idle.skySpawnT=0;idle.hp=1e8;idle.attackT=1e8;idle.specialT=1e8;
   // Let acquisition/investigation settle; range correction is still allowed.
   for(let i=0;i<120;i++)idle.update();
   const origin={x:idle.pos.x,y:idle.pos.y};for(let i=0;i<600;i++){c.player.yaw=Math.atan2(idle.pos.y-c.player.pos.y,idle.pos.x-c.player.pos.x);idle.update();}
   result.aimOnly={distance:Math.hypot(idle.pos.x-origin.x,idle.pos.y-origin.y),evaluations:idle.flyingEvasion?.state.evaluations??null,attacks:idle.attackCount};
   c.clearTestEnemies();return result;
  },type);
  T.rec('flight-'+type,row,r=>{assert(r.attacks>35);assert.equal(r.activeAttackEvade,0);assert.equal(r.inside,0);assert(r.finite);assert(r.policy.evaluations<=r.policy.cycles);assert(r.policy.evasions>0);assert(r.policy.evasions<r.policy.evaluations);assert(r.firstEvade>=r.shots[0]+1.24);assert.equal(r.aimOnly.evaluations,0);assert(r.aimOnly.distance<.1);});
 }
 if(!before){
  const arc=await page.evaluate(()=>{
   const c=__cf;c.clearTestEnemies();c.player.pos.set(400,420);c.player.zPos=c.terrainHeight(400,420);
   const a=c.spawnTestEnemy('drone',12,0),b=c.spawnTestEnemy('brute',15,1),d=c.spawnTestEnemy('skitter',18,1);
   for(const e of [a,b,d]){e.skySpawnT=0;e.hp=e.maxHp=10000;e.z=c.terrainHeight(e.pos.x,e.pos.y);}
   const s={chains:2,chainHits:[],dmg:100,ox:400,oy:420,oz:c.player.zPos,range:200,color:0x66ffff};
   __r1.chain(s,a);const chained={hits:s.chainHits.map(e=>e.type),hp:[a.hp,b.hp,d.hp],stun:[a.stunT,b.stunT,d.stunT],slow:a.arcSlowT};
   // Attack clock: execute the product method in a clear, stationary range band.
   const target=c.player;let times=[];
   for(const slow of [false,true]){
    a.attackCount=0;a.attackT=0;a.attackWindupT=0;a.attackVictim=null;a.reactionT=0;a.canSeeTarget=true;a.flyingEvasion.reset();a.arcSlowT=slow?2:0;
    const rand0=Math.random;let seed=1903;Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2**32;};
    try{for(let i=0;i<480;i++){if(slow)__r1.arc(a);__r1.attack.call(a,__r1.tick(a,1/60),target,1);}}finally{Math.random=rand0;}
    times.push({slow,attacks:a.attackCount,remainingCooldown:a.attackT,windup:a.attackWindupT});
   }
   __r1.arc(a);for(let i=0;i<130;i++)__r1.tick(a,1/60);const expiry={slow:a.arcSlowT,speed:a.speed,cd:a.attackCd};
   __r1.arc(a);a.die();const death={slow:a.arcSlowT,resistance:a.arcResistT,pending:a.flyingEvasion.state.pending.length};
   c.clearTestEnemies();return{chained,times,expiry,death};
  });T.rec('arc',arc,r=>{assert.deepEqual(r.chained.hits,['drone','brute','skitter']);assert.equal(r.chained.hp[0],10000);assert.equal(r.chained.hp[1],9928);assert.equal(r.chained.hp[2],9940);assert.equal(r.chained.stun[0],0);assert.equal(r.chained.slow,2);assert(r.times[1].attacks<r.times[0].attacks);assert.equal(r.expiry.slow,0);assert.equal(r.expiry.speed,8);assert.equal(r.expiry.cd,.72);assert.equal(r.death.slow,0);});
  const save=await page.evaluate(()=>{
   const c=__cf;c.clearTestEnemies();const e=c.spawnTestEnemy('drone',12,0);e.skySpawnT=0;e.hp=90;__r1.arc(e);const snap=c.createCheckpointForTest();c.restoreCheckpointForTest(snap);
   const restored=c.enemies.filter(e=>!e.dead).map(e=>({type:e.type,slow:e.arcSlowT,resistance:e.arcResistT,pending:e.flyingEvasion?.state.pending.length||0}));return{restored};
  });T.rec('save-transients',save,r=>{assert(r.restored.every(e=>e.slow===0&&e.resistance===0&&e.pending===0));});
 }
 // Focused native rendering/AI samples, serial with the matching baseline run.
 await page.evaluate(()=>{__sim.end();__cf.startMission('power_through','mission_select');__cf.skipIntro();__cf.pause(true);__cf.setNoSpawn(true);__cf.setNoAggro(false);__cf.clearTestEnemies();__cf.suppressAbilityAutonomy(1e6);__cf.player.pos.set(360,638);__cf.player.zPos=__cf.terrainHeight(360,638);for(let i=0;i<3;i++){const m=__cf.squad[i];m.pos.set(355+i*3,632);m.squadNav=null;}
  for(let i=0;i<12;i++){const e=__cf.spawnTestEnemy(['drone','screecher','brute'][i%3],18+i%4,10+i);e.hp=e.maxHp=1e8;e.skySpawnT=0;e.specialT=1e8;}__cf.pause(false);
 });
 await page.waitForTimeout(2000);await page.evaluate(()=>__cfPerf.reset());await page.waitForTimeout(8000);
 const perf=await page.evaluate(()=>({frame:__cfPerf.summary(),visibility:__cf.visibilityInfo?.(),audio:__cf.audioInfo?.()}));T.rec('perf',perf);
 await page.screenshot({path:resolve(T.out,'campaign-focused.png')});
 assert.deepEqual(report.errors,[]);
}catch(e){report.failure=e.stack;console.log(e.stack);process.exitCode=1;}finally{await T.close();}
