// CP4-B-R: immutable accepted/CP4-B snapshots, native command reproduction and
// matched headed profiling. All isolation switches exist only in the served test copy.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs';
import {resolve,sep} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createServer} from 'node:http';
import {createHash} from 'node:crypto';
const arg=(k,d)=>process.argv.find(a=>a.startsWith('--'+k+'='))?.slice(k.length+3)??d;
const browserName=arg('browser','edge'),version=arg('version','candidate'),action=arg('action','hold'),mission=arg('mission','sample_zero'),seconds=+arg('seconds','5');
const evidence='_playtest/m43/cp4/b-r-20261108',out=resolve(arg('out',evidence+'/'+browserName+'-'+version+'-'+action+'-'+mission));
assert(!existsSync(out),'Fresh output directory required');mkdirSync(out,{recursive:true});
const source=version==='accepted'?evidence+'/accepted.html':version==='cp4b'?evidence+'/cp4b-chargefront.html':'chargefront.html';
const navPath=version==='cp4b'?evidence+'/cp4b-src-squad-navigation.js':'src/squad-navigation.js';
const raw=readFileSync(source,'utf8'),nav=version==='accepted'?null:readFileSync(navPath,'utf8'),sha=s=>createHash('sha256').update(s).digest('hex');
const facilityRaw=readFileSync('src/world/facility.js','utf8');
const facilityProbe=facilityRaw.replace('sectionSummary() {','auditSectionObjects() { return [...sections.values()].flatMap(section=>section.objects); },\n            sectionSummary() {');
const injection=`(()=>{
 const audit={options:{freeze:false,fixedNav:false,no3d:false,noShadows:false,freezeDoors:false},ops:{},frames:[],trace:[],on:false,last:0,render:null};
 const wrap=(name,fn)=>function(...args){if(!audit.on)return fn.apply(this,args);const t=performance.now();try{return fn.apply(this,args)}finally{const v=audit.ops[name]||(audit.ops[name]={calls:0,ms:0,max:0});const ms=performance.now()-t;v.calls++;v.ms+=ms;v.max=Math.max(v.max,ms)}};
 solidQueryBounds=wrap('collisionQuery',solidQueryBounds);hasLOS=wrap('LOS',hasLOS);solidBlocksSegment=wrap('muzzleSolidQuery',solidBlocksSegment);
 updateBudgetLights=wrap('lights',updateBudgetLights);updateEnvironmentFx=wrap('environmentFx',updateEnvironmentFx);
 const doors=updateFacilityDoors;updateFacilityDoors=wrap('doors',function(...a){if(!audit.options.freezeDoors)return doors(...a)});
 const fx=facilityWorld.updateFx;facilityWorld.updateFx=wrap('facilityFx',fx);
 gameUpdate=wrap('gameUpdate',gameUpdate);gameUpdatePost=wrap('gameUpdatePost',gameUpdatePost);drawHUD=wrap('HUD',drawHUD);
 const turn=SquadMember.prototype.turnTo;SquadMember.prototype.turnTo=function(angle){if(audit.activeMove?.member===this)audit.activeMove.commands.push(angle);return turn.call(this,angle)};
 const move=SquadMember.prototype.moveToward;SquadMember.prototype.moveToward=wrap('squadMovement',function(...args){
  if(!audit.trackFacing)return move.apply(this,args);
  const context={member:this,x:this.pos.x,y:this.pos.y,commands:[]};audit.activeMove=context;
  try{return move.apply(this,args)}finally{
   const dx=this.pos.x-context.x,dy=this.pos.y-context.y,travel=Math.hypot(dx,dy),command=context.commands.at(-1);
   audit.facing??=[];if(audit.facing.length<6000)audit.facing.push({time:LJS.time,name:this.def.name,travel,command,velocity:travel>.0001?-Math.atan2(dy,dx):null,faceMovement:args[4]!==false,status:this.squadNav?.status,target:!!this.target,angle:this.angle});audit.activeMove=null;
  }
 });
 if(typeof squadWalkClear==='function')squadWalkClear=wrap('walkClear',squadWalkClear);
 const squad=SquadMember.prototype.update;SquadMember.prototype.update=wrap('squadUpdate',function(){
   if(audit.options.fixedNav){const x=this.pos.x,y=this.pos.y,z=this.z,angle=this.angle,last=this.lastMoveAngle;this.moveToward(audit.navGoal||{x:360,y:710},LJS.timeDelta,1,.75);this.pos.set(x,y);this.z=z;this.angle=angle;this.lastMoveAngle=last;return;}
   if(!audit.options.freeze)return squad.call(this);
 });
 const enemy=Infested.prototype.update;Infested.prototype.update=wrap('enemyUpdate',function(){if(!audit.options.freeze&&!audit.options.fixedNav)return enemy.call(this)});
 const installRender=()=>{if(!threeJS?.renderer){setTimeout(installRender,20);return;}const render=threeJS.renderer.render;
 threeJS.renderer.render=function(...a){if(audit.options.no3d)return;const shadows=this.shadowMap.enabled;if(audit.options.noShadows)this.shadowMap.enabled=false;
  if(audit.options.noFacility){if(!audit.facilityMeshes){const set=new Set();for(const o of facilityWorld.auditSectionObjects())o.traverse(p=>{if(p.isMesh||p.isLine||p.isPoints)set.add(p)});audit.facilityMeshes=[...set];audit.facilityVisible=new Uint8Array(set.size);}for(let i=0;i<audit.facilityMeshes.length;i++){audit.facilityVisible[i]=+audit.facilityMeshes[i].visible;audit.facilityMeshes[i].visible=false;}}
  const t=performance.now();try{return render.apply(this,a)}finally{
  const ms=performance.now()-t;this.shadowMap.enabled=shadows;if(audit.options.noFacility)for(let i=0;i<audit.facilityMeshes.length;i++)audit.facilityMeshes[i].visible=!!audit.facilityVisible[i];if(audit.on){const v=audit.ops.render||(audit.ops.render={calls:0,ms:0,max:0});v.calls++;v.ms+=ms;v.max=Math.max(v.max,ms);audit.render={ms,calls:this.info.render.calls,triangles:this.info.render.triangles,programs:this.info.programs.length};}
 }};};installRender();
 const tick=now=>{if(audit.on&&audit.last){audit.frames.push({ms:now-audit.last,render:audit.render,heap:performance.memory?.usedJSHeapSize??null});if(audit.frames.length>3600)audit.frames.shift();}audit.last=now;requestAnimationFrame(tick)};requestAnimationFrame(tick);
 const snapshot=()=>({time:LJS.time,frame:LJS.frame,command:squadCommand,phase:CF_NAMES[phase],player:[player.pos.x,player.pos.y],members:squadMembers.map(m=>({name:m.def.name,pos:[m.pos.x,m.pos.y],angle:m.angle,lastMove:m.lastMoveAngle,idle:m.idleT,mode:m.aiMode,target:m.target?.type||null,requested:m.formationSpot(),nav:m.squadNav?{status:m.squadNav.status,goal:m.squadNav.goal,request:m.squadNav.request,path:m.squadNav.path,destination:m.squadNav.destination,portal:m.squadNav.portal,partial:m.squadNav.partial,plans:m.squadNav.plans,recoveries:m.squadNav.recoveries,blocked:m.squadNav.blockedFor}:null})),doors:facilityDoors.map(d=>({id:d.id,base:d.base,open:d.openT,locked:d.locked,disabled:d.solid.disabled}))});
 window.__cpr={audit,snapshot,start(options){audit.options={freeze:false,fixedNav:false,no3d:false,noShadows:false,freezeDoors:false,...options};audit.ops={};audit.frames=[];audit.last=0;audit.render=null;audit.on=true;},stop(){audit.on=false;return {ops:audit.ops,frames:audit.frames,snapshot:snapshot(),nav:typeof squadNavigation==='undefined'?null:squadNavigation.stats()};},identity(){const gl=threeJS.renderer.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info');return {camera:{position:camera.position.toArray(),quaternion:camera.quaternion.toArray(),fov:camera.fov},actors:squadMembers.map(m=>({pos:[m.pos.x,m.pos.y,m.z],angle:m.angle,mesh:m.mesh.position.toArray(),rotation:m.mesh.rotation.toArray()})),enemy:enemies.map(e=>[e.type,e.pos.x,e.pos.y,e.z,e.hp]),world:__cf.environmentPlacementSolidsForTest(),scene:__cf.performanceInfo(),gpu:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER),pixelRatio:threeJS.renderer.getPixelRatio(),canvas:[gl.drawingBufferWidth,gl.drawingBufferHeight],gcEntries:PerformanceObserver.supportedEntryTypes?.includes('gc')||false};}};
 })();`;
let html=raw.replace('https://unpkg.com/three@0.160.0/build/three.module.js','/_playtest/m43/cp3/e-a/runtime/three.js').replace('https://cdn.jsdelivr.net/npm/littlejsengine@1.18.25/dist/littlejs.esm.min.js','/_playtest/m43/cp3/e-a/runtime/littlejs.js');
assert(html.includes('function requestLock() {'));html=html.replace('function requestLock() {',injection+'\nfunction requestLock() {');
const root=resolve('.'),server=createServer((req,res)=>{try{const path=resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(!path.startsWith(root+sep))throw Error('path');res.setHeader('Content-Type',path.endsWith('.html')?'text/html':path.endsWith('.js')?'text/javascript':path.endsWith('.wav')?'audio/wav':path.endsWith('.ogg')?'audio/ogg':path.endsWith('.mp3')?'audio/mpeg':'application/octet-stream');res.end(path===resolve('chargefront.html')?html:path===resolve('src/world/facility.js')?facilityProbe:path===resolve('src/squad-navigation.js')&&nav?nav:readFileSync(path));}catch{res.statusCode=404;res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const pkg=process.env.PLAYWRIGHT_PACKAGE||'C:/Program Files/WindowsApps/OpenAI.CodexPrimaryRuntime.v26-1105-1297-0_26.1105.1297.0_x64__3k8sg7r9htsxt/dependencies/node/node_modules/playwright/index.mjs';
const {chromium,firefox}=await import(pathToFileURL(pkg).href);
const headed=!process.argv.includes('--headless');
const browser=await(browserName==='edge'?chromium:firefox).launch(browserName==='edge'?{headless:!headed,executablePath:process.env.CHROME_PATH||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'}:{headless:!headed,executablePath:process.env.FIREFOX_PATH||'C:/Users/User/AppData/Local/ms-playwright/firefox-1572/firefox/firefox.exe'});
const page=await browser.newPage({viewport:{width:1280,height:720}}),report={browser:browserName,browserVersion:browser.version(),headed,version,action,mission,sourceHashes:{html:sha(raw),navigation:nav?sha(nav):null,facility:sha(facilityRaw)},errors:[],stages:[],trace:[]};
page.on('pageerror',e=>report.errors.push(e.message));
const sample=()=>page.evaluate(()=>__cpr.snapshot());
const key=async k=>{await page.keyboard.down(k);await page.waitForTimeout(200);await page.keyboard.up(k)};
async function walk(x,y){const end=Date.now()+35000;await page.keyboard.down('w');try{while(Date.now()<end){const d=await page.evaluate(({x,y})=>{__cf.player.yaw=Math.atan2(y-__cf.player.pos.y,x-__cf.player.pos.x);__cf.player.pitch=0;return Math.hypot(x-__cf.player.pos.x,y-__cf.player.pos.y)},{x,y});if(d<.65)return;report.trace.push(await sample());await page.waitForTimeout(250);}throw Error('Native walk timeout '+x+','+y);}finally{await page.keyboard.up('w')}}
const percent=(v,p)=>{const sorted=v.slice().sort((a,b)=>a-b);return sorted[Math.floor((sorted.length-1)*p)]||0};
try{
 await page.goto(`http://127.0.0.1:${server.address().port}/chargefront.html?endlessFixture=1`);await page.waitForFunction(()=>!!window.__cpr&&!!window.__cf?.renderer,undefined,{timeout:120000});
 await page.evaluate(mission=>{const c=__cf;c.startMission('dead_signal','new_campaign');c.skipIntro();for(let i=0;i<(mission==='endless'?4:3);i++)c.completeMission();c.startMission(mission==='endless'?'sample_zero':mission,'mission_select');c.skipIntro();c.setNoSpawn(true);c.setNoAggro(true);c.setInvulnerable(true);c.clearTestEnemies();c.suppressAbilityAutonomy(1e8);c.pause(true);},mission);
 await page.evaluate(()=>__cf.waitCombatPreparation());
 if(mission==='endless'){
  const saved=await page.evaluate(()=>{const c=__cf;c.startEndlessMode();c.pause(true);const s=c.endlessSaveInfo();s.arena='valley';s.run.worldSeed=430040;return s;});
  await page.reload();await page.waitForFunction(()=>!!window.__cpr&&!!window.__cf?.renderer,undefined,{timeout:120000});
  await page.evaluate(saved=>{localStorage.cf_endless_v1=JSON.stringify(saved);if(!__cf.continueEndless())throw Error('Endless fixture rejected');__cf.pause(true);__cf.setNoSpawn(true);__cf.setNoAggro(true);__cf.setInvulnerable(true);__cf.clearTestEnemies();__cf.suppressAbilityAutonomy(1e8);},saved);await page.evaluate(()=>__cf.waitCombatPreparation());
 }
 if(action==='hold'){
  await page.evaluate(mission=>{const c=__cf;if(mission==='power_through')c.setPhase(18);c.move(360-c.player.pos.x,606-c.player.pos.y);c.player.yaw=Math.PI/2;c.player.pitch=0;for(let i=0;i<3;i++){const m=c.squad[i];m.pos.set(400+i*1.2,636+i*2);m.z=c.terrainHeight(m.pos.x,m.pos.y);m.target=null;m.lastSeenTarget=null;m.squadNav=null;m.mesh.position.set(m.pos.x,m.pos.y,m.z);}c.pause(false);},mission);
  await key('6');assert.equal(await page.evaluate(()=>__cf.command),'hold');report.trace.push(await sample());
  await walk(360,638);if(mission==='sample_zero'){await walk(360,670);await walk(360,710);}
  report.beforeAssist=await sample();await key('4');assert.equal(await page.evaluate(()=>__cf.command),'assist');
  if(process.argv.includes('--deeper')&&mission==='sample_zero')await walk(360,724);
  for(let i=0;i<100;i++){report.trace.push(await sample());await page.waitForTimeout(250);}
  report.after=await sample();await page.screenshot({path:resolve(out,'after-assist.png')});
  const threshold=mission==='sample_zero'?691:619;
  report.arrived=report.after.members.every(m=>m.pos[0]>331&&m.pos[0]<389&&m.pos[1]>threshold);
  report.maxStationaryFarSeconds=report.after.members.map((m,index)=>{let start=null,max=0,previous=null;for(const sample of report.trace.filter(s=>s.command==='assist')){const a=sample.members[index],far=Math.hypot(a.requested.x-a.pos[0],a.requested.y-a.pos[1])>3;if(previous&&far&&Math.hypot(a.pos[0]-previous.members[index].pos[0],a.pos[1]-previous.members[index].pos[1])<.03){start??=previous.time;max=Math.max(max,sample.time-start);}else start=null;previous=sample;}return max;});
  if(version==='candidate')assert(report.arrived,'All followers must route through the doorway and rejoin');
  if(version==='candidate')assert(report.maxStationaryFarSeconds.every(t=>t<3),'No persistent obstruction stall after ASSIST');
  console.log('HOLD',browserName,version,mission,JSON.stringify({arrived:report.arrived,positions:report.after.members.map(m=>m.pos),nav:report.after.members.map(m=>m.nav)}));
 }else if(action==='facing'){
  await page.evaluate(()=>{const c=__cf;c.move(360-c.player.pos.x,638-c.player.pos.y);for(let i=0;i<3;i++){const m=c.squad[i];m.pos.set(354+i*6,634);m.z=c.terrainHeight(m.pos.x,m.pos.y);m.angle=-Math.PI;m.lastMoveAngle=Math.PI;m.target=m.lastSeenTarget=null;m.squadNav=null;m.targetT=m.fireT=m.evadeCd=1e8;}__cpr.audit.trackFacing=true;c.pause(false);});
  await key('4');for(const [x,y] of [[360,653],[370,653],[370,638],[350,638]])await walk(x,y);await page.waitForTimeout(2000);
  report.facing=await page.evaluate(()=>__cpr.audit.facing||[]);
  report.facingSummary={calls:report.facing.length,stationaryTurns:report.facing.filter(f=>f.faceMovement&&!f.target&&f.travel<.0001&&f.command!==undefined).length,opposedMovingCommands:report.facing.filter(f=>f.faceMovement&&!f.target&&f.travel>.02&&f.command!==undefined&&Math.abs(Math.atan2(Math.sin(f.command-f.velocity),Math.cos(f.command-f.velocity)))>Math.PI/2).length};
  if(version==='candidate'){assert.equal(report.facingSummary.stationaryTurns,0);assert.equal(report.facingSummary.opposedMovingCommands,0);}console.log('FACING',browserName,version,JSON.stringify(report.facingSummary));
 }else{
  await page.evaluate(({mission,count})=>{const c=__cf,px=mission==='endless'?400:360,py=mission==='endless'?410:mission==='sample_zero'?710:638;c.move(px-c.player.pos.x,py-c.player.pos.y);c.player.yaw=Math.PI/2;c.player.pitch=0;c.commandSquad('hold');for(let i=0;i<3;i++){const m=c.squad[i];m.pos.set(px-6+i*6,py-4);m.holdPos.set(m.pos.x,m.pos.y);m.z=c.terrainHeight(m.pos.x,m.pos.y);m.angle=-Math.PI/2;m.mesh.position.set(m.pos.x,m.pos.y,m.z);m.mesh.rotation.z=m.angle;m.targetT=m.fireT=m.evadeCd=1e8;m.target=null;m.lastSeenTarget=null;}c.setCoverPose([px,py,1.7,px,py+23,1.7]);for(let i=0;i<count;i++){const e=c.spawnTestEnemy(i%2?'drone':'skitter',(i%6-2.5)*3,7+Math.floor(i/6)*4);e.speed=0;e.attackT=e.spitT=e.specialT=1e8;e.hp=e.maxHp=1e5;e.unburrowing=false;e.skySpawnT=0;e.mesh.position.set(e.pos.x,e.pos.y,e.z);}__cpr.audit.navGoal=mission==='endless'?{x:400,y:426}:{x:360,y:710};__cpr.audit.options.freeze=true;c.pause(false);},{mission,count:+arg('actors',mission==='endless'?'15':'12')});
  await page.waitForTimeout(5000);report.identity=await page.evaluate(()=>__cpr.identity());
  const stages=arg('stages','frozen-full,frozen-no3d,frozen-noShadows,fixed-nav,live,live-no3d,live-fixedDoors').split(',');
  for(const stage of stages){
   if(stage.startsWith('outside'))await page.evaluate(()=>{__cf.pause(true);for(let i=0;i<3;i++){const m=__cf.squad[i];m.pos.set(400+i*1.2,636+i*2);m.z=__cf.terrainHeight(m.pos.x,m.pos.y);m.holdPos.set(m.pos.x,m.pos.y);m.mesh.position.set(m.pos.x,m.pos.y,m.z);m.angle=m.mesh.rotation.z=-Math.PI/2;m.squadNav=null;}__cf.pause(false);});
   const opts={freeze:stage.startsWith('frozen')||stage==='outside-frozen'||stage==='outside-no3d',fixedNav:stage==='fixed-nav'||stage==='outside-nav',no3d:stage.endsWith('no3d'),noShadows:stage.endsWith('noShadows'),noFacility:stage.endsWith('noFacility'),freezeDoors:stage.endsWith('fixedDoors')};
   await page.evaluate(opts=>__cpr.start(opts),opts);await page.waitForTimeout(2000);const identity=await page.evaluate(()=>__cpr.identity());await page.evaluate(opts=>__cpr.start(opts),opts);await page.waitForTimeout(seconds*1000);const result=await page.evaluate(()=>__cpr.stop());
   const values=result.frames.map(f=>f.ms),renders=result.frames.filter(f=>f.render).map(f=>f.render.ms);const row={stage,options:opts,identity,frames:values.length,frameMs:{mean:values.reduce((a,b)=>a+b,0)/Math.max(1,values.length),p95:percent(values,.95),p99:percent(values,.99),max:Math.max(0,...values),over50:values.filter(x=>x>50).length,over100:values.filter(x=>x>100).length},renderMs:{p95:percent(renders,.95),max:Math.max(0,...renders)},calls:result.frames.at(-1)?.render,ops:result.ops,nav:result.nav,heap:result.frames.filter(f=>f.heap).map(f=>f.heap),snapshot:result.snapshot};report.stages.push(row);console.log('PROFILE',browserName,version,mission,stage,JSON.stringify({frame:row.frameMs,render:row.renderMs,calls:row.calls,ops:row.ops}));
  }
 }
 assert.deepEqual(report.errors,[]);report.completed=true;
}catch(e){report.failure=e.stack;throw e;}finally{writeFileSync(resolve(out,'report.json'),JSON.stringify(report,null,2));await browser.close();await new Promise(r=>server.close(r));}
