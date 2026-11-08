// Offline click/dropout detector for WAV captures (float32/16-bit PCM). Usage: node tests/cp3ea2-analyze.mjs <wav> [more.wav]
// "click"   : an isolated first-difference spike far above the local signal's own sample-to-sample motion.
// "dropout" : a run of >=6 exact-zero frames (both channels) between loud audio — what a stream underrun looks like in loopback.
import {readFileSync,writeFileSync} from 'node:fs';
export function readWav(path){
 const b=readFileSync(path);let o=12,fmt,data;
 while(o+8<=b.length){const id=b.toString('ascii',o,o+4),n=b.readUInt32LE(o+4);if(id==='fmt ')fmt={tag:b.readUInt16LE(o+8),ch:b.readUInt16LE(o+10),rate:b.readUInt32LE(o+12),bits:b.readUInt16LE(o+22)};if(id==='data'){data=b.subarray(o+8,Math.min(b.length,o+8+n));break;}o+=8+n+(n&1);}
 const bytes=fmt.bits/8,frames=Math.floor(data.length/(bytes*fmt.ch)),L=new Float32Array(frames),R=new Float32Array(frames);
 for(let i=0;i<frames;i++){const get=c=>fmt.bits===32?data.readFloatLE((i*fmt.ch+c)*4):data.readInt16LE((i*fmt.ch+c)*2)/32768;L[i]=get(0);R[i]=fmt.ch>1?get(1):L[i];}
 return {rate:fmt.rate,L,R,frames};
}
export function analyze(wav,{win=256,ratio=9,minJump=.04,zeroRun=6,loud=.01}={}){
 const {L,R,rate,frames}=wav,x=new Float32Array(frames);for(let i=0;i<frames;i++)x[i]=(L[i]+R[i])/2;
 const d=new Float32Array(frames);for(let i=1;i<frames;i++)d[i]=x[i]-x[i-1];
 // rolling mean-abs of first difference (excluding the sample itself) via prefix sums
 const ps=new Float64Array(frames+1);for(let i=0;i<frames;i++)ps[i+1]=ps[i]+Math.abs(d[i]);
 const clicks=[];let last=-1e9,peak=0,sq=0,clipped=0;
 for(let i=0;i<frames;i++){const a=Math.abs(x[i]);peak=Math.max(peak,a);sq+=x[i]*x[i];if(Math.abs(L[i])>=.999||Math.abs(R[i])>=.999)clipped++;}
 for(let i=win;i<frames-win;i++){
  const a=Math.abs(d[i]);if(a<minJump)continue;
  const local=(ps[i-1]-ps[i-win]+ps[i+win+1]-ps[i+2])/(2*win-2)+1e-6;
  // a genuine click is an isolated spike: neighbours' differences are comparatively small and it reverses
  if(a>ratio*local&&Math.abs(d[i+1])<a*.7&&i-last>Math.floor(rate*.002)){clicks.push(i/rate);last=i;}
 }
 const drops=[];let run=0;
 for(let i=0;i<frames;i++){
  const z=L[i]===0&&R[i]===0;
  if(z)run++;else{if(run>=zeroRun){const a=Math.max(...Array.from({length:32},(_,k)=>Math.abs(x[Math.max(0,i-run-1-k)])));const b=Math.max(...Array.from({length:32},(_,k)=>Math.abs(x[Math.min(frames-1,i+k)])));if(a>loud&&b>loud)drops.push([(i-run)/rate,run/rate*1000]);}run=0;}
 }
 // active region = frames with audio above the loud threshold (loopback delivers nothing in silence)
 let activeFrames=0;for(let i=0;i<frames;i+=rate/100|0){if(Math.abs(x[i])>.002)activeFrames++;}
 return {rate,seconds:+(frames/rate).toFixed(2),peak:+peak.toFixed(4),rms:+Math.sqrt(sq/frames).toFixed(4),clippedFrames:clipped,clicks:clicks.length,clicksPerMin:+(clicks.length/(frames/rate/60)).toFixed(1),clickTimes:clicks.slice(0,60).map(t=>+t.toFixed(3)),dropouts:drops.length,dropoutList:drops.slice(0,30).map(([t,ms])=>[+t.toFixed(3),+ms.toFixed(2)])};
}
if(process.argv[1]?.endsWith('cp3ea2-analyze.mjs')){
 for(const p of process.argv.slice(2)){const r=analyze(readWav(p));console.log(p,JSON.stringify(r));writeFileSync(p+'.analysis.json',JSON.stringify(r,null,2));}
}
