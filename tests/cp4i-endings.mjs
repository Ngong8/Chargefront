import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {openSession} from './helpers/cp4d-session.mjs';
const root='_playtest/m43/cp4/i-20261126',before=process.argv.includes('--before'),video=process.argv.includes('--video');
const S=await openSession({tag:'i-endings',sourceHtml:before?readFileSync(root+'/baseline/chargefront.html','utf8'):undefined,recordVideo:video,
 expose:readFileSync('tests/helpers/cp4h-endings.js','utf8')+`
window.__iStart=path=>{
 window.__iFrames=[];window.__iExtra=new Infested('skitter',LJS.vec2(220,230),player);__iExtra.unburrowing=false;
 const renderer=threeJS.renderer,fn=renderer.render.bind(renderer);
 renderer.render=(...args)=>{const now=performance.now(),T=endingTransition;
  try{return fn(...args)}finally{if(T)__iFrames.push({t:T.t,ms:performance.now()-now,wall:now,position:T.model?.position.toArray(),visible:T.model?.visible,
   gear:T.model?.userData.landingGear?.map(g=>g.position.y),boarders:T.actors.filter(a=>a.mesh.visible).length,
   stunned:[__endingTest.enemy.stunT,__iExtra.stunT],count:T.suppressedCount,fade:T.crossfading?Number(document.getElementById('campaign-result-screen').style.opacity):0,
   programCount:renderer.info.programs.length,hud:viewModel.visible});}};
 const begin=performance.now(),out=__triggerEnding(path);
 return {...out,ms:performance.now()-begin,near:endingTransition?.model?Math.hypot(endingTransition.x-player.pos.x,endingTransition.y-player.pos.y):null};
};`});
const start=Date.now(),marks=[];
try{
 await S.boot();
 const cases=before?[['campaign'],['endless','valley']]:[['campaign'],['endless','valley'],['emergency','crater'],['emergency','ridges',true],['campaign_fail'],['endless_fail']];
 for(const [index,[path,terrain='valley',wipe=false]] of cases.entries()){
  if(index){await S.page.reload({waitUntil:'domcontentloaded',timeout:120000});await S.page.waitForFunction(()=>window.__cf?.renderer,undefined,{timeout:120000});}
  await S.page.addStyleTag({content:'#cf-perf-diagnostics{display:none!important}'});
  const key=path+'-'+terrain+(wipe?'-wipe':''),success=path==='campaign'||path==='endless',cinematic=!path.endsWith('_fail');
  await S.page.evaluate(([p,a,w])=>__setupEnding(p,a,w),[path,terrain,wipe]);
  if(cinematic)await S.page.waitForFunction(()=>__readyEnding(),undefined,{timeout:120000});
  await S.page.waitForTimeout(1700);
  const mark={key,start:(Date.now()-start)/1000};
  const initial=await S.page.evaluate(path=>__iStart(path),path);
  S.rec(key+'_initial',initial,r=>{assert.equal(r.payload.success,success);assert.equal(r.info.commander,success);assert.equal(r.info.survivors.length,wipe?0:2);
   if(cinematic){assert(r.info.modelVisible);assert(r.near<65)}});
  const isolation=await S.page.evaluate(()=>__tryTerminalMutation());
  assert(isolation.samePayload&&isolation.kills===0);
  await S.page.waitForFunction(()=>!__cf.endingInfo(),undefined,{timeout:45000});
  await S.page.waitForTimeout(800);mark.end=(Date.now()-start)/1000;marks.push(mark);
  S.rec(key+'_frames',await S.page.evaluate(()=>__iFrames),rows=>{
   assert(rows.length>8);assert(rows.every(r=>!r.hud));
   if(before||!cinematic)return;
   assert(rows[0].visible);assert.equal(rows[0].gear[0],0);
   assert(rows.some(r=>r.boarders===(wipe?0:success?3:2)));
   const pulse=rows.find(r=>r.count>=2);
   assert(pulse&&pulse.boarders===0&&pulse.stunned.every(t=>t>=7));
   assert(rows.some(r=>r.gear[0]>.1&&r.gear[0]<1.25&&r.position[2]>rows[0].position[2]));
   const cross=rows.filter(r=>r.fade>0&&r.fade<1);assert(cross.length>2);
   assert(cross.at(-1).position[2]-cross[0].position[2]>5);
  });
  const last=await S.page.evaluate(()=>__endingSample());assert(last.revealed);assert.deepEqual(last.payload,initial.payload);
  await S.page.screenshot({path:S.out+'/'+key+'.png'});
 }
 if(video)S.report.data.videoPath=await S.page.video().path();S.report.data.marks=marks;
}catch(e){S.report.failure=e.stack;console.error(e)}finally{await S.close()}
