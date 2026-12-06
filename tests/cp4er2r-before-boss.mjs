// CP4-E-R2-R before/after evidence for the Harvester eruption view: native walk from four bearings against the preserved R2
// candidate (`--baseline`, boss spawned behind the hull from the north) or the R2-R candidate. Records, for each bearing, whether
// the line from the player's eye at the trigger moment to the boss spawn point is blocked, plus a screenshot.
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {openSession} from './helpers/cp4d-session.mjs';
const baseline=process.argv.includes('--baseline');
const R2='_playtest/m43/cp4/e-r2-r-20261112/r2-candidate-snapshot/chargefront.html';
const T=await openSession({tag:'r2r-boss-view',expose:'window.__r2r={los:hasLOS};',sourceHtml:baseline?readFileSync(R2,'utf8'):undefined}),{page,report}=T;
const info=()=>page.evaluate(()=>__cf.harvesterInfo());
try{
 await T.boot();await T.startCampaign();
 const rows=[];
 for(const [label,x,y] of [['north',452,150],['south',450,20],['west',385,80],['beacon-side',500,130]]){
  await page.evaluate(({x,y})=>{const c=__cf;c.startMission('break_contact','mission_select');c.pause(true);c.setNoSpawn(true);c.setNoAggro(false);c.setInvulnerable(true);c.clearTestEnemies();c.suppressAbilityAutonomy(1e6);
   const s=c.createMission4Snapshot();s.extraction.phase=25;s.extraction.mainIndex=1;s.hostiles=[];s.securityPortalSealed=true;s.securityPortalRecovery=false;s.player.position={x,y};s.squad.forEach((m,i)=>{m.position={x:x-3-i*2,y:y+5};m.downed=false;m.hp=Math.max(m.hp,40);});
   c.applyMission4Snapshot(s);c.clearTestEnemies();c.campaignRun.encounter.spawnT=1e9;c.player.yaw=Math.atan2(80-y,450-x);c.player.lastMoveYaw=c.player.yaw;c.pause(false);},{x,y});
  await page.keyboard.down('w');let hit=null,at=null;
  for(let i=0;i<500&&!hit;i++){await page.waitForTimeout(60);const h=await info();if(h.state!=='idle'){hit=h;at=await page.evaluate(()=>({x:__cf.player.pos.x,y:__cf.player.pos.y,yaw:__cf.player.yaw}));}}
  await page.keyboard.up('w');await page.waitForTimeout(900);await page.evaluate(()=>__cf.pause(true));
  const boss=hit&&hit.sites?hit.sites.boss:null;
  const row=await page.evaluate(({at,boss})=>boss?{boss:{x:+boss.x.toFixed(1),y:+boss.y.toFixed(1)},viewerAtTrigger:{x:+at.x.toFixed(1),y:+at.y.toFixed(1)},lineBlocked:!window.__r2r.los(at.x,at.y,boss.x,boss.y,1),view:boss.view||null}:null,{at,boss});
  await page.screenshot({path:resolve(T.out,'boss-'+label+'.png')});rows.push({label,...row});
 }
 T.rec('boss-view-by-bearing',{rows});
}catch(e){console.log('FAIL',e.stack);report.failure=e.message;}
finally{await T.close();}
