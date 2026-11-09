// CP4-B-P: matched headed rendering profiler, scene inventory and screenshot capture.
// Measurement hooks are injected only into the served test copy; product files are never modified.
//   node tests/render-performance.mjs --action=profile|inventory|shots --browser=edge|firefox
//        --version=accepted|cp4b|prepatch|candidate --scene=m2|m3|m4|exterior|endless --out=FRESH_DIR
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs';
import {resolve,sep} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createServer} from 'node:http';
import {createHash} from 'node:crypto';
const arg=(k,d)=>process.argv.find(a=>a.startsWith('--'+k+'='))?.slice(k.length+3)??d;
const browserName=arg('browser','edge'),version=arg('version','candidate'),action=arg('action','profile'),sceneName=arg('scene','m2'),seconds=+arg('seconds','6'),warmup=+arg('warmup','2.5');
const BR='_playtest/m43/cp4/b-r-20261108',BP='_playtest/m43/cp4/b-p-20261108';
const out=resolve(arg('out',BP+'/scratch/'+[browserName,version,action,sceneName].join('-')));
assert(!existsSync(out),'Fresh output directory required: '+out);mkdirSync(out,{recursive:true});
const sources={accepted:{html:BR+'/accepted.html',nav:null,facility:BP+'/prepatch/facility.js'},cp4b:{html:BR+'/cp4b-chargefront.html',nav:BR+'/cp4b-src-squad-navigation.js',facility:BP+'/prepatch/facility.js'},prepatch:{html:BP+'/prepatch/chargefront.html',nav:BP+'/prepatch/squad-navigation.js',facility:BP+'/prepatch/facility.js'},candidate:{html:'chargefront.html',nav:'src/squad-navigation.js',facility:'src/world/facility.js'}}[version];
assert(sources,'unknown version');
const sha=s=>createHash('sha256').update(s).digest('hex');
const raw=readFileSync(sources.html,'utf8'),nav=sources.nav?readFileSync(sources.nav,'utf8'):null,facility=readFileSync(sources.facility,'utf8');
const visibilityPath='src/render-visibility.js',visibilitySrc=existsSync(visibilityPath)?readFileSync(visibilityPath,'utf8'):null;
// Scenes: mission, player pose list [x,y,yaw,pitch] and enemy count. yaw pi/2 = +y (north).
const SCENES={
 m2:{mission:'power_through',actors:12,poses:[[360,638,Math.PI/2,0],[338,626,0.55,0],[372,652,-2.2,0]]},
 m3:{mission:'sample_zero',actors:12,poses:[[360,710,Math.PI/2,0],[372,760,Math.PI,0],[345,725,-0.6,0]]},
 m4:{mission:'break_contact',actors:12,poses:[[360,712,Math.PI/2,0],[430,752,Math.PI,0]]},
 exterior:{mission:'power_through',actors:8,poses:[[360,592,Math.PI/2,0],[318,560,0.9,0]]},
 endless:{mission:'endless',actors:15,poses:[[400,410,Math.PI/2,0]]},
};
const scene=SCENES[sceneName];assert(scene,'unknown scene');
const injection=`(()=>{
 const A={on:false,opts:{},frames:[],ops:{},last:0,pending:null,gpu:null};
 const TOP=new Set(['gameUpdate','gameUpdatePost','gameRender','HUD','render']);A.busy=0;
 const wrap=(name,fn)=>function(...args){if(!A.on)return fn.apply(this,args);const t=performance.now();try{return fn.apply(this,args)}finally{const v=A.ops[name]||(A.ops[name]={calls:0,ms:0,max:0});const ms=performance.now()-t;v.calls++;v.ms+=ms;if(ms>v.max)v.max=ms;if(TOP.has(name))A.busy+=ms;}};
 gameUpdate=wrap('gameUpdate',gameUpdate);gameUpdatePost=wrap('gameUpdatePost',gameUpdatePost);drawHUD=wrap('HUD',drawHUD);gameRender=wrap('gameRender',gameRender);
 const sq=SquadMember.prototype.update;SquadMember.prototype.update=function(){if(!A.opts.freeze)return sq.call(this)};
 const en=Infested.prototype.update;Infested.prototype.update=function(){if(!A.opts.freeze)return en.call(this)};
 const install=()=>{if(!threeJS?.renderer){setTimeout(install,20);return;}const r=threeJS.renderer,render=r.render,gl=r.getContext();
  const tq=gl.getExtension('EXT_disjoint_timer_query_webgl2');A.timerQuery=!!tq;let queries=[];
  r.render=function(...a){if(A.opts.no3d)return;if(A.opts.noShadowRefresh)this.shadowMap.needsUpdate=false;const shadow=this.shadowMap.needsUpdate;let q=null;
   if(A.on&&tq&&A.opts.gpu){q=gl.createQuery();gl.beginQuery(tq.TIME_ELAPSED_EXT,q);}
   this.info.autoReset=false;this.info.reset();const t=performance.now();try{return render.apply(this,a)}finally{this.info.autoReset=true;
    if(A.opts.sync)gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,A.px||(A.px=new Uint8Array(4)));
    const ms=performance.now()-t;if(A.on)A.busy+=ms;if(q){gl.endQuery(tq.TIME_ELAPSED_EXT);queries.push(q);}
    if(A.on){A.pending={ms,shadow,calls:this.info.render.calls,tris:this.info.render.triangles,programs:this.info.programs.length,geometries:this.info.memory.geometries,textures:this.info.memory.textures};}
    for(let i=queries.length-1;i>=0;i--){const qq=queries[i];if(gl.getQueryParameter(qq,gl.QUERY_RESULT_AVAILABLE)){const disjoint=gl.getParameter(tq.GPU_DISJOINT_EXT);if(!disjoint&&A.on){(A.gpu||(A.gpu=[])).push(gl.getQueryParameter(qq,gl.QUERY_RESULT)/1e6);}gl.deleteQuery(qq);queries.splice(i,1);}}
   }};};install();
 const tick=now=>{if(A.on&&A.last){A.frames.push({ms:now-A.last,r:A.pending,busy:A.busy,heap:performance.memory?.usedJSHeapSize??null});A.pending=null;}A.busy=0;A.last=now;requestAnimationFrame(tick)};requestAnimationFrame(tick);
 const effectivelyVisible=o=>{for(let c=o;c;c=c.parent)if(!c.visible)return false;return true};
 window.__rp={A,
  start(opts){A.opts=opts||{};A.frames=[];A.ops={};A.last=0;A.pending=null;A.gpu=null;A.busy=0;A.on=true;},
  stop(){A.on=false;return {frames:A.frames,ops:A.ops,gpu:A.gpu};},
  fingerprint(){return {camera:{p:camera.position.toArray().map(v=>+v.toFixed(3)),q:camera.quaternion.toArray().map(v=>+v.toFixed(4))},actors:squadMembers.map(m=>[+m.pos.x.toFixed(3),+m.pos.y.toFixed(3),+m.angle.toFixed(3)]),enemies:enemies.map(e=>[e.type,+e.pos.x.toFixed(2),+e.pos.y.toFixed(2)]),solids:SOLIDS.length,mission:activeMissionId,phase};},
  gpuInfo(){const gl=threeJS.renderer.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info');return {renderer:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER),vendor:ext?gl.getParameter(ext.UNMASKED_VENDOR_WEBGL):gl.getParameter(gl.VENDOR),version:gl.getParameter(gl.VERSION),timerQuery:!!gl.getExtension('EXT_disjoint_timer_query_webgl2'),pixelRatio:threeJS.renderer.getPixelRatio(),buffer:[gl.drawingBufferWidth,gl.drawingBufferHeight],antialias:gl.getContextAttributes().antialias,samples:gl.getParameter(gl.SAMPLES)};},
  pixels(){const r=threeJS.renderer,gl=r.getContext();__cf.render();const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight,px=new Uint8Array(w*h*4);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,px);return px;},
  leak(poses,doorMode){const out=[];const doors=__cf.facilityDoors;const saved=doors.map(d=>({d,f:d.forceOpen,t:d.openT}));
   if(doorMode==='open')for(const d of doors){d.forceOpen=true;}
   if(doorMode!=='natural'){__cf.pause(false);}
   return {doors:doors.map(d=>({id:d.id||'front',open:d.openT,locked:d.locked,enabled:d.enabled})),saved};},
  hudPixels(){const c=LJS.mainCanvas,ctx=c.getContext('2d');const W=c.width,H=c.height;const full=ctx.getImageData(0,0,W,H).data;const mm=ctx.getImageData(W-166-4,18-4,158,158).data;
   const hash=a=>{let h=2166136261>>>0;for(let i=0;i<a.length;i++){h^=a[i];h=Math.imul(h,16777619)>>>0;}return h.toString(16)};return {W,H,full:hash(full),minimap:hash(mm),url:c.toDataURL('image/png')};},
  leakNow(){__rp.setCam=__rp.setCam;__cf.setRenderVisibility(true);const a=__rp.pixels();const vi=__cf.renderVisibilityInfo();__cf.setRenderVisibility(false);const b=__rp.pixels();__cf.setRenderVisibility(true);let diff=0,maxd=0;for(let i=0;i<a.length;i+=4){const d=Math.max(Math.abs(a[i]-b[i]),Math.abs(a[i+1]-b[i+1]),Math.abs(a[i+2]-b[i+2]));if(d){diff++;if(d>maxd)maxd=d;}}return {cam:camera.position.toArray().map(v=>+v.toFixed(2)),diff,maxd,visible:vi.visibleLast,culled:vi.culledLast,doors:__cf.facilityDoors.map(d=>(d.id||'front')+':'+d.openT.toFixed(3)).join(',')};},
  setCam(p){__cf.setCoverPose(p);camera.up.set(0,0,1);camera.position.set(p[0],p[1],p[2]);camera.lookAt(p[3],p[4],p[5]);camera.updateMatrixWorld();},
  leakPose(p){__rp.setCam(p);__cf.setRenderVisibility(true);const a=__rp.pixels();const vi=__cf.renderVisibilityInfo();__cf.setRenderVisibility(false);const b=__rp.pixels();__cf.setRenderVisibility(true);
   let diff=0,maxd=0;for(let i=0;i<a.length;i+=4){const d=Math.max(Math.abs(a[i]-b[i]),Math.abs(a[i+1]-b[i+1]),Math.abs(a[i+2]-b[i+2]));if(d){diff++;if(d>maxd)maxd=d;}}
   return {pose:p,diff,maxd,visible:vi.visibleLast,culled:vi.culledLast,culledBatches:vi.culledBatchesLast};},
  glcount(){const gl=threeJS.renderer.getContext(),names=['useProgram','bindVertexArray','drawElements','drawArrays','uniformMatrix4fv','uniform3f','uniform1f','uniform3fv','uniform4fv','uniform1i','uniform1fv','uniformMatrix3fv','bindTexture','activeTexture','enable','disable','depthMask','cullFace','frontFace','blendFunc','bindFramebuffer'],orig={},counts={};
    for(const n of names){orig[n]=gl[n];counts[n]=0;gl[n]=function(...a){counts[n]++;return orig[n].apply(this,a)};}
    const r=threeJS.renderer;r.shadowMap.needsUpdate=false;r.render(scene,camera);for(const n of names)counts[n]=0;r.shadowMap.needsUpdate=false;r.render(scene,camera);const plain={...counts};for(const n of names)counts[n]=0;r.shadowMap.needsUpdate=true;r.render(scene,camera);const shadow={...counts};
    for(const n of names)gl[n]=orig[n];return {plain,shadow,programs:r.info.programs.length};},
  drawlist(){const r=threeJS.renderer;r.shadowMap.needsUpdate=false;r.render(scene,camera);const list=r.renderLists.get(scene,0);const items=[...list.opaque,...list.transmissive,...list.transparent];
   const zone=(x,y)=>x>=330&&x<390&&y>=618&&y<684?'front':((x>=330&&x<410&&y>=684&&y<795)||(x>=410&&x<450&&y>=736&&y<770))?'lab':'outside';
   const ent=new Set();const add=o=>o?.traverse?.(c=>ent.add(c));add(viewModel);for(const m of squadMembers)add(m.mesh);for(const e of enemies)add(e.mesh);for(const p of pickups)add(p.mesh||p.group);for(const o of LJS.engineObjects)add(o.mesh);
   const out={total:items.length,byZone:{},byKind:{},labNames:{}};const sp=new THREE.Sphere();
   for(const it of items){const o=it.object;let kind=ent.has(o)?'entity':o.userData.renderBatch?'batch':o.isInstancedMesh?'instanced':'mesh';
    if(o.isInstancedMesh){if(!o.boundingSphere)o.computeBoundingSphere();sp.copy(o.boundingSphere).applyMatrix4(o.matrixWorld);}else{if(!o.geometry.boundingSphere)o.geometry.computeBoundingSphere();sp.copy(o.geometry.boundingSphere).applyMatrix4(o.matrixWorld);}
    const z=kind==='entity'?'entity':zone(sp.center.x,sp.center.y);out.byZone[z]=(out.byZone[z]||0)+1;out.byKind[kind]=(out.byKind[kind]||0)+1;
    if(z==='lab'){const k=kind+':'+(o.name||o.parent?.name||o.geometry.type);out.labNames[k]=(out.labNames[k]||0)+1;}}
   out.labNames=Object.entries(out.labNames).sort((a,b)=>b[1]-a[1]).slice(0,25);return out;},
  inventory(){
   const r=threeJS.renderer;camera.updateMatrixWorld();const frustum=new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
   const out={meshes:0,visible:0,inFrustum:0,casters:0,casterVisible:0,transparent:0,transparentInFrustum:0,instanced:0,lines:0,points:0,materials:new Set(),visibleMaterials:new Set(),looks:new Set(),geometries:new Set(),byType:{},facility:0,facilityInFrustum:0,batched:0};
   const facilitySet=new Set();try{for(const s of facilityWorld.sectionObjectsForAudit?.()||[])s.traverse(o=>facilitySet.add(o));}catch{}
   const sphere=new THREE.Sphere();
   scene.traverse(o=>{if(!(o.isMesh||o.isLine||o.isPoints))return;out.meshes++;const vis=effectivelyVisible(o)&&o.layers.test(camera.layers);if(!vis)return;out.visible++;
    const m=Array.isArray(o.material)?o.material[0]:o.material;out.materials.add(m.uuid);out.geometries.add(o.geometry.uuid);
    let inF=true;if(o.frustumCulled){if(!o.geometry.boundingSphere)o.geometry.computeBoundingSphere();sphere.copy(o.geometry.boundingSphere).applyMatrix4(o.matrixWorld);inF=frustum.intersectsSphere(sphere);}
    if(o.castShadow){out.casterVisible++;}
    if(inF){out.inFrustum++;out.visibleMaterials.add(m.uuid);const key=m.type+(m.color?m.color.getHexString():'')+(m.emissive?m.emissive.getHexString()+m.emissiveIntensity:'')+m.roughness+m.metalness+m.transparent+m.opacity+(m.map?m.map.uuid:'');out.looks.add(key);out.byType[m.type]=(out.byType[m.type]||0)+1;if(m.transparent)out.transparentInFrustum++;if(facilitySet.has(o))out.facilityInFrustum++;}
    if(m.transparent)out.transparent++;if(o.isInstancedMesh)out.instanced++;if(o.isLine)out.lines++;if(o.isPoints)out.points++;if(facilitySet.has(o))out.facility++;if(o.userData.renderBatch)out.batched++;});
   for(const k of ['materials','visibleMaterials','looks','geometries'])out[k]=out[k].size;
   // Separate pass counts: render without and with a shadow refresh, measured through renderer.info.
   const auto=r.shadowMap.autoUpdate,need=r.shadowMap.needsUpdate;r.shadowMap.needsUpdate=false;r.render(scene,camera);const plain={calls:r.info.render.calls,tris:r.info.render.triangles};
   r.info.autoReset=false;r.info.reset();r.shadowMap.needsUpdate=true;r.render(scene,camera);const withShadow={calls:r.info.render.calls,tris:r.info.render.triangles};r.info.autoReset=true;r.shadowMap.needsUpdate=need;
   out.pass={plain,withShadow,shadowOnly:{calls:withShadow.calls-plain.calls,tris:withShadow.tris-plain.tris}};
   out.programs=r.info.programs.length;out.memory={...r.info.memory};out.perf=__cf.performanceInfo();out.visibility=__cf.renderVisibilityInfo?.()??null;out.drawlist=__rp.drawlist();
   const meshCount=o=>{let n=0;o?.traverse?.(c=>{if((c.isMesh||c.isLine||c.isPoints)&&effectivelyVisible(c))n++});return n;};
   out.entities={viewModel:meshCount(viewModel),squad:squadMembers.map(m=>meshCount(m.mesh)),enemies:enemies.map(e=>e.type+':'+meshCount(e.mesh)),pickups:pickups.reduce((n,p)=>n+meshCount(p.mesh||p.group),0),engineObjects:LJS.engineObjects.length};
   const inst={};scene.traverse(o=>{if(o.isInstancedMesh&&effectivelyVisible(o)){const k=(o.name||o.geometry.type)+'|'+(o.parent?.name||o.parent?.type);inst[k]=(inst[k]||0)+1;}});out.instancedBreakdown=inst;
   return out;}
 };
})();`;
// Reference minimap: the exact pre-CP4-B-P drawMinimap source, injected under another name.
const prepatchRaw=readFileSync(BP+'/prepatch/chargefront.html','utf8');
const refStart=prepatchRaw.indexOf('function drawMinimap(W, H) {'),refEnd=prepatchRaw.indexOf('\nfunction ',refStart+10);
const minimapReference=prepatchRaw.slice(refStart,refEnd).replace('function drawMinimap(W, H) {','function drawMinimapReference(W, H) {');
const minimapAB=`window.__minimapAB=()=>{const c=LJS.mainCanvas,ctx=c.getContext('2d'),W=LJS.mainCanvasSize.x,H=LJS.mainCanvasSize.y;__cf.pause(true);const P=__cf.player,x0=P.pos.x,y0=P.pos.y,yaw0=P.yaw,rows=[];     const grab=fn=>{ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,c.width,c.height);fn(W,H);return ctx.getImageData(0,0,c.width,c.height).data;};     const pts=[];for(let x=2;x<=798;x+=37)for(let y=2;y<=1000;y+=41)pts.push([x,y]);pts.push([400,410],[360,638],[360,710],[2,2],[798,798],[400,830],[400,900]);     for(const [x,y] of pts){P.pos.x=x;P.pos.y=y;P.yaw=(x*7+y)%6.28;const a=grab(window.__minimapRef),b=grab(window.__minimapNew);let d=0;for(let i=0;i<a.length;i++)if(a[i]!==b[i])d++;rows.push({x,y,diff:d});}     P.pos.x=x0;P.pos.y=y0;P.yaw=yaw0;__cf.pause(false);return {points:rows.length,mismatched:rows.filter(r=>r.diff).length,worst:rows.filter(r=>r.diff).slice(0,10)};};`;
let html=raw.replace('https://unpkg.com/three@0.160.0/build/three.module.js','/_playtest/m43/cp3/e-a/runtime/three.js').replace('https://cdn.jsdelivr.net/npm/littlejsengine@1.18.25/dist/littlejs.esm.min.js','/_playtest/m43/cp3/e-a/runtime/littlejs.js');
assert(html.includes('function requestLock() {'));html=html.replace('function requestLock() {',injection+'\n'+(action==='minimap'?minimapReference+'\nwindow.__minimapRef=drawMinimapReference;window.__minimapNew=(W,H)=>drawMinimap(W,H);'+minimapAB+'\n':'')+'function requestLock() {');
const facilityServed=facility.includes('sectionObjectsForAudit')?facility:facility.replace('sectionSummary() {','sectionObjectsForAudit() { return [...sections.values()].flatMap(section=>section.objects); },\n            sectionSummary() {');
const root=resolve('.'),server=createServer((req,res)=>{try{const path=resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(!path.startsWith(root+sep))throw Error('path');res.setHeader('Content-Type',path.endsWith('.html')?'text/html':path.endsWith('.js')?'text/javascript':path.endsWith('.wav')?'audio/wav':path.endsWith('.ogg')?'audio/ogg':path.endsWith('.mp3')?'audio/mpeg':'application/octet-stream');
 res.end(path===resolve('chargefront.html')?html:path===resolve('src/world/facility.js')?facilityServed:path===resolve('src/squad-navigation.js')&&nav?nav:readFileSync(path));}catch{res.statusCode=404;res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const pkg=process.env.PLAYWRIGHT_PACKAGE||'C:/Program Files/WindowsApps/OpenAI.CodexPrimaryRuntime.v26-1105-1297-0_26.1105.1297.0_x64__3k8sg7r9htsxt/dependencies/node/node_modules/playwright/index.mjs';
const {chromium,firefox}=await import(pathToFileURL(pkg).href);
const headed=!process.argv.includes('--headless');
const browser=await(browserName==='edge'?chromium:firefox).launch(browserName==='edge'?{headless:!headed,executablePath:process.env.CHROME_PATH||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'}:{headless:!headed,executablePath:process.env.FIREFOX_PATH||'C:/Users/User/AppData/Local/ms-playwright/firefox-1572/firefox/firefox.exe'});
const [vw,vh]=arg('viewport','1280x720').split('x').map(Number);const page=await browser.newPage({viewport:{width:vw,height:vh}});
const report={viewport:[vw,vh],browser:browserName,browserVersion:browser.version(),headed,version,action,scene:sceneName,mission:scene.mission,sourceHashes:{html:sha(raw),navigation:nav?sha(nav):null,facility:sha(facility),visibility:version==='candidate'&&visibilitySrc?sha(visibilitySrc):null},errors:[],poses:[]};
page.on('pageerror',e=>report.errors.push(e.message));
const pct=(v,p)=>{const s=v.slice().sort((a,b)=>a-b);return s.length?s[Math.min(s.length-1,Math.floor((s.length-1)*p))]:0};
const stats=v=>({n:v.length,mean:v.reduce((a,b)=>a+b,0)/Math.max(1,v.length),p50:pct(v,.5),p95:pct(v,.95),p99:pct(v,.99),max:Math.max(0,...v)});
try{
 await page.goto(`http://127.0.0.1:${server.address().port}/chargefront.html?endlessFixture=1${arg('query','')?'&'+arg('query',''):''}`);report.query=arg('query','');await page.waitForFunction(()=>!!window.__rp&&!!window.__cf?.renderer,undefined,{timeout:120000});
 report.gpu=await page.evaluate(()=>__rp.gpuInfo());
 const mission=scene.mission;
 await page.evaluate(mission=>{const c=__cf;c.startMission('dead_signal','new_campaign');c.skipIntro();const n=mission==='endless'?4:mission==='break_contact'?3:mission==='sample_zero'?2:1;for(let i=0;i<n;i++)c.completeMission();if(mission!=='endless'){c.startMission(mission,'mission_select');c.skipIntro();}c.setNoSpawn(true);c.setNoAggro(true);c.setInvulnerable(true);c.clearTestEnemies();c.suppressAbilityAutonomy(1e8);c.pause(true);},mission);
 await page.evaluate(()=>__cf.waitCombatPreparation());
 if(mission==='endless'){
  const saved=await page.evaluate(()=>{const c=__cf;c.startEndlessMode();c.pause(true);const s=c.endlessSaveInfo();s.arena='valley';s.run.worldSeed=430040;return s;});
  await page.reload();await page.waitForFunction(()=>!!window.__rp&&!!window.__cf?.renderer,undefined,{timeout:120000});
  await page.evaluate(saved=>{localStorage.cf_endless_v1=JSON.stringify(saved);if(!__cf.continueEndless())throw Error('Endless fixture rejected');__cf.pause(true);__cf.setNoSpawn(true);__cf.setNoAggro(true);__cf.setInvulnerable(true);__cf.clearTestEnemies();__cf.suppressAbilityAutonomy(1e8);},saved);await page.evaluate(()=>__cf.waitCombatPreparation());
 }
 const stages=arg('stages',action==='profile'?'live,frozen,frozen-noShadowRefresh,frozen-sync,frozen-no3d':'').split(',').filter(Boolean);
 const poseList=arg('poses')?arg('poses').split(',').map(Number):scene.poses.map((_,i)=>i);
 for(const pi of poseList){
  const [px,py,yaw,pitch]=scene.poses[pi];
  await page.evaluate(({px,py,yaw,pitch,count,first})=>{const c=__cf;c.pause(true);c.move(px-c.player.pos.x,py-c.player.pos.y);c.player.yaw=yaw;c.player.pitch=pitch;
   if(first){c.commandSquad('hold');const fx=Math.cos(yaw),fy=Math.sin(yaw),sx=-fy,sy=fx;
    for(let i=0;i<3;i++){const m=c.squad[i];m.pos.set(px+fx*4+sx*(i-1)*3,py+fy*4+sy*(i-1)*3);m.holdPos.set(m.pos.x,m.pos.y);m.z=c.terrainHeight(m.pos.x,m.pos.y);m.angle=-yaw;m.mesh.position.set(m.pos.x,m.pos.y,m.z);m.mesh.rotation.z=m.angle;m.targetT=m.fireT=m.evadeCd=1e8;m.target=null;m.lastSeenTarget=null;}
    for(let i=0;i<count;i++){const ox=(i%6-2.5)*3,oy=10+Math.floor(i/6)*4;const e=c.spawnTestEnemy(i%3===2?'drone':i%3===1?'runner':'skitter',fx*oy+sx*ox,fy*oy+sy*ox);e.speed=0;e.attackT=e.spitT=e.specialT=1e8;e.hp=e.maxHp=1e5;e.unburrowing=false;e.skySpawnT=0;e.mesh.position.set(e.pos.x,e.pos.y,e.z);}}
   c.pause(false);},{px,py,yaw,pitch,count:+arg('actors',scene.actors),first:pi===poseList[0]});
  await page.waitForTimeout(1500);
  if(pi===poseList[0]){const t0=Date.now();await page.waitForFunction(()=>{const v=__cf.renderVisibilityInfo?.();return !v||v.classified||v.disabledReason==='disabled'},undefined,{timeout:30000});report.visibilityReadyMs=Date.now()-t0;report.visibilityInitial=await page.evaluate(()=>__cf.renderVisibilityInfo?.()??null);}
  const pose={pose:pi,at:[px,py,yaw,pitch],stages:[]};report.poses.push(pose);
  if(action==='inventory'||action==='shots'){
   if(action==='shots')await page.evaluate(([px,py,yaw])=>{const z=__cf.terrainHeight(px,py)+1.62;__cf.setCoverPose([px,py,z,px+Math.cos(yaw)*10,py+Math.sin(yaw)*10,z]);},[px,py,yaw]);
   await page.evaluate(()=>{__rp.start({freeze:true});});await page.waitForTimeout(800);
   if(action==='inventory'){pose.inventory=await page.evaluate(()=>__rp.inventory());console.log('INVENTORY',sceneName,pi,JSON.stringify({...pose.inventory,perf:undefined}));}
   await page.evaluate(()=>{__cf.pause(true);});await page.waitForTimeout(400);
   const hud=await page.evaluate(()=>__rp.hudPixels());writeFileSync(resolve(out,`hud${pi}.png`),Buffer.from(hud.url.split(',')[1],'base64'));pose.hud={W:hud.W,H:hud.H,full:hud.full,minimap:hud.minimap};
   await page.evaluate(()=>{__cf.setHud(false);});await page.waitForTimeout(400);
   pose.fingerprint=await page.evaluate(()=>__rp.fingerprint());
   await page.screenshot({path:resolve(out,`pose${pi}.png`)});
   await page.evaluate(()=>{__cf.setHud(true);__cf.setCoverPose(null);__cf.pause(false);__rp.stop();});
   continue;
  }
  if(action==='minimap'){
   pose.minimap=await page.evaluate(()=>window.__minimapAB());
   console.log('MINIMAP',sceneName,JSON.stringify(pose.minimap));if(pose.minimap.mismatched)throw Error('minimap fast path differs from reference');continue;
  }
  if(action==='walk'){
   // Native W-key traversal with live camera; paired culling ON/OFF renders at the current camera.
   await page.evaluate(()=>{__cf.setHud(false);__cf.clearTestEnemies();__cf.setCoverPose(null);});
   const path=sceneName==='m2'?[[360,600],[360,625],[360,650],[360,612],[360,590]]:[[360,600],[360,630],[360,672],[360,700],[360,722],[352,700],[360,672],[360,630],[360,600]];
   await page.evaluate(([x,y])=>{const c=__cf;c.pause(true);c.move(x-c.player.pos.x,y-c.player.pos.y);c.player.yaw=Math.PI/2;c.player.pitch=0;c.pause(false);},path[0]);await page.waitForTimeout(800);
   const checks=[],frames=[];let spins=0;
   const check=async tag=>{const r=await page.evaluate(()=>{__cf.pause(true);const v=__rp.leakNow();__cf.pause(false);return v;});r.tag=tag;checks.push(r);};
   for(let i=1;i<path.length;i++){const [x,y]=path[i];const end=Date.now()+30000;await page.keyboard.down('w');
    try{while(Date.now()<end){const d=await page.evaluate(([x,y])=>{const p=__cf.player;p.yaw=Math.atan2(y-p.pos.y,x-p.pos.x);p.pitch=0;return Math.hypot(x-p.pos.x,y-p.pos.y)},[x,y]);if(d<1.2)break;await page.waitForTimeout(120);await check('walk'+i);}}finally{await page.keyboard.up('w');}
    // rapid rotation at each waypoint: full spin in 12 steps of 30 degrees
    for(let k=0;k<12;k++){await page.evaluate(k=>{__cf.player.yaw+=Math.PI/6;__cf.player.pitch=k%3===0?0.35:k%3===1?-0.3:0;},k);await page.waitForTimeout(40);await check('spin'+i);}spins++;
   }
   const bad=checks.filter(c=>c.diff>0);pose.walk={checks:checks.length,spins,culling:checks.filter(c=>c.culled>0).length,leaks:bad.length,worst:bad.slice(0,10),visibleSets:checks.reduce((m,c)=>(m[c.visible]=(m[c.visible]||0)+1,m),{}),doorStates:[...new Set(checks.map(c=>c.doors))].slice(0,40)};
   await page.screenshot({path:resolve(out,'walk-end.png')});
   console.log('WALK',sceneName,JSON.stringify({checks:pose.walk.checks,culling:pose.walk.culling,leaks:pose.walk.leaks,visibleSets:pose.walk.visibleSets}));if(bad.length)throw Error('culling changed pixels during native walk');continue;
  }
  if(action==='leakdump'){
   const P=arg('pose').split(',').map(Number);
   await page.evaluate(()=>{__cf.setHud(false);__cf.pause(true);});
   const imgs=await page.evaluate(p=>{__rp.setCam(p);const toURL=px=>{const gl=__cf.renderer.getContext(),w=gl.drawingBufferWidth,h=gl.drawingBufferHeight,c=document.createElement('canvas');c.width=w;c.height=h;const ctx=c.getContext('2d'),im=ctx.createImageData(w,h);for(let y=0;y<h;y++)im.data.set(px.subarray((h-1-y)*w*4,(h-y)*w*4),y*w*4);ctx.putImageData(im,0,0);return c.toDataURL('image/png');};
    __cf.setRenderVisibility(true);const a=__rp.pixels();const vi=__cf.renderVisibilityInfo();__cf.setRenderVisibility(false);const b=__rp.pixels();__cf.setRenderVisibility(true);const d=new Uint8Array(a.length);for(let i=0;i<a.length;i+=4){const v=Math.max(Math.abs(a[i]-b[i]),Math.abs(a[i+1]-b[i+1]),Math.abs(a[i+2]-b[i+2]));d[i]=v?255:0;d[i+1]=v;d[i+2]=0;d[i+3]=255;}
    return {a:toURL(a),b:toURL(b),d:toURL(d),vi};},P);
   for(const k of ['a','b','d'])writeFileSync(resolve(out,`leak-${k}.png`),Buffer.from(imgs[k].split(',')[1],'base64'));pose.leakdump={pose:P,vi:imgs.vi};continue;
  }
  if(action==='leak'){
   // Exhaustive camera sweep: culling ON vs OFF must be pixel-identical.
   const P=[];const C=[[360,651],[360,672],[370,740],[430,753],[355,706]];
   for(const h of [1.7,4,12,30,70])for(let a=0;a<16;a++){const ang=a/16*Math.PI*2;for(const R of [55,95]){const cx=380,cy=705;const px=cx+Math.cos(ang)*R,py=cy+Math.sin(ang)*R;for(const t of C)P.push([px,py,h+await page.evaluate(([x,y])=>__cf.terrainHeight(x,y),[px,py]),t[0],t[1],2]);}}
   // interior and doorway viewpoints in every direction
   const inside=[[360,630],[345,645],[375,650],[360,656],[360,664],[360,672],[360,680],[360,686],[360,692],[360,697],[360,706],[345,715],[375,725],[360,731],[360,739],[360,760],[395,780],[405,752],[415,752],[430,752],[448,752],[360,617],[360,612],[336,672],[384,672],[452,752],[460,752],[360,600]];
   for(const [x,y] of inside)for(let a=0;a<12;a++){const ang=a/12*Math.PI*2;for(const pitch of [0,0.5,-0.35]){P.push([x,y,1.7,x+Math.cos(ang)*10,y+Math.sin(ang)*10,1.7+Math.tan(pitch)*10]);}}
   const doorModes=arg('doors','natural,open').split(',');pose.leak=[];
   for(const mode of doorModes){
    await page.evaluate(m=>{__cf.setHud(false);const ds=__cf.facilityDoors;if(m==='open')for(const d of ds)d.forceOpen=true;else if(m==='closed')for(const d of ds){d.forceOpen=false;}},mode);
    await page.evaluate(()=>{__cf.pause(false);});await page.waitForTimeout(mode==='natural'?300:mode==='closed'?8000:2500);await page.waitForFunction(()=>{const v=__cf.renderVisibilityInfo?.();return !v||v.classified},undefined,{timeout:30000});await page.evaluate(()=>__cf.pause(true));
    const doors=await page.evaluate(()=>__cf.facilityDoors.map(d=>({id:d.id||'front',open:+d.openT.toFixed(6),locked:!!d.locked,enabled:d.enabled})));
    const rows=[];for(let i=0;i<P.length;i+=24){rows.push(...await page.evaluate(ps=>ps.map(p=>__rp.leakPose(p)),P.slice(i,i+24)));}
    await page.evaluate(()=>{__cf.setCoverPose(null);for(const d of __cf.facilityDoors)d.forceOpen=false;__cf.setHud(true);});
    const bad=rows.filter(r=>r.diff>0),culling=rows.filter(r=>r.culled>0);
    pose.leak.push({mode,doors,poses:rows.length,culling:culling.length,leaks:bad.length,worst:bad.sort((a,b)=>b.diff-a.diff).slice(0,20),visibleSets:rows.reduce((m,r)=>(m[r.visible]=(m[r.visible]||0)+1,m),{}),meanCulled:culling.reduce((n,r)=>n+r.culled,0)/Math.max(1,culling.length)});
    console.log('LEAK',sceneName,mode,JSON.stringify({poses:rows.length,culling:culling.length,leaks:bad.length,worst:bad.slice(0,3)}));
   }
   continue;
  }
  if(action==='glcount'){
   pose.gl=await page.evaluate(async()=>{__rp.start({freeze:true});await new Promise(r=>setTimeout(r,500));const v=__rp.glcount();__rp.stop();return v;});
   console.log('GL',pi,JSON.stringify(pose.gl));continue;
  }
  if(action==='cpuprofile'){
   assert(browserName==='edge','CDP profiling requires Chromium/Edge');
   const cdp=await page.context().newCDPSession(page);await cdp.send('Profiler.enable');await cdp.send('Profiler.setSamplingInterval',{interval:200});
   await page.evaluate(()=>__rp.start({freeze:true}));await page.waitForTimeout(2000);await cdp.send('Profiler.start');await page.waitForTimeout(seconds*1000);const {profile}=await cdp.send('Profiler.stop');const res=await page.evaluate(()=>__rp.stop());
   const byId=new Map(profile.nodes.map(n=>[n.id,n])),self=new Map(),parent=new Map();for(const n of profile.nodes)for(const c of n.children||[])parent.set(c,n.id);
   const dt=profile.timeDeltas,counts=new Map();for(let i=0;i<profile.samples.length;i++)counts.set(profile.samples[i],(counts.get(profile.samples[i])||0)+(dt[i]||0));
   const label=n=>n.callFrame.functionName+'@'+n.callFrame.url.split('/').pop()+':'+n.callFrame.lineNumber;const incl=new Map();
   for(const [id,us] of counts){const n=byId.get(id);self.set(label(n),(self.get(label(n))||0)+us);const seen=new Set();for(let c=id;c!==undefined;c=parent.get(c)){const l=label(byId.get(c));if(seen.has(l))continue;seen.add(l);incl.set(l,(incl.get(l)||0)+us);}}
   const frames=res.frames.length,top=(m,k)=>[...m].sort((a,b)=>b[1]-a[1]).slice(0,k).map(([l,us])=>[l,+(us/1000/frames).toFixed(3)]);
   pose.cpuprofile={frames,selfMsPerFrame:top(self,45),inclusiveMsPerFrame:top(incl,60)};writeFileSync(resolve(out,`pose${pi}.cpuprofile`),JSON.stringify(profile));
   console.log('CPUPROFILE',pi,JSON.stringify(pose.cpuprofile.selfMsPerFrame.slice(0,20)));continue;
  }
  for(const stage of stages){
   await page.evaluate(on=>__cf.setHud(on),!stage.includes('nohud'));
   const opts={freeze:stage.includes('frozen'),no3d:stage.endsWith('no3d'),noShadowRefresh:stage.includes('noShadowRefresh'),sync:stage.endsWith('sync'),gpu:stage.endsWith('gpu')};
   await page.bringToFront();await page.evaluate(o=>__rp.start(o),opts);await page.waitForTimeout(warmup*1000);
   const fpBefore=await page.evaluate(()=>__rp.fingerprint());
   await page.evaluate(o=>__rp.start(o),opts);await page.waitForTimeout(seconds*1000);const res=await page.evaluate(()=>__rp.stop());
   const ms=res.frames.map(f=>f.ms),rend=res.frames.filter(f=>f.r).map(f=>f.r),last=rend.at(-1)||null;
   const busy=res.frames.map(f=>f.busy||0);const row={stage,opts,fingerprint:fpBefore,frames:stats(ms),busy:stats(busy),busyOver:{b10:busy.filter(x=>x>10).length,b16:busy.filter(x=>x>16).length,b33:busy.filter(x=>x>33).length},long:{over20:ms.filter(x=>x>20).length,over34:ms.filter(x=>x>34).length,over50:ms.filter(x=>x>50).length,over100:ms.filter(x=>x>100).length},
    jitter:ms.length>1?ms.slice(1).reduce((a,v,i)=>a+Math.abs(v-ms[i]),0)/(ms.length-1):0,
    render:stats(rend.map(r=>r.ms)),renderPlain:stats(rend.filter(r=>!r.shadow).map(r=>r.ms)),renderShadow:stats(rend.filter(r=>r.shadow).map(r=>r.ms)),shadowFrames:rend.filter(r=>r.shadow).length,
    calls:{plain:pct(rend.filter(r=>!r.shadow).map(r=>r.calls),.5),shadow:pct(rend.filter(r=>r.shadow).map(r=>r.calls),.5),max:Math.max(0,...rend.map(r=>r.calls))},tris:{plain:pct(rend.filter(r=>!r.shadow).map(r=>r.tris),.5),shadow:pct(rend.filter(r=>r.shadow).map(r=>r.tris),.5)},
    programs:last?.programs,geometries:last?.geometries,textures:last?.textures,gpu:res.gpu?stats(res.gpu):null,ops:Object.fromEntries(Object.entries(res.ops).map(([k,v])=>[k,{...v,perFrame:v.ms/Math.max(1,ms.length)}])),heap:res.frames.filter(f=>f.heap).map(f=>f.heap).filter((_,i)=>i%30===0)};
   pose.stages.push(row);console.log('PROFILE',browserName,version,sceneName,pi,stage,JSON.stringify({frame:row.frames,busy:row.busy,long:row.long,render:row.render.p95,rPlain:row.renderPlain.p95,rShadow:row.renderShadow.p95,calls:row.calls,hud:row.ops.HUD?.perFrame}));
  }
 }
 assert.deepEqual(report.errors,[]);report.completed=true;
}catch(e){report.failure=e.stack;throw e;}finally{writeFileSync(resolve(out,'report.json'),JSON.stringify(report,null,2));await browser.close();await new Promise(r=>server.close(r));}
