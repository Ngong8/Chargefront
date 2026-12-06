import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {openSession} from './helpers/cp4d-session.mjs';
let path=process.argv.find(a=>a.startsWith('--path='))?.slice(7)||'campaign';
const S=await openSession({tag:'h-ending-'+path,recordVideo:process.argv.includes('--video'),expose:readFileSync('tests/helpers/cp4h-endings.js','utf8')});
const recordingStart=Date.now();
try{
 await S.boot();await S.page.addStyleTag({content:'#cf-perf-diagnostics{display:none!important}'});
 const cases=process.argv.includes('--matrix')?[{path:'campaign'},{path:'campaign_fail'},{path:'endless',terrain:'valley'},{path:'endless',terrain:'crater'},{path:'endless',terrain:'ridges'},{path:'emergency',terrain:'valley'},{path:'emergency_active',terrain:'ridges'},{path:'emergency',terrain:'crater',wipe:true},{path:'endless_fail'}]:[{path,terrain:process.argv.find(a=>a.startsWith('--terrain='))?.slice(10)||'valley',wipe:process.argv.includes('--wipe')}];
 S.report.data.clips=[];
 let caseIndex=0;
 for(const entry of cases){
 if(caseIndex++){await S.page.reload({waitUntil:'domcontentloaded',timeout:120000});await S.page.waitForFunction(()=>window.__cf?.renderer,undefined,{timeout:120000});}
 await S.page.addStyleTag({content:'#cf-perf-diagnostics{display:none!important}'});
 path=entry.path;const terrain=entry.terrain||'valley',wipe=!!entry.wipe;const key=path+'-'+terrain+(wipe?'-wipe':'');
 const rec=(name,row,check)=>S.rec(key+'_'+name,row,check);
 const setup=await S.page.evaluate(({path,terrain,wipe})=>__setupEnding(path,terrain,wipe),{path,terrain,wipe});rec('world',setup,r=>assert.equal(r.terrainMeshes,1));
 if(!path.endsWith('fail'))await S.page.waitForFunction(()=>__readyEnding(),undefined,{timeout:120000});
 await S.page.waitForTimeout(250);
 const clip={key,start:(Date.now()-recordingStart)/1000};
 const first=await S.page.evaluate(path=>__triggerEnding(path),path);rec('activation',first,r=>{assert.equal(r.kind,({campaign:'campaign_epilogue',endless:'endless_extraction',emergency:'emergency_recovery',emergency_active:'emergency_recovery',campaign_fail:'game_over',endless_fail:'game_over'})[path]);assert.equal(r.payload.success,path==='campaign'||path==='endless');assert.equal(r.info.commander,path==='campaign'||path==='endless');assert.equal(r.info.survivors.length,wipe?0:2);assert.equal(r.payload.totals.kills,13);if(path!=='campaign'&&path!=='campaign_fail'){assert.equal(r.payload.cleared,r.before.wave-(r.before.waveActive?1:0));assert.equal(r.payload.stats.find(s=>s.id==='dna').value,r.before.dna.toLocaleString('en-US'));}});
 assert(!await S.page.locator('#campaign-result-screen').isVisible());
 const mutation=await S.page.evaluate(()=>__tryTerminalMutation());rec('isolation',mutation,r=>{assert.equal(r.kills,0);assert(r.samePayload)});
 const samples=[];for(let i=0;i<(path.endsWith('fail')?2:4);i++){await S.page.waitForTimeout(path.endsWith('fail')?120:900);samples.push(await S.page.evaluate(()=>__endingSample()));if(i===1)await S.page.screenshot({path:S.out+'/'+key+'-cinematic.png'});}
 rec('cinematic',samples,r=>{if(!path.endsWith('fail')){assert(r.every(s=>!s.revealed));assert(r.every(s=>s.info?.modelVisible));}assert(r.every(s=>s.counters.kills===13));assert(r.every(s=>JSON.stringify(s.lights)===JSON.stringify(first.before.lights)));assert(r.every(s=>!s.viewmodel));if(!path.endsWith('fail'))assert(r.some(s=>Math.hypot(...s.camera.map((n,i)=>n-r[0].camera[i]))>1))});
 if(process.argv.includes('--skip'))await S.page.keyboard.press('Space');
 await S.page.waitForFunction(()=>!__cf.endingInfo(),undefined,{timeout:30000});await S.page.waitForTimeout(650);
 const last=await S.page.evaluate(()=>__endingSample());rec('results',last,r=>{assert(r.revealed&&r.paused);assert.equal(r.payload.success,path==='campaign'||path==='endless');assert.equal(r.counters.kills,13);if(path==='campaign')assert(r.profile.campaignComplete);else if(path!=='campaign_fail')assert.equal(r.endlessSave,null)});
 assert(await S.page.locator('#campaign-result-screen').isVisible());await S.page.screenshot({path:S.out+'/'+key+'-results.png'});
 if(process.argv.includes('--retry')&&path!=='campaign'){
  await S.page.locator('#btn-result-retry').click();await S.page.waitForFunction(()=>window.__cf&&!__cf.endingInfo()&&!__cf.resultInfo().payload&&(__cf.phaseName==='ENDLESS'||__cf.missionId==='break_contact'&&__cf.phaseName==='M4_BREAK_CONTACT'),undefined,{timeout:120000});
  rec('retry',await S.page.evaluate(()=>({ending:__cf.endingInfo(),result:__cf.resultInfo().payload,phase:__cf.phaseName,dead:__cf.player.dead})),r=>assert(!r.ending&&!r.result&&!r.dead));
 }
 writeFileSync(S.out+'/'+key+'-samples.json',JSON.stringify(samples,null,2));clip.end=(Date.now()-recordingStart)/1000;S.report.data.clips.push(clip);
 }
}catch(e){S.report.failure=e.stack;console.error(e)}finally{S.report.data.clipEnd=(Date.now()-recordingStart)/1000;if(S.page.video())S.report.data.videoPath=await S.page.video().path();await S.close()}
