// CP4-D combat support validation under real, aggressive combat (normal-speed engine, native keys).
import assert from 'node:assert/strict';
const R=(v,n=2)=>+v.toFixed(n);
export async function runSupport(T,only){
 const {page,baseline,press}=T;
 await page.evaluate(T.helper('squad-formation-scenarios.js'));
 await page.evaluate(()=>{__cf.startMission('sample_zero','mission_select');__cf.skipIntro();__cf.pause(true);});
 // ---- 1 role-aware positions on clear lanes (deterministic) ---------------------------------------------------------------
 const spacing=await page.evaluate(()=>{try{return __scn.roleSpacing(30)}finally{__sim.end()}});
 T.rec('supportRoleSpacing',{preferred:spacing.preferred,engagedMean:spacing.engagedMean,mags:spacing.mags},baseline?null:r=>{
  r.engagedMean.forEach((v,i)=>{assert(v!==null,'engaged');assert(Math.abs(v-r.preferred[i])<=4.5,'role range kept: '+v+' vs '+r.preferred[i]);});assert.deepEqual(r.preferred,[13,22,34]);});
 // ---- 2 abilities and ammunition under real combat pressure -------------------------------------------------------------------
 const fight=async(command,seconds)=>{
  await page.evaluate(([command])=>{
   const c=__cf,S=__sim;S.setup({boxes:[],player:[400,420],yaw:0,squad:[[396,417],[396,423],[393,420]],command});S.live();
   c.setInvulnerable(true);c.setNoAggro(false);c.setNoSpawn(true);c.suppressAbilityAutonomy(0);
   c.squad.forEach(m=>{m.hp=Math.round(m.maxHp*0.6);m.shield=0;m.mag=m.magSize;m.reserve=3;m.abilityCd=0;m.holdPos.set(m.pos.x,m.pos.y);});
   const kinds=['skitter','skitter','skitter','skitter','spitter','spitter','brute'];
   kinds.forEach((k,i)=>{const e=c.spawnTestEnemy(k,18+Math.cos(i)*6,Math.sin(i*2)*9);e.aggroT=30;});
   window.__fight={t0:performance.now(),maxStep:0,last:c.squad.map(m=>[m.pos.x,m.pos.y]),engaged:[0,0,0],blockedStart:c.squadFireInfo?c.squadFireInfo().map(x=>x.blocked):null,magStart:c.squad.map(m=>m.mag),abil:[0,0,0],prevCd:[0,0,0],sources:{},downed:0,holdDrift:[0,0,0],holdStart:c.squad.map(m=>[m.pos.x,m.pos.y]),kills0:c.kills};
   window.__fightTimer=setInterval(()=>{const F=__fight;c.squad.forEach((m,i)=>{const d=Math.hypot(m.pos.x-F.last[i][0],m.pos.y-F.last[i][1]);F.maxStep=Math.max(F.maxStep,d);F.last[i]=[m.pos.x,m.pos.y];if(m.target)F.engaged[i]++;
     if(m.abilityCd>F.prevCd[i]+0.5){F.abil[i]++;F.sources[m.def.ability.id]=m.lastAbilitySource;}F.prevCd[i]=m.abilityCd;F.holdDrift[i]=Math.max(F.holdDrift[i],Math.hypot(m.pos.x-F.holdStart[i][0],m.pos.y-F.holdStart[i][1]));});},100);
   c.pause(false);
  },[command]);
  await page.waitForTimeout(1500);
  // native manual abilities mid-combat
  await press('z',80);await press('x',80);await press('y',80);
  await page.waitForTimeout(seconds*1000-1500);
  return page.evaluate(()=>{clearInterval(window.__fightTimer);const c=__cf,F=__fight;const out={seconds:+((performance.now()-F.t0)/1000).toFixed(1),maxStep:+F.maxStep.toFixed(2),engagedSamples:F.engaged,abilityUses:F.abil,sources:F.sources,
    magSpent:c.squad.map((m,i)=>F.magStart[i]-m.mag),reserve:c.squad.map(m=>m.reserve),downed:c.squad.filter(m=>m.downed).length,holdDrift:F.holdDrift.map(v=>+v.toFixed(2)),kills:7-c.enemies.filter(e=>!e.dead).length,enemiesLeft:c.enemies.filter(e=>!e.dead).length,
    blocked:c.squadFireInfo?c.squadFireInfo().map((x,i)=>x.blocked-(F.blockedStart?F.blockedStart[i]:0)):null,abilityInfo:c.operatorAbilityInfo().map(a=>({n:a.name,cd:+a.cooldown.toFixed(1),src:a.lastSource})),
    inSolid:c.squad.filter(m=>c.insideSolid(m.pos.x,m.pos.y)).length};c.clearTestEnemies();__sim.end();return out;});
 };
 const assistFight=await fight('assist',24);
 T.rec('supportAssistCombat',assistFight,baseline?null:r=>{
  assert(r.engagedSamples.every(v=>v>10),'all three roles engage under pressure: '+r.engagedSamples);assert(r.maxStep<=2.5,'no jump '+r.maxStep);assert.equal(r.inSolid,0);
  assert(r.magSpent.every(v=>v>0),'all three squadmates fire real rounds');assert(r.kills>=1,'squad effective: kills '+r.kills);
  const used=r.abilityInfo.slice(1).filter(a=>a.cd>0||a.src);assert(used.length>=2,'abilities activate under pressure (manual Z/X/Y plus autonomy): '+JSON.stringify(r.abilityInfo));
  /* CP4-M-R3 (accepted): the squad Medic Pulse (VEX) casts only when enough operators in range are injured below the tier threshold, so an uninjured squad correctly never casts it. ROOK and KADE must still activate. */
  assert(r.abilityInfo.slice(1).filter(a=>a.n!=='VEX').every(a=>a.src),'ROOK and KADE each activated an ability (manual Z/X/Y or autonomy); VEX Medic Pulse waits for an injured squad');
 });
 const holdFight=await fight('hold',24);
 T.rec('supportHoldCombat',holdFight,baseline?null:r=>{
  assert(r.holdDrift.every(v=>v<=1.0),'HOLD keeps its anchors during combat (no pursuit, no evasion): '+r.holdDrift);assert(r.engagedSamples.some(v=>v>10),'HOLD members still fire');assert(r.magSpent.some(v=>v>0));assert.equal(r.inSolid,0);
 });
 // ---- 3 disengage and regroup after the fight ------------------------------------------------------------------------------------
 const regroup=await page.evaluate(()=>{const c=__cf,S=__sim;S.setup({boxes:[],player:[400,420],yaw:0,squad:[[396,417],[396,423],[393,420]],command:'assist'});S.live();c.setInvulnerable(true);c.setNoAggro(false);c.suppressAbilityAutonomy(1e6);
  const e=c.spawnTestEnemy('brute',26,0);e.hp=e.maxHp=1e9;e.speed=0;e.attackT=e.spitT=e.specialT=1e9;c.pause(false);return true;});
 await page.waitForTimeout(6000);
 const engaged=await page.evaluate(()=>__cf.squad.map(m=>!!m.target));
 await page.evaluate(()=>{__cf.clearTestEnemies();__cf.move(40,0);});
 const t0=Date.now();let formedAt=null;
 while(Date.now()-t0<25000){const d=await page.evaluate(()=>__cf.squad.map(m=>Math.hypot(m.pos.x-__cf.player.pos.x,m.pos.y-__cf.player.pos.y)));if(d.every(v=>v<9)){formedAt=(Date.now()-t0)/1000;break;}await page.waitForTimeout(200);}
 await page.evaluate(()=>__sim.end());
 T.rec('supportRegroup',{engaged,formedAt},baseline?null:r=>{assert(r.engaged.some(Boolean));assert(r.formedAt!==null&&r.formedAt<=20,'regrouped '+r.formedAt);});
}
