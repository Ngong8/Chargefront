import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {openSession} from './helpers/cp4d-session.mjs';
const S=await openSession({tag:'h-controls',expose:readFileSync('tests/helpers/cp4h-endings.js','utf8')+`
window.__eligibilityProbe=()=>{
 __setupEnding('endless');const milestone=endlessRun.milestone,xy=player.pos.copy();
 endlessRun.waveActive=true;extractEndless();const duringWave=phase===P.ENDLESS&&!resultScreen;
 endlessRun.waveActive=false;player.pos.set(ENDLESS_RELAY_POS.x+10,ENDLESS_RELAY_POS.y);extractEndless();const remote=phase===P.ENDLESS&&!resultScreen;
 player.pos.set(xy.x,xy.y);endlessRun.milestone=49;extractEndless();const underThreshold=phase===P.ENDLESS&&!resultScreen;
 endlessRun.milestone=milestone;for(const m of squadMembers){m.downed=true;m.hp=0;}const downedSquad=phase===P.ENDLESS&&!resultScreen&&!player.dead;
 return {duringWave,remote,underThreshold,downedSquad,milestone};
};`});
try{
 await S.boot();await S.page.evaluate(()=>{for(const m of Object.values(__cf.campaignProfile.missions))m.unlocked=true;__cf.startMission('sample_zero','mission_select');__cf.skipIntro();__cf.pause(true)});
 await S.page.evaluate(()=>__setupEnding('campaign'));await S.page.waitForFunction(()=>__readyEnding(),undefined,{timeout:120000});await S.page.evaluate(()=>__triggerEnding('campaign'));await S.page.waitForTimeout(1300);
 await S.page.keyboard.press('Escape');const a=await S.page.evaluate(()=>__cf.endingInfo());await S.page.waitForTimeout(450);const b=await S.page.evaluate(()=>__cf.endingInfo());S.rec('pause',{a,b},r=>{assert(r.a.paused&&r.b.paused);assert.equal(r.a.t,r.b.t)});
 await S.page.keyboard.press('Escape');await S.page.evaluate(()=>Object.defineProperty(document,'hidden',{configurable:true,get:()=>true}));const c=await S.page.evaluate(()=>__cf.endingInfo());await S.page.waitForTimeout(450);const d=await S.page.evaluate(()=>__cf.endingInfo());S.rec('hidden_tab_clock',{c,d},r=>assert.equal(r.c.t,r.d.t));await S.page.evaluate(()=>delete document.hidden);
 await S.page.keyboard.press('Space');await S.page.waitForFunction(()=>!__cf.endingInfo(),undefined,{timeout:10000});S.rec('skip',await S.page.evaluate(()=>__cf.resultInfo().payload),r=>assert(r.success));
 const eligibility=await S.page.evaluate(()=>__eligibilityProbe());S.rec('eligibility',eligibility,r=>{assert(r.duringWave&&r.remote&&r.underThreshold&&r.downedSquad);assert.equal(r.milestone,50)});
}catch(e){S.report.failure=e.stack;console.error(e)}finally{await S.close()}
