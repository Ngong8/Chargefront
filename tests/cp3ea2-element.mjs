// CP3-E-A2: isolates what an HTMLAudioElement (the native file:// SFX path) does to short combat sounds
// when game-style pitch variation (playbackRate) is applied, with preservesPitch default vs false.
// Output is tapped sample-accurately through a worklet; each clip is compared with a Web Audio reference render.
//   node tests/cp3ea2-element.mjs <edge|firefox>
import {writeFileSync,mkdirSync,readFileSync} from 'node:fs';
import {createServer} from 'node:http';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {analyze} from './cp3ea2-analyze.mjs';
const {chromium,firefox}=await import(pathToFileURL(process.env.PLAYWRIGHT_PACKAGE));
const name=process.argv.includes('firefox')?'firefox':'edge',root=process.cwd(),out=resolve('_playtest/m43/cp3/e-a2/element');mkdirSync(out,{recursive:true});
const server=createServer((req,res)=>{try{const u=decodeURIComponent(new URL(req.url,'http://localhost').pathname);if(u==='/')return res.setHeader('Content-Type','text/html'),res.end('<!doctype html><title>t</title>');const p=resolve(root,'.'+u);if(!p.startsWith(root))throw Error();res.setHeader('Content-Type',p.endsWith('.wav')?'audio/wav':'application/octet-stream');res.end(readFileSync(p));}catch{res.statusCode=404;res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const browser=await(name==='edge'?chromium:firefox).launch(name==='edge'?{headless:false,executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',args:['--autoplay-policy=no-user-gesture-required'],ignoreDefaultArgs:['--mute-audio']}:{headless:false,firefoxUserPrefs:{'media.autoplay.default':0}});
const page=await browser.newPage();await page.goto(`http://127.0.0.1:${server.address().port}/`);
const clips=['SFX/LaserGun0.wav','SFX/LaserGun2.wav','SFX/PlasmaGun0.wav','SFX/DroneHit1.wav','SFX/UnitHit0.wav','SFX/LaserGunSparks0.wav','SFX/GrenadeExplosion.wav','SFX/LightningArcGun.wav'];
const rates=[1,.96,1.04,1.18];            // the game's pitch jitter: shots .95-1.05, drone fire 1.12-1.25
const res=await page.evaluate(async([clips,rates])=>{
 const ctx=new AudioContext();await ctx.resume();
 const code=`class Cap extends AudioWorkletProcessor{constructor(){super();this.a=[];this.on=false;this.port.onmessage=e=>{if(e.data==='flush'){this.port.postMessage(new Float32Array(this.a));this.a=[];}if(e.data==='on')this.on=true;if(e.data==='off')this.on=false;};}process(i){const x=i[0][0];if(x&&this.on)for(let k=0;k<x.length;k++)this.a.push(x[k]);return true;}}registerProcessor('cap',Cap);`;
 await ctx.audioWorklet.addModule(URL.createObjectURL(new Blob([code],{type:'text/javascript'})));
 const cap=new AudioWorkletNode(ctx,'cap');cap.connect(ctx.destination);
 const grab=()=>new Promise(r=>{cap.port.onmessage=e=>r(e.data);cap.port.postMessage('flush');});
 const decoded={};for(const c of clips)decoded[c]=await ctx.decodeAudioData(await (await fetch(c)).arrayBuffer());
 const out={};
 for(const preserve of [true,false])for(const rate of rates)for(const c of clips){
  const el=new Audio(c);el.preload='auto';await new Promise(r=>{el.oncanplaythrough=r;el.load();});
  const src=ctx.createMediaElementSource(el);src.connect(cap);
  el.preservesPitch=preserve;el.playbackRate=rate;el.volume=1;
  await grab();cap.port.postMessage('on');const t0=performance.now();await el.play();
  await new Promise(r=>el.onended=r);await new Promise(r=>setTimeout(r,150));cap.port.postMessage('off');
  const data=await grab();src.disconnect();
  // reference: Web Audio buffer source at the same playbackRate (pitch shifted), rendered offline
  const b=decoded[c],len=Math.ceil(b.duration/rate*ctx.sampleRate)+ctx.sampleRate/5;
  const oc=new OfflineAudioContext(1,len,ctx.sampleRate),s=oc.createBufferSource();s.buffer=b;s.playbackRate.value=rate;s.connect(oc.destination);s.start();
  const ref=(await oc.startRendering()).getChannelData(0);
  out[`${preserve?'preserve':'resample'}|${rate}|${c}`]={rate:ctx.sampleRate,data:Array.from(data),ref:Array.from(ref)};
 }
 return out;
},[clips,rates]);
// analysis per condition
const summary={};
function best(data,ref){ // normalised correlation of mono clip vs reference, searching +-60 ms lag on a decimated copy
 const dec=4,n=Math.min(data.length,ref.length)/dec|0;let top=-1,lagBest=0;const maxLag=Math.round(.06*48000/dec);
 const e=a=>{let s=0;for(let i=0;i<a.length;i++)s+=a[i]*a[i];return Math.sqrt(s)||1;};
 const d=new Float32Array(data.length/dec|0),r=new Float32Array(ref.length/dec|0);for(let i=0;i<d.length;i++)d[i]=data[i*dec];for(let i=0;i<r.length;i++)r[i]=ref[i*dec];
 for(let lag=-maxLag;lag<=maxLag;lag++){let s=0,ed=0,er=0;for(let i=0;i<r.length;i++){const j=i+lag;if(j<0||j>=d.length)continue;s+=d[j]*r[i];ed+=d[j]*d[j];er+=r[i]*r[i];}const c=s/Math.sqrt((ed||1)*(er||1));if(c>top){top=c;lagBest=lag;}}
 return {corr:+top.toFixed(4),lagMs:+(lagBest*dec/48000*1000).toFixed(2)};
}
for(const k in res){const [mode,rate,clip]=k.split('|'),{rate:sr,data,ref}=res[k];const wav={rate:sr,L:Float32Array.from(data),R:Float32Array.from(data),frames:data.length};
 const a=analyze(wav,{win:128,ratio:9,minJump:.02});let first=data.findIndex(x=>Math.abs(x)>.002);let peak=0;for(const x of data)peak=Math.max(peak,Math.abs(x));
 const cmp=best(data,ref);summary[k]={clicks:a.clicks,peak:+peak.toFixed(3),onsetMs:+(first/sr*1000).toFixed(1),lengthMs:+(data.length/sr*1000).toFixed(0),...cmp};}
writeFileSync(resolve(out,name+'-summary.json'),JSON.stringify(summary,null,1));
const agg={};for(const k in summary){const [mode,rate]=k.split('|');const a=(agg[mode+'|'+rate]??={n:0,clicks:0,corrSum:0,corrMin:1});a.n++;a.clicks+=summary[k].clicks;a.corrSum+=summary[k].corr;a.corrMin=Math.min(a.corrMin,summary[k].corr);}
for(const k in agg){agg[k]={clips:agg[k].n,clicks:agg[k].clicks,meanCorrVsReference:+(agg[k].corrSum/agg[k].n).toFixed(3),minCorr:agg[k].corrMin};}
console.log(name,JSON.stringify(agg,null,1));
await browser.close();server.closeAllConnections();server.close();
