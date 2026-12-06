// Controlled live gameplay recordings, with actual attacks/arrival/death and event receipts.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {openSession} from './helpers/cp4d-session.mjs';
const S=await openSession({tag:'gr2-review',recordVideo:true,expose:readFileSync('tests/helpers/cp4gr1-scene.js','utf8')+`
window.__review={detonations:0,launches:[],armSides:[],timer:[],mode:''};
const rs=spawnShot;spawnShot=function(...a){if(a[8]==='squad')__review.squadShots=(__review.squadShots||0)+1;return rs(...a)};
const rd=Infested.prototype.detonate;Infested.prototype.detonate=function(){if(!this.dead&&!this.detonated)__review.detonations++;return rd.call(this)};
const rb=rollBruteArm;rollBruteArm=()=>{const side=__review.mode==='brute'?(__review.armSides.length%2? -1:1):rb();__review.armSides.push(side);return side};
const bd=deployBayDrone;deployBayDrone=function(...a){const e=bd(...a);if(e)__review.launches.push({t:campaignRun.encounter.t,id:e.tacticalId});return e};
const fc=updateFinalCampaignEncounter;updateFinalCampaignEncounter=function(dt){fc(dt);if(__review.mode==='m3'){__review.timer.push({t:campaignRun.encounter.t,n:enemies.filter(e=>!e.dead).length,state:campaignRun.encounter.state});const d=document.getElementById('review-label');if(d)d.textContent='M3 final ten seconds / elapsed '+campaignRun.encounter.t.toFixed(2)+' s / remaining '+Math.max(0,90-campaignRun.encounter.t).toFixed(2)+' s / New bay launches '+__review.launches.length+' / cutoff 85.00 s / '+campaignRun.encounter.state;}};
__review.setup=(type)=>{
 __anim.setup(type);__review.mode=type;__review.detonations=0;__review.armSides=[];__review.squadShots=0;
 const e=__anim.e;e.speed=0;
 if(['runner','tunneler','brute','boss'].includes(type)){
  player.pos.x=e.pos.x+(type==='boss'?6:3);player.zPos=terrainHeight(player.pos.x,player.pos.y);e.lastSeen={x:player.pos.x,y:player.pos.y};e.spawnGoal={...e.lastSeen};
 }
 if(type==='drone')e.angle=Math.PI;
 e.syncMesh();__cf.setCoverPose([409,407,e.z+4.1,400,420,e.z+1.25]);
};
__review.arrival=()=>{__review.setup('screecher');__review.mode='arrival';__anim.e.beginSkySpawn(1);__cf.setCoverPose([418,398,22,400,420,18]);};
__review.squad=()=>{__review.setup('drone');__review.mode='squad';const e=__anim.e;e.pos.set(416,420);e.z=terrainHeight(416,420)+3.2;e.attackT=999;player.pos.set(400,414);const m=squadMembers[0];m.pos.set(400,420);m.z=terrainHeight(400,420);m.holdPos.set(400,420);m.target=e;m.targetT=100;m.reactionT=0;m.angle=Math.PI;m.mag=30;__cf.setCoverPose([403,407,8,407,420,6]);};
__review.turret=()=>{
 __cf.startMission('sample_zero','mission_select');__cf.skipIntro();__cf.clearTestEnemies();__cf.setNoSpawn(true);__cf.setNoAggro(true);__cf.setInvulnerable(true);__cf.suppressAbilityAutonomy(1e6);
 campaignRun.optional.security_turret=true;campaignRun.worldState.securityTurret=true;setFinalMissionWorldState();
 const t=labTurrets()[0];t.active=true;t.destroyed=false;t.aimYaw.rotation.z=Math.PI;t.fireT=0;t.scanT=0;
 const e=new Infested('drone',LJS.vec2(t.pos.x+12,t.pos.y),player);e.skySpawnT=0;e.speed=0;e.z=3.2;e.hp=e.maxHp=1e6;
 __review.mode='turret';__review.t=t;__anim.e=e;player.pos.set(338,790);squadMembers.forEach((m,i)=>{m.pos.set(336+i*2,792);m.holdPos.set(m.pos.x,m.pos.y)});
 __cf.setCoverPose([t.pos.x+6,t.pos.y-12,7,t.pos.x+3,t.pos.y,2]);__cf.pause(false);
};
__review.m3=()=>{
 __cf.startMission('sample_zero','mission_select');__cf.skipIntro();__cf.clearTestEnemies();__cf.setInvulnerable(true);__cf.setNoSpawn(false);__cf.setNoAggro(false);__cf.suppressAbilityAutonomy(1e6);
 phase=P.M3_STABILIZE;campaignRun.encounter={active:true,state:'defence',t:80,stage:2,spawnT:.3,duration:90,transferT:0};resetDroneBays();resetEncounterDirector();
 player.pos.set(364,774);player.zPos=terrainHeight(364,774);squadMembers.forEach((m,i)=>{m.pos.set(360+i*4,767);m.holdPos.set(m.pos.x,m.pos.y)});
 __review.mode='m3';__review.launches=[];__review.timer=[];__cf.setCoverPose([359,716,10,360,738,1.8]);__cf.pause(false);
};
__review.receipt=()=>({events:__anim.events.length,notes:__anim.notes.length,detonations:__review.detonations,arms:__review.armSides,squadShots:__review.squadShots,shots:__review.t?.shots,launches:__review.launches,timer:__review.timer,dead:__anim.e?.dead,z:__anim.e?.z});
`});
const only=process.argv.find(a=>a.startsWith('--only='))?.slice(7);
const marks=[],start=Date.now(),{page}=S;
const mark=(key)=>{const m={key,start:(Date.now()-start)/1000};marks.push(m);return m};
const label=async text=>page.evaluate(text=>document.getElementById('review-label').textContent=text,text);
const live=()=>page.evaluate(()=>__anim.live());
const finish=async(m)=>{await page.evaluate(()=>__cf.pause(true));m.end=(Date.now()-start)/1000;m.receipt=await page.evaluate(()=>__review.receipt());await page.screenshot({path:S.out+'/'+m.key+'.png'});console.log('RECORDED',m.key,JSON.stringify(m.receipt).slice(0,300));};
try{await S.boot();await S.startCampaign();await page.addStyleTag({content:'#cf-perf-diagnostics{display:none!important}'});await page.evaluate(()=>{__cf.startMission('sample_zero','mission_select');__cf.skipIntro();__cf.pause(true);__cf.setHud(false);__cf.hideViewmodel(true);__anim.light();const d=document.createElement('div');d.id='review-label';d.style='position:fixed;top:12px;left:12px;padding:12px;background:#071321e8;color:white;font:18px system-ui;z-index:99999;white-space:pre-line';document.body.append(d)});
 // Inspect the preceding recording through the browser's native decoder.
 await page.evaluate(async()=>{const v=document.createElement('video');v.id='prior-reel';v.src='/_playtest/m43/cp4/gr1-20261115/edge-live-reviewed/live-attacks.webm';v.style='position:fixed;inset:0;width:100%;height:100%;z-index:100000;background:black';document.body.append(v);await new Promise(r=>v.onloadedmetadata=r);v.currentTime=12;await new Promise(r=>v.onseeked=r)});
 await page.screenshot({path:S.out+'/prior-r1-recording-12s.png'});await page.evaluate(()=>document.getElementById('prior-reel').remove());
 for(const type of (only?[only]:['spitter','screecher','artillery','boss','runner','tunneler','brute','drone'])){
  await page.evaluate(type=>__review.setup(type),type);await label(type.toUpperCase()+' — actual live combat events\n'+(type==='artillery'?'Barrel-aligned gravity arc / explosive impact':type==='boss'?'Warned close-range slam, followed by ordinary melee':type==='brute'?'Alternating seeded left/right committed strikes':'Wind-up → release → recovery'));
  const m=mark(type);await live();
  if(type==='spitter'||type==='screecher'){
   for(const [view,cam] of [['front',[416,420]],['side',[400,405]],['combat',[409,407]]]){await page.evaluate(({cam})=>{const e=__anim.e;__cf.setCoverPose([cam[0],cam[1],e.z+2,400,420,e.z+1.2])},{cam});await page.waitForTimeout(2800);await page.screenshot({path:S.out+'/'+type+'-'+view+'.png'});}
  }else if(type==='boss'){await page.waitForTimeout(3000);await page.evaluate(()=>{__cf.player.pos.x=__anim.e.pos.x+3});await page.waitForTimeout(4200)}
  else if(type==='artillery'){await page.waitForTimeout(2500);await page.evaluate(()=>__cf.setCoverPose([410,391,17,408,420,13]));await page.waitForTimeout(8000)}
  else await page.waitForTimeout(type==='brute'?8000:type==='runner'||type==='tunneler'?3500:9000);
  await finish(m);
  S.rec('live_'+type,m.receipt,r=>{if(type==='runner'||type==='tunneler')assert.equal(r.detonations,1);else if(type==='brute')assert(r.arms.includes(1)&&r.arms.includes(-1));else assert(r.notes>=1)});
 }
 if(!only){await page.evaluate(()=>__review.squad());await label('SQUAD — smoothly turning from behind / raising weapon before real shots');let m=mark('squad-aim');await live();await page.waitForTimeout(6500);await finish(m);S.rec('squad_shots',m.receipt,r=>assert(r.squadShots>0));
 await page.evaluate(()=>__review.turret());await label('LAB TURRET — independent head turning / actual shots after alignment');m=mark('turret-aim');await page.waitForTimeout(6500);await finish(m);S.rec('turret_shots',m.receipt,r=>assert(r.shots>0));
 await page.evaluate(()=>__review.arrival());await label('SCREECHER — arrival with wing animation / loss of flight / fall and cleanup');m=mark('screecher-arrival-death');await live();await page.waitForTimeout(2500);await page.evaluate(()=>__anim.e.die());await page.waitForTimeout(1800);await finish(m);
 await page.evaluate(()=>__review.m3());await label('M3 FINAL TEN SECONDS — launches stop at elapsed 85 s; defence continues to 90 s');m=mark('m3-final-ten');await page.waitForFunction(()=>__review.timer.some(t=>t.t>=90&&t.state==='transfer'),undefined,{timeout:20000});await page.waitForTimeout(300);await finish(m);S.rec('final_ten',m.receipt,r=>{assert(r.launches.length>0);assert(r.launches.every(l=>l.t<85));assert(r.timer.some(t=>t.t>=90&&t.state==='transfer'))});
 }
 S.report.data.marks=marks;S.report.data.videoPath=await page.video().path();writeFileSync(S.out+'/marks.json',JSON.stringify(marks,null,2));
}catch(e){S.report.failure=e.stack;console.error(e)}finally{await S.close()}
