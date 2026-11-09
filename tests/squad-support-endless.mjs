// CP4-D Endless ammunition sustainability: real Endless waves at normal speed (Edge/Firefox), default and
// all-rifle squads. The squad is made effectively immortal so ammunition DEMAND is not truncated by deaths; the
// commander is invulnerable and idle (no player fire, grenades or abilities), so all damage is squad damage.
// `--mode=unsupplied` lets the squad run on its starting supply; `--mode=supplied` runs a scripted supplier
// (T remote fallback every 2 s while cartridges exist; crafts a cartridge for scrap when empty) and counts the
// workload. Balance is never changed by this test.
import assert from 'node:assert/strict';
import {openSession,arg} from './helpers/cp4d-session.mjs';
const waves=arg('waves','12,24,40').split(',').map(Number),configs=arg('configs','default,allRifle').split(','),mode=arg('mode','unsupplied'),limit=+arg('limit','110');
const T=await openSession({tag:'endless-'+mode+'-w'+waves.join('_')});
const {page,baseline}=T;
const CFG={default:{},allRifle:{squad:{rook:{weapon:'rifle'},vex:{weapon:'rifle'},kade:{weapon:'rifle'}}}};
try{
 await T.boot();await T.startCampaign();await T.installSim();await page.evaluate(T.helper('squad-support-scenarios.js'));
 const rows=[];
 for(const wave of waves)for(const config of configs){
  const row=await page.evaluate(async({wave,config,cfg,mode,limit})=>{
   const c=__cf,S=__sim;
   c.startEndlessMode(cfg);c.pause(true);await c.waitCombatPreparation();
   c.setNoSpawn(false);c.setNoAggro(false);c.setInvulnerable(true);c.suppressAbilityAutonomy(0);c.clearTestEnemies();
   c.squad.forEach(m=>{m.dmgTakenMult=1e-6;});
   const start={cart:c.combat.cartridges,squad:c.squad.map(m=>({w:m.def.weapon,mag:m.mag,res:m.reserve,cap:m.def.reserve,magSize:m.magSize}))};
   c.setWave(wave-1);const ammoCost=1;
   const tools=window.__laneTools,Inf=c.spawnTestEnemy('skitter',500,500).constructor;c.clearTestEnemies();
   const st={dealt:0,rounds:[0,0,0],blockedOld:[0,0,0],wasted:[0,0,0],reloads:[0,0,0],emptyTicks:[0,0,0],dryTicks:[0,0,0],transfers:0,crafts:0,scrapSpent:0,presses:0,lastRes:c.squad.map(m=>m.reserve),minMag:[1e9,1e9,1e9],firstDry:[null,null,null],kills:0,peakEnemies:0};
   const takeDamage=Inf.prototype.takeDamage;Inf.prototype.takeDamage=function(d,...r){const h=this.hp;const out=takeDamage.call(this,d,...r);st.dealt+=Math.max(0,h-this.hp);return out;};
   c.squad.forEach((m,i)=>{const shoot=m.shoot.bind(m);m.shoot=function(){const e=m.target,b=m.mag;let truth=false;if(e&&!e.dead)truth=tools.truthBlocked(m.pos.x,m.pos.y,m.z+1.25,e.pos.x,e.pos.y,e.z+(e.type==='boss'?2.4:e.type==='drone'?1.2:0.8));shoot();if(m.mag<b){st.rounds[i]+=b-m.mag;if(truth)st.wasted[i]+=b-m.mag;}else if(e&&b>0)st.blockedOld[i]++;};});
   c.craft.scraps=mode==='supplied'?1e6:0;const scrap0=c.craft.scraps;
   c.startWave();c.pause(false);
   const t0=performance.now();let lastSup=t0,clearedAt=null,tick=0;
   await new Promise(done=>{const id=setInterval(()=>{tick++;const now=performance.now(),el=(now-t0)/1000;
    c.squad.forEach((m,i)=>{if(m.reserve<st.lastRes[i])st.reloads[i]++;st.lastRes[i]=m.reserve;if(m.mag<=0&&(m.reloading||m.reserve<=0))st.emptyTicks[i]++;if(m.mag<=0&&m.reserve<=0){st.dryTicks[i]++;if(st.firstDry[i]===null)st.firstDry[i]=+el.toFixed(1);}st.minMag[i]=Math.min(st.minMag[i],m.mag);});
    const alive=c.enemies.filter(e=>!e.dead&&!e.dying).length;st.peakEnemies=Math.max(st.peakEnemies,alive);
    if(mode==='supplied'&&now-lastSup>2000){lastSup=now;
     if(c.combat.cartridges<=0){const s0=c.craft.scraps;window.__cp4craft();if(c.craft.scraps<s0){st.crafts++;}}
     const b=c.combat.cartridges;window.__cp4share();if(c.combat.cartridges<b){st.transfers++;}st.presses++;}
    const done_=!c.endless.waveActive&&c.endless.wave>=wave&&alive===0;
    if(done_&&clearedAt===null)clearedAt=el;
    if(clearedAt!==null||el>limit){clearInterval(id);done();}},100);});
   Inf.prototype.takeDamage=takeDamage;
   const end={cart:c.combat.cartridges,squad:c.squad.map(m=>({mag:m.mag,res:m.reserve}))};
   const elapsed=(performance.now()-t0)/1000;
   const out={wave,config,mode,start,end,elapsed:+elapsed.toFixed(1),cleared:clearedAt!==null,clearedAt:clearedAt&&+clearedAt.toFixed(1),peakEnemies:st.peakEnemies,enemiesLeft:c.enemies.filter(e=>!e.dead).length,
    damageDealt:Math.round(st.dealt),rounds:st.rounds,totalRounds:st.rounds.reduce((a,b)=>a+b,0),damagePerRound:st.rounds.reduce((a,b)=>a+b,0)?+(st.dealt/st.rounds.reduce((a,b)=>a+b,0)).toFixed(2):null,
    blockedOldAttempts:st.blockedOld,wastedIntoTerrain:st.wasted,reloads:st.reloads,totalReloads:st.reloads.reduce((a,b)=>a+b,0),emptySeconds:st.emptyTicks.map(v=>+(v*0.1).toFixed(1)),drySeconds:st.dryTicks.map(v=>+(v*0.1).toFixed(1)),firstDryAt:st.firstDry,
    candidateBlocked:c.squadFireInfo?c.squadFireInfo().map(x=>x.blocked):null,
    supplier:mode==='supplied'?{transferPresses:st.presses,transfersMade:st.transfers,cartridgesCrafted:st.crafts,scrapSpent:scrap0-c.craft.scraps}:null,
    downedMembers:c.squad.filter(m=>m.downed).length};
   c.clearTestEnemies();return out;
  },{wave,config,cfg:CFG[config],mode,limit});
  rows.push(row);console.log('ENDLESS',T.name,baseline?'before':'after',JSON.stringify(row));
 }
 T.report.data.rows=rows;
}catch(e){T.report.failure=e.stack;process.exitCode=1;console.log(e.stack);}finally{await T.close();}
