// Full 90-second defence, actual actors/collision/doors/projectiles/turrets. Paused engine,
// fixed 60 Hz product updates; seeded RNG and existing squad simulation clock adapter.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {openSession} from './helpers/cp4d-session.mjs';
const r4=process.argv.includes('--r4');
const S=await openSession({tag:'fr5-defence',sourceHtml:r4?readFileSync('_playtest/m43/cp4/fr5-20261114/baseline/chargefront.html','utf8'):undefined,
 expose:`window.__r5={get enemies(){return enemies},get squad(){return squadMembers},get enemyShots(){return enemyShots},get bays(){return droneBayRuntime},get run(){return campaignRun},
 doors:updateFacilityDoors,final:updateFinalCampaignEncounter,bay:updateDroneBays,lab:updateLabSystems,shots:updateShots,
 fx:dt=>{updateImpacts(dt);updateSparks(dt);updateElectricArcs(dt);updateAbilityFx(dt)},
 get sectors(){return relayDefense.info()},get solids(){return SOLIDS},
 reset:()=>{for(const s of [...enemyShots])s.removeSelf();resetDroneBays();resetEncounterDirector()},director:updateEncounterDirector,
 get phase(){return phase}};
 window.__r5.aim=e=>{camera.position.set(player.pos.x,player.pos.y,player.zPos+player.eye);const dx=e.pos.x-player.pos.x,dy=e.pos.y-player.pos.y;player.yaw=Math.atan2(dy,dx);player.pitch=Math.atan2(e.z+.8-camera.position.z,Math.hypot(dx,dy));player.grounded=true;};
 window.__r5.ammo=()=>({mag:player.weapon.mag,reserve:playerCombat.cartridges});
 window.__r5.capture=()=>{scene.add(new THREE.HemisphereLight(0xc6dcff,0x554c60,1.6));
  for(const [color,points] of [[0x55ddff,[[347.2,696.4],[357,701],[357,708],[357,733],[357,739]]],[0xffbb44,[[374.7,710.2],[363,733],[363,739]]]]){
   const geo=new THREE.BufferGeometry().setFromPoints(points.map(p=>new THREE.Vector3(p[0],p[1],.65)));scene.add(new THREE.Line(geo,new THREE.LineBasicMaterial({color,depthTest:false})));}
 };
 window.__time=0;window.__projectiles=[];window.__hits=[];const shot0=spawnEnemyShot,hit0=explodeEnemyShot;
 spawnEnemyShot=function(...a){const s=shot0(...a);if(a[4]?.kind==='droneLaser')__projectiles.push({t:__time,target:s.target,damage:s.dmg});return s};
 explodeEnemyShot=function(s,t){if(t&&s.style.kind==='droneLaser'){const hp=t.hp,shield=t.shield;hit0(s,t);__hits.push({t:__time,raw:s.dmg,hp:Math.max(0,hp-t.hp),shield:Math.max(0,(shield||0)-(t.shield||0)),turret:!!t.maxHp&&!t.def&&t!==player});}else hit0(s,t)};`});
try{
 await S.boot();await S.startCampaign();await S.installSim();
 await S.page.evaluate(()=>{const c=__cf;c.startMission('sample_zero','mission_select');c.skipIntro();c.setInvulnerable(true);c.setNoSpawn(true);c.setNoAggro(true);c.pause(false)});
 await S.page.waitForTimeout(4500);
 await S.page.evaluate(()=>{const c=__cf;c.clearTestEnemies();c.setPhase(21);c.move(373-c.player.pos.x,718-c.player.pos.y);c.interact(2);c.move(364-c.player.pos.x,774-c.player.pos.y);c.squad.forEach((m,i)=>m.pos.set(350+i*10,762))});
 await S.page.evaluate(()=>__cf.waitCombatPreparation());await S.page.evaluate(()=>__cf.interact(2));await S.page.waitForTimeout(600);
 const geometry=await S.page.evaluate(()=>{
  __cf.pause(true);const x=__r5,slots=x.bays.slots.filter(s=>s.system==='m3');
  const bounds=__cf.droneBayConfig().layout.m3.areas.map(a=>({id:a.id,x0:a.columns[0]-1.25,x1:a.columns.at(-1)+1.25,y0:a.wall,y1:a.wall+1.6}));
  const overlaps=bounds.map(b=>({id:b.id,other:x.solids.filter(s=>!s.disabled&&!s.overhead&&s.topY>.5&&s.x0<b.x1&&s.x1>b.x0&&s.y0<b.y1&&s.y1>b.y0&&!(s.x0===b.x0&&s.x1===b.x1&&s.y0===b.y0&&s.y1===b.y1)).map(s=>({...s}))}));
  const launch=slots.map(s=>({id:s.id,home:s.home.toArray(),out:s.out.toArray(),blocked:[]}));
  // Check the complete launch centreline with a conservative 0.6 m body clearance.
  for(let k=0;k<slots.length;k++){const s=slots[k],out=s.out.clone();out.z=__cf.terrainHeight(out.x,out.y)+3.2;for(let i=0;i<=50;i++){const f=i/50,p=i<18?s.home.clone().lerp(s.front,f/(18/50)):s.front.clone().lerp(out,(f-18/50)/(1-18/50));
   if(x.solids.some(q=>!q.disabled&&!q.overhead&&q.topY>p.z-.3&&q.bottomY<p.z+.3&&p.x>q.x0-.6&&p.x<q.x1+.6&&p.y>q.y0-.6&&p.y<q.y1+.6&&!bounds.some(b=>q.x0===b.x0&&q.x1===b.x1&&q.y0===b.y0&&s.id.includes(b.id+'-'))))launch[k].blocked.push(p.toArray());}}
  return {bounds,overlaps,launch,centralLane:__cf.enemyWalkClearForTest({x:360,y:705},{x:360,y:730})};
 });
 S.rec('geometry',geometry,r=>{if(r4)return;assert.equal(r.launch.length,12);assert(r.centralLane);for(const b of r.bounds)assert(b.y1<734.3);for(const a of r.overlaps)assert.equal(a.other.length,0,JSON.stringify(a));for(const s of r.launch){assert(s.home[1]<735&&s.out[1]<735);assert.equal(s.blocked.length,0,s.id)}});
 const results=[];
 for(const defending of process.argv.includes('--captures')?[]:[true,false,'player']){
  const row=await S.page.evaluate(({defending})=>{
   const c=__cf,x=__r5,dt=1/60;c.pause(true);c.clearTestEnemies();x.reset();c.setNoSpawn(false);c.setNoAggro(false);
   // Fresh identical restored supports and supplies for each seeded fixture.
   x.run.optional.security_turret=false;x.run.worldState.labTurretHp=[120,120];c.restoreLabTurret();
   x.run.encounter={active:true,state:'defence',t:0,stage:-1,spawnT:.4,duration:90,transferT:0};
   c.player.pos.set(defending?364:338,defending?774:790);c.player.zPos=c.terrainHeight(c.player.pos.x,c.player.pos.y);
   x.squad.forEach((m,i)=>{m.pos.set(defending?350+i*10:336+i*2,defending?762:792);m.hp=m.maxHp;m.shield=m.maxShield;m.downed=false;m.mag=m.magSize;m.reserve=2;m.squadNav=null;m.target=null;m.engageTarget=null;m.fireT=.4;m.reactionT=0;m.suppressAutonomyT=1e6;});
   c.commandSquad(defending?'assist':'hold');if(!defending)x.squad.forEach(m=>m.holdPos.set(m.pos.x,m.pos.y));
   __sim.begin(4317);__projectiles.length=0;__hits.length=0;const records=new Map(),samples=[];let peak=0,maxLaunching=0,minPair=100,doorCrossings=0,invalidCrossings=0;
   const ammoBefore=x.ammo();let playerRounds=0;
   for(let f=0;f<5402;f++){
    __time=f*dt;__sim.t+=dt;__sim.f++;x.doors(dt);x.director(dt);x.final(dt);x.bay(dt);x.lab(dt);
    for(const e of [...x.enemies]){
     if(e.encounterSource==='m3_stabilization'&&!records.has(e))records.set(e,{group:e.pos.x<360?'west':'east',born:__time,origin:[e.pos.x,e.pos.y,e.z],route:[],focused:false,crossed:false});
     const y0=e.pos.y;e.update();const r=records.get(e);
     if(r&&!e.dead&&!e.dying){if(!e.bayLaunch&&r.launchEnd==null)r.launchEnd=__time;
      if(e.focus===c.campaignContent.lab.turret||e.focus===c.campaignContent.lab.turret2){r.focused=true;r.focusAt??=__time;}
      if(y0<735&&e.pos.y>=735){doorCrossings++;if(e.pos.x<353||e.pos.x>367)invalidCrossings++;r.crossed=true;}
      if(f%60===0)r.route.push([+e.pos.x.toFixed(2),+e.pos.y.toFixed(2)]);
     }
    }
    if(defending==='player'){
     c.advanceWeapon(dt);
     if(f%9===0){const target=x.enemies.filter(e=>!e.dead&&!e.dying&&!e.bayLaunch&&c.enemySightForTest({type:'drone',pos:c.player.pos,z:c.player.zPos+1.3},e)).sort((a,b)=>a.pos.distance(c.player.pos)-b.pos.distance(c.player.pos))[0];
      if(target){x.aim(target);const before=c.player.weapon.mag;c.fire();if(c.player.weapon.mag<before)playerRounds++;}}
    }
    for(const m of x.squad)m.update();x.shots(dt);for(const s of [...x.enemyShots])s.update(dt);x.fx(dt);
    const live=x.enemies.filter(e=>!e.dead&&!e.dying&&e.encounterSource==='m3_stabilization'),launching=live.filter(e=>e.bayLaunch).length;peak=Math.max(peak,live.length);maxLaunching=Math.max(maxLaunching,launching);
    if(f%60===0){samples.push({t:+x.run.encounter.t.toFixed(2),stage:x.run.encounter.stage,live:live.length,launching,turrets:c.labTurretStates().map(t=>t.hp),sectors:x.sectors,squad:x.squad.map(m=>({p:[m.pos.x,m.pos.y],hp:m.hp,shield:m.shield,mag:m.mag,down:m.downed}))});
     for(let i=0;i<3;i++)for(let j=i+1;j<3;j++)minPair=Math.min(minPair,x.squad[i].pos.distance(x.squad[j].pos));}
   }
   const stages=[0,1,2].map(stage=>({stage,peak:Math.max(...samples.filter(s=>s.stage===stage).map(s=>s.live)),shots:__projectiles.filter(s=>Math.floor(s.t/30)===stage).length,hits:__hits.filter(s=>Math.floor(s.t/30)===stage).length}));
   const groups=['west','east'].map(group=>{const rs=[...records.values()].filter(r=>r.group===group);return {group,n:rs.length,focused:rs.filter(r=>r.focused).length,crossed:rs.filter(r=>r.crossed).length}});
   const result={defending,time:x.run.encounter.t,state:x.run.encounter.state,peak,maxLaunching,stages,groups,doorCrossings,invalidCrossings,minPair,playerRounds,ammoBefore,ammoAfter:x.ammo(),projectiles:__projectiles.length,rawDamage:__projectiles.length*12,hits:__hits.length,effectiveHp:__hits.reduce((a,b)=>a+b.hp,0),shieldDamage:__hits.reduce((a,b)=>a+b.shield,0),turrets:c.labTurretStates(),samples,routes:[...records.values()]};
   c.setNoSpawn(true);c.setNoAggro(true);__sim.end();return result;
  },{defending});results.push(row);
  S.rec(defending==='player'?'commander_90s':defending?'supported_90s':'unattended_90s',row,r=>{assert(r.time>89.9);assert.equal(r.state,'transfer');assert(r.stages.every(s=>s.peak>=2));assert(r.maxLaunching>=2);if(defending!=='player')assert(r.projectiles>0);if(!r4){assert(r.peak<=6);assert(r.groups.every(g=>g.n>=2&&g.focused>0));assert.equal(r.invalidCrossings,0);assert(r.routes.every(e=>e.origin[1]<735));if(defending==='player'){assert(r.playerRounds>0);assert(!r.samples.some(s=>s.squad.some(m=>m.down)));}}});
 }
 writeFileSync(S.out+'/defence.json',JSON.stringify({r4,geometry,results},null,2));
 // Readable inside-room camera views, with DOM annotations over the real rendered geometry.
 await S.page.addStyleTag({content:'#cf-perf-diagnostics{display:none!important}'});
 await S.page.evaluate(()=>__r5.capture());
 await S.page.evaluate(()=>{__cf.setHud(false);__cf.hideViewmodel(true);__cf.clearTestEnemies();__cf.setFacilityReferenceLightState(true);const d=document.createElement('div');d.id='r5-caption';d.style='position:fixed;left:24px;top:24px;padding:12px 18px;background:#07121fe8;color:white;font:18px sans-serif;z-index:99999;white-space:pre-line';document.body.append(d)});
 for(const [name,pose,caption] of [
  ['west-bay',[358,701,5.8,347,692,2.3],'WEST BAY — 6 cradles, decon approach\nResearch opening (357, 704) → security doorway (357, 735)'],
  ['east-bay',[363,717,5.8,375,706,2.3],'EAST BAY — 6 cradles, research entrance\nLaunch north → right security-door approach (363, 735)'],
  ['approach-door',[360,713,6.5,360,744,2.8],'CYAN: west bay route / AMBER: east bay route\nExisting SECURITY DOOR → DNA containment (inspection fill lighting)'],
 ]){await S.page.evaluate(({pose,caption,name})=>{if(name==='approach-door'){__cf.player.pos.set(360,733);__r5.doors(2);}__cf.setCoverPose(pose);document.getElementById('r5-caption').textContent=caption},{pose,caption,name});await S.page.waitForTimeout(400);await S.page.screenshot({path:S.out+'/'+name+'.png'});}
}catch(e){S.report.failure=e.stack;console.error(e)}finally{await S.close()}
