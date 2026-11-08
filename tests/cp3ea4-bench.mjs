// CP3-E-A4: SFX mix-profile / timing experiment bench.  Scripted, repeatable heavy combat
// (player gun, squad volleys, drone fire + damage, explosions) through the REAL game audio path,
// tapped before the output device so loudness, peak and clipping are measured sample-accurately.
//   node tests/cp3ea4-bench.mjs <edge|firefox> --label=<name> [--scheme=http|file] [--sfx=0.55]
//        [--query="sfxMix=restore&sfxLatency=150&sfxLead=150"] [--profile='{"input":.8,...}']
//        [--seconds=20] [--cpuload=0] [--enemies] [--force=fallback] [--html=chargefront.html]
// http  = patched copy served from localhost (CDN modules -> cached runtime copies; Web Audio decodes)
// file  = native file:// (Edge falls back to HTMLAudio; Firefox uses Web Audio)
// Output: _playtest/m43/cp3/e-a4/bench/<label>/report.json
import {readFileSync,writeFileSync,mkdirSync,rmSync} from 'node:fs';
import {createServer} from 'node:http';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {spawn} from 'node:child_process';
const {chromium,firefox}=await import(pathToFileURL(process.env.PLAYWRIGHT_PACKAGE));
const arg=(k,d)=>{const a=process.argv.find(x=>x.startsWith('--'+k+'='));return a?a.slice(k.length+3):d;};
const name=process.argv.includes('firefox')?'firefox':'edge',scheme=arg('scheme','http'),label=arg('label',name),sfxVol=+arg('sfx',0.55),query=arg('query',''),seconds=+arg('seconds',20),cpuload=+arg('cpuload',0),enemies=process.argv.includes('--enemies'),force=arg('force',''),stress=process.argv.includes('--stress'),probeOnly=process.argv.includes('--probe-only');
const htmlFile=arg('html','chargefront.html'),profile=arg('profile',null);
const root=process.cwd(),out=resolve('_playtest/m43/cp3/e-a4/bench',label);mkdirSync(out,{recursive:true});
let html=readFileSync(htmlFile,'utf8');
if(profile){const re=/    restore:  \{[^\n]*\},/;if(!re.test(html))throw Error('restore profile line not found');const p=JSON.parse(profile);html=html.replace(re,'    restore:  '+JSON.stringify({input:.45,output:.8,threshold:-6,knee:6,ratio:12,attack:.003,release:.12,fallback:.36,...p})+',');}
html=html.replace('output.connect(ctx.destination);','output.connect(window.sfxTapTarget||ctx.destination);');
html=html.replace(/(<script type="module">[\s\S]*?)(<\/script>)/,(_,body,end)=>body+'\nwindow.audioFixture={context:ensureSfxCtx,forceFallback:()=>{for(const k in fileSfx)fileSfx[k]=[];},options:opts,music,pools:fileSfxAudio};\n'+end);
let server,url,tmp;
const q='perfDiagnostics=1&endlessFixture=1'+(query?'&'+query:'');
if(scheme==='http'){
 html=html.replace('https://unpkg.com/three@0.160.0/build/three.module.js','/_playtest/m43/cp3/e-a/runtime/three.js').replace('https://cdn.jsdelivr.net/npm/littlejsengine@1.18.25/dist/littlejs.esm.min.js','/_playtest/m43/cp3/e-a/runtime/littlejs.js');
 server=createServer((req,res)=>{try{const p=resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(!p.startsWith(root))throw Error();const t=p.endsWith('.html')?'text/html':p.endsWith('.js')?'text/javascript':p.endsWith('.wav')?'audio/wav':p.endsWith('.ogg')?'audio/ogg':p.endsWith('.mp3')?'audio/mpeg':'application/octet-stream';res.setHeader('Content-Type',t);res.end(p.endsWith('chargefront.html')?html:readFileSync(p));}catch{res.statusCode=404;res.end();}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));url=`http://127.0.0.1:${server.address().port}/chargefront.html?${q}`;
}else{tmp=resolve(root,'_a4_variant.html');writeFileSync(tmp,html);url=pathToFileURL(tmp).href+'?'+q;}
const loads=[];for(let i=0;i<cpuload;i++)loads.push(spawn(process.execPath,['-e','for(;;){}'],{stdio:'ignore'}));
const browser=await(name==='edge'?chromium:firefox).launch(name==='edge'?{headless:false,executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',args:['--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required'],ignoreDefaultArgs:['--mute-audio']}:{headless:false,firefoxUserPrefs:{'media.autoplay.default':0}});
const page=await browser.newPage({viewport:{width:1280,height:720}}),report={label,name,scheme,sfxVol,query,profile,seconds,cpuload,enemies,stress,url:url.replace(/^.*\//,''),errors:[]};
page.on('pageerror',e=>report.errors.push(e.message));
await page.addInitScript(()=>{
 let a=0x9e3779b9;Math.random=()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
 const P=HTMLMediaElement.prototype,play=P.play;window.__els=new Set();
 P.play=function(){window.__els.add(this);if(window.__tap)window.__tap(this);return play.apply(this,arguments);};
 window.__frames=[];let last=performance.now();const tick=t=>{window.__frames.push(t-last);last=t;requestAnimationFrame(tick);};requestAnimationFrame(tick);
});
try{
 await page.goto(url,{waitUntil:'domcontentloaded',timeout:120000});
 await page.waitForFunction(()=>window.__cf?.renderer,undefined,{timeout:120000});
 await page.evaluate(vol=>{audioFixture.context();audioFixture.options.soundMode='full';audioFixture.options.sfxVol=vol;},sfxVol);
 if(scheme==='http')await page.waitForFunction(()=>__cf.sfxDebug.webAudioBuffers>=56,undefined,{timeout:90000}).catch(()=>{});
 if(force==='fallback')await page.evaluate(()=>audioFixture.forceFallback());
 report.path=await page.evaluate(()=>__cf.sfxDebug.mode);
 const setup=await page.evaluate(async()=>{
  const ctx=audioFixture.context();await Promise.race([ctx.resume(),new Promise(r=>setTimeout(r,8000))]);
  const code=`class Tap extends AudioWorkletProcessor{constructor(){super();this.w=[];this.cur={pm:0,ps:0,px:0,ss:0,clip:0,n:0};this.armed=false;this.port.onmessage=e=>{if(e.data==='arm')this.armed=true;};}
  process(inputs,outputs){const m=inputs[0],s=inputs[1],o=outputs[0];const n=128;for(let c=0;c<o.length;c++){for(let i=0;i<n;i++){const a=(m[c]||m[0]||[])[i]||0,b=(s[c]||s[0]||[])[i]||0,x=a+b;o[c][i]=Math.max(-1,Math.min(1,x));
   if(c===0){const A=Math.abs(a),B=Math.abs(b),X=Math.abs(x);if(A>this.cur.pm)this.cur.pm=A;if(B>this.cur.ps)this.cur.ps=B;if(X>this.cur.px)this.cur.px=X;if(X>=1)this.cur.clip++;this.cur.ss+=b*b;if(this.armed&&B>1e-4){this.armed=false;this.port.postMessage({type:'first',t:currentTime+i/sampleRate});}}}}
   this.cur.n+=n;if(this.cur.n>=4800){this.w.push(this.cur);this.cur={pm:0,ps:0,px:0,ss:0,clip:0,n:0};}
   if(this.w.length>=1){this.port.postMessage({type:'win',data:this.w});this.w=[];}return true;}}registerProcessor('tap',Tap);`;
  await ctx.audioWorklet.addModule(URL.createObjectURL(new Blob([code],{type:'text/javascript'})));
  const node=new AudioWorkletNode(ctx,'tap',{numberOfInputs:2,numberOfOutputs:1,outputChannelCount:[2]});window.__wins=[];window.__first=[];window.__node=node;
  node.port.onmessage=e=>{if(e.data.type==='win')window.__wins.push(...e.data.data);else window.__first.push(e.data.t);};
  const music=new GainNode(ctx),sfx=new GainNode(ctx);music.connect(node,0,0);sfx.connect(node,0,1);node.connect(ctx.destination);
  window.sfxTapTarget=sfx;
  const tapped=new WeakSet();
  window.__tap=el=>{if(tapped.has(el))return;tapped.add(el);try{const s=ctx.createMediaElementSource(el);s.connect(/Music\//.test(decodeURIComponent(el.currentSrc||el.src||''))?music:sfx);}catch(e){}};
  for(const el of window.__els)window.__tap(el);
  if(__cf.sfxDebug.mode!=='web-audio'){for(const k in audioFixture.pools)for(const pool of audioFixture.pools[k])for(const el of pool)window.__tap(el);}
  return {rate:ctx.sampleRate,state:ctx.state};
 });
 report.tap=setup;
 await page.evaluate(en=>{const c=__cf;c.startEndlessMode();c.setNoSpawn(true);c.setInvulnerable(true);c.clearTestEnemies();c.move(400-c.player.pos.x,435-c.player.pos.y);if(en)for(let i=0;i<14;i++){const a=i*Math.PI/7,e=c.spawnTestEnemy(i%3?'drone':'brute',Math.cos(a)*26,Math.sin(a)*26);e.hp=e.maxHp=100000;e.unburrowing=false;e.skySpawnT=0;}c.pause(false);},enemies);
 await page.mouse.click(640,360);await page.waitForTimeout(800);
 await page.evaluate(()=>{audioFixture.music.play('combat',.9);});await page.waitForTimeout(2500);
 report.experiment=await page.evaluate(()=>__cf.sfxDebug.experiment);
 // --- start-latency probes (call -> first non-silent sample at the tap; excludes device output latency)
 report.probes=await page.evaluate(async()=>{
  const ctx=audioFixture.context(),c=__cf,p=c.player.pos,res={local:[],remote:[],hit:[]};
  const quiet=async()=>{for(let t=0;t<60;t++){const w=window.__wins.slice(-3);if(w.length===3&&w.every(x=>x.ps<1e-5))return true;await new Promise(r=>setTimeout(r,100));}return false;};   // previous voice tails must not trigger the probe
  const probe=async(arr,fn)=>{for(let i=0;i<5;i++){await quiet();window.__first.length=0;window.__node.port.postMessage('arm');const t0=ctx.currentTime,w0=performance.now();fn();await new Promise(r=>setTimeout(r,500));if(window.__first.length)arr.push({ctxMs:+((window.__first[0]-t0)*1000).toFixed(1)});}};
  await probe(res.local,()=>c.playSfx('laserShot',.6,1));
  await probe(res.remote,()=>c.playSfx('laserShot',.6,1,p.x+8,p.y));
  await probe(res.hit,()=>c.playSfx('droneHit',.6,1,p.x+6,p.y));
  const ms=a=>a.length?{n:a.length,median:a.map(x=>x.ctxMs).sort((x,y)=>x-y)[a.length>>1],max:Math.max(...a.map(x=>x.ctxMs))}:null;
  return {local:ms(res.local),remote:ms(res.remote),hit:ms(res.hit)};
 });
 console.log(label,'probes',JSON.stringify(report.probes));
 if(probeOnly){report.path=report.path;throw Object.assign(new Error('probe-only'),{probeOnly:true});}
 // --- scripted heavy combat
 await page.evaluate(()=>{window.__wins.length=0;window.__frames.length=0;window.__mus=[];window.__musWait=0;const m=audioFixture.music.el;if(m)m.addEventListener('waiting',()=>window.__musWait++);window.__stats0=(()=>{const s=audioFixture.context().playbackStats;return s?JSON.parse(JSON.stringify(s)):null;})();});
 const counts=await page.evaluate(([sec,stress])=>new Promise(resolveRun=>{
  const c=__cf,p=c.player.pos,t0=performance.now(),n={};
  const at=(dx,dy)=>[p.x+dx,p.y+dy];
  const L=[ // name, period ms, phase ms, fn(i)
   ['player',110,0,i=>c.playSfx('laserShot',.5,1+.04*((i%5)-2))],
   ['playerPlasma',420,50,i=>c.playSfx('plasmaShot',.55,1)],
   ['squadA',130,20,i=>c.playSfx('laserShot',.4,1+.03*(i%3),...at(6,0))],
   ['squadB',140,70,i=>c.playSfx('laserShot',.4,.95+.03*(i%3),...at(-8,3))],
   ['squadC',150,110,i=>c.playSfx('laserShot',.4,1.05,...at(3,-7))],
   ['squadScatter',700,300,i=>c.playSfx('scatterShot',.5,1,...at(-4,5))],
   ['droneFire',300,40,i=>c.playSfx('laserShot',.35,1.35,...at(12*Math.cos(i),12*Math.sin(i)))],
   ['droneHit',200,90,i=>c.playSfx('droneHit',.45,1,...at(9*Math.cos(i*2),9*Math.sin(i*2)))],
   ['damageTaken',250,60,i=>c.playSfx('unitHit',.6,1)],
   ['enemyDie',500,130,i=>c.playSfx('enemyDie',.6,1,...at(10,-6))],
   ['sparks',150,25,i=>c.playSfx('laserSparks',.32,1,...at(7,2))],
   ['explosion',1300,200,i=>c.playSfx('explode',1,1,...at(15,0))],
   ...(stress?[['burst',250,10,i=>{for(const k of ['laserShot','scatterShot','arcShot','plasmaShot','laserSparks','unitHit','armorHit','droneHit','enemyDie'])c.playSfx(k,.8,1,p.x+8,p.y);if(i%4===0)c.playSfx('explode',1,1,p.x+15,p.y);}]]:[]),
  ].map(([name,per,ph,fn])=>({name,per,due:t0+ph,fn,i:0}));
  const id=setInterval(()=>{const now=performance.now();
   for(const l of L)if(now>=l.due){l.fn(l.i++);n[l.name]=(n[l.name]||0)+1;l.due+=l.per;if(l.due<now)l.due=now+l.per;}   // never replay missed triggers
   if(now-t0>sec*1000){clearInterval(id);resolveRun(n);}},5);
  const m=audioFixture.music.el;let last=m?m.currentTime:0,lw=performance.now();
  window.__musIv=setInterval(()=>{if(!m)return;const w=performance.now(),d=m.currentTime-last;window.__mus.push(d/((w-lw)/1000));last=m.currentTime;lw=w;},250);
 }),[seconds,stress]);
 await page.waitForTimeout(700);
 report.triggers=counts;
 const r=await page.evaluate(()=>{clearInterval(window.__musIv);const w=window.__wins.filter(x=>x.n>=4800);const db=v=>v>0?20*Math.log10(v):-120;
  const act=w.filter(x=>Math.sqrt(x.ss/x.n)>1e-3),rms=act.map(x=>Math.sqrt(x.ss/x.n)).sort((a,b)=>a-b);
  const meanPow=act.length?act.reduce((a,x)=>a+x.ss/x.n,0)/act.length:0;
  const fr=window.__frames.slice(5).sort((a,b)=>a-b),q=(a,p)=>a.length?a[Math.min(a.length-1,Math.floor(a.length*p))]:0;
  const mus=window.__mus.slice(2),stall=mus.filter(v=>v<0.8).length;
  const s1=(()=>{const s=audioFixture.context().playbackStats;return s?JSON.parse(JSON.stringify(s)):null;})(),s0=window.__stats0;
  return {windows:w.length,activeWindows:act.length,sfxPeak:Math.max(0,...w.map(x=>x.ps)),sfxPeakDb:db(Math.max(0,...w.map(x=>x.ps))),sfxActiveRmsDb:db(Math.sqrt(meanPow)),sfxMedianRmsDb:db(rms[rms.length>>1]||0),sfxP95RmsDb:db(rms[Math.floor(rms.length*.95)]||0),
   mixPeak:Math.max(0,...w.map(x=>x.px)),clipSamples:w.reduce((a,x)=>a+x.clip,0),musicPeak:Math.max(0,...w.map(x=>x.pm)),
   frames:{n:fr.length,p50:+q(fr,.5).toFixed(1),p95:+q(fr,.95).toFixed(1),max:+Math.max(0,...fr).toFixed(1),over50:fr.filter(x=>x>50).length},
   music:{samples:mus.length,stalledIntervals:stall,minRate:+Math.min(...mus,9).toFixed(2),waitingEvents:window.__musWait},
   underruns:s0&&s1?{events:s1.underrunEvents-s0.underrunEvents,seconds:+(s1.underrunDuration-s0.underrunDuration).toFixed(4)}:null,
   mixer:__cf.sfxDebug.mixer,active:__cf.sfxDebug.active};
 });
 report.result=r;
 console.log(JSON.stringify({label,path:report.path,sfxVol,exp:report.experiment&&{mix:report.experiment.mix,lat:report.experiment.latencyMs,lead:report.experiment.leadMs,base:report.experiment.baseLatency,outLat:report.experiment.outputLatency},
  peakDb:+r.sfxPeakDb.toFixed(1),rmsDb:+r.sfxActiveRmsDb.toFixed(1),medDb:+r.sfxMedianRmsDb.toFixed(1),p95Db:+r.sfxP95RmsDb.toFixed(1),mixPeak:+r.mixPeak.toFixed(3),clip:r.clipSamples,underruns:r.underruns,mixer:{started:r.mixer.started,dropped:r.mixer.dropped,stolen:r.mixer.stolen,peakVoices:r.mixer.peakVoices,reduction:+(r.mixer.reduction||0).toFixed(1)},frames:r.frames,music:r.music}));
}catch(e){if(!e.probeOnly)throw e;}finally{
 writeFileSync(resolve(out,'report.json'),JSON.stringify(report,null,2));
 await browser.close();for(const l of loads)l.kill();if(server){server.closeAllConnections();await new Promise(r=>server.close(r));}if(tmp)rmSync(tmp,{force:true});
}
