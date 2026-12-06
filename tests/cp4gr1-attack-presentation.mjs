// Actual attack emissions + transform snapshots, before/after normal-distance captures and optional live video.
import assert from 'node:assert/strict';
import {readFileSync, writeFileSync} from 'node:fs';
import {openSession} from './helpers/cp4d-session.mjs';
const before=process.argv.includes('--before'),video=process.argv.includes('--video'),quick=process.argv.includes('--quick'),liveOnly=process.argv.includes('--live-only');
const r2=process.argv.includes('--r2')||(!before&&readFileSync('chargefront.html','utf8').includes("if(kind==='slam')"));
const S=await openSession({tag:'gr1-attacks',recordVideo:video,sourceHtml:before?readFileSync('_playtest/m43/cp4/gr1-20261115/baseline/chargefront.html','utf8'):undefined,expose:readFileSync('tests/helpers/cp4gr1-scene.js','utf8')+(r2?`__anim.ready=()=>{for(let i=0;i<120;i++){aimHostile(__anim.e,player,1/60);aimMortar(__anim.e,player,1/60)}};`: '')}),{page}=S;
const recordingStart=Date.now();
const call=(fn,...args)=>page.evaluate(({fn,args})=>__anim[fn](...args),{fn,args});
try{
 await S.boot();await S.startCampaign();await page.addStyleTag({content:'#cf-perf-diagnostics{display:none!important}'});
 await page.evaluate(()=>{__cf.startMission('sample_zero','mission_select');__cf.skipIntro();__cf.pause(true);__cf.setHud(false);__cf.hideViewmodel(true);__anim.light();const p=document.createElement('div');p.id='anim-label';p.style='position:fixed;left:20px;top:20px;padding:10px 16px;background:#071321e8;color:white;font:18px system-ui;z-index:99999;white-space:pre-line';document.body.append(p)});
 const data={before,types:{}};
 const capture=async(type,phase,state)=>{await page.evaluate(({type,phase,state,before,r2})=>document.getElementById('anim-label').textContent=`${before?'BEFORE':'AFTER'} ${r2?'CP4-G-R2 / CP4-F-R6':'CP4-G-R1'} — ${type.toUpperCase()} / ${phase}\nSimulation ${state.t.toFixed(3)} s | actual effects ${state.events} | wind-up ${state.windup.toFixed(3)} s`,{type,phase,state,before,r2});await page.waitForTimeout(90);await page.screenshot({path:S.out+'/'+type+'-'+phase+'.png'});
  if(['spitter','artillery','support','drone'].includes(type)){await page.evaluate(()=>{const e=__anim.e;__cf.setCoverPose([406,414,e.z+3,400,420,e.z+1.2])});await page.waitForTimeout(80);await page.screenshot({path:S.out+'/'+type+'-'+phase+'-detail.png'});await page.evaluate(()=>{const e=__anim.e;__cf.setCoverPose([409,407,e.z+4.1,400,420,e.z+1.25])});}
 };
 for(const type of liveOnly?[]:r2?['spitter','artillery','support','drone','screecher']:['spitter','artillery','support','drone','screecher','boss']){
  const rest=await call('setup',type),states=[{phase:'rest',...rest}],t0=rest.t;await capture(type,'rest',rest);
  let s=rest;for(let i=0;i<180;i++){s=await call('step',1);if(s.events)break;if((type==='support'?s.special<.12:s.windup>0&&s.windup<.12))break;}
  states.push({phase:'windup',...s});await capture(type,'windup',s);
  const prior=s.events;for(let i=0;i<200;i++){s=await call('step',1);if(s.events>prior)break;}
  states.push({phase:'release',...s});await capture(type,'release',s);
  s=await call('step',6);states.push({phase:'recoil',...s});await capture(type,'recoil',s);
  if(type==='drone')for(const shot of [2,3]){for(let i=0;i<50&&s.events<shot;i++)s=await call('step',1);states.push({phase:'shot-'+shot,...s});await capture(type,'shot-'+shot,s);}
  s=await call('step',30);states.push({phase:'recovery',...s});await capture(type,'recovery',s);
  for(let i=0;i<1500&&s.events<3;i++)s=await call('step',1);
  const events=await page.evaluate(()=>({events:__anim.events,notes:__anim.notes}));
  data.types[type]={states,...events,last:s};
  S.rec('events_'+type,{count:events.events.length,notes:events.notes.length,restMeshes:rest.meshCount,last:s},r=>{if(before)return;assert(r.count>=3);assert.equal(r.notes,r.count);if(type==='support')assert(s.allyHp>=110);});
  if(!before)S.rec('poses_'+type,states,r=>{
   const wind=r.find(s=>s.phase==='windup'),release=r.find(s=>s.phase==='release');
   if(type==='spitter'){assert(wind.sac.scale[0]>1.04);assert(release.sac.scale[0]<wind.sac.scale[0]-.04);assert(wind.maw.scale[2]>1.1);assert.deepEqual(release.head.pos,[.28,0,.72]);}
   if(type==='artillery'){const p=release.cannon,a=.7-p.rot[1],dx=-.04-p.pos[0],dz=.8-p.pos[2];assert(Math.abs(Math.hypot(dx,dz)-.22)<1e-6);assert(Math.abs(dx*Math.sin(a)-dz*Math.cos(a))<1e-6);assert(wind.cannon.rot[1]<-.07);}
   if(type==='support'){assert(wind.crown.scale[0]<.9);assert(release.crown.scale[0]>wind.crown.scale[0]+.15);if(r2)assert.equal(release.aura,null);else{assert.equal(release.aura.scale[0],1.6);r.forEach(s=>assert(Math.abs(s.auraNormal[2]-1)<1e-6));}}
   if(type==='drone')for(const n of [2,3]){const p=r.find(s=>s.phase==='shot-'+n);assert.equal(p.releases,n);assert.equal(p.age,0);}
  });
 }
 if(!before&&!liveOnly){
  const burst=[];for(const n of [1,2,3]){await call('setup','drone',n);let s;do{s=await call('step',1)}while(!s.events);const first=s.t;for(let i=0;i<27;i++)s=await call('step',1);burst.push(await page.evaluate(({n,first})=>({n,first,events:__anim.events,notes:__anim.notes,serial:__anim.e.cgReleaseSerial}),{n,first}));}
  S.rec('drone_bursts',burst,r=>r.forEach(b=>{assert.equal(b.events.length,b.n);assert.equal(b.notes.length,b.n);assert.equal(b.serial,b.n);b.events.forEach((s,i)=>assert(Math.abs(s.t-b.first-i*.18)<.025))}));
  const unsupported=[];for(const mode of ['full','far','dead','los']){await call('setup','support');await call('supportBlocked',mode);const s=await call('step',40);unsupported.push({mode,...s});await call('clearBlocker');}
  S.rec('no_false_heal_release',unsupported,r=>r.forEach(s=>{assert.equal(s.releases,0,s.mode);if(r2)assert.equal(s.aura,null,s.mode);else assert.equal(s.aura.scale[0],1,s.mode)}));
  const interrupted=[];for(const type of ['spitter','artillery','support','drone'])for(const kind of ['stun','death','windupCancel']){
   await call('setup',type);let s;for(let i=0;i<15;i++)s=await call('step',1);
   await page.evaluate(({kind})=>{const e=__anim.e;if(kind==='stun')e.stunT=1;if(kind==='death')e.die();if(kind==='windupCancel'){e.canSeeTarget=false;e.attackWindupT=0;e.attackVictim=null;}},{kind});
   if(kind==='windupCancel')s=await call('anim',90);else s=await call('anim',1);
   interrupted.push({type,kind,...s});
  }
  S.rec('interruptions',interrupted,r=>r.forEach(s=>{assert.equal(s.releases,0,s.type+' '+s.kind);assert.equal(s.age,-1);if(s.cannon)assert(Math.hypot(s.cannon.pos[0]+.04,s.cannon.pos[2]-.8)<1e-6)}));
  const afterRelease=[];for(const type of ['spitter','artillery','support','drone'])for(const kind of ['stun','death']){
   await call('setup',type);let s;do{s=await call('step',1)}while(!s.events);
   await page.evaluate(kind=>{if(kind==='death')__anim.e.die();else __anim.e.stunT=1},kind);s=await call('anim',1);afterRelease.push({type,kind,...s});
  }
  S.rec('release_interruptions',afterRelease,r=>r.forEach(s=>{assert.equal(s.releases,1);assert.equal(s.age,-1);if(s.maw)assert.deepEqual(s.maw.scale,[1,1,1]);if(s.aura)assert.equal(s.aura.scale[0],1)}));
  if(!r2){await call('setup','boss');let glob;do{glob=await call('step',1)}while(!glob.events);
  await page.evaluate(()=>{const e=__anim.e;__cf.player.pos.set(e.pos.x+.8,e.pos.y);e.updateAttack(1/60,__cf.player,1)});const melee=await call('anim',1);
  S.rec('glob_to_melee_transition',melee,r=>{assert(r.windup>0);assert.equal(r.releases,1);assert.equal(r.scythes.length,2);assert(Math.abs(r.scythes[0]+r.ant*.7)<1e-6);assert(r.head.rot[1]<0)});}
  if(r2)S.report.data.intentionalR2Replacements=['Harvester glob replaced by cp4gr2-close-combat slam tests','Support ground aura must be absent'];
  const timing=[];for(const dt of [1/120,1/60,1/30,1/20]){await call('setup','artillery');if(r2)await call('ready');await page.evaluate(()=>{const e=__anim.e;e.attackVictim=__cf.player;e.attackKind='normal';e.attackWindupT=0;e.updateAttack(0,__cf.player,1)}); // real release from completed wind-up
   await call('anim',1,0);const s=await call('anim',Math.round(.4/dt),dt);timing.push({dt,...s});}
  S.rec('frame_independent_recoil',timing,r=>{r.forEach(s=>{assert.equal(s.events,1);assert.equal(s.releases,1);assert(Math.abs(s.age-.4)<1e-6)});const xs=r.map(s=>r2?Math.hypot(-.04-s.cannon.pos[0],.8-s.cannon.pos[2]):s.cannon.pos[0]);assert(Math.max(...xs)-Math.min(...xs)<1e-6);if(r2)for(const s of r){const a=.7-s.cannon.rot[1],dx=-.04-s.cannon.pos[0],dz=.8-s.cannon.pos[2];assert(Math.abs(dx*Math.sin(a)-dz*Math.cos(a))<1e-6)}});
  await call('setup','drone');let cp;do{cp=await call('step',1)}while(!cp.events);
  const checkpoint=await page.evaluate(()=>{const c=__cf;c.checkpoint();const ck=c.createCheckpointForTest();c.restoreCheckpointForTest(ck);c.pause(true);return c.enemies.filter(e=>!e.dead&&!e.dying).map(e=>({type:e.type,serial:e.cgReleaseSerial,age:e.cgReleaseAge,cooldown:e.attackT}))});
  S.rec('checkpoint_transients',checkpoint,r=>{assert(r.length);assert(r.every(e=>e.serial===0&&e.age===-1));});
  const capacity=await call('capacity');
  S.rec('pooled_discharge_capacity',capacity,r=>{assert.equal(r.active,72);assert.equal(r.remaining,0);assert(r.sameGeo&&r.sameMat)});
  const rotor=[];for(const dt of [1/120,1/60,1/30,1/20]){await call('setup','drone');const s=await call('anim',Math.round(.4/dt),dt);rotor.push({dt,angle:s.rotor})}
  S.rec('rotor_timing',rotor,r=>r.forEach(s=>assert(Math.abs(s.angle-16.8)<1e-8)));
  await call('setup','screecher');await call('live');await page.waitForTimeout(200);const w0=await page.evaluate(()=>__anim.e.mesh.userData.wings.map(w=>({p:w.position.toArray(),r:w.rotation.x})));
  await page.waitForTimeout(180);await page.evaluate(()=>__cf.pause(true));const w1=await page.evaluate(()=>__anim.e.mesh.userData.wings.map(w=>({p:w.position.toArray(),r:w.rotation.x})));
  S.rec('wing_flap_and_roots',{w0,w1},r=>{assert.equal(r.w0.length,2);r.w0.forEach((w,i)=>{assert.deepEqual(w.p,r.w1[i].p);assert(Math.abs(w.r-r.w1[i].r)>.02)});});
 }
 writeFileSync(S.out+'/attacks.json',JSON.stringify(data,null,2));
 if(video&&!quick){
  S.report.data.videoMarks=[];
  for(const type of ['spitter','artillery','support','drone','screecher','boss']){await call('setup',type,type==='drone'?0:3);await page.evaluate(type=>document.getElementById('anim-label').textContent=`${type.toUpperCase()} — actual live attacks${type==='drone'?' / 1-, 2-, 3-shot cycles':''}\nExisting combat timing; normal combat-distance inspection camera`,type);S.report.data.videoMarks.push({type,seconds:(Date.now()-recordingStart)/1000});await call('live');await page.waitForTimeout(8500);await page.evaluate(()=>__cf.pause(true));const row=await page.evaluate(()=>({events:__anim.events,notes:__anim.notes,serial:__anim.e.cgReleaseSerial,healed:__anim.ally?(__anim.ally.hp-50)/20:0}));S.rec('live_'+type,row,r=>{const count=type==='support'?r.healed:r.events.length;assert(count>=2);if(!before)assert.equal(r.notes.length,count)});}
 }
 if(page.video())S.report.data.videoPath=await page.video().path();
}catch(e){S.report.failure=e.stack;console.error(e)}finally{await S.close()}
