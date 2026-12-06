import assert from 'node:assert/strict';
import {openSession} from './helpers/cp4d-session.mjs';
const S=await openSession({tag:'j-new-endless',recordVideo:true,expose:`
window.__parkedOpening=()=>{
 campaignProfile.campaignComplete=true;campaignProfile.missions.break_contact.completed=true;
 startEndless({});__cf.setInvulnerable(true);__cf.setHud(true);__cf.hideViewmodel(true);
 const model=endingResources.ship,p=model.position;
 __cf.setCoverPose([p.x-20,p.y-13,p.z+4.7,p.x,p.y,p.z]);
 return __parkedStatus();
};
window.__parkedWave=()=>{startEndlessWave();return __parkedStatus();};
window.__parkedStatus=()=>({visible:endingResources.ship.visible,wave:endlessRun.wave,dna:endlessRun.dnaBanked,
 phase:CF_NAMES[phase],fade:gameplayFade,ship:endingResources.ship.uuid,collider:!endingResources.ship.userData.hullSolid.disabled});
`});
const start=Date.now();
try{
 await S.boot();await S.page.addStyleTag({content:'#cf-perf-diagnostics{display:none!important}'});
 const initial=await S.page.evaluate(()=>__parkedOpening());
 S.rec('new_deployment',initial,r=>{assert(r.visible&&r.collider);assert.equal(r.phase,'ENDLESS');assert.equal(r.wave,0);assert.equal(r.dna,0)});
 await S.page.waitForFunction(()=>__parkedStatus().fade<.02,undefined,{timeout:45000});
 await S.page.waitForTimeout(2000);
 const mark={key:'parked',start:(Date.now()-start)/1000};
 await S.page.waitForTimeout(1800);
 S.rec('wave_one',await S.page.evaluate(()=>__parkedWave()),r=>{assert(r.visible&&r.collider);assert.equal(r.wave,1);assert.equal(r.ship,initial.ship)});
 await S.page.waitForTimeout(6000);mark.end=(Date.now()-start)/1000;
 S.report.data.marks=[mark];S.report.data.videoPath=await S.page.video().path();
}catch(e){S.report.failure=e.stack;console.error(e)}finally{await S.close()}
