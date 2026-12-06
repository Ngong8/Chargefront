import {readFileSync} from 'node:fs';
import {openSession} from './helpers/cp4d-session.mjs';
const incoming=process.argv.includes('--incoming'),persistent=process.argv.includes('--persistent');
const S=await openSession({tag:'h-extraction-perf',sourceHtml:incoming?readFileSync('_playtest/m43/cp4/h-20261115/baseline/chargefront.html','utf8'):undefined,expose:`
window.__persistentExtraction=${persistent};
window.__extractionProfile={calls:[],frames:[],programs:[],uploads:[]};window.__endingPrepared=()=>typeof endingResources!=='undefined'&&endingResources.ready;
for(const name of ['boardExtraction','updateShip','recordCampaignMissionCompletion','saveCampaignProfile','enterResultScreen','showResultPanel','playIntroSfx','setCampaignSpacecraftState']){
 const fn=eval(name);eval(name+' = function(...args){const t=performance.now();try{return fn(...args)}finally{if(__extractionProfile.active)__extractionProfile.calls.push({name,time:performance.now(),ms:performance.now()-t})}}');
}
window.__prepareExtractionProbe=()=>{
 __cf.startMission('break_contact',__persistentExtraction?'continue_campaign':'mission_select');__cf.skipIntro();__cf.clearTestEnemies();debugNoSpawn=true;debugNoAggro=true;player.debugImmortal=true;
 const snap=__cf.createMission4Snapshot();snap.extraction.phase=P.M4_BOARD;snap.extraction.mainIndex=4;snap.extraction.cleared=true;__cf.applyMission4Snapshot(snap);
 phase=P.M4_BOARD;campaignRun.worldState.extractionInfestationCleared=true;ensureCampaignShipLanded(SPACECRAFT_STATE.LANDED_LOCKED);
 player.pos.set(EXTRACTION_BOARD.x,EXTRACTION_BOARD.y);player.zPos=terrainHeight(player.pos.x,player.pos.y);player.yaw=0;player.pitch=0;
 __cf.pause(false);
 if(typeof prepareEndingPresentation==='function')prepareEndingPresentation();
 const renderer=threeJS.renderer,render=renderer.render.bind(renderer);renderer.render=function(...a){const t=performance.now();try{return render(...a)}finally{if(__extractionProfile.active)__extractionProfile.frames.push({time:performance.now(),render:performance.now()-t,programs:renderer.info.programs.length,calls:renderer.info.render.calls})}};
 const gl=renderer.getContext(),link=gl.linkProgram.bind(gl);gl.linkProgram=function(...a){const t=performance.now();const r=link(...a);if(__extractionProfile.active)__extractionProfile.programs.push({time:performance.now(),ms:performance.now()-t});return r};
 const upload=gl.bufferData.bind(gl);gl.bufferData=function(...a){const t=performance.now(),r=upload(...a);if(__extractionProfile.active)__extractionProfile.uploads.push({time:performance.now(),ms:performance.now()-t,bytes:a[1]?.byteLength||a[1]||0});return r};
};
window.__activateExtractionProbe=()=>{__extractionProfile.active=true;__extractionProfile.start=performance.now();boardExtraction();};`});
try{await S.boot();S.rec('renderer',await S.page.evaluate(()=>{const gl=__cf.renderer.getContext(),e=gl.getExtension('WEBGL_debug_renderer_info');return {vendor:gl.getParameter(e?e.UNMASKED_VENDOR_WEBGL:gl.VENDOR),renderer:gl.getParameter(e?e.UNMASKED_RENDERER_WEBGL:gl.RENDERER)};}));await S.startCampaign();await S.page.evaluate(()=>__prepareExtractionProbe());if(!incoming)await S.page.waitForFunction(()=>__endingPrepared(),undefined,{timeout:120000});await S.page.waitForTimeout(1800);await S.page.evaluate(()=>__activateExtractionProbe());await S.page.waitForTimeout(9500);await S.page.waitForFunction(()=>__cf.resultInfo().payload&&!__cf.endingInfo?.(),undefined,{timeout:30000});const r=await S.page.evaluate(()=>__extractionProfile);S.rec('profile',r);await S.page.screenshot({path:S.out+'/results.png'});}catch(e){S.report.failure=e.stack;console.error(e)}finally{await S.close()}
