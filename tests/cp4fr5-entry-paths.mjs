// Native result-screen Retry/reload and menu Continue/reload, plus mid-launch save relocation.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {openSession} from './helpers/cp4d-session.mjs';
const r4=process.argv.includes('--r4');
const S=await openSession({tag:'fr5-entries',sourceHtml:r4?readFileSync('_playtest/m43/cp4/fr5-20261114/baseline/chargefront.html','utf8'):undefined,expose:`window.__entry={kill:()=>{player.debugImmortal=false;playerTakeDamage(99999,true)},get enemies(){return enemies},deploy:()=>deployBayDrone('m3','m3_stabilization')};`}),{page}=S;
const state=()=>page.evaluate(()=>({mission:__cf.missionId,phase:__cf.phaseName,slots:__cf.droneBayInfo().slots.filter(s=>s.system==='m3'),drones:__entry.enemies.filter(e=>!e.dead&&!e.dying).map(e=>({type:e.type,x:e.pos.x,y:e.pos.y,sky:e.skySpawnT,launch:!!e.bayLaunch,source:e.encounterSource}))}));
const check=r=>{assert.equal(r.mission,'sample_zero');assert.equal(r.slots.length,12);if(!r4)assert(r.slots.every(s=>s.home[1]<735&&s.out[1]<735));assert.equal(r.drones.length,4);assert(r.drones.every(d=>d.type==='drone'&&d.sky<=0));};
const settle=async()=>{await page.waitForFunction(()=>window.__cf?.missionId==='sample_zero'&&!__cf.intro?.prewarmPending,undefined,{timeout:120000});await page.evaluate(()=>{__cf.skipIntro();__cf.setNoSpawn(true);__cf.setNoAggro(true);__cf.setInvulnerable(true);__cf.pause(false)});await page.waitForFunction(()=>__cf.phaseName==='M3_ENTER_LAB',undefined,{timeout:120000});await page.waitForTimeout(1000)};
try{
 await S.boot();await S.startCampaign();await page.evaluate(()=>__cf.startMission('sample_zero','mission_select'));await settle();S.rec('mission_select',await state(),check);
 await page.evaluate(()=>{__cf.pause(false);__entry.kill()});await page.locator('#btn-result-retry').waitFor({state:'visible'});
 await Promise.all([page.waitForEvent('domcontentloaded',{timeout:120000}),page.locator('#btn-result-retry').click()]);await settle();S.rec('native_retry',await state(),check);
 // Saving real survivors must not add idle drones or use the old containment cradles after a new page load.
 // Mission Select intentionally does not replace the persistent Campaign checkpoint.
 await page.evaluate(()=>__cf.startMission('sample_zero','new_campaign'));await settle();
 await page.evaluate(()=>__cf.checkpoint());await page.reload({waitUntil:'domcontentloaded'});await page.waitForFunction(()=>!!window.__cf?.renderer,undefined,{timeout:120000});
 await page.locator('#btn-campaign').click();await page.locator('#btn-continue-campaign').click();await page.locator('#btn-sound-start').click();await settle();S.rec('native_continue',await state(),check);
 // Same persistence functions as the defence checkpoint, with a physical launch in progress.
 const mid=await page.evaluate(()=>{const c=__cf;c.pause(true);c.clearTestEnemies();Object.assign(c.campaignRun.worldState,{sampleOperationStarted:true,labOverride:true});c.setPhase(23);c.campaignRun.encounter={active:true,state:'defence',t:17,stage:0,spawnT:5,duration:90};
  const e=__entry.deploy();if(!e)throw Error('bay refused mid-launch fixture');c.stepDroneBays(.3);const before={x:e.pos.x,y:e.pos.y,launch:!!e.bayLaunch,out:e.bayLaunch.pts.at(-1).toArray()};c.checkpoint();return {before,save:c.createCheckpointForTest()}});
 await page.evaluate(s=>__cf.restoreCheckpointForTest(s),mid.save);await page.evaluate(()=>__cf.pause(true));
 S.rec('mid_launch_continue',{before:mid.before,after:await state()},r=>{assert(r.before.launch);assert.equal(r.after.drones.length,1);const d=r.after.drones[0];assert(!d.launch);assert.equal(d.sky,0);if(!r4)assert(d.y<735);assert(Math.hypot(d.x-r.before.out[0],d.y-r.before.out[1])<.01)});
}catch(e){S.report.failure=e.stack;S.report.data.failureState=await page.evaluate(()=>({phase:window.__cf?.phaseName,mission:window.__cf?.missionId,ready:document.readyState,queued:sessionStorage.cf_campaign_autostart,body:document.body.innerText.slice(-2000)})).catch(()=>null);await page.screenshot({path:S.out+'/failure.png'}).catch(()=>{});console.error(e)}finally{await S.close()}
