import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {openSession} from './helpers/cp4d-session.mjs';
const root='_playtest/m43/cp4/j-20261127',before=process.argv.includes('--before'),video=process.argv.includes('--video');
const S=await openSession({tag:'j-endings',sourceHtml:before?readFileSync(root+'/baseline/chargefront.html','utf8'):undefined,recordVideo:video,
 expose:readFileSync('tests/helpers/cp4h-endings.js','utf8')+`
window.__jParked=()=>{
 const m=endingResources.ship;
 if(mode!=='endless')return null;
 const p=m.position,hull=m.userData.hullSolid;
 const blocked=SOLIDS.some(s=>!s.disabled&&s!==hull&&s.x0<p.x+9&&s.x1>p.x-7&&s.y0<p.y+3&&s.y1>p.y-3&&s.topY>p.z-1);
 window.__jShip=m;
 return {uuid:m.uuid,visible:m.visible,position:p.toArray(),collider:!!hull&&!hull.disabled,blocked,
  distance:Math.hypot(p.x-ENDLESS_RELAY_POS.x,p.y-ENDLESS_RELAY_POS.y),beam:m.userData.landingBeam.visible};
};
window.__jLook=()=>{
 const m=endingResources.ship, p=m.position;
 __cf.setCoverPose([p.x-22,p.y-14,p.z+4,p.x,p.y,p.z]);
};
window.__jRetryCheck=()=>{const model=window.__jShip,parked=__jParked();return {...parked,same:model===endingResources.ship,
 count:scene.children.filter(x=>x.name==='EndlessRecoveryShip').length};};
window.__iStart=path=>{
 window.__iFrames=[];window.__iExtra=new Infested('skitter',LJS.vec2(220,230),player);__iExtra.unburrowing=false;
 if(path.startsWith('emergency')){
  const p=endingResources.ship.position;
  for(const [type,dx,dy] of [['skitter',-24,-2],['drone',-19,9],['skitter',-14,12],['spitter',8,-18]]){
   const e=new Infested(type,LJS.vec2(p.x+dx,p.y+dy),player);e.skySpawnT=0;e.unburrowing=false;e.speed=5;
   e.z=terrainHeight(e.pos.x,e.pos.y)+(type==='drone'?3.2:0);e.syncMesh();
  }
 }
 // CP5 OA-02: count emergency pulse cues once per ending (sampleOnline is the pulse sound).
 if(!window.__iSfxWrapped){window.__iSfxWrapped=true;const sfx=playFileSfx;playFileSfx=(...args)=>{if(endingTransition&&args[0]==='sampleOnline')window.__iPulseCues=(window.__iPulseCues||0)+1;return sfx(...args);};}
 window.__iPulseCues=0;
 const renderer=threeJS.renderer,fn=renderer.render.bind(renderer);
 renderer.render=(...args)=>{const now=performance.now(),T=endingTransition;
  try{return fn(...args)}finally{if(T)__iFrames.push({t:T.t,ms:performance.now()-now,wall:now,position:T.model?.position.toArray(),visible:T.model?.visible,
   gear:T.model?.userData.landingGear?.map(g=>g.position.y),boarders:T.actors.filter(a=>a.mesh.visible).length,
   stunned:[__endingTest.enemy.stunT,__iExtra.stunT],count:T.suppressedCount,fade:T.crossfading?Number(document.getElementById('campaign-result-screen').style.opacity):0,
   programCount:renderer.info.programs.length,hud:viewModel.visible,
   actors:T.threats?.map(a=>({id:a.enemy.tacticalId,visual:a.mesh.position.toArray(),logical:[a.enemy.pos.x,a.enemy.pos.y],tilt:a.detail.rotation.x})),
   projectiles:enemyShots.length,pulseTime:T.pulseTime??null,lift:T.lift??null,boardEnd:T.boardEnd??null,duration:T.duration,
   crew:T.actors.map(a=>[a.mesh.position.x,a.mesh.position.y,a.mesh.visible]),pulseCues:window.__iPulseCues});}};
 const begin=performance.now(),out=__triggerEnding(path);
 return {...out,sameModel:mode!=='endless'||endingTransition?.model===window.__jShip,ms:performance.now()-begin,near:endingTransition?.model?Math.hypot(endingTransition.x-player.pos.x,endingTransition.y-player.pos.y):null};
};`});
const start=Date.now(),marks=[];
try{
 await S.boot();
 const cases=process.argv.includes('--active-only')?[['emergency_active','ridges']]:before?[['campaign'],['endless','valley']]:[['campaign'],['endless','valley'],['emergency','crater'],['emergency','ridges',true],['campaign_fail'],['endless_fail']];
 for(const [index,[path,terrain='valley',wipe=false]] of cases.entries()){
  if(index){await S.page.reload({waitUntil:'domcontentloaded',timeout:120000});await S.page.waitForFunction(()=>window.__cf?.renderer,undefined,{timeout:120000});}
  await S.page.addStyleTag({content:'#cf-perf-diagnostics{display:none!important}'});
  const key=path+'-'+terrain+(wipe?'-wipe':''),success=path==='campaign'||path==='endless',cinematic=!path.endsWith('_fail');
  await S.page.evaluate(([p,a,w])=>__setupEnding(p,a,w),[path,terrain,wipe]);
  if(!before && !path.startsWith('campaign')){
   const parked=await S.page.evaluate(()=>__jParked());
   S.rec(key+'_parked',parked,r=>{assert(r.visible&&r.collider&&!r.blocked&&!r.beam);assert(r.distance>20&&r.distance<=65)});
   if(video&&path==='endless'){
    await S.page.evaluate(()=>__jLook());
    await S.page.waitForTimeout(500);
    const park={key:'parked',start:(Date.now()-start)/1000};
    await S.page.waitForTimeout(3000);park.end=(Date.now()-start)/1000;marks.push(park);
    await S.page.evaluate(()=>__cf.setCoverPose(null));
   }
  }
  if(cinematic)await S.page.waitForFunction(()=>__readyEnding(),undefined,{timeout:120000});
  await S.page.waitForTimeout(1700);
  const mark={key,start:(Date.now()-start)/1000};
  const initial=await S.page.evaluate(path=>__iStart(path),path);
  S.rec(key+'_initial',initial,r=>{assert.equal(r.payload.success,success);assert.equal(r.info.commander,success);assert.equal(r.info.survivors.length,wipe?0:2);
   if(path==='emergency_active'){assert(r.before.waveActive);assert.equal(r.payload.cleared,17);}
   if(cinematic){assert(r.info.modelVisible);assert(r.near<65);if(!before)assert(r.sameModel)}});
  const isolation=await S.page.evaluate(()=>__tryTerminalMutation());
  assert(isolation.samePayload&&isolation.kills===0);
  await S.page.waitForFunction(()=>!__cf.endingInfo(),undefined,{timeout:45000});
  await S.page.waitForTimeout(800);mark.end=(Date.now()-start)/1000;marks.push(mark);
  S.rec(key+'_frames',await S.page.evaluate(()=>__iFrames),rows=>{
   assert(rows.length>8);assert(rows.every(r=>!r.hud));
   if(before||!cinematic)return;
   assert(rows[0].visible);assert.equal(rows[0].gear[0],0);
   assert(rows.some(r=>r.boarders===(wipe?0:success?3:2)));
   // CP5 OA-02 storyboard (R09-D27-R1, D43-D48): the shot is established before boarding starts,
   // every real boarder walks in visibly, lift-off waits for the last boarder.
   const crewCount=wipe?0:success?3:2,cameraAt=2.0,base=rows[0].position[2],moved=(r,i)=>Math.hypot(r.crew[i][0]-rows[0].crew[i][0],r.crew[i][1]-rows[0].crew[i][1]);
   assert.equal(rows[0].crew.length,crewCount);assert.equal(rows[0].boarders,crewCount);
   if(crewCount){
    assert(rows[0].duration>7.2,'extended cinematic');
    const settled=rows.filter(r=>r.t<=cameraAt);assert(settled.length>2);
    assert(settled.every(r=>r.crew.every((c,i)=>moved(r,i)<.3)),'no boarding movement before the camera is established');
    for(let i=0;i<crewCount;i++)assert(rows.some(r=>r.crew[i][2]&&moved(r,i)>4),'boarder '+i+' visibly approaches');
    const aboard=rows.find(r=>r.boarders===0);assert(aboard&&aboard.t<=rows[0].lift+.05,'boarding completes before lift-off');
    assert(rows.filter(r=>r.t<rows[0].lift).every(r=>r.position[2]===base),'no takeoff before boarding completes');
   }
   if(path.startsWith('emergency')){
    const pulse=rows.find(r=>r.count>=2);
    // R09-D27-R1 replaces the old "pulse after everyone is aboard" (boarders===0) expectation.
    assert(pulse&&pulse.stunned.every(t=>t>=7));
    assert(pulse.pulseTime>=cameraAt,'pulse after the camera is established');
    assert.equal(pulse.boarders,crewCount,'pulse at the boarding approach, before anyone is aboard');
    if(crewCount)assert(pulse.pulseTime<pulse.boardEnd,'pulse before boarding completes');
    assert.equal(rows.at(-1).pulseCues,1,'emergency pulse cue exactly once');
    assert(rows.every(r=>r.pulseTime==null||r.pulseTime===pulse.pulseTime));
    assert.equal(pulse.position[2],rows[0].position[2]);
    const travelled=rows.filter(r=>r.t>1.8&&r.t<pulse.pulseTime+.4);
    assert(travelled.some(r=>r.actors.some((a,i)=>Math.hypot(a.visual[0]-rows[0].actors[i].visual[0],a.visual[1]-rows[0].actors[i].visual[1])>1)));
    assert(rows.some(r=>r.t>pulse.pulseTime+.1&&r.t<pulse.pulseTime+1&&r.actors.some(a=>Math.abs(a.tilt)>.12)));
    assert(rows.every(r=>r.actors.every((a,i)=>JSON.stringify(a.logical)===JSON.stringify(rows[0].actors[i].logical))));
    assert(rows.every(r=>r.projectiles===rows[0].projectiles));
   } else {
    assert(rows.every(r=>r.count==null&&r.stunned.every(t=>t===0)));
    assert(rows.every(r=>r.pulseTime==null&&!r.pulseCues),'normal extraction has no emergency pulse');
   }
   assert(rows.some(r=>r.gear[0]>.1&&r.gear[0]<1.25&&r.position[2]>rows[0].position[2]));
   const cross=rows.filter(r=>r.fade>0&&r.fade<1);assert(cross.length>2);
   assert(cross.at(-1).position[2]-cross[0].position[2]>5);
  });
  const last=await S.page.evaluate(()=>__endingSample());assert(last.revealed);assert.deepEqual(last.payload,initial.payload);
  await S.page.screenshot({path:S.out+'/'+key+'.png'});
  if(!before&&!path.startsWith('campaign')){
   await S.page.locator('#btn-result-retry').click();
   await S.page.waitForFunction(()=>!__cf.resultInfo().payload&&__cf.phaseName==='ENDLESS');
   S.rec(key+'_retry',await S.page.evaluate(()=>__jRetryCheck()),r=>{assert(r.same&&r.visible&&r.collider&&!r.beam);assert.equal(r.count,1);});
  }
 }
 if(video)S.report.data.videoPath=await S.page.video().path();S.report.data.marks=marks;
}catch(e){S.report.failure=e.stack;console.error(e)}finally{await S.close()}
