// CP4-G creature-model performance comparison. Same seeded scenarios on the pre-CP4-G snapshot (--before) and the candidate:
//   A) Endless: 40 mixed creatures spawned in a fixed ring around the player (director spawns off), converging and attacking (invulnerable).
//   B) Campaign Mission 1: 30 mixed creatures, same pattern.
//   C) Endless wave 16 (Harvester) fought for 12 s (director-driven, less deterministic).
// Records frame-time avg/p95/p99 (__cfPerf), mean/max renderer draw calls and triangles sampled every frame, 1280x720.
//   CF_ARTIFACT_DIR=<fresh dir> node tests/cp4g-perf.mjs [firefox] [--before]
import {readFileSync} from 'node:fs';
import {openSession} from './helpers/cp4d-session.mjs';
const before=process.argv.includes('--before');
const T=await openSession({tag:'cp4g-perf',expose:'window.__perfR=()=>threeJS.renderer;',sourceHtml:before?readFileSync('_playtest/m43/cp4/g-20261114/pre-g-snapshot/chargefront.html','utf8'):undefined}),{page}=T;
const MIX=['skitter','skitter','skitter','runner','runner','shielded','spitter','tunneler','support','artillery','brute','carrier','screecher','drone'];
async function sample(label,seconds){
 await page.waitForTimeout(800);
 await page.evaluate(()=>{__cfPerf.reset();const r=__perfR(),s=window.__rs={n:0,calls:0,maxCalls:0,tris:0,on:true};const tick=()=>{if(!s.on)return;s.n++;s.calls+=r.info.render.calls;s.maxCalls=Math.max(s.maxCalls,r.info.render.calls);s.tris+=r.info.render.triangles;requestAnimationFrame(tick);};requestAnimationFrame(tick);});
 await page.waitForTimeout(seconds*1000);
 return page.evaluate(({label,seconds})=>{const s=window.__rs;s.on=false;const f=__cfPerf.summary();return {label,seconds,frame:{averageMs:f.averageMs,p95Ms:f.p95Ms,p99Ms:f.p99Ms,worstMs:f.worstMs,over33:f.over33},meanCalls:Math.round(s.calls/Math.max(1,s.n)),maxCalls:s.maxCalls,meanTris:Math.round(s.tris/Math.max(1,s.n)),liveEnemies:__cf.enemies.filter(e=>!e.dead&&!e.dying).length};},{label,seconds});
}
async function ring(n){await page.evaluate(({n,MIX})=>{const c=__cf;c.clearTestEnemies();for(let i=0;i<n;i++){const a=i/n*Math.PI*1.2-Math.PI*0.6,r=14+(i%4)*3.5;c.spawnTestEnemy(MIX[i%MIX.length],Math.cos(a)*r,Math.sin(a)*r);}c.player.yaw=0;c.player.pitch=-0.05;},{n,MIX});}
try{
 await T.boot();await page.addStyleTag({content:'#cf-perf-diagnostics{display:none!important}'});
 const rows=[];
 await T.startCampaign();
 await page.evaluate(()=>{const c=__cf;c.startMission('power_through','mission_select');c.skipIntro();c.pause(true);c.setNoSpawn(true);c.setInvulnerable(true);c.clearTestEnemies();});
 await ring(30);await page.evaluate(()=>__cf.pause(false));
 rows.push(await sample('Campaign M1: 30 mixed creatures converging',10));
 await page.screenshot({path:T.out+'/campaign-horde.png'});
 T.rec('campaign',rows.slice());
 await page.evaluate(()=>{const c=__cf;c.startEndlessMode();c.pause(true);c.setInvulnerable(true);c.setNoSpawn(true);c.clearTestEnemies();c.player.pos.set(400,388);});
 await ring(40);await page.evaluate(()=>__cf.pause(false));
 rows.push(await sample('Endless: 40 mixed creatures converging',10));
 await page.screenshot({path:T.out+'/endless-horde.png'});
 await page.evaluate(()=>{const c=__cf;c.pause(true);c.clearTestEnemies();c.setNoSpawn(false);c.setWave(15);c.giveScrap(500);c.giveCell(20);c.pause(false);c.startWave();});
 rows.push(await sample('Endless: wave 16 (Harvester), director spawns',12));
 await page.screenshot({path:T.out+'/endless-wave16.png'});
 T.rec('performance',rows);
}catch(e){T.report.failure=e.stack;console.log(e.stack);process.exitCode=1;}finally{await T.close();}
