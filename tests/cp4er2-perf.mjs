// Bounded finale workload, R1 (node purge: 8 guardians) versus R2 (Harvester + 3 elites). 1280x720, isolated
// browser, real 60 Hz loop, player standing at the approach, squad ASSIST. Same hook starts the encounter in both.
import {readFileSync} from 'node:fs';
import {openSession} from './helpers/cp4d-session.mjs';
const before=process.argv.includes('--baseline');
const T=await openSession({tag:'r2-perf',sourceHtml:before?readFileSync('_playtest/m43/cp4/e-r2-20261110/r1-candidate-snapshot/chargefront.html','utf8'):undefined});
const {page}=T;
async function sample(label,seconds){
 await page.waitForTimeout(1500);await page.evaluate(()=>__cfPerf.reset());await page.waitForTimeout(seconds*1000);
 return page.evaluate(({label,seconds})=>({label,seconds,viewport:[1280,720],frame:__cfPerf.summary(),enemies:__cf.enemies.filter(e=>!e.dead&&!e.dying).length,phase:__cf.phaseName}),{label,seconds});
}
try{
 await T.boot();await T.startCampaign();
 await page.evaluate(()=>{const c=__cf;c.startMission('break_contact','mission_select');c.pause(true);c.setNoSpawn(true);c.setNoAggro(false);c.setInvulnerable(true);c.clearTestEnemies();c.suppressAbilityAutonomy(1e6);
  const s=c.createMission4Snapshot();s.extraction.phase=26;s.extraction.mainIndex=2;s.hostiles=[];s.player.position={x:458,y:112};s.squad.forEach((m,i)=>{m.position={x:455-i*2,y:118};m.downed=false;});c.applyMission4Snapshot(s);c.clearTestEnemies();
  c.player.yaw=-Math.PI/2;c.campaignRun.encounter.spawnT=1e9;c.pause(false);});
 const idle=await sample('armed approach, no encounter',8);
 await page.evaluate(()=>__cf.startExtraction());
 const fight=await sample('encounter active ('+(before?'R1 node purge':'R2 Harvester ambush')+')',10);
 T.rec('finale-performance',{idle,fight});
}catch(e){T.report.failure=e.stack;console.log(e.stack);process.exitCode=1;}finally{await T.close();}
