import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {policySource,hashes} from './helpers/cp4er1-source.mjs';
const h=readFileSync('chargefront.html','utf8'),ctx={};
vm.runInNewContext(policySource()+';this.P={ARC_STATUS,applyArcStatus,tickArcStatus,createFlyingEvasion,createRelayDefense};',ctx);
const P=ctx.P,report={sourceHashes:hashes(),flight:[],arc:[],relay:[]};
const check=spawnSync(process.execPath,['--check','--input-type=module'],{input:h.match(/<script type="module">([\s\S]*?)<\/script>/)[1],encoding:'utf8'});assert.equal(check.status,0,check.stderr);
const random=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2**32;};
for(const type of ['screecher','drone']){
 const f=P.createFlyingEvasion(type),s=f.state,dt=.01;let rolls=0;const fail=()=>{rolls++;return .99;};
 for(let i=0;i<1000;i++)f.step(dt,dt,false,fail);assert.equal(rolls,0,'Aim/idle never arms evasion');
 f.fired();for(let i=0;i<24;i++)assert(!f.step(dt,dt,false,fail));assert.equal(s.cycles,0,'Shot recovery is part of the attack');
 for(let i=0;i<100;i++)f.step(dt,dt,false,fail);assert.equal(rolls,0,'One second after actual completion');
 for(let i=0;i<50;i++)f.step(dt,dt,true,fail);assert.equal(rolls,0,'No evasion/roll during windup');
 f.step(dt,dt,false,fail);assert.equal(rolls,1);
 for(let i=0;i<1000;i++)f.step(dt,dt,false,fail);assert.equal(rolls,1,'Failed cycle never rerolls');
 f.fired();for(let i=0;i<130;i++)f.step(dt,dt,false,()=>0);assert.equal(s.evasions,1);
 const starts=[s.time],r=random(41);let cycles=0;
 for(let i=0;i<60000;i++){
  if(i%180===0&&s.active===0){f.fired();cycles++;}
  if(f.step(dt,dt,false,r))starts.push(s.time);
 }
 const minGap=Math.min(...starts.slice(1).map((t,i)=>t-starts[i]));assert(minGap>=(type==='screecher'?3:2.5)-1e-6);
 report.flight.push({type,cycles:s.cycles,evaluations:s.evaluations,evasions:s.evasions,suppressed:s.suppressed,minGap,delay:1,recovery:.25});
 // Independent, cooldown-spaced cycles estimate the authored probabilities reproducibly.
 const g=P.createFlyingEvasion(type),rng=random(1903);
 for(let cycle=0;cycle<10000;cycle++){g.fired();for(let i=0;i<55;i++)g.step(.1,.1,false,rng);}
 const rate=g.state.evasions/g.state.evaluations;assert(Math.abs(rate-(type==='screecher'?.3:.2))<.015);
 report.flight.at(-1).seededRate={seed:1903,cycles:10000,evaluations:g.state.evaluations,successes:g.state.evasions,rate};
 g.reset();assert.equal(g.state.pending.length,0);assert.equal(g.state.active,0);
}
const stats=vm.runInNewContext(h.slice(h.indexOf('const ENEMY_STATS ='),h.indexOf('/* Kamikaze runner tuning'))+';ENEMY_STATS');
assert.deepEqual(Object.keys(P.ARC_STATUS).sort(),Object.keys(stats).sort(),'Every actual authored archetype classified');
for(const [type,policy] of Object.entries(P.ARC_STATUS)){
 const e={type,stunT:0};let rolls=0;P.applyArcStatus(e,()=>{rolls++;return 0;});
 assert.equal(e.stunT,type==='drone'?0:.65);
 if(policy.interval){for(let i=0;i<100;i++)P.applyArcStatus(e,()=>{rolls++;return 0;});assert.equal(rolls,1);}
 const failed={type,stunT:0};P.applyArcStatus(failed,()=>.99);if(policy.chance<1)assert.equal(failed.stunT,0);
 report.arc.push({type,...policy,successStun:e.stunT,failedStun:failed.stunT,firstInterval:e.arcResistT||0});
}
for(const type of ['brute','carrier','boss']){
 const e={type,stunT:0},rng=random(77);let rolls=0,successes=0,stunned=0;
 for(let i=0;i<60000;i++){
  P.tickArcStatus(e,.01);e.stunT=Math.max(0,e.stunT-.01);
  if(e.stunT>0)stunned+=.01;
  P.applyArcStatus(e,()=>{rolls++;const n=rng();if(n<.05)successes++;return n;});
 }
 assert(rolls<=201);assert(stunned/600<.05);report.arc.find(r=>r.type===type).rapidHits={hits:60000,seconds:600,rolls,successes,stunnedSeconds:stunned};
}
const drone={type:'drone',stunT:1.6,speed:8,attackCd:.72};P.applyArcStatus(drone);assert.equal(drone.stunT,1.6,'ARC does not clear another stun source');drone.stunT=0;
let elapsed=0;for(let i=0;i<200;i++){elapsed+=P.tickArcStatus(drone,.01);if(i===90)P.applyArcStatus(drone);}
assert(Math.abs(elapsed-1.5)<1e-7);assert(drone.arcSlowT>.9&&drone.arcSlowT<1.0);assert.equal(drone.speed,8);assert.equal(drone.attackCd,.72);
for(let i=0;i<110;i++)P.tickArcStatus(drone,.01);assert.equal(drone.arcSlowT,0);assert.equal(P.tickArcStatus(drone,.1),.1);
const crossing={type:'drone',arcSlowT:.02};assert(Math.abs(P.tickArcStatus(crossing,.1)-.095)<1e-8);
report.droneSlow={moveMultiplier:.75,attackRateMultiplier:.75,duration:2,refreshOnly:true,expiryCrossingAttackDt:.095};
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),center={x:0,y:0};
for(const narrow of [false,true]){
 let blocked=null;
 const free=p=>(!narrow||Math.abs(p.y)<1.2)&&(!blocked||distance(blocked,p)>1);
 const planner=P.createRelayDefense({free,clear:(a,b)=>free(b),plan:()=>({path:[],partial:true}),sight:()=>true});
 const c={key:'a',center,angles:[0,Math.PI*2/3,Math.PI*4/3],approaches:[{x:32,y:0}],members:[13,22,34].map((preferred,i)=>({alive:true,preferred,pos:{x:i*3-10,y:0},blocked:0}))};
 const first=planner.resolve(0,c).map(p=>({...p}));for(let i=0;i<3;i++)for(let j=i+1;j<3;j++)assert(distance(first[i],first[j])>=2);
 c.approaches=[{x:-32,y:0}];assert.equal(JSON.stringify(planner.resolve(10,c)),JSON.stringify(first),'Threat changes do not rotate sectors');
 blocked=first[0];const second=planner.resolve(11,c);assert(distance(second[0],first[0])>1);assert.equal(JSON.stringify(second.slice(1)),JSON.stringify(first.slice(1)));
 report.relay.push({narrow,first,blockedReplacement:second[0],minSeparation:Math.min(...first.flatMap((p,i)=>first.slice(i+1).map(q=>distance(p,q))))});
 planner.resolve(12,null);assert.equal(planner.info().length,0);
}
report.passed=true;
const out=process.env.CF_ARTIFACT_DIR;if(out){assert(!existsSync(out),'Fresh evidence directory required');mkdirSync(out,{recursive:true});writeFileSync(out+'/report.json',JSON.stringify(report,null,2));}
console.log('PASS R1 deterministic attack-cycle timing, seeded probabilities, archetype matrix, rapid ARC resistance, Drone slow and blocked/narrow sectors');
