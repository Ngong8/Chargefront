// CP3-E-A2: combined-mix level audit. Taps the REAL game audio graph while sustained combat runs:
//   - music (HTMLAudioElement)               -> worklet input 0
//   - file SFX: HTML media fallback elements -> worklet input 1   (what native file:// uses)
//     and/or Web Audio SFX bus               -> worklet input 1   (--path=webaudio; what http uses)
// The worklet sums them exactly like an output device would and counts samples at/over full scale.
//   node tests/cp3ea2-mix.mjs <edge|firefox> --html=<file> --label=<name> [--path=fallback|webaudio] [--seconds=24] [--stress] [--sfx=0.55]
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {createServer} from 'node:http';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const {chromium,firefox}=await import(pathToFileURL(process.env.PLAYWRIGHT_PACKAGE));
const arg=(k,d)=>{const a=process.argv.find(x=>x.startsWith('--'+k+'='));return a?a.slice(k.length+3):d;};
const name=process.argv.includes('firefox')?'firefox':'edge',htmlFile=arg('html','chargefront.html'),label=arg('label',name),path=arg('path','fallback'),seconds=+arg('seconds',24),stress=process.argv.includes('--stress');
const sfxVol=arg('sfx',null);
const root=process.cwd(),out=resolve('_playtest/m43/cp3/e-a2/mix',label);mkdirSync(out,{recursive:true});
let html=readFileSync(htmlFile,'utf8').replace('https://unpkg.com/three@0.160.0/build/three.module.js','/_playtest/m43/cp3/e-a/runtime/three.js').replace('https://cdn.jsdelivr.net/npm/littlejsengine@1.18.25/dist/littlejs.esm.min.js','/_playtest/m43/cp3/e-a/runtime/littlejs.js');
// Web Audio SFX bus goes to the tap's input 1 instead of the destination (only when a tap exists).
html=html.replace('output.connect(ctx.destination);','output.connect(window.sfxTapTarget||ctx.destination);');
html=html.replace(/(<script type="module">[\s\S]*?)(<\/script>)/,(_,body,end)=>body+'\nwindow.audioFixture={context:ensureSfxCtx,forceFallback:()=>{for(const k in fileSfx)fileSfx[k]=[];},options:opts,music,pools:fileSfxAudio};\n'+end);
const server=createServer((req,res)=>{try{const p=resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(!p.startsWith(root))throw Error();res.setHeader('Content-Type',p.endsWith('.html')?'text/html':p.endsWith('.js')?'text/javascript':p.endsWith('.wav')?'audio/wav':p.endsWith('.ogg')?'audio/ogg':p.endsWith('.mp3')?'audio/mpeg':'application/octet-stream');res.end(p.endsWith('chargefront.html')?html:readFileSync(p));}catch{res.statusCode=404;res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const browser=await(name==='edge'?chromium:firefox).launch(name==='edge'?{headless:false,executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',args:['--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required'],ignoreDefaultArgs:['--mute-audio']}:{headless:false,firefoxUserPrefs:{'media.autoplay.default':0}});
const page=await browser.newPage({viewport:{width:1280,height:720}}),report={label,name,htmlFile,path,seconds,stress,errors:[]};
page.on('pageerror',e=>report.errors.push(e.message));
await page.addInitScript(()=>{
 const P=HTMLMediaElement.prototype,play=P.play;window.__els=new Set();
 P.play=function(){window.__els.add(this);if(window.__tap)window.__tap(this);return play.apply(this,arguments);};
});
try{
 await page.goto(`http://127.0.0.1:${server.address().port}/chargefront.html?perfDiagnostics=1&endlessFixture=1`,{waitUntil:'domcontentloaded',timeout:120000});
 await page.waitForFunction(()=>window.__cf?.renderer,undefined,{timeout:120000});
 await page.evaluate(([sfx,path])=>{audioFixture.context();audioFixture.options.soundMode='full';if(sfx!==null)audioFixture.options.sfxVol=+sfx;if(path==='fallback'){}},[sfxVol,path]);
 await page.waitForFunction(()=>__cf.sfxDebug.webAudioBuffers>=56,undefined,{timeout:90000}).catch(()=>{});
 if(path==='fallback')await page.evaluate(()=>audioFixture.forceFallback());
 // tap context: a dedicated context (media elements cannot be re-routed into the game's SFX context safely)
 const setup=await page.evaluate(async(path)=>{
  const ctx=audioFixture.context();await Promise.race([ctx.resume(),new Promise(r=>setTimeout(r,8000))]);
  const code=`class Tap extends AudioWorkletProcessor{constructor(){super();this.w=[];this.cur={pm:0,ps:0,px:0,clip:0,n:0};this.L=[];this.tot={clip:0,clipM:0,clipS:0};}
  process(inputs,outputs){const m=inputs[0],s=inputs[1],o=outputs[0];const n=128;for(let c=0;c<o.length;c++){for(let i=0;i<n;i++){const a=(m[c]||m[0]||[])[i]||0,b=(s[c]||s[0]||[])[i]||0,x=a+b;o[c][i]=Math.max(-1,Math.min(1,x));const A=Math.abs(a),B=Math.abs(b),X=Math.abs(x);if(c===0)this.L.push(x);
   if(A>this.cur.pm)this.cur.pm=A;if(B>this.cur.ps)this.cur.ps=B;if(X>this.cur.px)this.cur.px=X;if(X>=1)this.cur.clip++;if(A>=1)this.tot.clipM++;if(B>=1)this.tot.clipS++;}}
   this.cur.n+=n;if(this.cur.n>=4800){this.cur.t=currentTime;this.w.push(this.cur);this.cur={pm:0,ps:0,px:0,clip:0,n:0};}
   if(this.L.length>=16384){this.port.postMessage({type:'audio',data:new Float32Array(this.L)});this.L=[];}
   if(this.w.length>=20){this.port.postMessage({type:'win',data:this.w});this.w=[];}return true;}}registerProcessor('tap',Tap);`;
  await ctx.audioWorklet.addModule(URL.createObjectURL(new Blob([code],{type:'text/javascript'})));
  const node=new AudioWorkletNode(ctx,'tap',{numberOfInputs:2,numberOfOutputs:1,outputChannelCount:[2]});window.__wins=[];window.__audio=[];
  node.port.onmessage=e=>{if(e.data.type==='win')window.__wins.push(...e.data.data);else window.__audio.push(e.data.data);};
  const music=new GainNode(ctx),sfx=new GainNode(ctx);music.connect(node,0,0);sfx.connect(node,0,1);node.connect(ctx.destination);
  window.sfxTapTarget=sfx;
  const tapped=new WeakSet();let nMusic=0,nSfx=0;
  window.__tap=el=>{if(tapped.has(el))return;tapped.add(el);try{const s=ctx.createMediaElementSource(el);const isMusic=/Music\//.test(el.currentSrc||el.src||'');s.connect(isMusic?music:sfx);if(isMusic)nMusic++;else nSfx++;}catch(e){}};
  for(const el of window.__els)window.__tap(el);
  // Pre-create the pool taps now (before gameplay) so elements are routed from the first SFX.
  if(path==='fallback'){for(const k in audioFixture.pools)for(const pool of audioFixture.pools[k])for(const el of pool)window.__tap(el);}
  return {rate:ctx.sampleRate,state:ctx.state,tapped:()=>0};
 },path);
 report.tap=setup;
 // calibration: does element.volume scale the tapped signal? (Chromium: yes; verified here, not assumed)
 report.calibration=await page.evaluate(async()=>{const run=async v=>{const el=new Audio('SFX/GrenadeExplosion.wav');el.volume=v;window.__wins.length=0;await el.play();await new Promise(r=>setTimeout(r,2600));el.pause();return Math.max(0,...window.__wins.map(x=>x.ps));};const a=await run(1),b=await run(.25);return {peakVol1:a,peakVol025:b,ratio:a?b/a:null};});
 console.log(label,'calibration',report.calibration);
 await page.evaluate(()=>{const c=__cf;c.startEndlessMode();c.setNoSpawn(true);c.setInvulnerable(true);c.clearTestEnemies();c.move(400-c.player.pos.x,435-c.player.pos.y);for(let i=0;i<14;i++){const a=i*Math.PI/7,e=c.spawnTestEnemy(i%3?'drone':'brute',Math.cos(a)*26,Math.sin(a)*26);e.hp=e.maxHp=100000;e.unburrowing=false;e.skySpawnT=0;}c.pause(false);});
 await page.mouse.click(640,360);await page.waitForTimeout(800);
 await page.evaluate(()=>{audioFixture.music.play('combat',.9);});await page.waitForTimeout(1500);
 report.musicFiles=await page.evaluate(async()=>{const ctx=new OfflineAudioContext(1,1,44100),r={};for(const u of ['Music/safe_space_loop.ogg','Music/corrupt_data_stream.mp3','Music/streets_after_midnight.ogg','Music/Dreams of a Silver Tower.ogg']){const b=await ctx.decodeAudioData(await (await fetch(u)).arrayBuffer());let pk=0,sq=0,n=0;for(let c=0;c<b.numberOfChannels;c++){const d=b.getChannelData(c);for(let i=0;i<d.length;i++){const a=Math.abs(d[i]);if(a>pk)pk=a;sq+=d[i]*d[i];n++;}}r[u]={seconds:+b.duration.toFixed(1),peak:+pk.toFixed(3),rms:+Math.sqrt(sq/n).toFixed(3)};}return r;});console.log(label,'music',JSON.stringify(report.musicFiles));
 report.start=await page.evaluate(()=>({els:window.__els.size,music:audioFixture.music.current,opts:{...audioFixture.options},sfx:__cf.sfxDebug.mode}));console.log(label,report.start);
 await page.evaluate(()=>{window.__wins.length=0;window.__audio.length=0;});
 report.playback0=await page.evaluate(()=>{const p=audioFixture.context().playbackStats;return p?JSON.parse(JSON.stringify(p)):null;});
 const t0=Date.now();await page.keyboard.down('w');await page.mouse.down();let i=0;
 while((Date.now()-t0)/1000<seconds){i++;if(i%10===0)await page.keyboard.press(String(i%20===0?1:2));if(i%17===0)await page.keyboard.press('r');
  if(stress)await page.evaluate(i=>{const c=__cf;for(const k of ['laserShot','scatterShot','arcShot','plasmaShot','laserSparks','unitHit','armorHit','droneHit','enemyDie'])c.playSfx(k,.8,1,c.player.pos.x+8,c.player.pos.y);if(i%4===0)c.playSfx('explode',1,1,c.player.pos.x+15,c.player.pos.y);},i);
  await page.waitForTimeout(250);}
 await page.mouse.up();await page.keyboard.up('w');await page.waitForTimeout(600);
 const res=await page.evaluate(()=>{const w=window.__wins;const pk=a=>Math.max(0,...a);return {windows:w.length,musicPeak:pk(w.map(x=>x.pm)),sfxPeak:pk(w.map(x=>x.ps)),mixPeak:pk(w.map(x=>x.px)),clipFrames:w.reduce((a,x)=>a+x.clip,0),clipWindows:w.filter(x=>x.clip>0).length,sfxOverMusic:w.filter(x=>x.ps>0.05).length,mixOver95:w.filter(x=>x.px>.95).length,audio:window.__audio.flatMap(a=>Array.from(a)),perWindow:w.map(x=>[+x.pm.toFixed(3),+x.ps.toFixed(3),+x.px.toFixed(3),x.clip])};});
 const {audio,perWindow,...stats}=res;Object.assign(report,{mix:stats,perWindow});
 const sr=setup.rate,wav=Buffer.alloc(44+audio.length*2);wav.write('RIFF');wav.writeUInt32LE(wav.length-8,4);wav.write('WAVEfmt ',8);wav.writeUInt32LE(16,16);wav.writeUInt16LE(1,20);wav.writeUInt16LE(1,22);wav.writeUInt32LE(sr,24);wav.writeUInt32LE(sr*2,28);wav.writeUInt16LE(2,32);wav.writeUInt16LE(16,34);wav.write('data',36);wav.writeUInt32LE(audio.length*2,40);audio.forEach((x,k)=>wav.writeInt16LE(Math.round(Math.max(-1,Math.min(1,x))*32767),44+k*2));writeFileSync(resolve(out,'mix.wav'),wav);
 report.sfxDebug=await page.evaluate(()=>__cf.sfxDebug);
 report.playback1=await page.evaluate(()=>{const p=audioFixture.context().playbackStats;return p?JSON.parse(JSON.stringify(p)):null;});
 if(report.playback0&&report.playback1)report.underruns={events:report.playback1.underrunEvents-report.playback0.underrunEvents,seconds:+(report.playback1.underrunDuration-report.playback0.underrunDuration).toFixed(4),over:+(report.playback1.totalDuration-report.playback0.totalDuration).toFixed(1)};
 console.log(JSON.stringify({label,path,mix:report.mix,sfx:report.sfxDebug.mixer,underruns:report.underruns}));
}finally{writeFileSync(resolve(out,'report.json'),JSON.stringify(report,null,2));await browser.close();server.closeAllConnections();await new Promise(r=>server.close(r));}
