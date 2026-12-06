// Decode the actual Playwright VP8 masters in Edge; the bundled minimal ffmpeg
// has a recorder encoder but no VP8 decoder. Preserve original playback timing.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {relative,resolve} from 'node:path';
import {openSession} from './helpers/cp4d-session.mjs';
const root=resolve('_playtest/m43/cp4/h-20261115'),read=p=>JSON.parse(readFileSync(p,'utf8'));
const beforeRow={out:root+'/turret-warm-before'};
const motionRoot=root+'/motion-clean-edge-gallery',endingRoot=root+'/presentation-clean-edge';
const before=read(beforeRow.out+'/report.json'),motion=read(motionRoot+'/report.json'),ending=read(endingRoot+'/report.json');
assert(before.passed&&motion.passed&&ending.passed);
const warm=JSON.parse(readFileSync(root+'/turret-warm-after/report.json','utf8')),warmMarks=JSON.parse(readFileSync(root+'/turret-warm-after/marks.json','utf8'));
const clips=[...read(beforeRow.out+'/marks.json').map(m=>({...m,key:'turret-before',source:before.data.videoPath})),...read(motionRoot+'/marks.json').filter(m=>m.key!=='turret').map(m=>({...m,source:motion.data.videoPath})),...warmMarks.map(m=>({...m,source:warm.data.videoPath})),...ending.data.clips.map(m=>({...m,source:ending.data.videoPath}))];
mkdirSync(root+'/clips',{recursive:true});
writeFileSync(root+'/transcode.html','<!doctype html><html><title>CP4-H actual recording transcoder</title><canvas></canvas><video muted playsinline></video></html>');
const S=await openSession({tag:'h-gallery-transcode'});
try{
 const host=S.url.split('/chargefront.html')[0];await S.page.goto(host+'/'+relative(resolve('.'),root).replaceAll('\\','/')+'/transcode.html');
 for(const m of clips.filter(m=>!process.argv.includes('--only-turrets')||['turret','turret-before'].includes(m.key))){
  const duration=m.key.includes('_fail-')?Math.min(3,m.end-m.start):m.end-m.start;
  const src=host+'/'+relative(resolve('.'),m.source).replaceAll('\\','/');
  const result=await S.page.evaluate(async({src,start,duration})=>{
   const v=document.querySelector('video'),c=document.querySelector('canvas');const url=URL.createObjectURL(await (await fetch(src)).blob());v.src=url;v.muted=true;v.load();
   await new Promise((ok,fail)=>{v.onloadeddata=ok;v.onerror=()=>fail(Error('Master decode failed'))});
   const seek=new Promise(ok=>v.onseeked=ok);v.currentTime=start;await seek;if(Math.abs(v.currentTime-start)>.2)throw Error('Clip seek mismatch: '+v.currentTime+' vs '+start);
   c.width=v.videoWidth;c.height=v.videoHeight;const ctx=c.getContext('2d');ctx.drawImage(v,0,0);
   const mime=MediaRecorder.isTypeSupported('video/webm;codecs=vp9')?'video/webm;codecs=vp9':'video/webm;codecs=vp8';
   const stream=c.captureStream(25),recorder=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:1800000}),chunks=[];
   recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
   const stopped=new Promise(ok=>recorder.onstop=ok);let done=false;
   const stop=()=>{if(done)return;done=true;v.pause();recorder.stop();};
   const draw=()=>{if(done)return;ctx.drawImage(v,0,0);if(v.currentTime>=start+duration||v.ended)stop();else v.requestVideoFrameCallback(draw)};
   recorder.start();v.requestVideoFrameCallback(draw);await v.play();const timer=setTimeout(stop,(duration+3)*1000);await stopped;clearTimeout(timer);stream.getTracks().forEach(t=>t.stop());
   const bytes=new Uint8Array(await new Blob(chunks,{type:mime}).arrayBuffer());let binary='';for(let i=0;i<bytes.length;i+=32768)binary+=String.fromCharCode(...bytes.subarray(i,i+32768));
   URL.revokeObjectURL(url);return {base64:btoa(binary),mime,width:c.width,height:c.height};
  },{src,start:Math.max(0,m.start-.1),duration:duration+.1});
  writeFileSync(root+'/clips/'+m.key+'.webm',Buffer.from(result.base64,'base64'));
  S.rec(m.key,{duration,mime:result.mime,width:result.width,height:result.height});
 }
}catch(e){S.report.failure=e.stack;console.error(e)}finally{await S.close()}
