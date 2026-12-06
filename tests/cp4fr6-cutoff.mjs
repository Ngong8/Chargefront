import assert from 'node:assert/strict';
import {openSession} from './helpers/cp4d-session.mjs';
const S=await openSession({tag:'fr6-cutoff',expose:`window.__cutoff=()=>{
 __cf.startMission('sample_zero','mission_select');__cf.skipIntro();__cf.pause(true);__cf.clearTestEnemies();__cf.setNoSpawn(false);
 phase=P.M3_STABILIZE;campaignRun.encounter={active:true,state:'defence',t:84.9,stage:2,spawnT:99,duration:90,transferT:0};
 resetDroneBays();resetEncounterDirector();const e=deployBayDrone('m3','m3_stabilization'),before=!!e;
 campaignRun.encounter.t=85;const direct=deployBayDrone('m3','m3_stabilization'),wave=updateM3DroneBayDeployment(2),request=requestEncounter('m3_stabilization',['drone'],{essential:true});

 // Restore creates fresh actors: inspect serialized launch state separately, and let the original finish its already begun animation.
 let completed=false;if(e&&!e.destroyed){for(let i=0;i<240&&e.bayLaunch;i++)updateBayLaunch(e,1/60);completed=!e.bayLaunch;}
 const ck=__cf.createCheckpointForTest();__cf.restoreCheckpointForTest(ck);__cf.pause(true);const restored=deployBayDrone('m3','m3_stabilization');
 campaignRun.encounter={active:true,state:'defence',t:85,stage:2,spawnT:-10,duration:90,transferT:0};phase=P.M3_STABILIZE;
 const n=enemies.length;for(let i=0;i<301;i++)updateFinalCampaignEncounter(1/60);
 return {before,direct:!!direct,wave,request,restored:!!restored,completed,n,after:enemies.length,t:campaignRun.encounter.t,state:campaignRun.encounter.state};
};`});
try{await S.boot();await S.startCampaign();const row=await S.page.evaluate(()=>__cutoff());S.rec('cutoff',row,r=>{assert(r.before&&r.completed);assert(!r.direct&&!r.wave&&!r.request&&!r.restored);assert.equal(r.n,r.after);assert(r.t>89.99);assert.equal(r.state,'transfer')});
}catch(e){S.report.failure=e.stack;console.error(e)}finally{await S.close()}
