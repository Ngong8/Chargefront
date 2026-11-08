// CP3-E-A2: records the REAL audio device output (WASAPI loopback) while the game runs sustained
// combat, plus in-page instrumentation of the media/Web Audio paths and main-thread timing.
//   node tests/cp3ea2-device.mjs <edge|firefox> --scheme=file|http --html=<file> --label=<name> [--seconds=24] [--music=0.5] [--stress]
// file   = native file:// load of a project-root HTML (the way the game is actually played)
// http   = localhost server (Web Audio buffers decode); CDN modules are redirected to cached copies.
import {readFileSync,writeFileSync,mkdirSync,existsSync,rmSync} from 'node:fs';
import {createServer} from 'node:http';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {spawn} from 'node:child_process';
const {chromium,firefox}=await import(pathToFileURL(process.env.PLAYWRIGHT_PACKAGE));
const arg=(k,d)=>{const a=process.argv.find(x=>x.startsWith('--'+k+'='));return a?a.slice(k.length+3):d;};
const name=process.argv.includes('firefox')?'firefox':'edge',scheme=arg('scheme','file'),label=arg('label',name+'-'+scheme),htmlFile=arg('html','chargefront.html');
const seconds=+arg('seconds',24),musicVol='default',stress=process.argv.includes('--stress');
const root=process.cwd(),out=resolve('_playtest/m43/cp3/e-a2/device',label);mkdirSync(out,{recursive:true});
const loopScript=process.env.LOOPBACK_PS1;
let server,url;
if(scheme==='http'){
 let html=readFileSync(htmlFile,'utf8').replace('https://unpkg.com/three@0.160.0/build/three.module.js','/_playtest/m43/cp3/e-a/runtime/three.js').replace('https://cdn.jsdelivr.net/npm/littlejsengine@1.18.25/dist/littlejs.esm.min.js','/_playtest/m43/cp3/e-a/runtime/littlejs.js');
 server=createServer((req,res)=>{try{const p=resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(!p.startsWith(root))throw Error();res.setHeader('Content-Type',p.endsWith('.html')?'text/html':p.endsWith('.js')?'text/javascript':p.endsWith('.wav')?'audio/wav':p.endsWith('.ogg')?'audio/ogg':p.endsWith('.mp3')?'audio/mpeg':'application/octet-stream');res.end(p.endsWith('chargefront.html')?html:readFileSync(p));}catch{res.statusCode=404;res.end();}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 // serve the requested HTML at /chargefront.html so relative paths and module patching stay identical
 url=`http://127.0.0.1:${server.address().port}/chargefront.html?perfDiagnostics=1&endlessFixture=1`;
}else url=pathToFileURL(resolve(htmlFile)).href+'?perfDiagnostics=1&endlessFixture=1';
const browser=await(name==='edge'?chromium:firefox).launch(name==='edge'?{headless:false,executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',args:['--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required'],ignoreDefaultArgs:['--mute-audio']}:{headless:false,firefoxUserPrefs:{'media.autoplay.default':0}});
const page=await browser.newPage({viewport:{width:1280,height:720}}),report={label,name,scheme,htmlFile,seconds,musicVol,stress,errors:[]};
page.on('pageerror',e=>report.errors.push(e.message));
await page.addInitScript(()=>{
 const P=HTMLMediaElement.prototype,play=P.play,desc=Object.getOwnPropertyDescriptor(P,'currentTime');
 const S=window.__media={plays:0,playMs:0,maxPlayMs:0,seeks:0,seekMs:0,maxSeekMs:0,peakPlaying:0,els:new Set(),sfxPlays:0};
 P.play=function(){const t=performance.now(),r=play.apply(this,arguments),d=performance.now()-t;S.plays++;S.playMs+=d;S.maxPlayMs=Math.max(S.maxPlayMs,d);S.els.add(this);return r;};
 Object.defineProperty(P,'currentTime',{configurable:true,get(){return desc.get.call(this);},set(v){const t=performance.now();desc.set.call(this,v);const d=performance.now()-t;S.seeks++;S.seekMs+=d;S.maxSeekMs=Math.max(S.maxSeekMs,d);}});
 window.__frames=[];window.__long=[];let last=performance.now();const tick=t=>{window.__frames.push(t-last);last=t;requestAnimationFrame(tick);};requestAnimationFrame(tick);
 try{new PerformanceObserver(l=>{for(const e of l.getEntries())window.__long.push([e.startTime,e.duration]);}).observe({entryTypes:['longtask']});}catch{}
});
const lb={proc:null,done:null};
try{
 await page.goto(url,{waitUntil:'domcontentloaded',timeout:120000});await page.waitForFunction(()=>window.__cf?.renderer,undefined,{timeout:120000});
 report.mode=await page.evaluate(()=>navigator.userAgent);
 await page.evaluate(()=>{const c=__cf;c.startEndlessMode();c.setNoSpawn(true);c.setInvulnerable(true);c.clearTestEnemies();c.move(400-c.player.pos.x,435-c.player.pos.y);for(let i=0;i<14;i++){const a=i*Math.PI/7,e=c.spawnTestEnemy(i%3?'drone':'brute',Math.cos(a)*26,Math.sin(a)*26);e.hp=e.maxHp=100000;e.unburrowing=false;e.skySpawnT=0;}c.pause(false);});
 await page.mouse.click(640,360);await page.waitForTimeout(500);
 await page.waitForFunction(()=>__cf.sfxDebug,undefined,{timeout:30000});
 if(scheme==='http')await page.waitForFunction(()=>__cf.sfxDebug.webAudioBuffers>45,undefined,{timeout:60000}).catch(()=>{});
 report.sfxMode=await page.evaluate(()=>__cf.sfxDebug.mode);console.log(label,'path:',report.sfxMode);
 // loopback recorder
 const wav=resolve(out,'device.wav'),ready=resolve(out,'ready.txt');if(existsSync(ready))rmSync(ready);
 lb.proc=spawn('powershell',['-NoProfile','-ExecutionPolicy','Bypass','-File',loopScript,'-Out',wav,'-Seconds',String(seconds+4),'-Ready',ready],{stdio:'inherit'});
 lb.done=new Promise(r=>lb.proc.on('exit',r));
 for(let i=0;i<100&&!existsSync(ready);i++)await new Promise(r=>setTimeout(r,100));
 await page.evaluate(()=>{window.__frames.length=0;window.__long.length=0;const S=__media;S.plays=S.playMs=S.maxPlayMs=S.seeks=S.seekMs=S.maxSeekMs=S.peakPlaying=0;window.__ctxStats0=null;});
 const ctxStats=()=>page.evaluate(()=>{const dbg=__cf.sfxDebug;return {sfx:dbg.mixer,state:dbg.ctxState};});
 const samples=[];const t0=Date.now();
 await page.keyboard.down('w');await page.mouse.down();
 let i=0;
 while((Date.now()-t0)/1000<seconds){
  i++;
  if(i%10===0)await page.keyboard.press(String(i%20===0?1:2));      // weapon swaps (real input)
  if(i%17===0){await page.keyboard.press('r');}
  if(stress)await page.evaluate(i=>{const c=__cf;for(const k of ['laserShot','scatterShot','arcShot','plasmaShot','laserSparks','unitHit','armorHit','droneHit','enemyDie'])c.playSfx(k,.8,1,c.player.pos.x+8,c.player.pos.y);if(i%4===0)c.playSfx('explode',1,1,c.player.pos.x+15,c.player.pos.y);},i);
  await page.waitForTimeout(250);
  samples.push(await page.evaluate(()=>{const S=__media;let playing=0;for(const e of S.els)if(!e.paused&&!e.ended)playing++;S.peakPlaying=Math.max(S.peakPlaying,playing);return {t:performance.now(),playing,mixer:__cf.sfxDebug.mixer};}));
 }
 await page.mouse.up();await page.keyboard.up('w');
 const inpage=await page.evaluate(()=>{const f=[...window.__frames].sort((a,b)=>a-b),q=p=>f[Math.min(f.length-1,Math.floor(f.length*p))];const S=__media;return {frames:{n:f.length,p50:q(.5),p95:q(.95),p99:q(.99),max:f[f.length-1],over50:f.filter(x=>x>50).length,over100:f.filter(x=>x>100).length},longTasks:window.__long.length,longTaskMaxMs:Math.max(0,...window.__long.map(x=>x[1])),longTaskTotalMs:window.__long.reduce((a,x)=>a+x[1],0),media:{plays:S.plays,avgPlayMs:S.plays?S.playMs/S.plays:0,maxPlayMs:S.maxPlayMs,seeks:S.seeks,avgSeekMs:S.seeks?S.seekMs/S.seeks:0,maxSeekMs:S.maxSeekMs,peakPlaying:S.peakPlaying},sfx:__cf.sfxDebug.mixer};});
 Object.assign(report,inpage);report.peakConcurrentMedia=Math.max(...samples.map(s=>s.playing));
 await lb.done;report.loopback=JSON.parse(readFileSync(resolve(out,'device.wav.json'),'utf8').replace(/^\uFEFF/,''));
 console.log(JSON.stringify({label,path:report.sfxMode,frames:report.frames,longTasks:report.longTasks,media:report.media,sfx:report.sfx,loop:report.loopback}));
}finally{writeFileSync(resolve(out,'report.json'),JSON.stringify(report,null,2));await browser.close();if(server){server.closeAllConnections();await new Promise(r=>server.close(r));}}
