// CP4-E-R2-R Mission 4 finale polish evidence (Edge or `firefox`; `--baseline` runs the preserved R2 candidate for before/after).
// Covers: removed extraction nodes (scene + collision + visuals from several directions), spoiler-free pre-ambush text,
// the two squad exchanges (once / Continue / Retry / queueing), and visible Harvester spawn-site selection by approach.
// Fixture state is the same explicit test-only M4 REACH_LZ checkpoint as cp4er2-browser.mjs; nothing forces the encounter.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {openSession} from './helpers/cp4d-session.mjs';
const baseline=process.argv.includes('--baseline');
const R2='_playtest/m43/cp4/e-r2-r-20261112/r2-candidate-snapshot/chargefront.html';
const only=process.argv.find(a=>a.startsWith('--only='))?.slice(7),run=s=>!only||only.split(',').includes(s);
const expose=`window.__r2r={get scene(){return scene;},dlg:[],choose:typeof chooseAmbushSite==='undefined'?null:chooseAmbushSite,los:hasLOS,toast:()=>toastText};
if(typeof playM4Dialogue==='function'){const o=playM4Dialogue;playM4Dialogue=function(k,u){const r=o.apply(this,arguments);window.__r2r.dlg.push({key:k,started:r,t:Math.round(performance.now())});return r;};}`;
const T=await openSession({tag:'r2r-m4',expose,sourceHtml:baseline?readFileSync(R2,'utf8'):undefined}),{page,report}=T;
const info=()=>page.evaluate(()=>__cf.harvesterInfo());
const shot=async name=>{await page.locator('#cf-perf-diagnostics').evaluate(el=>el.style.display='none').catch(()=>{});await page.screenshot({path:resolve(T.out,name+'.png')});};
async function fixture({x=452,y=150,phase=25,main=1,downedFar=false,yaw}={}){
 await page.evaluate(({x,y,phase,main,downedFar,yaw})=>{
  const c=__cf;c.startMission('break_contact','mission_select');c.pause(true);c.setNoSpawn(true);c.setNoAggro(false);c.setInvulnerable(true);c.clearTestEnemies();c.suppressAbilityAutonomy(1e6);
  const s=c.createMission4Snapshot();s.extraction.phase=phase;s.extraction.mainIndex=main;s.hostiles=[];s.securityPortalSealed=true;s.securityPortalRecovery=false;
  s.player.position={x,y};s.squad.forEach((m,i)=>{m.position={x:x-3-i*2,y:y+5};m.downed=false;m.hp=Math.max(m.hp,40);});
  if(downedFar){s.squad[2].downed=true;s.squad[2].position={x:380,y:300};}
  c.applyMission4Snapshot(s);c.clearTestEnemies();c.campaignRun.encounter.spawnT=1e9;
  c.player.yaw=yaw??Math.atan2(80-y,450-x);c.player.lastMoveYaw=c.player.yaw;
 },{x,y,phase,main,downedFar,yaw});
}
const states=()=>page.evaluate(()=>{const c=__cf,p=c.player;return {phase:c.phaseName,pos:[+p.pos.x.toFixed(2),+p.pos.y.toFixed(2)],dist:+Math.hypot(p.pos.x-450,p.pos.y-80).toFixed(2),obj:c.objectiveText};});
const dlgState=()=>page.evaluate(()=>{const d=__cf.chapterDialogue;return d?{t:+d.t.toFixed(2),lines:d.lines.map(l=>l.speaker+': '+l.text),source:d.source||null}:null;});
const dlgLog=()=>page.evaluate(()=>(window.__r2r.dlg||[]).filter(e=>e.started).map(e=>e.key));
async function hold(key,ms){await page.keyboard.down(key);await page.waitForTimeout(ms);await page.keyboard.up(key);}
const SPOIL=/harvester|ambush|trigger|proximity|boss|hostile signature|approach the ship/i;
try{
 await T.boot();await T.startCampaign();
 // ───────── 1. Extraction nodes: scene, collision, visuals ─────────
 if(run('nodes')){
  await fixture({x:452,y:112,phase:26,main:2});
  const scene=await page.evaluate(()=>{
   let nodes=0,names=[],lzMeshes=0,spheres=0,rings=0,warnLamps=0;
   __r2r.scene.traverse(o=>{if(/^InfestationNode_/.test(o.name)){nodes++;names.push(o.name);}});
   const lz=__r2r.scene.getObjectByName('ExtractionLZ');lz.traverse(o=>{if(o.isMesh){lzMeshes++;if(o.geometry.type==='BoxGeometry'){const q=o.geometry.parameters,d=[q.width,q.height,q.depth].map(v=>+v.toFixed(2)).sort().join(',');if(d==='0.16,0.62,0.62')warnLamps++;}if(o.geometry.type==='SphereGeometry'&&Math.abs(o.geometry.parameters.radius-.68)<1e-6)spheres++;if(o.geometry.type==='TorusGeometry'&&Math.abs(o.geometry.parameters.radius-2.25)<1e-6)rings++;}});
   const ti=lz.getObjectByName('TransportInfestation'),inf=__cf.infestationInfo();
   const nodePos=[[428,101],[476,108],[427,60],[474,58]];
   return {nodes,names,lzMeshes,warnLamps,coreSpheres:spheres,nodeRings:rings,infestChildren:ti?ti.children.length:0,rootVisible:ti?ti.visible:null,
    solidAtOldNodes:nodePos.map(([x,y])=>__cf.insideSolid(x,y,2.4)),nodeInfo:inf.nodes.length,locked:inf.locked,
    pad:{visible:lz.children.some(o=>o.isMesh&&o.geometry.type==='RingGeometry'&&o.visible),},ship:__cf.spacecraftInfo(),cache:{present:!!__cf.campaignContent.extraction.cache.group,used:__cf.campaignContent.extraction.cache.used},extractionRoot:lz.visible};
  });
  T.rec('node-scene',scene,r=>{
   assert.equal(r.nodes,0,'No InfestationNode_* group remains');assert.equal(r.warnLamps,0,'The four red-lamp warning posts are removed');assert.equal(r.coreSpheres,0,'No node core remains');assert.equal(r.nodeRings,0,'No node ring remains');
   assert.equal(r.nodeInfo,0);assert(r.locked,'The spore lock still blocks the ship');assert(r.rootVisible,'Spore dressing visible while sealed');assert(r.ship.hullSolid,'Hull kept');
   assert(r.solidAtOldNodes.every(v=>!v),'No invisible collision at the old node footprints: '+JSON.stringify(r.solidAtOldNodes));
  });
  await page.evaluate(()=>__cf.setHud(false));
  // Several directions around the LZ, aimed at the old node centres and across the pad.
  const views=[['north-of-pad',[452,118],[450,80]],['south-of-pad',[450,40],[450,80]],['west-of-pad',[404,80],[450,80]],['beacon-side',[490,112],[450,80]],
   ['nw-node-site',[414,114],[428,101]],['ne-node-site',[492,122],[476,108]],['sw-node-site',[412,48],[427,60]],['se-node-site',[488,46],[474,58]],['overhead-ish',[450,128],[450,70]]];
  const viewRows=[];
  for(const [name,[x,y],[tx,ty]] of views){
   await page.evaluate(([x,y,tx,ty])=>{const c=__cf;c.pause(true);c.player.pos.set(x,y);c.player.yaw=Math.atan2(ty-y,tx-x);c.player.pitch=-.12;c.pause(false);},[x,y,tx,ty]);
   await page.waitForTimeout(250);await page.evaluate(()=>__cf.pause(true));await page.waitForTimeout(200);await shot('view-'+name);viewRows.push(name);
  }
  await page.evaluate(()=>{__cf.setHud(true);});
  T.rec('node-views',{viewRows},r=>assert.equal(r.viewRows.length,views.length));
 }
 // ───────── 2. Pre-ambush text ─────────
 if(!baseline&&run('text')){
  const defs=await page.evaluate(()=>{const m=__cf.mission;return {description:m.description,mainObjectives:m.mainObjectives,briefingHooks:m.briefingHooks};});
  const texts=[];
  for(const [ph,main,x,y] of [[24,1,452,200],[25,1,452,150],[26,2,452,112]]){
   await fixture({x,y,phase:ph,main});await page.evaluate(()=>__cf.pause(false));await page.waitForTimeout(200);
   texts.push(await page.evaluate(()=>({phase:__cf.phaseName,objective:__cf.objectiveText,hud:__cf.objectiveHUDInfo().filter(r=>!r.completed).map(r=>r.text),prompt:__cf.interactionPrompt,toast:__r2r.toast()})));
  }
  T.rec('pre-ambush-text',{defs,texts},r=>{
   const flat=[r.defs.description,...r.defs.mainObjectives,...r.defs.briefingHooks,...r.texts.flatMap(t=>[t.objective,t.prompt,t.toast,...(t.hud||[])])].filter(Boolean);
   for(const t of flat)assert(!SPOIL.test(t),'Spoiler in pre-ambush text: '+t);
   assert(r.texts.some(t=>t.objective==='Return to the transport'),'REACH_LZ objective');
   assert(r.texts.some(t=>t.objective==='Investigate the blocked transport'),'CALL_EXTRACTION objective');
  });
 }
 // ───────── 3. Dialogue: native approach, once, readable, no overlap ─────────
 if(!baseline&&run('dialogue')){
  await fixture({x:452,y:150,phase:25,main:1});await page.evaluate(()=>{__cf.pause(false);window.__r2r.dlg.length=0;});
  const trace=[];await page.keyboard.down('w');let armed=null;
  for(let i=0;i<200&&!armed;i++){await page.waitForTimeout(80);const s=await states();if(s.phase==='M4_CALL_EXTRACTION')armed=s;}
  await page.waitForTimeout(250);await page.keyboard.up('w');
  const atArm=await states(),dA=await dlgState(),logA=await dlgLog();await page.waitForTimeout(700);await shot('dialogue-A-blockade-1');
  const dist34=await states();
  await page.waitForTimeout(3000);await shot('dialogue-A-blockade-2');
  await page.waitForTimeout(3000);const afterA=await dlgState();
  // Leave and re-enter the 38 m ring: never replays.
  await hold('s',2500);await hold('w',2500);
  const logReenter=await dlgLog(),info0=await info();
  T.rec('dialogue-blockade',{armed,atArm,dA,logA,dist34,afterA,logReenter,state:info0.state,obj:atArm.obj},r=>{
   assert(r.armed&&r.armed.dist<=38.6&&r.armed.dist>=30,'Armed around the 38 m approach point: '+JSON.stringify(r.armed));
   assert.deepEqual(r.dA&&r.dA.lines,['ROOK: What happened to our transport?',"VEX: Those spores weren't here before..."]);
   assert.deepEqual(r.logA,['blockade']);assert.equal(r.afterA,null,'Exchange completed and cleared');assert.deepEqual(r.logReenter,['blockade'],'Never replays on re-entry');
   assert.equal(r.state,'idle','Dialogue A is not the trigger');assert(!SPOIL.test(r.obj));
  });
  // Walk the rest: the ambush starts, exchange B follows the eruption.
  await page.keyboard.down('w');let hit=null;
  for(let i=0;i<120&&!hit;i++){await page.waitForTimeout(80);const h=await info();if(h.state!=='idle')hit=h;}
  await page.keyboard.up('w');
  const bDelay=await dlgState();await page.waitForTimeout(300);const bEarly=await dlgState();await shot('dialogue-B-ambush-0-eruption');
  await page.waitForTimeout(1300);const b1=await dlgState();await shot('dialogue-B-ambush-1-kade');
  await page.waitForTimeout(2700);const b2=await dlgState();await shot('dialogue-B-ambush-2-rook');
  await page.waitForTimeout(3500);const bEnd=await dlgState();const h2=await info();
  await hold('s',2000);await hold('w',2000);
  T.rec('dialogue-ambush',{hit:hit&&{state:hit.state,live:hit.live},bDelay,bEarly,b1,b2,bEnd,log:await dlgLog(),objective:h2.objective,roars:h2.roars,live:h2.live},r=>{
   assert(r.hit&&r.hit.live.boss===1&&r.hit.live.total===4,'Ambush spawned before/with the exchange');
   assert.deepEqual(r.bDelay.lines,["KADE: Contacts! It's an ambush!",'ROOK: Weapons free! Protect the commander!']);assert(r.bDelay.t<0.5,'Starts with the eruption, after a short beat: '+r.bDelay.t);
   assert(r.b1&&r.b1.t>=0&&r.b1.t<2.7,'Line 1 (KADE) on screen');assert(r.b2&&r.b2.t>=2.7&&r.b2.t<5.4,'Line 2 (ROOK) on screen');assert.equal(r.bEnd,null,'Exchange ends');
   assert.deepEqual(r.log,['blockade','ambush'],'Each exchange exactly once, including after dithering');
   assert(/Harvester/.test(r.objective),'The Harvester is identified after the ambush');assert.equal(r.roars.length,1,'Boss roar preserved, exactly once');
  });
 }
 // ───────── 4. Dialogue: interruption, queueing, Continue, Retry ─────────
 if(!baseline&&run('dialogue-state')){
  // (a) Sprint-through: the ambush interrupts a still-running blockade exchange cleanly (one box, no overlap, both latched).
  await fixture({x:452,y:112,phase:26,main:2});await page.evaluate(()=>{__cf.pause(false);window.__r2r.dlg.length=0;});
  await page.waitForTimeout(700);const interA=await dlgState();await page.evaluate(()=>__cf.player.pos.set(451,91));
  await page.waitForFunction(()=>__cf.harvesterInfo().state==='active',undefined,{timeout:10000});
  const inter=await page.evaluate(()=>({d:__cf.chapterDialogue&&__cf.chapterDialogue.lines.map(l=>l.speaker),log:window.__r2r.dlg.filter(e=>e.started).map(e=>e.key),ws:{b:!!__cf.campaignRun.worldState.m4BlockadeDialogue,a:!!__cf.campaignRun.worldState.m4AmbushDialogue}}));
  T.rec('dialogue-interrupt',{...inter,interA},r=>{assert.deepEqual(r.interA.lines,['ROOK: What happened to our transport?',"VEX: Those spores weren't here before..."]);assert.deepEqual(r.d,['KADE','ROOK'],'Only the ambush lines are shown');assert.deepEqual(r.log.sort(),['ambush','blockade']);assert(r.ws.a&&r.ws.b);});
  // (c) Save/Continue.
  const snap=()=>page.evaluate(()=>JSON.parse(JSON.stringify(__cf.createMission4Snapshot())));
  const reapply=s=>page.evaluate(s=>{__cf.applyMission4Snapshot(s);__cf.pause(true);return {h:__cf.harvesterInfo(),ws:{b:!!__cf.campaignRun.worldState.m4BlockadeDialogue,a:!!__cf.campaignRun.worldState.m4AmbushDialogue},d:__cf.chapterDialogue&&__cf.chapterDialogue.lines.length};},s);
  await fixture({x:452,y:112,phase:26,main:2});
  await page.evaluate(()=>{__cf.pause(false);window.__r2r.dlg.length=0;});await page.waitForTimeout(400);
  const savedBeforeA=await snap();
  T.rec('dialogue-saved-before',{dlg:savedBeforeA.extraction.harvester},r=>assert.deepEqual(r.dlg,{state:'idle',dialogue:{blockade:true,ambush:false}}));   // the fixture sits inside 38 m, so A already played
  // A fresh checkpoint before the player has heard A (legacy / far): replays exactly once at 38 m.
  const legacy=JSON.parse(JSON.stringify(savedBeforeA));delete legacy.extraction.harvester.dialogue;
  await fixture({x:452,y:150,phase:26,main:2});
  const lr=await reapply(legacy);
  await page.evaluate(()=>{__cf.pause(false);window.__r2r.dlg.length=0;});await page.keyboard.down('w');
  for(let i=0;i<120;i++){await page.waitForTimeout(60);if((await dlgLog()).length)break;}await page.keyboard.up('w');
  const legacyPlay=await dlgLog();
  T.rec('dialogue-legacy-checkpoint',{lr:{ws:lr.ws},legacyPlay},r=>{assert.deepEqual(r.lr.ws,{b:false,a:false},'Missing flags in an idle legacy checkpoint = not heard yet');assert.deepEqual(r.legacyPlay,['blockade']);});
  // Mid-fight snapshot: restore is silent and latched.
  await fixture({x:452,y:112,phase:26,main:2});await page.evaluate(()=>{__cf.pause(false);__cf.player.pos.set(451,91);});
  await page.waitForFunction(()=>__cf.harvesterInfo().state==='active',undefined,{timeout:10000});
  const fight=await snap();await page.evaluate(()=>{window.__r2r.dlg.length=0;});
  const r1=await reapply(fight);await page.evaluate(()=>__cf.pause(false));await page.waitForTimeout(500);const r1log=await dlgLog();
  const r2=await reapply(fight);
  T.rec('dialogue-continue-fight',{fight:fight.extraction.harvester,r1:r1.ws,r2:r2.ws,r1log},r=>{assert.deepEqual(r.fight,{state:'active',dialogue:{blockade:true,ambush:true}});assert.deepEqual(r.r1,{b:true,a:true});assert.deepEqual(r.r1log,[],'Continue never replays either exchange');});
  // Legacy active/defeated saves with no dialogue block are treated as already heard.
  const oldFight=JSON.parse(JSON.stringify(fight));delete oldFight.extraction.harvester.dialogue;const ro=await reapply(oldFight);
  T.rec('dialogue-legacy-active',ro.ws,r=>assert.deepEqual(r,{b:true,a:true}));
  // Retry (the product's death Retry is a fresh start): both exchanges are available again.
  await fixture({x:451,y:92,phase:26,main:2});await page.evaluate(()=>{__cf.pause(false);window.__r2r.dlg.length=0;});
  await page.waitForFunction(()=>__cf.harvesterInfo().state==='active',undefined,{timeout:10000});
  await page.evaluate(()=>{__cf.pause(true);__cf.setInvulnerable(false);__cf.player.shield=0;__cf.damagePlayer(10000);});
  await page.locator('#btn-result-retry').click();
  await page.waitForFunction(()=>window.__cf?.renderer&&!__cf.player.dead&&document.querySelector('#start-screen').classList.contains('hidden'),undefined,{timeout:120000});
  const afterRetry=await page.evaluate(()=>({ws:{b:!!__cf.campaignRun.worldState.m4BlockadeDialogue,a:!!__cf.campaignRun.worldState.m4AmbushDialogue},state:__cf.harvesterInfo().state}));
  await fixture({x:452,y:150,phase:25,main:1});await page.evaluate(()=>{__cf.pause(false);window.__r2r.dlg.length=0;});await page.keyboard.down('w');
  for(let i=0;i<400;i++){await page.waitForTimeout(60);if((await info()).state==='active')break;}await page.keyboard.up('w');
  const replay=await dlgLog();
  T.rec('dialogue-retry',{afterRetry,replay},r=>{assert.deepEqual(r.afterRetry,{ws:{b:false,a:false},state:'idle'});assert.deepEqual(r.replay,['blockade','ambush']);});
 }
 // ───────── 5. Harvester spawn-site visibility by approach ─────────
 if(!baseline&&run('visibility')){
  await fixture({x:452,y:112,phase:26,main:2});
  const sweep=await page.evaluate(()=>{const c=__cf,rows=[];
   const test=(label,x,y,yaw)=>{c.player.pos.set(x,y);c.player.yaw=yaw;c.squad.forEach((m,i)=>m.pos.set(x-3-i*2,y+5));
    const s=c.previewHarvesterSite();if(!s){rows.push({label,x,y,site:null});return;}
    const dx=s.x-x,dy=s.y-y,off=Math.abs(Math.atan2(Math.sin(Math.atan2(dy,dx)-yaw),Math.cos(Math.atan2(dy,dx)-yaw)))*180/Math.PI;
    rows.push({label,x:+x.toFixed(1),y:+y.toFixed(1),site:{x:+s.x.toFixed(1),y:+s.y.toFixed(1),view:s.view,authored:s.authored,dist:+s.dist.toFixed(1),offAxisDeg:+off.toFixed(1),losClear:s.losClear,
     inSolid:c.insideSolid(s.x,s.y,3.4),hull:s.x>450-6.5-3.4&&s.x<450+8.5+3.4&&s.y>74-2.25-3.4&&s.y<74+2.25+3.4,
     squadMin:+Math.min(...c.squad.map(m=>Math.hypot(s.x-m.pos.x,s.y-m.pos.y))).toFixed(1)}});};
   for(let k=0;k<12;k++){const a=k*Math.PI/6,x=450+Math.cos(a)*15,y=80+Math.sin(a)*15;if(c.insideSolid(x,y,.6))continue;test('ring15@'+k*30,x,y,Math.atan2(80-y,450-x));}
   test('north',450,95,-Math.PI/2);test('south',450,65,Math.PI/2);test('west',435,80,0);test('beacon-side',462,92,Math.atan2(80-92,450-462));test('beacon-ne',465,95,Math.atan2(80-95,450-465));
   test('north-far',450,118,-Math.PI/2);test('west-far',410,80,0);
   // Looking away from the ship: still a safe, line-of-sight site (never a hidden one when a visible one exists).
   test('north-looking-away',450,95,Math.PI/2);
   return rows;});
  T.rec('visibility-sweep',{rows:sweep},r=>{
   assert(r.rows.length>=18);
   for(const row of r.rows){assert(row.site,'A site exists for '+row.label);const s=row.site;assert(!s.inSolid&&!s.hull,'legal site '+row.label);assert(s.dist>=15.3,'party/player separation '+row.label+' '+s.dist);assert(s.squadMin>=15.3-.01,'squad separation '+row.label);
    if(row.label!=='north-looking-away')assert(s.losClear&&s.offAxisDeg<=55&&(s.view==='visible'||(s.view==='partial'&&row.y<76)),'Unobstructed and inside the field of view (hull-limited south approach may be partial): '+JSON.stringify(row));
    else assert(s.losClear,'Hidden-site avoidance when looking away: '+JSON.stringify(row));}
   const n=r.rows.find(x=>x.label==='north');assert(n.site.y<=100,'North approach: boss is not behind the hull '+JSON.stringify(n));
  });
  // Native approaches from four bearings: real trigger, real spawn.
  const natives=[];
  for(const [label,x,y] of [['north',452,150],['south',450,20],['west',385,80],['beacon-side',500,130]]){
   await fixture({x,y,phase:25,main:1,downedFar:false});await page.evaluate(()=>__cf.pause(false));
   await page.keyboard.down('w');let hit=null,last=null;
   for(let i=0;i<500&&!hit;i++){await page.waitForTimeout(60);const h=await info();last=await states();if(h.state!=='idle')hit=h;}
   await page.keyboard.up('w');await page.waitForTimeout(900);await page.evaluate(()=>__cf.pause(true));
   const row=await page.evaluate(()=>{const c=__cf,h=c.harvesterInfo(),b=h.boss,v=h.sites.viewer,st=h.sites.boss;   // viewer = the player's position and yaw at the moment of the trigger
    const bearing=Math.atan2(st.y-v.y,st.x-v.x),off=Math.abs(Math.atan2(Math.sin(bearing-v.yaw),Math.cos(bearing-v.yaw)))*180/Math.PI;
    return {boss:{x:+b.x.toFixed(1),y:+b.y.toFixed(1)},site:st,los:window.__r2r.los(v.x,v.y,st.x,st.y,1),offAxisDeg:+off.toFixed(1),distance:+Math.hypot(st.x-v.x,st.y-v.y).toFixed(1),live:h.live,
     squadMin:+Math.min(...c.squad.map(m=>Math.hypot(st.x-m.pos.x,st.y-m.pos.y))).toFixed(1),inSolid:c.insideSolid(st.x,st.y,3.4)};});
   await shot('boss-visible-'+label);natives.push({label,trigger:last,...row});
  }
  T.rec('visibility-native',{natives},r=>{for(const n of r.natives){assert.deepEqual(n.live,{boss:1,brute:2,shielded:1,total:4},n.label);assert(n.los&&(n.site.view==='visible'||n.label==='south'),n.label+' '+JSON.stringify(n.site));
   assert(n.offAxisDeg<=55,n.label+' inside view '+n.offAxisDeg);assert(n.squadMin>=15.3-.01&&!n.inSolid,n.label);assert(n.distance<=62);}});
  // Safe fallback: when no site is visible/valid the old deterministic behaviour still returns a legal site (or null, never an exception).
  const fb=await page.evaluate(()=>{const c=__cf;c.player.pos.set(450,95);c.player.yaw=-Math.PI/2;
   const taken=[];for(let a=0;a<360;a+=3)for(const r of [22,24,26,28,30,32,34,36,40])taken.push({x:450+Math.cos(a*Math.PI/180)*r,y:80+Math.sin(a*Math.PI/180)*r,r:.1});
   const none=__r2r.choose([[450,46]],3.4,taken,true);const some=__r2r.choose([[450,46],[424,58]],3.4,[],false);return {allTaken:none,legacyOrder:some};});
  T.rec('visibility-fallback',fb,r=>{assert(r.allTaken===null||r.allTaken.view==='fallback');assert.equal(r.legacyOrder.view,'fallback');assert.equal(r.legacyOrder.authored,true);});
 }
 // ───────── 6. After-defeat state ─────────
 if(!baseline&&run('defeat')){
  await fixture({x:452,y:112,phase:26,main:2});await page.evaluate(()=>{__cf.pause(false);__cf.player.pos.set(451,91);});
  await page.waitForFunction(()=>__cf.harvesterInfo().state==='active',undefined,{timeout:10000});
  await page.evaluate(()=>{const b=__cf.enemies.find(e=>e.type==='boss'&&!e.dead);b.takeDamage(1e6);});await page.waitForTimeout(500);
  const d=await info(),inf=await page.evaluate(()=>({i:__cf.infestationInfo(),ship:__cf.spacecraftInfo()}));await page.evaluate(()=>__cf.setHud(false));await shot('after-defeat-lz');
  const end=await page.evaluate(()=>{const c=__cf;c.boardExtraction();const dep=c.phaseName;const fin=c.completeExtractionDeparture();return {dep,fin,phase:c.phaseName};});
  T.rec('defeat-and-ending',{d,inf,end},r=>{assert.equal(r.d.state,'defeated');assert.equal(r.d.phase,'M4_BOARD');assert(r.d.extractionAllowed);assert(!r.inf.i.locked,'Spore lock visuals cleared');assert.equal(r.inf.i.nodes.length,0);
   assert.equal(r.end.dep,'M4_DEPART');assert.equal(r.end.phase,'DONE');});
 }
}catch(e){console.log('FAIL',e.stack);report.failure=e.message;}
finally{await T.close();}
