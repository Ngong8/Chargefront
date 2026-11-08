import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {createServer} from 'node:http';
import {resolve,extname} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const {chromium,firefox}=await import(pathToFileURL(process.env.PLAYWRIGHT_PACKAGE));
const name=process.argv.includes('firefox')?'firefox':'edge',before=process.argv.includes('--before');
const out=resolve('_playtest/m43/cp3/e-a',name+(before?'-before':'-after'));mkdirSync(out,{recursive:true});
const root=process.cwd();let html=readFileSync(before?'_playtest/m43/cp3/e-a/before.html':'chargefront.html','utf8');
html=html.replace('https://unpkg.com/three@0.160.0/build/three.module.js','/_playtest/m43/cp3/e-a/runtime/three.js').replace('https://cdn.jsdelivr.net/npm/littlejsengine@1.18.25/dist/littlejs.esm.min.js','/_playtest/m43/cp3/e-a/runtime/littlejs.js');
html=html.replace('g.connect(ctx.destination);','g.connect(window.captureNode||ctx.destination);').replace('output.connect(ctx.destination);','output.connect(window.captureNode||ctx.destination);');
html=html.replace('</script>\n</body>','</script>\n</body>');
// Test-only lexical access; product builds expose only existing diagnostics.
html=html.replace(/(<script type="module">[\s\S]*?)(<\/script>)/,(_,body,end)=>body+'\nwindow.audioFixture={context:ensureSfxCtx,forceFallback:()=>{for(const k in fileSfx)fileSfx[k]=[];},options:opts};\n'+end);
const server=createServer((req,res)=>{try{const p=resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(!p.startsWith(root))throw Error();res.setHeader('Content-Type',p.endsWith('.html')?'text/html':p.endsWith('.js')?'text/javascript':p.endsWith('.wav')?'audio/wav':'application/octet-stream');res.end(p.endsWith('chargefront.html')?html:readFileSync(p));}catch{res.statusCode=404;res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const browser=await(name==='edge'?chromium:firefox).launch(name==='edge'?{headless:false,executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',args:['--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']}:{headless:false});
const page=await browser.newPage({viewport:{width:1280,height:720}}),report={name,before,errors:[],samples:[]};page.on('pageerror',e=>{report.errors.push(e.message);console.log('PAGE ERROR',e.message);});page.on('requestfailed',r=>console.log('REQUEST FAILED',r.url(),r.failure()));
try{
 await page.goto(`http://127.0.0.1:${server.address().port}/chargefront.html?perfDiagnostics=1&endlessFixture=1`,{waitUntil:"domcontentloaded",timeout:120000});await page.waitForFunction(()=>window.__cf?.renderer,undefined,{timeout:120000});
 console.log('renderer ready');await page.evaluate(()=>{audioFixture.context();audioFixture.options.soundMode='full';audioFixture.options.musicVol=0;});
 await page.evaluate(()=>{const b=document.createElement('button');b.id='test-audio';b.textContent='Activate audio';b.style='position:fixed;inset:0;z-index:9999';b.onclick=()=>{audioFixture.context().resume();b.remove();};document.body.appendChild(b);});await page.locator('#test-audio').click();await page.waitForFunction(()=>__cf.sfxDebug.webAudioBuffers>45,undefined,{timeout:30000});
 console.log('buffers ready');await page.evaluate(async()=>{const ctx=audioFixture.context();await Promise.race([ctx.resume(),new Promise((_,reject)=>setTimeout(()=>reject(Error('Audio activation timed out: '+ctx.state)),8000))]);const code=`class Capture extends AudioWorkletProcessor{constructor(){super();this.a=[];}process(i,o){const input=i[0];if(input?.[0]){for(let c=0;c<o[0].length;c++)o[0][c].set(input[c]||input[0]);this.a.push(...input[0]);if(this.a.length>=8192){this.port.postMessage(new Float32Array(this.a));this.a=[];}}return true;}}registerProcessor('capture',Capture);`;await ctx.audioWorklet.addModule(URL.createObjectURL(new Blob([code],{type:'text/javascript'})));window.captureChunks=[];window.captureNode=new AudioWorkletNode(ctx,'capture');captureNode.port.onmessage=e=>captureChunks.push(Array.from(e.data));captureNode.connect(ctx.destination);window.captureRate=ctx.sampleRate;
 const c=__cf;c.startEndlessMode();c.setNoSpawn(true);c.setInvulnerable(true);c.clearTestEnemies();c.move(400-c.player.pos.x,435-c.player.pos.y);for(let i=0;i<16;i++){const a=i*Math.PI/8,e=c.spawnTestEnemy(i%3?'drone':'brute',Math.cos(a)*30,Math.sin(a)*30);e.hp=e.maxHp=10000;e.unburrowing=false;e.skySpawnT=0;}c.pause(false);});
 console.log('capture ready');
 // Real AI, squad gunfire and drone shots plus deterministic overlapping bursts.
 for(let i=0;i<60;i++){await page.evaluate(i=>{const c=__cf;for(const k of ['laserShot','scatterShot','arcShot','plasmaShot','laserSparks','unitHit','armorHit','enemyDie','droneHit','unburrow','wingFlap','acidPool'])c.playSfx(k,.8,1,c.player.pos.x+10,c.player.pos.y);if(i%4===0)c.playSfx('explode',1,1,c.player.pos.x+15,c.player.pos.y);c.playSfx('laserShot',.5,1);},i);await page.waitForTimeout(150);report.samples.push(await page.evaluate(()=>__cf.sfxDebug));}
 await page.evaluate(()=>__cf.pause(true));await page.waitForTimeout(4000);report.final=await page.evaluate(()=>__cf.sfxDebug);
 const audio=await page.evaluate(()=>({samples:captureChunks.flat(),rate:captureRate,perf:__cfPerf.summary()}));report.performance=audio.perf;
 const samples=audio.samples;report.audio={samples:samples.length,rate:audio.rate,peak:Math.max(...samples.slice(0,1))};let peak=0,clipped=0,squares=0;for(const x of samples){peak=Math.max(peak,Math.abs(x));if(Math.abs(x)>=1)clipped++;squares+=x*x;}report.audio={samples:samples.length,rate:audio.rate,peak,clipped,rms:Math.sqrt(squares/samples.length)};
 const wav=Buffer.alloc(44+samples.length*2);wav.write('RIFF');wav.writeUInt32LE(wav.length-8,4);wav.write('WAVEfmt ',8);wav.writeUInt32LE(16,16);wav.writeUInt16LE(1,20);wav.writeUInt16LE(1,22);wav.writeUInt32LE(audio.rate,24);wav.writeUInt32LE(audio.rate*2,28);wav.writeUInt16LE(2,32);wav.writeUInt16LE(16,34);wav.write('data',36);wav.writeUInt32LE(samples.length*2,40);samples.forEach((x,i)=>wav.writeInt16LE(Math.round(Math.max(-1,Math.min(1,x))*32767),44+i*2));writeFileSync(resolve(out,'combat.wav'),wav);
 assert(samples.length>audio.rate*5);assert.deepEqual(report.errors,[]);
 if(!before){assert(report.samples.every(s=>s.mixer.voices<=18));assert(report.audio.peak<1);assert(report.final.mixer.voices===0);}
 // Fallback: no forcibly restarted occupied media element; actual ended cleanup.
 await page.evaluate(()=>{audioFixture.forceFallback();window.rewinds=0;for(const k of __cf.sfxKeys)for(let i=0;i<10;i++)__cf.playSfx(k,.1,1);});await page.waitForTimeout(8000);report.fallback=await page.evaluate(()=>__cf.sfxDebug);
 if(!before)assert.equal(report.fallback.mixer.voices,0);
 report.passed=true;console.log(JSON.stringify({name,before,audio:report.audio,final:report.final,fallback:report.fallback}));
}finally{writeFileSync(resolve(out,'audio.json'),JSON.stringify(report,null,2));await browser.close();server.closeAllConnections();await new Promise(r=>server.close(r));}
