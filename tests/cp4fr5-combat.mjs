// Real browser combat methods/projectiles; seeded distributions and simulation-time timing.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {openSession} from './helpers/cp4d-session.mjs';
const r4=process.argv.includes('--r4');
const S=await openSession({tag:'fr5-combat',sourceHtml:r4?readFileSync('_playtest/m43/cp4/fr5-20261114/baseline/chargefront.html','utf8'):undefined,
 expose:`window.__r5={get enemies(){return enemies},get shots(){return enemyShots},get squad(){return squadMembers},
 roll:typeof rollDroneBurst==='function'?rollDroneBurst:null,arc:tickArcStatus,
 mission:v=>activeMissionId=v,mode:v=>mode=v,resetShots:()=>{for(const s of [...enemyShots])s.removeSelf()}};
 window.__events=[];window.__simTime=0;const shot0=spawnEnemyShot,snd0=playFileSfx;
 spawnEnemyShot=function(...a){const s=shot0(...a);if(a[4]?.kind==='droneLaser')__events.push({t:__simTime,dmg:s.dmg});return s};
 window.__sounds=0;playFileSfx=function(...a){if(a[0]==='laserShot')__sounds++;return snd0(...a)};
 window.__cycleRolls=0;if(typeof rollDroneBurst==='function'){const r0=rollDroneBurst;rollDroneBurst=function(...a){__cycleRolls++;return r0(...a)}};`});
try{
 await S.boot();await S.startCampaign();
 const result=await S.page.evaluate(({r4})=>{
  const c=__cf,x=__r5;c.startMission('sample_zero','mission_select');c.skipIntro();c.pause(true);c.clearTestEnemies();c.setNoSpawn(true);c.setNoAggro(false);
  c.player.pos.set(400,420);c.player.zPos=c.terrainHeight(400,420);
  const random0=Math.random,seeded=seed=>()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296};
  const histogram=[0,0,0];let calls=0;
  if(x.roll){const rng=seeded(4373);for(let i=0;i<100000;i++)histogram[x.roll(()=>{calls++;return rng()})-1]++;}
  const e=c.spawnTestEnemy('drone',8,0);e.skySpawnT=0;e.unburrowing=false;e.z=c.player.zPos+3.2;
  // Stationary, non-player target receives real EnemyShot collision/damage. No mocked projectile creation.
  const target={pos:{x:400,y:420},hp:1e9,takeDamage(d){this.hp-=d}};
  const reset=()=>{x.resetShots();__events.length=0;__sounds=0;__simTime=0;__cycleRolls=0;target.hp=1e9;
   Object.assign(e,{dead:false,dying:false,stunT:0,scatter:null,canSeeTarget:true,reactionT:0,attackVictim:null,attackKind:null,attackWindupT:0,attackT:0,spitT:0,attackCount:0,droneBurst:null});e.flyingEvasion.reset();};
  const tick=dt=>{__simTime+=dt;e.updateAttack(dt,target,1);for(const s of [...x.shots])s.update(dt)};
  const timings=[];
  for(const dt of [1/120,1/60,1/30,1/20]){
   reset();Math.random=()=>.95;let n=0;while(!__events.length&&n++<300)tick(dt);
   const first=__simTime;while(__simTime<first+.45)tick(dt);
   for(let i=0;i<Math.ceil(.5/dt);i++)for(const s of [...x.shots])s.update(dt);
   timings.push({dt,events:__events.map(a=>({...a,t:a.t-first})),damage:1e9-target.hp,sounds:__sounds});
  }
  const cancellation=[];
  for(const kind of ['death','dying','stun','targetDead','targetDown','targetDestroyed','targetSwitch','outOfRange','los','occlusion','scatter','reaction','evasion','missionChange']){
   reset();x.mission('sample_zero');Object.assign(target,{dead:false,downed:false,destroyed:false});target.pos.x=400;Math.random=()=>.95;
   while(!__events.length)tick(1/60);let victim=target;
   if(kind==='death')e.dead=true;if(kind==='dying')e.dying=true;if(kind==='stun')e.stunT=1;
   if(kind==='targetDead')target.dead=true;if(kind==='targetDown')target.downed=true;if(kind==='targetDestroyed')target.destroyed=true;
   if(kind==='targetSwitch')victim={...target};if(kind==='outOfRange')target.pos.x=300;
   if(kind==='los')e.canSeeTarget=false;if(kind==='scatter')e.scatter={x:0,y:0};if(kind==='reaction')e.reactionT=.3;
   if(kind==='evasion')e.flyingEvasion.state.active=.4;
   if(kind==='missionChange')x.mission('break_contact');
   const wall=kind==='occlusion'?c.addTestSolid(403,418,405,422):null;
   for(let i=0;i<35;i++){__simTime+=1/60;e.updateAttack(1/60,victim,1)}
   cancellation.push({kind,shots:__events.length,pending:!!e.droneBurst});
   if(wall)wall.disabled=true;
  }
  Object.assign(target,{dead:false,downed:false,destroyed:false});target.pos.x=400;
  const rates=[];
  for(const mission of ['sample_zero','break_contact','endless']){
   reset();x.mode(mission==='endless'?'endless':'campaign');x.mission(mission);Math.random=seeded(9243);
   for(let i=0;i<60*300;i++)tick(1/60);
   for(let i=0;i<60;i++)for(const s of [...x.shots])s.update(1/60);
   rates.push({mission,seconds:300,cycles:e.attackCount,rolls:__cycleRolls,projectiles:__events.length,raw:__events.reduce((a,s)=>a+s.dmg,0),effective:1e9-target.hp,sounds:__sounds});
  }
  x.mode('campaign');x.mission('sample_zero');reset();Math.random=()=>.95;
  while(!__events.length)tick(1/60);e.arcSlowT=10;const arc=[];
  const t0=__simTime;for(let i=0;i<90;i++){__simTime+=1/60;e.updateAttack(x.arc(e,1/60),target,1);}
  arc.push(...__events.map(a=>a.t-t0));
  // Checkpoint is a cancellation boundary, like existing wind-ups: recovery persists, no queued callbacks survive.
  reset();while(!__events.length)tick(1/60);const remaining=e.droneBurst?.remaining;
  c.checkpoint();const ck=c.createCheckpointForTest();c.restoreCheckpointForTest(ck);c.pause(true);
  const restored=x.enemies.filter(a=>!a.dead&&!a.dying).map(a=>({pending:!!a.droneBurst,cooldown:a.attackT}));
  Math.random=random0;return {r4,histogram,calls,timings,cancellation,rates,arc,checkpoint:{remaining,restored}};
 },{r4});
 S.rec('burst_distribution_timing_damage',result,r=>{
  if(r4)return;
  assert.equal(r.calls,100000);[.5,.4,.1].forEach((p,i)=>assert(Math.abs(r.histogram[i]/1e5-p)<.005));
  for(const t of r.timings){assert.equal(t.events.length,3);assert.equal(t.damage,36);assert.equal(t.sounds,3);for(let i=1;i<3;i++)assert(Math.abs(t.events[i].t-.18*i)<=t.dt+1e-6);}
  for(const a of r.cancellation){assert.equal(a.shots,1,a.kind);assert(!a.pending,a.kind);}
  for(const a of r.rates){assert.equal(a.sounds,a.projectiles);assert.equal(a.raw,a.effective);assert.equal(a.rolls,a.mission==='sample_zero'?a.cycles:0);if(a.mission!=='sample_zero')assert.equal(a.projectiles,a.cycles);}
  assert(Math.abs(r.arc[1]-.18/.75)<.035);assert(r.checkpoint.remaining>0);assert(r.checkpoint.restored.length);assert(r.checkpoint.restored.every(a=>!a.pending&&a.cooldown>0));
 });
}catch(e){S.report.failure=e.stack;console.error(e)}finally{await S.close()}
