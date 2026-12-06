// Native engine attack/evasion pressure from several relay approaches.
import assert from 'node:assert/strict';
import {openSession} from './helpers/cp4d-session.mjs';
import {readFileSync} from 'node:fs';
const T=await openSession({tag:'r1-relay-pressure',sourceHtml:process.env.CF_SRC?readFileSync(process.env.CF_SRC,'utf8'):undefined,expose:'window.__relaySectors=()=>relayDefense.info();'});
try{
 await T.boot();await T.startCampaign();
 await T.page.evaluate(()=>{
  const c=__cf;c.startMission('power_through','mission_select');c.skipIntro();c.pause(true);c.clearTestEnemies();c.setNoSpawn(true);c.setNoAggro(false);c.setInvulnerable(true);c.suppressAbilityAutonomy(1e6);
  const r=c.relays[0],p=r.pos;c.player.pos.set(p.x-12,p.y-12);c.player.zPos=c.terrainHeight(c.player.pos.x,c.player.pos.y);
  c.squad.forEach((m,i)=>{m.pos.set(p.x-16-i*3,p.y-12);m.z=c.terrainHeight(m.pos.x,m.pos.y);m.squadNav=null;});c.commandSquad('assist');c.startDefense(0);
  for(const angle of [0,Math.PI,Math.PI*1.5]){
   let e=null;
   for(const radius of [22,26,30]){const x=p.x+Math.cos(angle)*radius,y=p.y+Math.sin(angle)*radius;if(c.insideSolid(x,y,.6))continue;e=c.spawnTestEnemy('spitter',x-c.player.pos.x,y-c.player.pos.y);break;}
   if(!e)throw Error('No legal pressure fixture spawn');e.hp=e.maxHp=1e8;e.specialT=1e8;
  }
  window.__pressure={first:null,changes:0,minPair:Infinity,maxStep:0,inSolid:0,last:c.squad.map(m=>({x:m.pos.x,y:m.pos.y})),samples:0};
  window.__pressureTimer=setInterval(()=>{const r=__pressure,s=__relaySectors(),p=c.squad.map(m=>({x:m.pos.x,y:m.pos.y}));r.samples++;
   if(r.samples>30){const key=JSON.stringify(s);if(r.first===null)r.first=key;else if(key!==r.first)r.changes++;
    for(let i=0;i<3;i++)for(let j=i+1;j<3;j++)r.minPair=Math.min(r.minPair,Math.hypot(p[i].x-p[j].x,p[i].y-p[j].y));}
   c.squad.forEach((m,i)=>{r.maxStep=Math.max(r.maxStep,Math.hypot(m.pos.x-r.last[i].x,m.pos.y-r.last[i].y));if(c.insideSolid(m.pos.x,m.pos.y,.39))r.inSolid++;});r.last=p;
  },100);c.pause(false);
 });
 await T.page.waitForTimeout(14000);
 const row=await T.page.evaluate(()=>{clearInterval(__pressureTimer);const c=__cf,r=__pressure,sectors=__relaySectors();return{...r,attacks:c.enemies.map(e=>e.attackCount),alive:c.squad.map(m=>!m.downed),endErrors:c.squad.map((m,i)=>Math.hypot(m.pos.x-sectors[i].x,m.pos.y-sectors[i].y)),phase:c.phaseName};});
 T.rec('native-multi-approach-attacks',row,r=>{console.log('ENDERR',JSON.stringify(r.endErrors.map(x=>+x.toFixed(1))),'ATT',JSON.stringify(r.attacks));assert(r.attacks.filter(n=>n>0).length>=2,'real attacks from multiple approaches');assert(r.alive.every(Boolean));assert.equal(r.changes,0);assert.equal(r.inSolid,0);assert(r.minPair>1);assert(r.maxStep<2.5);assert(r.endErrors.every(d=>d<12));});
}catch(e){T.report.failure=e.stack;console.log(e.stack);process.exitCode=1;}finally{await T.close();}
