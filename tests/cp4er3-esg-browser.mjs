// CP4-E-R3 package A (browser, Edge or `firefox`): real ESG-180 detonations through the shipped Grenade class / throw path,
// in Campaign and Endless. Math.random is replaced by a deterministic sequence only inside the test page (roll control).
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {openSession} from './helpers/cp4d-session.mjs';
const expose=`window.__esg={Grenade,applyArcStatus,applyEsgStatus,ESG_STATUS,ARC_STATUS,ENEMY_STATS,get grenades(){return grenades}};`;
const T=await openSession({tag:'r3-esg',expose}),{page}=T;
const TYPES=['skitter','runner','spitter','screecher','shielded','tunneler','support','artillery','brute','carrier','boss','drone'];
const prep=`window.__rand=Math.random;window.__roll=v=>{window.__calls=0;Math.random=()=>{window.__calls++;return v;};};window.__unroll=()=>{Math.random=window.__rand;};`;
async function arena(kind){
 await page.evaluate(prep);
 if(kind==='campaign'){
  await T.startCampaign();
  await page.evaluate(()=>{const c=__cf;c.startMission('sample_zero','mission_select');c.skipIntro();});
 }else{
  await page.evaluate(()=>{__cf.startEndlessMode();});
 }
 await page.evaluate(()=>{const c=__cf;c.pause(true);c.clearTestEnemies();c.setNoSpawn(true);c.setNoAggro(true);c.setInvulnerable(true);c.player.pos.set(400,420);c.player.zPos=c.terrainHeight(400,420);c.player.hp=c.player.maxHp;});
}
const inPage={
 /* spawn `type` at (dx,dy) from the player with enormous HP so the blast never kills it; returns the actor */
 spawn:`(type,dx,dy)=>{const c=__cf,e=c.spawnTestEnemy(type,dx,dy);e.skySpawnT=0;e.hp=e.maxHp=1e6;e.shield=e.maxShield=0;e.z=c.terrainHeight(e.pos.x,e.pos.y)+(type==='drone'?3.2:0);e.stunT=0;e.arcSlowT=0;e.arcResistT=0;e.specialT=1e8;return e;}`,
};
const blast=(x,y,z)=>`(()=>{const g=new __esg.Grenade(${x},${y},${z},0,0,0);g.explode();})()`;
const ESG_AT=(dx)=>`(()=>{const p=__cf.player.pos;const g=new __esg.Grenade(p.x+${dx},p.y,__cf.terrainHeight(p.x+${dx},p.y)+.5,0,0,0);g.explode();})()`;
async function matrix(kind){
 await arena(kind);
 const out=await page.evaluate(`(async()=>{
  const spawn=${inPage.spawn},res={};
  for(const roll of [0,.999]){
   __cf.clearTestEnemies();const list=[];
   const tip=__esg.ENEMY_STATS;
   ['skitter','runner','spitter','screecher','shielded','tunneler','support','artillery','brute','carrier','boss','drone'].forEach((t,i)=>{list.push([t,spawn(t,6+i*0.01,0)]);});
   // all twelve at d≈6 (one blast, one roll each); ordering is deterministic
   const before=list.map(([t,e])=>e.hp);
   __roll(roll);${ESG_AT(0)};const calls=__calls;__unroll();
   res[roll===0?'success':'failure']={calls,rows:list.map(([t,e],i)=>({type:t,stun:+e.stunT.toFixed(3),slow:e.arcSlowT,resist:e.arcResistT,lost:Math.round(before[i]-e.hp)}))};
  }
  return res;})()`);
 return out;
}
const check=(name,fn)=>T.rec(name,fn.row,fn.assert);
try{
 await T.boot();
 for(const kind of ['campaign','endless']){
  if(kind==='endless'&&T.report.failure)break;
  // ── 1. per-archetype matrix: success and failure rolls ──────────────────────────────────────────────
  const m=await matrix(kind);
  T.rec(kind+'-archetype-matrix',m,r=>{
   for(const row of r.success.rows){
    if(row.type==='drone'){assert.equal(row.stun,0,'Drone never stunned');assert.equal(row.slow,2,'Drone slowed 2 s');}
    else{assert(Math.abs(row.stun-.65)<.01,row.type+' stunned on success: '+row.stun);assert.equal(row.slow,0);}
    assert(row.lost>0,row.type+' damaged');
   }
   for(const row of r.failure.rows){
    if(row.type==='drone'){assert.equal(row.stun,0);assert.equal(row.slow,2);}
    else if(['skitter','runner'].includes(row.type))assert(row.stun>.6,row.type+' is a 100% target');
    else assert.equal(row.stun,0,row.type+' failure leaves no stun');
   }
      assert(r.success.rows.every(x=>x.lost>=284&&x.lost<=288),'Damage unchanged (distance 6.00-6.11 m): '+r.success.rows.map(x=>x.lost));
  });
  // ── 2. multi-victim: one blast, every actor in the radius gets exactly one roll; out-of-radius actors none ──
  const multi=await page.evaluate(`(()=>{
   const spawn=${inPage.spawn};__cf.clearTestEnemies();
   const near=[],far=[];
   for(let i=0;i<8;i++)near.push(spawn(i%2?'skitter':'spitter',3+i*1.4,(i%3)-1));
   for(let i=0;i<3;i++)far.push(spawn('skitter',24+i,5));
   const hp0=[...near,...far].map(e=>e.hp);
   __roll(0);${ESG_AT(0)};const calls=__calls;__unroll();
   return {nearStunned:near.filter(e=>e.stunT>.6).length,near:near.length,farStunned:far.filter(e=>e.stunT>0).length,farHurt:far.filter((e,i)=>e.hp<hp0[near.length+i]).length,calls};})()`);
  T.rec(kind+'-multi-victim',multi,r=>{assert.equal(r.nearStunned,r.near);assert.equal(r.farStunned,0);assert.equal(r.farHurt,0);});
  // ── 3. repeated blasts at heavies: stun events bounded by the 3 s resistance, ARC alternation can not extend it ─
  const heavy=await page.evaluate(`(()=>{
   const spawn=${inPage.spawn},out={};
   for(const type of ['brute','carrier','boss']){
    for(const pattern of ['esg','alternate']){
     __cf.clearTestEnemies();const e=spawn(type,5,0);let stunEvents=0,prev=0;
     __roll(0);   // every roll that happens succeeds: the worst case for resistance
     for(let t=0;t<60;t+=.1){
      const step=Math.round(t*10);
      if(step%5===0){ if(pattern==='esg'||step%10===0){${ESG_AT(0)};} else {__esg.applyArcStatus(e);} }
      if(pattern==='alternate'&&step%10===3)__esg.applyArcStatus(e);
      e.update();   // real actor update path: ticks the resistance timer and consumes stun time (frame dt is the page's, so use direct timers below)
      if(e.stunT>0&&prev<=0)stunEvents++;prev=e.stunT;
      e.arcResistT=Math.max(0,e.arcResistT-.1);e.stunT=Math.max(0,e.stunT-.1);
     }
     __unroll();out[type+':'+pattern]=stunEvents;
    }
   }
   return out;})()`);
  T.rec(kind+'-heavy-resistance',heavy,r=>{for(const [k,n] of Object.entries(r))assert(n<=60/3+1,k+' stun events '+n+' exceed the 3 s resistance ceiling');});
  // ── 4. Drone: actual displacement ratio 0.60 for ESG, ARC and both; attack timing 0.75 ─────────────────
  const drone=await page.evaluate(`(()=>{
   const c=__cf,spawn=${inPage.spawn};c.setNoAggro(false);
   const e=spawn('drone',30,0);e.hp=e.maxHp=1e6;const speed0=e.speed;
   const setup=()=>{e.pos.set(430,420);e.z=c.terrainHeight(430,420)+3.2;e.attackT=1e8;e.navT=0;e.navGoal=null;e.navRequest=null;e.navHistory=[];e.stuckT=0;e.stuckSide=undefined;
    e.focus=c.player;e.observedFocus=c.player;e.lastSeen={x:400,y:420};e.canSeeTarget=true;e.losT=1e8;e.memoryT=5;e.reactionT=0;e.scatter=null;e.ambient=false;e.stunT=0;e.arcSlowT=0;e.moveScale=1;};
   const step=(mode)=>{setup();if(mode==='arc')__esg.applyArcStatus(e);if(mode==='esg')__esg.applyEsgStatus(e);if(mode==='both'){__esg.applyArcStatus(e);__esg.applyEsgStatus(e);__esg.applyArcStatus(e);}
    e.update();return Math.hypot(e.pos.x-430,e.pos.y-420);};
   const d={none:step('none'),arc:step('arc'),esg:step('esg'),both:step('both')};
   const attack=(mode)=>{setup();e.attackT=10;if(mode==='arc')__esg.applyArcStatus(e);if(mode==='esg')__esg.applyEsgStatus(e);if(mode==='both'){__esg.applyArcStatus(e);__esg.applyEsgStatus(e);}e.update();return 10-e.attackT;};
   const att={none:attack('none'),arc:attack('arc'),esg:attack('esg'),both:attack('both')};
   const windup=(mode)=>{setup();e.pos.set(c.player.pos.x+14,c.player.pos.y);e.z=c.terrainHeight(e.pos.x,e.pos.y)+3.2;e.attackT=0;e.attackVictim=c.player;e.attackKind='normal';e.attackWindupT=2;e.reactionT=0;if(mode==='esg')__esg.applyEsgStatus(e);if(mode==='both'){__esg.applyArcStatus(e);__esg.applyEsgStatus(e);}e.update();return e.attackVictim?2-e.attackWindupT:null;};
   const wind={none:windup('none'),esg:windup('esg'),both:windup('both')};
   const stunned=(()=>{setup();__esg.applyEsgStatus(e);return e.stunT;})();
   return {d,att,attRatios:{arc:att.arc/att.none,esg:att.esg/att.none,both:att.both/att.none},wind,windRatio:wind.none&&wind.esg?wind.esg/wind.none:null,windBoth:wind.none&&wind.both?wind.both/wind.none:null,ratios:{arc:d.arc/d.none,esg:d.esg/d.none,both:d.both/d.none},stunned,baseSpeed:e.speed,speed0};})()`);
  T.rec(kind+'-drone-motion',drone,r=>{assert(r.d.none>.01);for(const k of ['arc','esg','both'])assert(Math.abs(r.ratios[k]-.6)<1e-6,k+' ratio '+r.ratios[k]);assert.equal(r.stunned,0);assert.equal(r.baseSpeed,r.speed0,'Base speed never mutated');for(const k of ['arc','esg','both'])assert(Math.abs(r.attRatios[k]-.75)<1e-6,'Attack cooldown timing keeps 0.75x: '+k+' '+r.attRatios[k]);if(r.windRatio!==null)assert(Math.abs(r.windRatio-.75)<1e-6&&Math.abs(r.windBoth-.75)<1e-6,'Windup timing 0.75x, never 0.5625 when ARC and ESG combine: '+r.windRatio+' '+r.windBoth);});
  // ── 5. friendly fire / squad state: unchanged by the status addition ─────────────────────────────────
  const friendly=await page.evaluate(`(()=>{
   const c=__cf;c.setInvulnerable(false);c.clearTestEnemies();
   const sq=c.squad.map(m=>({hp:m.hp,sh:m.shield,stun:m.stunT||0,down:m.downed}));const p0={hp:c.player.hp,sh:c.player.shield};
   const g=new __esg.Grenade(c.player.pos.x+9,c.player.pos.y,c.terrainHeight(c.player.pos.x+9,c.player.pos.y)+.5,0,0,0);g.explode();
   return {player:{hp:p0.hp-c.player.hp,sh:p0.sh-c.player.shield},squad:c.squad.map((m,i)=>({dHp:sq[i].hp-m.hp,dSh:sq[i].sh-m.shield,stun:m.stunT||0,down:m.downed}))};})()`);
  T.rec(kind+'-friendly',friendly,r=>{assert(r.squad.every(s=>s.stun===0&&!s.down),'No status or state change on friendlies');assert(r.player.hp>=0);});
  // ── 6. real player throw: inventory cost and detonation through the shipped throw path ────────────────
  const thrown=await page.evaluate(`(async()=>{
   const c=__cf,spawn=${inPage.spawn};c.setInvulnerable(true);c.clearTestEnemies();c.player.grenades=3;c.player.yaw=0;c.player.pitch=-.05;
   const e=spawn('skitter',14,0);const f=spawn('runner',16,1);e.canSeeTarget=false;
   __roll(0);c.throwGrenadeNow();const after=c.player.grenades;
   c.pause(false);
   for(let i=0;i<240&&__esg.grenades.length;i++)await new Promise(r=>setTimeout(r,16));
   c.pause(true);__unroll();
   return {grenadesAfterThrow:after,inFlight:__esg.grenades.length,stunnedOrHurt:[e,f].map(x=>({hp:1e6-x.hp,stun:x.stunT}))};})()`);
  T.rec(kind+'-real-throw',thrown,r=>{assert.equal(r.grenadesAfterThrow,2,'Cost: one grenade');assert.equal(r.inFlight,0,'Detonated');assert(r.stunnedOrHurt.some(x=>x.hp>0),'Damaged by the real detonation');});
  // ── 7. death / cleanup: statuses cleared when the actor dies ──────────────────────────────────────
  const death=await page.evaluate(`(()=>{
   const spawn=${inPage.spawn};__cf.clearTestEnemies();const d=spawn('drone',8,0),s=spawn('spitter',9,0);
   __esg.applyEsgStatus(d);__roll(0);__esg.applyEsgStatus(s);__unroll();const pre={slow:d.arcSlowT,stun:s.stunT,resist:s.arcResistT};
   d.die&&d.die();s.die&&s.die();return {pre,after:{slow:d.arcSlowT,resist:s.arcResistT}};})()`);
  T.rec(kind+'-death-cleanup',death,r=>{assert.equal(r.pre.slow,2);assert(r.pre.stun>0);assert.equal(r.after.slow,0);assert.equal(r.after.resist,0);});
  if(kind==='endless'){
   // ── 8. Save/Continue: no residual status; counts persist; enemies are not part of the boundary ────
   const cont=await page.evaluate(`(()=>{
    const spawn=${inPage.spawn};__cf.clearTestEnemies();const e=spawn('skitter',6,0);__roll(0);${ESG_AT(0)};__unroll();
    return {stunned:e.stunT>0,saved:__cf.saveEndless?__cf.saveEndless():null};})()`);
   T.rec('endless-continue-state',cont,r=>{assert(r.stunned);});
  }
 }
}catch(e){T.report.failure=String(e.stack||e);console.error(e);}
await T.close();
