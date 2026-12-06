import assert from 'node:assert/strict';
import {openSession} from './helpers/cp4d-session.mjs';
const S=await openSession({tag:'h-defence',expose:`window.__defenceSurvivors=()=>{
 __cf.startMission('power_through','mission_select');__cf.skipIntro();__cf.pause(true);__cf.clearTestEnemies();debugNoSpawn=true;
 const rows=[];
 for(const r of relays){r.offline=false;r.powered=false;r.powering=false;startDefense(r);const e=new Infested('skitter',LJS.vec2(r.pos.x+8,r.pos.y),player);e.unburrowing=false;e.aggroT=10;const n=enemies.length;r.defenseT=.001;updateRelays(1/60);rows.push({id:r.R.id,powered:r.powered,scatter:!!e.scatter,dead:e.dead,removed:e.destroyed,n,after:enemies.length,phase});}
 __cf.startMission('sample_zero','mission_select');__cf.skipIntro();__cf.clearTestEnemies();
 phase=P.M3_STABILIZE;campaignRun.encounter={active:true,state:'defence',t:89.99,spawnT:0,duration:90,stage:2,transferT:0};
 const e=new Infested('drone',LJS.vec2(360,764),player);e.skySpawnT=0;e.encounterSource='m3_stabilization';e.aggroT=10;
 updateFinalCampaignEncounter(1/60);const m3={state:campaignRun.encounter.state,dead:e.dead,removed:e.destroyed,scatter:!!e.scatter,t:campaignRun.encounter.t};
 beginMission4Transition();m3.afterTransition={alive:enemies.includes(e)&&!e.dead&&!e.destroyed,scatter:!!e.scatter,mission:activeMissionId};
 return {rows,m3};
};`});
try{await S.boot();await S.page.evaluate(()=>{for(const m of Object.values(__cf.campaignProfile.missions))m.unlocked=true;__cf.startMission('sample_zero','mission_select');__cf.skipIntro();__cf.pause(true)});const r=await S.page.evaluate(()=>__defenceSurvivors());S.rec('survivors',r,r=>{assert.equal(r.rows.length,3);assert(r.rows.every(x=>x.powered&&!x.scatter&&!x.dead&&!x.removed&&x.n===x.after));assert.equal(r.m3.t,90);assert.equal(r.m3.state,'transfer');assert(!r.m3.dead&&!r.m3.removed&&!r.m3.scatter);assert(r.m3.afterTransition.alive&&!r.m3.afterTransition.scatter);assert.equal(r.m3.afterTransition.mission,'break_contact')});}catch(e){S.report.failure=e.stack;console.error(e)}finally{await S.close()}
