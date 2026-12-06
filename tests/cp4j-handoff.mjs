import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {openSession} from './helpers/cp4d-session.mjs';
const root='_playtest/m43/cp4/j-20261127';
const S=await openSession({tag:'j-handoff',sourceHtml:process.argv.includes('--before')?readFileSync(root+'/baseline/chargefront.html','utf8'):undefined,expose:`
window.__iProfile={calls:[],frames:[],screen:[]};
for(const name of ['beginMission4Transition','recordCampaignMissionCompletion','applyCampaignWorldSnapshot','clearCampaignTransitionCombat','resetRenderVisibility','prepareEndingPresentation','checkpointCampaignState','checkpointMission4State','saveCampaignProfile','setFinalMissionWorldState','updateBudgetLights']){
 const original=eval(name);eval(name+' = function(...args){const t=performance.now();try{return original(...args)}finally{if(__iProfile.active)__iProfile.calls.push({name,t,ms:performance.now()-t})}}');
}
window.__iSetup=()=>{
 campaignProfile.missions.sample_zero.unlocked=true;__cf.startMission('sample_zero','continue_campaign');__cf.skipIntro();__cf.clearTestEnemies();
 player.pos.set(364,774);squadMembers.forEach((m,i)=>m.pos.set(352+i*6,778));
 phase=P.M3_REACH_SAMPLE;startMission3Stabilization();campaignRun.encounter.state='defence';
 debugNoSpawn=true;debugNoAggro=true;player.debugImmortal=true;
 window.__iSurvivor=new Infested('drone',LJS.vec2(359,753),player);__iSurvivor.skySpawnT=0;__iSurvivor.hp=__iSurvivor.maxHp=1e6;__iSurvivor.speed=0;
 const renderer=threeJS.renderer;
 for(const name of ['render','compile']){const fn=renderer[name].bind(renderer);renderer[name]=(...args)=>{const t=performance.now();try{return fn(...args)}finally{if(__iProfile.active)__iProfile.frames.push({name,t,ms:performance.now()-t,target:!!renderer.getRenderTarget()})}};}
};
window.__iTrigger=()=>{
 __iProfile.active=true;__iProfile.start=performance.now();let last=__iProfile.start;
 const pulse=t=>{if(!__iProfile.active)return;__iProfile.screen.push({t,ms:t-last});last=t;requestAnimationFrame(pulse);};requestAnimationFrame(pulse);
 campaignRun.encounter.t=89.999;updateFinalCampaignEncounter(1/60);
 campaignRun.encounter.transferT=999;updateFinalCampaignEncounter(1/60);
 for(let i=0;i<120&&activeMissionId==='sample_zero';i++){updateFacilityDoors(1/60);updateFinalCampaignEncounter(1/60);}
 return {mission:activeMissionId,phase:CF_NAMES[phase],survivor:enemies.includes(__iSurvivor),history:campaignRun.chapterStats.map(r=>r.missionId),save:JSON.parse(localStorage.cf_campaign_v1).operation.worldSnapshot};
};`});
try{
 await S.boot();await S.page.evaluate(()=>__iSetup());await S.page.waitForTimeout(9000);
 S.rec('handoff',await S.page.evaluate(()=>__iTrigger()),r=>{assert.equal(r.mission,'break_contact');assert.equal(r.phase,'M4_BREAK_CONTACT');assert(r.survivor);assert.deepEqual(r.history,['sample_zero']);assert.equal(r.save,'break_contact');});
 await S.page.waitForTimeout(5200);S.rec('profile',await S.page.evaluate(()=>{__iProfile.active=false;return __iProfile}));
}catch(e){S.report.failure=e.stack;console.error(e)}finally{await S.close()}
