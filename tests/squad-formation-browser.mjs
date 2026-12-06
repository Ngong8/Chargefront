// CP4-C browser validation: deterministic stepped scenarios, native-input scenarios and a paired
// combined-cost check. `--baseline` serves the pre-CP4-C snapshot and only records metrics.
// Every run needs a fresh evidence directory. Edge (installed) and Playwright Firefox, isolated profiles.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs';
import {resolve,sep} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createServer} from 'node:http';
import {createHash} from 'node:crypto';
import {campaignClick} from './menu-helpers.mjs';
import {checkSim,checkNative} from './squad-formation-checks.mjs';
const arg=(k,d)=>process.argv.find(s=>s.startsWith('--'+k+'='))?.split('=').slice(1).join('=')??d;
const name=process.argv.includes('firefox')?'firefox':'edge',baseline=process.argv.includes('--baseline');
const sections=arg('section','sim').split(',');const nOnly=arg('nativeOnly','');
const BASE='_playtest/m43/cp4/c-20261109';
const out=resolve(process.env.CF_ARTIFACT_DIR||BASE+'/'+name+'-'+(baseline?'before':'after')+'-'+sections.join('+'));
assert(!existsSync(out),'Use a fresh evidence directory');mkdirSync(out,{recursive:true});
const pkg=process.env.PLAYWRIGHT_PACKAGE||'C:/Program Files/WindowsApps/OpenAI.CodexPrimaryRuntime.v26-1105-1297-0_26.1105.1297.0_x64__3k8sg7r9htsxt/dependencies/node/node_modules/playwright/index.mjs';
const {chromium,firefox}=await import(pathToFileURL(pkg).href);
const htmlPath=baseline?BASE+'/prepatch/chargefront.html':'chargefront.html';
let html=readFileSync(htmlPath,'utf8');
const sha=s=>createHash('sha256').update(s).digest('hex');
const sourceHashes={html:sha(html),formation:baseline?null:(existsSync('src/squad-formation.js')?sha(readFileSync('src/squad-formation.js')):null),navigation:sha(readFileSync('src/squad-navigation.js'))};
html=html.replace('https://unpkg.com/three@0.160.0/build/three.module.js','/_playtest/m43/cp3/e-a/runtime/three.js').replace('https://cdn.jsdelivr.net/npm/littlejsengine@1.18.25/dist/littlejs.esm.min.js','/_playtest/m43/cp3/e-a/runtime/littlejs.js');
// Test-only exposure of existing module bindings; the product source is untouched.
html=html.replace(/(<script type="module">[\s\S]*?)(<\/script>)/,(_,body,end)=>body+'\nwindow.__cp4nav = squadNavigation; window.__cp4f = (typeof squadFormation!=="undefined")?squadFormation:null; window.__cp4cmd = issueCommand; window.__cp4obj = squadObjectiveAnchor;\n'+end);
const root=resolve('.'),server=createServer((req,res)=>{try{
 const path=resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(!path.startsWith(root+sep))throw Error('Outside root');
 res.setHeader('Content-Type',path.endsWith('.html')?'text/html':path.endsWith('.js')?'text/javascript':path.endsWith('.wav')?'audio/wav':path.endsWith('.ogg')?'audio/ogg':path.endsWith('.mp3')?'audio/mpeg':'application/octet-stream');
 res.end(path===resolve('chargefront.html')?html:readFileSync(path));
}catch{res.statusCode=404;res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const browser=await(name==='edge'?chromium:firefox).launch(name==='edge'?{headless:!process.argv.includes('--headed'),executablePath:process.env.CHROME_PATH||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',args:['--enable-unsafe-swiftshader']}:{headless:!process.argv.includes('--headed'),executablePath:process.env.FIREFOX_PATH||'C:/Users/User/AppData/Local/ms-playwright/firefox-1572/firefox/firefox.exe'});
const page=await browser.newPage({viewport:{width:1280,height:720}});
const report={name,baseline,sections,version:browser.version(),sourceHashes,errors:[],sim:{},native:{},perf:[],checks:[]};
page.on('pageerror',e=>report.errors.push(e.message));
const url=`http://127.0.0.1:${server.address().port}/chargefront.html?perfDiagnostics=1&endlessFixture=1`;
const helper=f=>readFileSync(resolve('tests/helpers/'+f),'utf8');
async function boot(){await page.goto(url);await page.waitForFunction(()=>!!window.__cf?.renderer,undefined,{timeout:120000});}
async function startCampaign(){
 await campaignClick(page);await page.locator('[data-sound-mode="full"]').click();await page.locator('#btn-sound-start').click();
 await page.waitForFunction(()=>__cf.intro&&!__cf.intro.prewarmPending,undefined,{timeout:120000});await page.keyboard.press('Enter');
 await page.evaluate(()=>{const c=__cf;c.setNoSpawn(true);c.setNoAggro(true);c.setInvulnerable(true);c.clearTestEnemies();c.suppressAbilityAutonomy(1e6);for(let i=0;i<3;i++)c.completeMission();});
}
const installHelpers=async()=>{await page.evaluate(helper('squad-formation-sim.js'));await page.evaluate(helper('squad-formation-scenarios.js'));};
const rec=(group,key,row,checks)=>{report[group][key]=row;console.log(group.toUpperCase(),name,baseline?'before':'after',key,JSON.stringify(row).slice(0,900));if(!baseline&&checks){try{checks(row);report.checks.push({key,pass:true});console.log('CHECK PASS',key);}catch(e){report.checks.push({key,pass:false,message:e.message});console.log('CHECK FAIL',key,e.message);}}};
const press=async(k,ms=120)=>{await page.keyboard.down(k);await page.waitForTimeout(ms);await page.keyboard.up(k);};
try{
 await boot();await startCampaign();await installHelpers();
 report.formationActive=await page.evaluate(()=>!!window.__cp4f);
 if(sections.includes('sim')){
  await page.evaluate(()=>{__cf.startMission('sample_zero','mission_select');__cf.skipIntro();__cf.pause(true);});
  for(const key of ['openRecovery','corridor','corridorNarrow','doorway','doorwayNarrow','combatToFollow','playerLeavesDuringEngagement','pursuitMemory','evasionTether','holdRevive','reviveAssist','combatDuringFollow','reversal','modeFlicker','combatSpotBlocked','defenseRegroup','holdToAssistOpen','roleSpacing'].filter(k=>!arg('only','')||arg('only','').split(',').includes(k))){
   const row=await page.evaluate(k=>{try{return __scn[k]()}finally{__sim.end()}},key);
   rec('sim',key,row,baseline?null:checkSim[key]);
  }
  // Endless: same role-spacing fixture with the weapon-dependent preferred ranges.
  await page.evaluate(()=>{__cf.startEndlessMode();__cf.pause(true);});await page.evaluate(()=>__cf.waitCombatPreparation());
  const row=await page.evaluate(()=>{try{return __scn.roleSpacing(20)}finally{__sim.end()}});
  if(!arg('only','')||arg('only','').includes('roleSpacing'))rec('sim','roleSpacingEndless',row,baseline?null:checkSim.roleSpacingEndless);
 }
 if(sections.includes('native')){
  await boot();await startCampaign();await installHelpers();
  const start=(m,x,y,yaw,squadPos)=>page.evaluate(({m,x,y,yaw,squadPos})=>{const c=__cf;c.startMission(m,'mission_select');c.skipIntro();c.pause(true);c.setNoSpawn(true);c.setNoAggro(true);c.setInvulnerable(true);c.clearTestEnemies();c.suppressAbilityAutonomy(1e6);
   c.move(x-c.player.pos.x,y-c.player.pos.y);c.player.yaw=yaw;c.player.pitch=0;c.player.lastMoveYaw=yaw;
   for(let i=0;i<3;i++){const p=squadPos[i],s=c.squad[i];s.pos.set(p[0],p[1]);s.z=c.terrainHeight(p[0],p[1]);s.holdPos.set(p[0],p[1]);s.squadNav=null;s.target=null;s.lastSeenTarget=null;s.downed=false;s.hp=s.maxHp;}
   window.__nrec={samples:[],maxStep:0,nan:0,crowdMax:0,crowd:0,stall:[0,0,0],stallMax:0,minPairPortal:99,last:null,plans0:__cp4nav.stats().plans};
   if(window.__nrecTimer)clearInterval(window.__nrecTimer);
   const portalsY=[618,660,684,690,704,735];
   window.__nrecTimer=setInterval(()=>{const R=__nrec,live=c.squad,now=performance.now();
    const pos=live.map(m=>[m.pos.x,m.pos.y]);if(pos.some(p=>!Number.isFinite(p[0])||!Number.isFinite(p[1])))R.nan++;
    if(R.last){live.forEach((m,i)=>{const d=Math.hypot(pos[i][0]-R.last.pos[i][0],pos[i][1]-R.last.pos[i][1]);R.maxStep=Math.max(R.maxStep,d);
      const s=m.formationSpot(),far=Math.hypot(s.x-m.pos.x,s.y-m.pos.y)>6&&!m.downed;const dt=(now-R.last.t)/1000;if(far&&d<0.05)R.stall[i]+=dt;else R.stall[i]=0;R.stallMax=Math.max(R.stallMax,R.stall[i]);});
      let crowd=false;for(let a=0;a<3;a++)for(let b=a+1;b<3;b++){const d=Math.hypot(pos[a][0]-pos[b][0],pos[a][1]-pos[b][1]);if(d<1.3)crowd=true;
       if(portalsY.some(py=>Math.abs(pos[a][1]-py)<4&&Math.abs(pos[b][1]-py)<4&&pos[a][0]>350&&pos[a][0]<370))R.minPairPortal=Math.min(R.minPairPortal,d);}
      R.crowd=crowd?R.crowd+(now-R.last.t)/1000:0;R.crowdMax=Math.max(R.crowdMax,R.crowd);}
    R.last={pos,t:now};R.samples.push({t:Math.round(now),p:[c.player.pos.x,c.player.pos.y],s:pos,mode:live.map(m=>m.aiMode),cmd:c.command});if(R.samples.length>1200)R.samples.shift();},50);
   c.pause(false);},{m,x,y,yaw,squadPos});
  const nstats=()=>page.evaluate(()=>{const R=__nrec;return {maxStep:+R.maxStep.toFixed(3),nan:R.nan,crowdMax:+R.crowdMax.toFixed(2),stallMax:+R.stallMax.toFixed(2),minPairPortal:R.minPairPortal,plans:__cp4nav.stats().plans-R.plans0,failed:__cp4nav.stats().failedPlans};});
  const playerDist=()=>page.evaluate(()=>__cf.squad.map(m=>+Math.hypot(m.pos.x-__cf.player.pos.x,m.pos.y-__cf.player.pos.y).toFixed(2)));
  // --- N1 native ASSIST/SPREAD/HOLD in open ground -----------------------------------------------------
  if(!nOnly||nOnly==='commands'){
   await start('sample_zero',400,420,0,[[394,416],[394,424],[391,420]]);
   await page.evaluate(()=>{const all=__cf.solidsForTest();window.__kept=all.slice();all.length=0;});
   const row={};
   await press('5');row.cmdSpread=await page.evaluate(()=>__cf.command);await page.waitForTimeout(9000);row.spreadDist=await playerDist();
   await press('4');row.cmdAssist=await page.evaluate(()=>__cf.command);await page.waitForTimeout(9000);row.assistDist=await playerDist();
   await press('6');row.cmdHold=await page.evaluate(()=>__cf.command);
   const p1=await page.evaluate(()=>__cf.squad.map(m=>[m.pos.x,m.pos.y]));await page.evaluate(()=>__cf.move(45,0));await page.waitForTimeout(5000);
   const p2=await page.evaluate(()=>__cf.squad.map(m=>[m.pos.x,m.pos.y]));row.holdDrift=p1.map((p,i)=>+Math.hypot(p[0]-p2[i][0],p[1]-p2[i][1]).toFixed(2));
   const t0=Date.now();await press('4');let regroup=null;while(Date.now()-t0<30000){const d=await playerDist();if(d.every(v=>v<9)){regroup=(Date.now()-t0)/1000;break;}await page.waitForTimeout(200);}
   row.holdToAssistRegroupS=regroup;row.stats=await nstats();
   await page.evaluate(()=>{const all=__cf.solidsForTest();all.length=0;all.push(...window.__kept);});
   rec('native','commands',row,baseline?null:checkNative.commands);
  }
  // --- N2 rapid command switching while walking ---------------------------------------------------------
  if(!nOnly||nOnly==='rapidSwitch'){
   await start('sample_zero',400,420,0,[[394,416],[394,424],[391,420]]);
   await page.evaluate(()=>{const all=__cf.solidsForTest();window.__kept=all.slice();all.length=0;});
   await page.keyboard.down('w');const keys=['4','5','6'];let seed=7;const rnd=()=>{seed=(seed*1103515245+12345)&0x7fffffff;return seed/0x7fffffff;};
   const seq=[];for(let i=0;i<45;i++){const k=keys[Math.floor(rnd()*3)];seq.push(k);await page.keyboard.down(k);await page.waitForTimeout(16);await page.keyboard.up(k);await page.waitForTimeout(24);}
   await page.keyboard.up('w');await press('4');
   const row={sequence:seq.join(''),finalCommand:await page.evaluate(()=>__cf.command)};
   await page.waitForTimeout(12000);row.dist=await playerDist();row.stats=await nstats();
   row.modes=await page.evaluate(()=>__cf.squadInfo().map(m=>m.mode));
   await page.evaluate(()=>{const all=__cf.solidsForTest();all.length=0;all.push(...window.__kept);});
   rec('native','rapidSwitch',row,baseline?null:checkNative.rapidSwitch);
  }
  // --- N3 HOLD -> ASSIST through the M3 doorways ----------------------------------------------------------
  if(!nOnly||nOnly==='holdToAssistFacility'){
   await start('sample_zero',360,608,Math.PI/2,[[356,640],[360,642],[364,640]]);
   await press('6');const row={cmdHold:await page.evaluate(()=>__cf.command)};
   await page.keyboard.down('w');try{await page.waitForFunction(()=>{__cf.player.yaw=Math.PI/2;return __cf.player.pos.y>724;},undefined,{timeout:60000});}finally{await page.keyboard.up('w');}
   row.holdAnchorsKept=await page.evaluate(()=>__cf.squad.map(m=>Math.hypot(m.pos.x-m.holdPos.x,m.pos.y-m.holdPos.y)<1.2));
   await press('4');const t0=Date.now();let arrived=null,samples=[];
   while(Date.now()-t0<60000){const d=await playerDist();const y=await page.evaluate(()=>__cf.squad.map(m=>m.pos.y));if(d.every(v=>v<14)&&y.every(v=>v>700)){arrived=(Date.now()-t0)/1000;break;}await page.waitForTimeout(250);}
   row.arrivedS=arrived;row.stats=await nstats();row.final=await page.evaluate(()=>__cf.squadInfo().map(m=>({n:m.name,mode:m.mode,p:[+m.position.x.toFixed(1),+m.position.y.toFixed(1)]})));
   row.inSolid=await page.evaluate(()=>__cf.squad.filter(m=>__cf.insideSolid(m.pos.x,m.pos.y)).length);
   row.nav=await page.evaluate(()=>__cf.squadNavigationInfo().members.map(m=>({n:m.name,status:m.status,plans:m.plans,blockedFor:+(m.blockedFor||0).toFixed(2)})));
   rec('native','holdToAssistFacility',row,baseline?null:checkNative.holdToAssistFacility);
  }
  // --- N4 door state change during the command transition (M3 bio-lab door) -----------------------------
  if(!nOnly||nOnly==='doorChangeDuringTransition'){
   await start('sample_zero',360,608,Math.PI/2,[[356,640],[360,642],[364,640]]);
   await press('6');
   await page.keyboard.down('w');try{await page.waitForFunction(()=>{__cf.player.yaw=Math.PI/2;return __cf.player.pos.y>672;},undefined,{timeout:60000});}finally{await page.keyboard.up('w');}
   const row={};
   await page.evaluate(()=>{const d=__cf.facilityDoors.find(d=>d.id==='bio_lab');window.__bio=d;window.__bioPrev=!!d.locked;d.locked=true;});
   await press('4');
   // locked for 5 s: nobody may be past the door line unless already there; nobody inside a solid
   await page.waitForTimeout(5000);
   row.lockedWindow=await page.evaluate(()=>({crossed:__cf.squad.filter(m=>m.pos.y>661).length,inSolid:__cf.squad.filter(m=>__cf.insideSolid(m.pos.x,m.pos.y)).length,locked:!!__bio.locked,status:__cf.squadNavigationInfo().members.map(m=>m.status)}));
   await page.evaluate(()=>{__bio.locked=__bioPrev;});
   const t0=Date.now();let arrived=null;while(Date.now()-t0<40000){const d=await playerDist();if(d.every(v=>v<14)){arrived=(Date.now()-t0)/1000;break;}await page.waitForTimeout(250);}
   row.arrivedAfterUnlockS=arrived;row.stats=await nstats();row.inSolidEnd=await page.evaluate(()=>__cf.squad.filter(m=>__cf.insideSolid(m.pos.x,m.pos.y)).length);
   rec('native','doorChangeDuringTransition',row,baseline?null:checkNative.doorChange);
  }
  await page.evaluate(()=>clearInterval(window.__nrecTimer));
 }
 if(sections.includes('perf')){
  await boot();await startCampaign();await installHelpers();
  // Combined squad AI/navigation cost per rendered frame: wraps the complete SquadMember.update() call.
  const instrument=()=>page.evaluate(()=>{const proto=__cf.squad[0].constructor.prototype;if(!proto.__upd){proto.__upd=proto.update;window.__costs=[];window.__frameId=0;const f=()=>{__frameId++;requestAnimationFrame(f)};requestAnimationFrame(f);
   proto.update=function(){const t=performance.now();try{return proto.__upd.apply(this,arguments)}finally{const last=__costs.at(-1),ms=performance.now()-t;if(last?.frame===__frameId)last.ms+=ms;else{__costs.push({frame:__frameId,ms});if(__costs.length>20000)__costs.shift();}}};}__costs.length=0;});
  const summary=(label,x,y,enemies,movePlayer)=>page.evaluate(async({label,x,y,enemies})=>{const c=__cf;window.__perfLabel=label;return label;},{label,x,y,enemies});
  const runPerf=async(label,setup,seconds=12)=>{
   await page.evaluate(setup);await instrument();await page.waitForTimeout(2500);await page.evaluate(()=>{__costs.length=0;__cfPerf.reset();});
   // player sweeps back and forth so formation, navigation and combat all stay active
   const t0=Date.now();let i=0;while(Date.now()-t0<seconds*1000){await page.evaluate(i=>{const c=__cf;c.player.yaw=(Math.floor(i/6)%2)?Math.PI:0;},i++);await page.keyboard.down('w');await page.waitForTimeout(500);await page.keyboard.up('w');}
   const row=await page.evaluate(label=>{const v=__costs.map(s=>s.ms).sort((a,b)=>a-b),q=p=>v[Math.floor((v.length-1)*p)]||0;return {label,frames:v.length,squadMs:{p50:q(.5),p95:q(.95),p99:q(.99),max:v.at(-1)||0,mean:v.reduce((a,b)=>a+b,0)/Math.max(1,v.length)},frame:__cfPerf.summary(),nav:__cf.squadNavigationInfo?.()?.timing};},label);
   report.perf.push(row);console.log('PERF',name,baseline?'before':'after',label,JSON.stringify({squadMs:row.squadMs,framesP95:row.frame.p95Ms}));
  };
  await runPerf('campaign-m3-hall-12-enemies',()=>{const c=__cf;c.startMission('sample_zero','mission_select');c.skipIntro();c.pause(true);c.setNoSpawn(true);c.setNoAggro(false);c.setInvulnerable(true);c.clearTestEnemies();c.suppressAbilityAutonomy(1e6);
   c.move(360-c.player.pos.x,640-c.player.pos.y);c.player.yaw=Math.PI/2;for(let i=0;i<3;i++){const s=c.squad[i];s.pos.set(356+i*3,632);s.z=c.terrainHeight(s.pos.x,s.pos.y);s.squadNav=null;}
   for(let i=0;i<12;i++){const e=c.spawnTestEnemy(['skitter','drone','brute'][i%3],-30+Math.cos(i*2)*14,22+Math.sin(i*2)*8);e.hp=e.maxHp=1e8;e.attackT=e.spitT=e.specialT=1e8;e.speed=0;}c.pause(false);});
  await runPerf('endless-12-enemies',()=>{const c=__cf;c.startEndlessMode();c.pause(true);c.setNoSpawn(true);c.setNoAggro(false);c.setInvulnerable(true);c.clearTestEnemies();c.suppressAbilityAutonomy(1e6);
   for(let i=0;i<12;i++){const e=c.spawnTestEnemy(['skitter','drone','brute'][i%3],-30+Math.cos(i*2)*14,22+Math.sin(i*2)*8);e.hp=e.maxHp=1e8;e.attackT=e.spitT=e.specialT=1e8;e.speed=0;}c.pause(false);});
 }
 assert.deepEqual(report.errors,[]);assert.deepEqual(report.checks.filter(c=>!c.pass),[],'candidate assertions');report.passed=true;
}catch(e){report.failure=e.stack;throw e;}finally{writeFileSync(resolve(out,'report.json'),JSON.stringify(report,null,2));await browser.close();await new Promise(r=>server.close(r));}
console.log('PASS CP4-C browser',name,baseline?'before':'after',sections.join('+'));
